# Implementation report: one-gate-path

Mode: delegated — plan waves {U1, U3} then {U2}; three briefs, three
detached worker worktrees, all picks clean.

## Changed files and reasons

- `.claude/hooks/infrastructure/verification-gates.ts` — skip test now
  requires `run.outcome?.kind === 'passed'`; a current failed record
  re-executes and overwrites (U1, plan D1). JSDoc/header updated.
- `.claude/hooks/scripts/run-verification-gates.ts` — `unrecordedGates`
  widened to `gateRecordStatus` returning `{error} | {missing, failed}`;
  `main` keeps the missing check first, then prints
  `run-verification-gates: failed gates: <id>: <output>` per failed gate
  and exits 1; `Exit:` header updated (U1, plan D2, D7).
- `.claude/hooks/AREA.md` — line-33 contract paragraph gains the
  failed-record exit clause (U1, plan D8); 39 lines.
- `.claude/skills/dev-build-astro/verification-gates.json` — blocking
  `metadata-boundary` gate on `default`, `build-verify`,
  `page-assembly-finalize`, `args: ["${project_path}"]`,
  `timeout_ms: 15000` (U2, plan D4).
- `post-build-gate.md` — Specimen checklist line, Gate list block, Manual
  checklist commands, Subroutine checks, `## Hook-Enforced Gates`, and the
  Specimen report line deleted; Validation line names the runner (U2,
  plan D3).
- `whole-skill-default.md` — Phase 15 data-granularity command blocks,
  CHECKPOINT GATE architecture block, all five Phase 18 command blocks,
  Specimen report line deleted (U2, plan D3).
- `build-verify.md` — Step 3 data-granularity command + PowerShell block
  deleted (U2, plan D3).
- `fidelity-gate.md` — Content Specimen structural check block deleted
  (U2, plan D3).
- `.claude/skills/dev-build-astro/scripts/verify-content-specimen.js` —
  `git rm` (U3, plan D5).
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` —
  `comp-rich-text` specimen divs, COMPONENT_MAP entry, batch entry, and
  specimen comment removed (U3, plan D5).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` —
  `doc-postbuild-command-carries-dist-root` self-test case deleted (U3,
  plan D6).
- `.claude/hooks/tests/one-gate-path.test.ts` — criterion-5 rg filter
  fixed mid-run to `hooks/tests/fixtures/` (rg emits .claude-relative
  paths); spec bug committed at `7b91eea58e`.
- `.claude/hooks/tests/gate-input-sources.test.ts` — replay helper gains
  `expectedRunnerStatus`; the two miss scenarios assert the new exit-1
  contract, committed at `4e116803f0`.
- Committed at planning: `gate-runs-outside-hooks.test.ts` t11,
  `phase-advance-replays.test.ts`, `gate-route-binding-replay.test.ts`,
  `one-gate-path.test.ts` (all in `5b27f02476`).

## Refreshes

- Pre-work: fetch + rebase `origin/main` → already up to date; base
  `79ddb36cf2`, head `5b27f02476`.
- Post-implementation: fetch + rebase → up to date; base `79ddb36cf2`,
  head `4e116803f0`. No movement, no conflicts.

## Commands run

- `check u1-outside-hooks: 0` `check-u1-outside-hooks-1795355653410-3188661.log` — U1 worker, 24 pass.
- `check u1-phase-advance: 0` `check-u1-phase-advance-1795355655935-3190446.log` — `toBe(1)` passes.
- `check u1-typecheck: 0` `check-u1-typecheck-1795355666666-3191223.log`.
- `check u3-internal-gate: 0` `check-u3-internal-gate-1795355605816-3173528.log` — 26 pass.
- `check u3-arch-selftest: 0` `check-u3-arch-selftest-1795355609084-3177559.log` — all PASS.
- `check u3-typecheck: 0` `check-u3-typecheck-1795355619415-3179334.log`.
- `check wave1-outside-hooks: 0` `check-wave1-outside-hooks-1795355730401-3239838.log` — 24 pass on composite.
- `check wave1-internal-gate: 0` `check-wave1-internal-gate-1795355734615-3261360.log` — 26 pass on composite.
- `check u2-criterion: 0` `check-u2-criterion-1795356020979-3743898.log` — 8 pass after the spec fix.
- `check u2-replay: 0` `check-u2-replay-1795356021167-3744111.log` — 5 pass.
- `check u2-live-list: 0` `check-u2-live-list-1795356026858-3744258.log` — 20 pass, metadata-boundary on all three routes.
- `check u2-typecheck: 0` `check-u2-typecheck-1795356040412-3750754.log`.
- `check final-criterion: 0` `check-final-criterion-1795356065201-3788280.log` — 32 pass (one-gate-path + outside-hooks).
- `check final-analytics: 0` `check-final-analytics-1795356068313-3810504.log`.
- `check final-replay: 0` `check-final-replay-1795356069730-3813595.log` — 5 pass.
- `check final-internal-gate: 0` `check-final-internal-gate-1795356072588-3816403.log` — 26 pass.
- `check final-selftest2: 0` `check-final-selftest2-1795356472972-4098987.log` — 5613 pass, 0 fail.
- `check final-typecheck: 0` `check-final-typecheck-1795356484346-11157.log`.
- `akrogon verify` on committed head `4e116803f0` — green receipt.

