# Sub-brief 1: photo-gate verification gate, target record, PHOTO_MIN_VERSION export, route doc (unit U1)

## 1. Goal

Implement plan decisions D1-D5 and D8 of the photo-gate-holds-reply leaf: a blocking route-scoped verification gate for dev-render-satellite's `photo-gate` route that refuses completion unless every target site the CLI recorded holds a schema-valid `06-images/photos.json` written at or after the current visit's `phase_entered_at` (minus a 100 ms tolerance). With the gate in place, a dispatch ending at `awaiting_reply` completes blocked and the walk stays at `network-photo-gate`, so a later dispatch carrying `--reply done|skip|keep` is accepted.

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/photo-gate-holds-reply-u1` (filled by A at wave launch). Base commit: `fc296c090b` (filled by A at wave launch).

## 2. Acceptance criteria

1. `runPhotoGate` writes `<networkArtifactRoot(networkId)>/00-network/photo-gate-targets.json` on every run — reply and awaiting_reply both — after target validation (the `CONFIG_SITE_MISSING` loop) and before the variant-assignment pre-pass, shape exactly `{ "_schema_version": "1.0.0", "network_id": <id>, "site_ids": <resolved targets in resolution order>, "written_at": <ISO 8601> }` via `writeJsonAtomic` from `.claude/skills/_shared/libraries/atomic-write` (import path `../../_shared/libraries/atomic-write`). Resolved targets are `input.site_ids ?? affectedSites(ledger, config)` — the same array the existing code computes at the top of `runPhotoGate`.
2. `PHOTO_MIN_VERSION` is exported once from `.claude/skills/dev-render-satellite/scripts/photos-file.ts` with value `"1.2.0"`; `photo-gate.ts` deletes its local const and imports it.
3. New `.claude/skills/dev-render-satellite/verification-gates.json` (verbatim shape below) registers one gate `photos-placed-this-visit`.
4. New `.claude/skills/dev-render-satellite/scripts/check-photo-gate.ts` (behavior below) passes/fails exactly as its spec says.
5. `subroutines/phases/photo-gate.md` step 3 says the phase holds at network-photo-gate until the reply is written: a dispatch ending without the reply completes blocked and the walk does not advance, so the operator may answer inside the same dispatch or a later dispatch may carry `--reply done|skip|keep` and is accepted. The route gains the final numbered step: `Last step, run gates: bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS; repeat until it reports the complete set or nothing verified`.
6. Both planned tests pass (commands in § 7): `photo-gate-completion.test.ts` (all 7 cases) and `photo-gate-doc.test.ts` (2 cases).
7. `bun x tsc --noEmit -p tsconfig.skills.json` clean for the files you touch.

### verification-gates.json, verbatim

```json
{
  "$schema": "verification-gates-v1",
  "skill": "dev-render-satellite",
  "gates": [
    {
      "id": "photos-placed-this-visit",
      "routes": ["photo-gate"],
      "blocking": true,
      "type": "script",
      "script": "scripts/check-photo-gate.ts",
      "args": ["${network_id}"],
      "description": "Blocking gate for the photo-gate route. Reads the network-level target record the CLI writes each run and checks every recorded target site holds a schema-valid 06-images/photos.json written at or after the phase's phase_entered_at (minus the 100 ms tolerance), printing one PHOTO_GATE_INCOMPLETE line per failure. Prevents a dispatch ending at awaiting_reply advancing the walk without the operator's reply.",
      "timeout_ms": 30000,
      "artifacts": []
    }
  ]
}
```

### check-photo-gate.ts spec

Argv: `<network_id>`; usage error exits 2. Pattern to copy: `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — failure lines on stdout, `process.exitCode` from a `main()`.

