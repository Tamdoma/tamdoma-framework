# Review A: handoff-contract-slim

Base: `a0a87fb8f3b5ea84efe91636503cd30ae62b98de` — reviewed head: `2231240f24d16a1a26d6a8c1531a951287382b4a` (83 files, +1459/−1895). No `AREA.md` in the diff; no area-file check needed.

## Verification evidence

- `bun run hooks:parity` → 34 passed, 0 failed.
- `bun run contracts:verify` → ok (pre-existing malformed `outputs_written` warnings in test-audit-backlink-portfolio only).
- `bun run hooks:selftest` → exit 0, 87 result blocks, none failing.
- `getCanonicalSubroutines`, `loadSubroutineHandoffOutputMode`, `handoff_output_mode`, `hasCatalogFreeLogSkillPosture`, `validateSubroutineOutputModes` → zero live references.
- `resolveRouteEntries`/`resolveHandoffRouteEntries` wired through context-embed, integration-write-non-canonical, library-injection, manifest-enforcement, parallel-execution, shared-promotion, validate-parallel-execution, validate-handoff-schema.
- `ParsedPhase.route` parsed in `normalizePhase`; `subroutines` dropped; `blueprint.schema.yaml` swapped `subroutines` → `route`.
- `pretool-skill` mkdirs `deliverable_dir` + `dirname(log_path)` before `runEnforcement` (test at test-handoff-schema-subroutine-contracts.ts:1802).
- `exitBlock(formatResult(result))` in pretool-skill, pretool-agent, pretool-bash-astro-init.
- New `validate-handoff.ts` preflight script; envelope rejection errors present and tested.
- `run_path`/`deliverable_path` authority dropped from declared-output-window; `warnUnknownSubroutine` deleted; `handoff-resolver` drops `--subroutines`/`libraries` writes; `posttool-skill`/`deliverable-verification`/`posttool-core` rewired (posttool-core now resolves ownership via `resolveEffectiveOwnership` — a real improvement over the deleted `outputs.ownership` read).

## Fix findings

- **F1 — `resolve` connector command is permanently unreachable.** `COMMAND_OWNERS['resolve'] = ['connectors/resolve']` (integration-write-non-canonical.ts:24), but `connectors/resolve` appears in **no** route in `dev-lens-connector`'s `routes:` map (`default` = doctor/provision/publish; `site-review` = register-site-host/open-site-round). The recorded limitation says these commands lose authorization "until a blueprint phase names their route" — for `resolve` no route exists to name, so the command can never be authorized again. `pull` and `verify-closures` are likewise route-less (ungated today, but unreachable for any future gate). Defect: the rewiring created a permanently dead command, exceeding the plan's recorded limitation. Repair: add routes covering `connectors/resolve`, `connectors/pull`, `connectors/verify-closures` (e.g. `resolve`, `pull`, `verify-closures` route names) so blueprint phases can name them, and correct the limitation wording. Criterion 8 (every reader rewired correctly) — the rewiring is correct but the route map it depends on is incomplete.
- **F2 — `pretool-web-surface.ts` still calls bare `exitBlock()` after `runEnforcement`.** Live hook (settings.json:135), calls `runEnforcement` then `exitBlock()` with no message — block reasons never reach the tool result on that surface. Plan D8 says "every `runEnforcement` call site that currently calls bare `exitBlock()`"; this one was missed. Repair: `exitBlock(formatResult(result))` (formatResult already imported there for warnings). Criterion 6 / plan D8.

## Nits

- **N1 — `outputs.ownership` silently ignored.** The enum validation was deleted and `resolveEffectiveOwnership` no longer reads the field, so a handoff carrying `ownership: 'shared'` passes validation and silently does not promote. Consistent with "handoff carries work only", but unlike the other removed fields it is not rejected — a drift trap. Either reject it like `deliverable_path` or record the silent-ignore in the doc.
- **N2 — `cross-entry-ownership-conflict` demoted from validation error to promotion-time warning.** Previously `validateSubroutineContracts` errored on conflicting subroutine ownership; now shared-promotion emits a warning and skips the write. Defensible (ownership is skill-authored, not handoff-authored), but the behavior change is unrecorded in the report.
- **N3 — `path-security.ts:105-108` stale message.** `isDeliverableKey` still matches `outputs.deliverable_path` and the error text still names it; the field is rejected upstream, so the branch is dead and the message misleads.
- **N4 — Report inaccuracy.** "local-business-website.md blueprint converted" — no diff on that file; it still carries `subroutines:` (correctly, per the recorded open limitation). Cosmetic report gap only.
- **N5 — Phantom merge history.** `f4e14bbad`/`e26b8981c`/`51a7f1e7a` merge `feature/arch-create-wireframe` mid-branch (the recorded test incident); net diff is clean, but the branch history is noisy for the merge step. Informational.

## Verdict

**fix** — F1 leaves a live integration command permanently dead (the recorded limitation understates it: no route exists to name), and F2 leaves a live enforcement surface emitting silent blocks. Both are small repairs on an otherwise faithful implementation of the plan.

## Re-check after check.fix (head c4760564b)

Repair diff reviewed against prior head `2231240f2` (13 files, +65/−26).

- **F1 resolved**: `dev-lens-connector` routes map gained `pull`, `resolve`, `verify-closures` routes; `connectors/resolve` is now nameable by a blueprint phase, matching the recorded limitation. Test comment in test-integration-write-non-canonical.ts is now accurate.
- **F2 resolved**: `pretool-web-surface.ts` calls `exitBlock(formatResult(result))`.
- **N1 resolved**: `outputs.ownership` now rejected with `handoff-ownership-removed`; ownership tests updated to pin rejection.
- **N3 resolved**: `path-security.ts` message and `isDeliverableKey` updated; golden test updated.
- Additional repair changes, all sound: mkdir escape guard in pretool-skill (skips creation when resolved path leaves repo root); `extension.schema.yaml` phase `subroutines` → `route` (consistent with blueprint schema; extension `phases[].subroutines:` is dead syntax until blueprint-phase-split, same as blueprints — `contributions[].subroutines` is a distinct still-valid field); `phase-route-unknown` message typo fix; restored well-formed `outputs_written` in two backlink-portfolio subroutines (removed from KNOWN_MANIFEST_DEFECTS); two new AUTHORIZED_SKIPS entries for runtime-placeholder outputs_written (legitimate — placeholders cannot substitute at dispatch).
- Checks rerun on repaired head: `bun run hooks:parity` → 34/0; `bun run contracts:verify` → ok; `bun run hooks:selftest` → exit 0 (87 result blocks, none failing).
- No new defects introduced by the repair.

**Re-check verdict: ready**

## Merge evidence

- Rebased onto `origin/main` `9cee45f86` (one same-line `learnings/LESSONS.md` conflict — kept both true entries). Rebased head `89113b053`.
- `AKROGON_BASE=9cee45f86ee9baf68527e7f9bdcae42d9794fb8f`.
- `bun run hooks:parity` → 34 passed, 0 failed. `bun run contracts:verify` → ok. `bun run hooks:selftest` → exit 0 (87 result blocks, none failing).