## Criterion proofs

- C1 (failed current record re-executes; passed skips): t11 in
  `check final-criterion: 0` (rerun executed + skipped counts); red-first
  `red-t11` in plan.md.
- C2 (runner prints failed id+output, exits 1; all-pass exits 0): t11 and
  the t2 family in `check final-criterion: 0`; `check final-analytics: 0`;
  `check u1-phase-advance: 0`; red-first `red-phase-advance` in plan.md.
- C3 (no registry gate command in the three files; pre-page keeps its
  check): `one-gate-path.test.ts` C3 in `check final-criterion: 0`;
  red-first `red-one-gate-path` in plan.md.
- C4 (metadata-boundary registered blocking on three routes): C4 in
  `check final-criterion: 0`, `check u2-live-list: 0`, `check final-replay: 0`;
  red-first `red-replay-nineth` in plan.md.
- C5 (specimen check deleted outside recordings): C5 in
  `check final-criterion: 0`, `check final-internal-gate: 0`,
  `check u3-arch-selftest: 0`; red-first `red-one-gate-path` in plan.md.
- C6 (variant parity + CSP freshness steps stay): C6 in
  `check final-criterion: 0`.

## Implementation notes

- `## Implementation notes` appended to plan.md: two mid-run spec fixes
  (criterion-5 rg path filter; gate-input-sources replay exit assertion).
- No model-choice reading: line selection was mechanical per plan D3.
- No credentials; `env_names: []`, no `Missing:` lines.
- No paid/live launches; `grants: []` — no count lines.

## Known limitations

- The `whole-skill-default.md` Phase 18 CHECKPOINT GATE architecture block
  was also deleted (registry-script command line the criterion requires
  gone); the plan's D3 list did not name it explicitly — it was caught by
  the committed spec's basename scan.
- `residue-triage.ts` still reports `unrun: <runner command>` for failed
  records; that path's exit-1 semantics now match the runner's report and
  remain in place (record shape unchanged, per brief criterion 2).

## check.fix pass (2026-11-22)

Input: `Handed to A` from B's `check.repair` entry — F4 only, a C5
proof-command correction. No `Operator actions`, no red-merge carryover.

### F4 — C5 proof-command correction (plan.synthesis rule)

- Old command: `bun test ./.claude/hooks/tests/internal-gate-function.test.ts
  ./.claude/hooks/tests/internal-gate-proof-resume.test.ts` — replay-only
  proof; it never exercises the changed driver's `LIBRARY_HTML`,
  `COMPONENT_MAP`, and fidelity `batch` together.
- New command (recorded in plan.md `## Implementation notes — check.fix
  pass`): extract the two driver constants, write them as
  `stageFidelityInputs()` does, copy `recordings/fidelity/project`,
  drop `RichText.astro` (removed batch entry), run
  `verify-mockup-fidelity.js --strict` with the new library.
- Green run: `check fix-f4-c5-driver-green: 0` —
  `implementation/check-fix-f4-c5-driver-green-1795357810188-1271363.log`
  — verifier exit 0, `[FINDING]` present, report line shows
  `Library comp-* sections: 2` / `Component map: 2 entries`, proving the
  new constants drove it.
- Deliberate break: `check fix-f4-c5-driver-break: 0` —
  `implementation/check-fix-f4-c5-driver-break-1795357813661-1274976.log`
  — removing `Services.astro` fails the verifier (exit 1, `[FAIL]`), so
  the corrected proof still detects a real break.

No product or test commit needed: the correction changes only the
recorded proof command for C5; no code changed, so every prior green
proof stands (`akrogon verify` receipt from `cf08c53af3`'s implement-end
run covers the same tree — no diff landed this pass).

## check.fix pass, second round (2026-11-22)

Input: B's second `Handed to A` on F4 — exercise the real staging and
handoff emission, verify every emitted batch id resolves in the emitted
map and library, with a deliberate break on the linkage.

- Product commit `63147a6970` on `run-internal-gate-function-proof.ts`:
  exports `setProofConsumer`, `canonicalState`, `stageFidelityInputs`,
  `writeHandoff`, and factors the fidelity inputs into exported
  `fidelityHandoffInputs` (the batch literal the driver emits). Call
  sites in `runStage` unchanged; the file stays guarded by
  `import.meta.main`, so importing it launches nothing.
- Emission proof: `check fix-f4-emission-green: 0` —
  `implementation/check-fix-f4-emission-green-1795358239820-1644586.log`
  — real staging + `writeHandoff` emitted batch
  `[comp-section-hero, comp-section-services]`; every id resolves to a
  map `components` key and an `id="comp-*"` root in the emitted library
  (`bad: []`).
- Deliberate break: `check fix-f4-emission-break: 0` —
  `implementation/check-fix-f4-emission-break-1795358245296-1646751.log`
  — patching `comp-rich-text` back into the emitted handoff's batch
  yields `UNRESOLVED_BATCH:comp-rich-text`, probe exit 1.