Logic, in order:
1. Read the phase entry time through `readEffectivePhaseSnapshot()` from `.claude/hooks/infrastructure/phase-actor.ts` (relative import `../../../hooks/infrastructure/phase-actor`). The result has `kind` and `snapshot`; `snapshot.phaseEnteredAt` is a number in epoch ms or null. Missing state, null snapshot or null `phaseEnteredAt` is fail-closed: print `PHOTO_GATE_INCOMPLETE: site=<id> file=<rel> code=PHOTO_ENTRY_CLOCK_MISSING` for every affected site (see step 2's fallback set) and exit 1.
2. Read the target record `<networkArtifactRoot(networkId)>/00-network/photo-gate-targets.json` (`networkArtifactRoot` from `.claude/workspaces/seo/satellite-network/lib/network-paths`, relative import `../../../workspaces/seo/satellite-network/lib/network-paths`). Absent file, unparseable JSON, `network_id` mismatch with the argv network, or `site_ids` not a non-empty string array: the record cannot prove the visit — fail every affected site with `code=PHOTO_TARGETS_STALE`. Record `mtimeMs < phaseEnteredAt - 100` is the same refusal (the record predates this visit). The fallback affected set for these record-level failures is `affectedSites(ledger, config)` — read the config and ledger through `readSatelliteConfig(networkId)` and `readNetworkLedger(networkId)` from `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger` and `affectedSites` from `../../../workspaces/seo/satellite-network/lib/update-cycle`, exactly as `photo-gate.ts` already does (copy its imports).
3. For each recorded target, in record order: the file `<siteArtifactRoot(networkId, siteId)>/06-images/photos.json` — absent: `PHOTOS_FILE_MISSING`; unparseable JSON or schema-invalid against `.claude/skills/dev-render-satellite/schemas/photos.schema.json` (compile with ajv's `Ajv2020` the way `photos-file.ts` does — copy the validator pattern): `PHOTOS_SCHEMA_INVALID`; `mtimeMs < phaseEnteredAt - 100`: `PHOTOS_FILE_STALE`. Check all three per file in that order, reporting the first that hits.
4. Failure line shape: `PHOTO_GATE_INCOMPLETE: site=<id> file=<rel> code=<code>` where `<rel>` is the site-relative path (`site-1/06-images/photos.json` for file failures, `00-network/photo-gate-targets.json` for record failures, the same record path for the clock failure). One line per failing site; exit 1 when any line printed, exit 0 silent otherwise. No HALT lines — the gate reports, never halts.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — the CLI; local `PHOTO_MIN_VERSION` at ~line 102, `runPhotoGate` at ~line 409; the target validation loop and the pre-pass order you insert the record write into.
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts` — `loadPhotosFile` and its ajv validator pattern; you add the `PHOTO_MIN_VERSION` export here.
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — the gate-script pattern to copy (argv handling, failure lines, exit codes).
- `.claude/skills/write-satellite-content/verification-gates.json` — the registration shape.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot` at ~line 570, `WorkspaceStateSnapshot` at ~line 89.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — the route doc; step 3 wording today falsely says the phase auto-advances.
- `.claude/skills/design-satellite-homepage/SKILL.md` line ~79 — the exact gate-run step wording pattern.
- `skill folder ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- The planned tests you must make pass (do not edit them): `.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` and `.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts` — read them; they are the precise contract, including exact failure codes.

## 4. Change list and needed interfaces

Owned paths (yours alone):
- `.claude/skills/dev-render-satellite/verification-gates.json` (new)
- `.claude/skills/dev-render-satellite/scripts/check-photo-gate.ts` (new)
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (record write + import migration)
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts` (constant export)
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (step 3 rewrite + final gate step)

No prerequisite chunks; no shared test resource with other units. The interfaces are in § 2 verbatim. Note: `writeJsonAtomic` signature in `.claude/skills/_shared/libraries/atomic-write/index.ts` — read it before use. The completion test expects `state.md` advance to `network-homepage-design` on the accepted reply dispatch; your job is only the gate mechanism — the hook does the advancing itself once the gate passes.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix. Reason: tests are locked after planning; exception: none in your power.
- Do not change the hook, the blueprint, `loadPhotosFile`, or the CLI's exit codes — the design excludes them. Exception: none.
- Do not write or renumber any step other than photo-gate.md step 3 and the final gate step; steps 4-6 keep their content (renumbering to accommodate the gate step is fine — the doc test counts numbered steps and expects the gate step to be the last one).
- Do not add abstractions beyond what § 2 names; copy the chrome-set pattern, invent nothing.
- Do not run `git stash` in any form — every worktree shares one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make one final commit.
- Do not run any command that waits on a human, no poll or sleep loops; run slow commands once in the foreground with a generous timeout. A harness denial of a command is a formulation problem: re-express it simpler inside the same identity; if no formulation answers, return a mismatch with the denial text verbatim. Never name an env file path on a command line. Reason: no human answers a seat's command; there is no exception.
- Restated: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the planned tests first — they are the contract. Then read the read-first list.
2. `photos-file.ts`: add `export const PHOTO_MIN_VERSION = "1.2.0";` near the top with a one-line comment citing the floor rule.
3. `photo-gate.ts`: delete the local `PHOTO_MIN_VERSION` const, import it from `./photos-file`; add the target-record write after the config-membership validation loop and before the renderer-support pre-pass. Use `writeJsonAtomic` — read its signature first.
4. `verification-gates.json`: write the verbatim JSON.
5. `check-photo-gate.ts`: write the script to spec.
6. `photo-gate.md`: rewrite step 3 and add the final numbered gate-run step.
7. Run the commands in § 7. Iterate until green.
8. Commit everything as ONE commit on the worktree's detached HEAD with message `feat(photo-gate-holds-reply): photo-gate verification gate, target record, PHOTO_MIN_VERSION export and route doc` — include no test file changes (there must be none).

Advisory size: 5 files (2 new), under 30 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-completion -- bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` — expect all 7 pass. First run may take minutes (fixture network builds).
- `akrogon run-check --name u1-doc -- bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts` — expect 2 pass.
- `akrogon run-check --name u1-tsc -- bun x tsc --noEmit -p tsconfig.skills.json` — expect clean.

If a run-check prints `waiting for <repo>/<leaf> land`, that is a queue wait, not a failure: let the command sit and finish.

## 8. Done-when, evidence and report

Done when: both test files pass all cases, tsc is clean, and the work is one commit on the worktree HEAD. Report the commit ID, pasted `check <label>: <exit> <path>` lines, and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
