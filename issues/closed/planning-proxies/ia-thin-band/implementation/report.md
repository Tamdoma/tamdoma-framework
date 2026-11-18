# Report: ia-thin-band

Serial-solo run (plan D6: every wave holds one unit). Implemented by A, no workers.

## Changed files

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`af14688482`): `cityBand`'s thin early-return deleted — thin reads now compute the real shared count and take merge/keep/model like any pair; `Band` union and `pairOf`'s keep list drop `'thin'`. `isThin` unchanged, still feeds `selection.thin`, `suggestions_due` and `expectedTitles`. 2 insertions, 3 deletions.
- `.claude/hooks/tests/ia-spine.test.ts` (`8770708651`, committed at plan.synthesis before product code): `[ia-c3]` thin cases now assert shared-2 → model/`reason: shared`, thin-1 and thin-0 → keep, and `cities.shared` holds the real count; local `Band` type drops `'thin'`.

## Refreshes

- Opened: committed test commit `9f4abd13ba` → `git fetch` + rebase onto `origin/main 70633028a9` (was `bd7136c98c`), clean, no conflicts. New head `8770708651`.
- After product commit `af14688482`: fetch showed no new commits; no second rebase. Base `70633028a9`, head `af14688482`.

## Commands run and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name plan-red-thin-bands -- bun test --isolate --test-name-pattern "ia-c3" ./.claude/hooks/tests/ia-spine.test.ts` | `8770708651` (pre-product) | red — `decision: "keep", reason: "thin", band: "thin", shared: 0` vs expected `model`/`shared`/`shared: 2` (fail-first evidence, recorded at planning: `check-plan-red-thin-bands-1794951430496-4033595.log`) |
| `akrogon run-check --name thin-shared-audit -- bun /tmp/thin-compute.ts` | `bd7136c98c` (planning) | green — every recorded thin pair has shared 0 (`check-thin-shared-audit-1794951336807-4032302.log`) |
| `akrogon run-check --name ia-c3-bands -- bun test --isolate --test-name-pattern "ia-c3" ./.claude/hooks/tests/ia-spine.test.ts` | `af14688482` | green — 2 pass (`check-ia-c3-bands-1794951509976-4037111.log`) |
| `akrogon run-check --name ia-spine-replay -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `af14688482` | green — 126 pass, 0 fail, 14.80s (`check-ia-spine-replay-1794951533765-4037633.log`) |
| `akrogon verify` | `af14688482` | green — `verify leaf af14688482...: green` (configured `checks.cheap` receipt written) |

## Done-criteria

1. **Thin pair bands.** `[ia-c3]` at the `plan-pages.ts` boundary proves 2-shared → model with `shared: 2`, 1- and 0-shared thin → keep. Fail-first shown at planning (above); green on `af14688482`. 
2. **Model-pair record.** Model-choice criterion — no test for the choice. The record exists: `local-pages.md` requires every `model` pair + reason under Handoff Notes Decisions; `[ia-c1]` function-checks the recording's Decisions section and plan/keep agreement (green in the replay run). Reviewing seat reads: `fixtures/ia-spine/ia/buffalo/run/{ia.md,log.md}`. Unproven: a live model choice on a thin-2 pair (no recording holds one; no paid call granted).
3. **Replay.** Audit (kept log above): buffalo 9 thin pairs (all through `sanborn--flea-exterminator`), national 7, ecommerce 5 — every recorded thin pair has shared 0. **No recorded thin pair has 2 shared pages, so the replay passes unchanged** and the re-record operator blocker was not taken. `bun test ia-spine.test.ts` green on `af14688482` (this is the direct run D G2 requires before merge handoff).

## Standing-design record

Model-facing input changed that a recording replays: `plan-pages.ts` `pairs[].cities[].band`/`shared` and `pairs[].reason` for thin pairs (a recorded thin pair now prints `keep`/`0`/`keep` instead of `thin`/`0`/`thin` — same decision, different printed band and reason). Named here per the recorded-output rule; never re-recorded under this leaf.

## Grant count lines

No grants on the leaf (`readiness.yaml` `grants: []`, `produces: []`). No paid or covered operation ran.

## Docs

None affected: `local-pages.md` already defines the model-pair record, SKILL.md describes pairs as merge/keep/model, the fixture README already names `merge_bands` a re-record trigger. `settings.yaml`'s `thin_real_competitors_below` line stays true (a thin pair shares at most 2 pages, so it still cannot reach merge).

## check.fix repair (review-B F1) — 2026-11-17

F1: criterion 2 had no function check proving the required decision record exists with a nonblank reason — `[ia-c1]`/`handoffSection` asserted names only when a merged route exists, and no recording holds a model pair.

- Reproduction test `e3258711c6` (committed first): `[ia-thin-band-c2]` fabricates a thin-2 (model) pair deliverable via `handInputs`; complete Decisions passes, omission and names-only line expect `DECISION_MISSING`. Red on head `af14688482`: `check fix-red-decision-record: 1 …/check-fix-red-decision-record-1794952126778-4091764.log` (omitted record exited 0).
- Fix `482ff57ff5`: `decisionProblems` in `ia-plan.ts`, wired into `checkPagePlan` — every merge/model pair must have a Decisions bullet naming both services and a reason, else `DECISION_MISSING`. The choice itself is never compared. Record contract: SKILL.md Final Step + `local-pages.md`.
- Green proof on `482ff57ff`: `check fix-green-decision-record: 0 …/check-fix-green-decision-record-1794952147180-4092315.log`; `check ia-spine-replay: 0 …/check-ia-spine-replay-1794952170886-4092656.log` (127 pass 0 fail — recorded deliverables pass the new check); `akrogon verify` green on `482ff57ff58efccced0888dfaabfcc63accae84a`; `bun run hooks:typecheck` clean.
- `plan.md` corrected (Implementation notes + criterion 2 proof mapping). No recorded model choice, locked decision or paid action touched; no `Handed to A` items left.

## check.fix repair round 2 (re-check F1 open + F2) — 2026-11-17

B's re-check found the first repair inferred a reason from any surviving word (`ants + bees: keep` passed) and required everything on one physical line (a wrapped `Decision:`/`Reason:` record was refused).

- Test correction `5b67348c83` (committed first, `Test-Change` trailer): `[ia-thin-band-c2]` now asserts a wrapped `Decision:`/`Reason:` record passes, a single-line record passes, an empty `Reason:` field is refused, and `ants + bees: keep` is refused. Red on `482ff57ff`: `check fix-red-record-forms: 1 …/check-fix-red-record-forms-1794952568871-4148232.log`.
- Fix `b5866cba3`: `decisionProblems` merges indented continuation lines into their bullet and requires a word beyond service names, labels (`decision|reason|choice`) and decision words (`keep|merge|merged|model|band`). The check stays structural; the reviewing agent reads the reason's adequacy on the artifact.
- Green proof on `b5866cba3`: `check fix-green-record-forms: 0 …/check-fix-green-record-forms-1794952597974-4149249.log`; `check ia-spine-replay: 0 …/check-ia-spine-replay-1794952619923-4150217.log` (127 pass 0 fail); `akrogon verify` green on `b5866cba3ceedab2cb5ef239b957549a9504163d`; `hooks:typecheck` clean.
- `plan.md` notes updated. No recorded choice, locked decision, paid action or operator item touched.

## Known limitations

- The thin pair's `shared` count is now printed to the IA session where `0` was printed before — on every recorded thin pair the value is still 0, so no recorded decision changes; a thin-2 pair in a future run prints its real count and is a model choice by design.
- `Pair.reason` for a computed keep is `'keep'`; `'thin'` no longer appears anywhere in the selection.
