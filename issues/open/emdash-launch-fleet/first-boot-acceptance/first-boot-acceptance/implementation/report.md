# Implementation report: first-boot-acceptance

## Base and head

- Base (AKROGON_BASE after final refresh): `b7b3010176` (origin/main after the gate-token-proof leaf landed mid-implement)
- Committed head: `92041d27c5`
- Refreshes: initial rebase `a1eaa34974` → `141061cc2e` (clean, no overlapping files); mid-implement rebase `141061cc2e` → `b7b3010176` after gate-token-proof landed (clean, no overlapping files). Prior head before second refresh: `3b2e080f81`-series; new head `92041d27c5`-series.

## Changed files and reasons

| commit | file | why |
|---|---|---|
| `ca414a2051` | `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` | planning-era red tests for criterion 1 (committed during plan.synthesis) |
| `7ebc957fe2` | `.claude/skills/dev-build-emdash/test/first-boot.test.ts` | planning-era red tests for criteria 2–3 plus stub/fixture generalization |
| `2742456b2e` | `.claude/skills/dev-build-emdash/scripts/content-update.ts` | import `decodeHtml` from `shared/html-entities`, compare `present`/`absent` against one decoded pass (worker u1, cherry-picked) |
| `0c5d59e94e` | `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` | undo registry, registration before each publish, newest-first unwind on failure, `err.undo` reporting, discharge on happy-path reverts (worker u2, cherry-picked) |
| `92041d27c5` | `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` | `readSeed` extraction shared by checks 1/5, `seedTextFieldFor`/`seedCollectionRow`/`urlForPattern`, schema-driven checkFive (worker u3, cherry-picked) |

No other files changed. No test file was written or edited during implement — all tests are the locked planning-era tests.

## Worker returns (folded in)

- **u1** (`fb-u1`): one commit `3d04d876dd`, 4 insertions / 2 deletions. Green log `check-u1-green-1795892262814-845195.log` (6/6). Limitation noted: test 4 flaked twice early in a cold cache then passed 5/5 — judged internal timing, not caused by the diff (diff is a no-op for ASCII-only HTML).
- **u2** (`fb-u2`): one commit `d52c2e634c`. Green log `check-u2-green-1795892515824-882564.log` (7/7 acceptance); full file `check-u2-green-1795892644455-884561.log` failing only the sibling's four check-5 tests as expected. Whitespace-ignoring diff is additions-only (+84) — the big raw diff is the try-wrapper indent.
- **u3** (`fb-u3`): one commit `12f595459d`. Green log `check-u3-green-1795892146800-821521.log` (4/4 check 5); full file `check-u3-green-1795892276229-823186.log` failing only sibling acceptance tests as expected.

All three workers noted `bun install` was needed in fresh worker worktrees (js-yaml); lockfile unchanged, no diff effect. Worktrees removed after cherry-pick; cherry-picks ran clean with the targeted tests green after each pick (`check-pick-u1-…`, `check-pick-u2-…`, `check-pick-u3-…`).

## Done-criteria proof

1. **Criterion 1 (entity decode)**: `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` on committed head `92041d27c5` → 6 pass / 0 fail. Log: `check-final-proof-served-page-1795893196047-1089500.log`. Red-on-main evidence from planning: `check-final-red-served-page-1795890719227-3996905.log` (3/3 new fail).
2. **Criterion 2 (undo chain)**: the five acceptance-undo tests inside `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` on committed head `92041d27c5` → 46 pass / 0 fail including all five. Log: `check-final-proof-firstboot-1795893324692-1091594.log`. Red-on-main evidence: `check-final-red-consumer-1795890689947-3958916.log`.
3. **Criterion 3 (schema-driven check 5)**: same command, same log — the four `check 5` tests pass, covering the custom `ofis` collection happy path, missing-text-field redo, missing-urlPattern redo, redacted non-201 body.

Wall time for the minute-sized commands: full first-boot file ≈ 2 minutes (dominated by the hidden-setting retry path in one acceptance test; expected). `akrogon verify` ≈ 8 minutes total.

## Checks

`akrogon verify` on committed head `92041d27c5`: **green** — setup 0 (`check-setup-1795893329631-1143755.log`), cheap 0 (`check-cheap-1795893350509-1143755.log`), receipt "verify leaf 92041d27c5…: green". No merge_checks run (land-run owned).

## Docs judgment (plan slice 4 / U4)

Planned U4 named `scripts/check-emdash-cleanup-retained.sh` and `docs/manual/emdash.md` lines — **neither exists in this checkout**; the planning references came from grounding indexes of sibling leaves and do not apply to this leaf. The actual doc surfaces were inspected instead: `dev-build-emdash/SKILL.md`, `subroutines/launch/first-boot.md`, `subroutines/launch/acceptance.md`, `.claude/extensions/emdash-cms/extension.md`. None describes the old hard-coded fixture, the `/pages/` literals, or pre-undo failure behavior, so **no doc is made stale by this diff and no doc edit was needed**. Acceptance.md's "with revert" description remains accurate — undos extend the same revert semantics to failure exits.

## Implementation notes

- No `## Implementation notes` additions were needed in plan.md: every implementation-only constraint (fresh-rev re-read inside undos, registration before publish, unconditional media-upload registration) was already recorded in the plan's spike-validated shape.
- No model-choice criteria exist in this leaf; all criteria are mechanical.
- The invented retained-script item is recorded here as a plan defect for review visibility; it changed no product or test content.

## Known limitations

- The menu/setting ordering test takes ~10s even when green because the hidden-setting retry path executes — pre-existing behavior, not introduced here.
- Worker u1's early flake of served-page-proof test 4 on cold cache: passed 5/5 since, including both final proof runs; judged harness timing, not leaf-caused.

## Unverified criteria

None.