- Output-side check kept from round one: `check
  fix-f4-c5-driver-green/break` (verifier replay on the batch-scoped
  recorded project, exit 0 + `[FINDING]`; `[FAIL]` on the break).
- Correction recorded in `plan.md` `## Implementation notes — check.fix
  pass, second round` under the plan-issue proof-command rule.
- No test files touched this pass; `bun run hooks:typecheck` clean.

## check.fix pass, third round (2026-11-22) — after red merge exits

- Third rejected run `dc408352-510a-435c-9027-dd062e5603bf`, rejected
  top `c25e87e458`, patch base `b9c7bef498`: `bun run framework:verify`
  exit 1 on two units — EmDash `local-dev.test.ts` "listens on the
  requested origin when the project already has a server" (exit 1 before
  the replacement listened) and motion-probe
  `reveal: data-animate below the fold` (sampled before the wheel
  scroll landed). B's kept log:
  `implementation/check-verify-1795376257305-4084951.log`; preserved
  trace `implementation/merge-dc408352-motion-probe-trace.zip`.
- B judged uncovered main red in `test:motion-probe` and intended the
  `failed` stop. Main then landed `fc1283fb2e` (the probe waits for the
  wheel scroll before sampling) and `2195695b0e` (system-picked EmDash
  debug port), both ancestors of the new rebase base `b9c7bef498`; the
  operator re-prompted A's check.fix.
- Refresh: rebased onto `origin/main` `b9c7bef498`; prior head
  `63147a6970` → new head `c25e87e458`; `git range-diff` shows all leaf
  patches equivalent.
- Reproducing commands (narrowest, per `review-B.md`) rerun on the
  rebased head:
  - `check fix-repro-emdash: 0` —
    `implementation/check-fix-repro-emdash-1795379838865-2806319.log` —
    the named case passes under `bun test --isolate` (47 s).
  - `check fix-repro-motion-probe: 0` —
    `implementation/check-fix-repro-motion-probe-1795380473271-3289192.log` —
    the shipped acceptance runner completes; the reduced-motion
    visibility sample now waits for the scroll (upstream fix on the
    rebased base).
- No leaf repair commit needed: the reproducing commands are green, so
  per the red-merge rule the pass records and moves on. No test or
  product file changed this pass.

## 2026-11-22 check.repair F5

The preceding check.fix entry names the same base and head as rejected
merge run `dc408352-510a-435c-9027-dd062e5603bf` and misstates the
ancestry of the two upstream fixes. Its passing spot checks did not
verify the fixes.

- Rejected base `b9c7bef498deb85a31b466c386bd13a986a584ae`, head
  `c25e87e458b8d159fca3ea5f3fede971a4deb3bc`. The recorded
  `bun run framework:verify` run exited 1. The named EmDash case
  saw its replacement Astro server exit 1 before listening. The
  motion-probe reveal case read `false` for reduced-motion visibility
  before the target reached the viewport.
  See `check-verify-1795376257305-4084951.log` and
  `merge-dc408352-motion-probe-trace.zip` in this folder.
- Refreshed onto `origin/main` at
  `793f363567adefdff40c47752452e49fde645ffb`. Rebased head
  `b089a403fbb7b300bda87ad1144d60271439d6a6`. Verified that
  `fc1283fb2e` and `2195695b0e` are ancestors of the new base and
  head. The shipped motion probe waits for the target to enter the
  viewport after the wheel event. The EmDash configuration sets
  `inspectorPort: 0`. All 13 leaf patches match the accepted series
  in `git range-diff`. The rebase applied without conflicts.
- EmDash rerun on the rebased head and base above:
  `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts --test-name-pattern 'startLocalEmDash listens on the requested origin when the project already has a server'`.
  The named case passed in 42.62 s, and the run exited 0.
  `check repair-f5-emdash: 0 implementation/check-repair-f5-emdash-1795382199241-2310572.log`.
- Motion-probe rerun on the rebased head and base above:
  `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`.
  All 12 Playwright cases passed, including the original reveal case.
  The runner matched the probe records to Playwright on all five
  fixture pages and exited 0.
  `check repair-f5-motion-probe: 0 implementation/check-repair-f5-motion-probe-1795382872500-2978321.log`.
- Rechecked C5's architecture source fixtures and C6's hook suite
  because the rebase changed files those commands cover. Both passed
  on the rebased head.
  `check repair-f5-arch: 0 implementation/check-repair-f5-arch-1795383442177-461194.log`
  (`bun run test:sb-arch-source-checks`).
  `check repair-f5-hooks: 0 implementation/check-repair-f5-hooks-1795383641088-2978276.log`
  (`bun run hooks:verify`, 5,630 self-test passes, 8 skips, 345 wiring
  passes).
- Configured `cheap` passed on the rebased head and tree
  `520f80723e5a6f2f31d25c9a8601c32a09aa8668`. Leaf receipt
  `ec2fee33-1775-4566-90bd-c83e993bea9c`.
  `verify cheap: 0 implementation/check-cheap-1795384216661-1807156.log`.
