# Implementation report: homepage-photo-subjects-vary

Slot A, implement, 2026-11-19. Mode: `subagents`, delegated in two waves (W1: U1 + U3, W2: U2).

## Base and head

- Refresh at pass start: base `6e5e7585493288c9f97d6b5825984a6186b0a403` → `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`, head `fe6769788` → `c16ce46f6`. The rebase was clean, and upstream had IA-only changes.
- Refresh before the final proofs: `origin/main` was still `0b944b0f8`, so nothing moved.
- Committed head handed off: `b90c79b95a1255d87f141c9a6de846c7a7701027` on base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`.

## Commits

| Commit | What |
|---|---|
| `c16ce46f6` | Planned red-first tests (planning, rebased) |
| `c0629539e` | Expectation correction: every 1.0.0 variety fixture moves to 1.1.0 with a `not_converged` block. One `Test-Change` trailer per file cites brief criterion 1 and design Leaf architecture. No pair or other expectation changed. |
| `4cdee6468` (worker `4cdee6468`) | U1: schema json and records parser/writer for 1.1.0 |
| `5986802b7` (worker `e59bf65a6`) | U3: variety unit instruction, photo-gate guidance, SKILL.md row |
| `d7de22d1f` (worker `3ef54057a`) | U2: approved-photo fact, convergence routing, halt and printed line, verify doc |
| `b90c79b95` | Planned test type fix: the currency table's outcome type narrowed from `string` to `'complete' \| 'pending'`. Cited real output: `hooks:typecheck` TS2769 at `unit-outcomes.test.ts(674,66)`. No expectation changed. |

## Changed files and reasons

- `.claude/skills/_shared/libraries/variety-findings.schema.json`: the `homepage_photos` block is required, and the const is 1.1.0 (D1–D4).
- `.claude/skills/_shared/libraries/satellite-review-records.ts`:
  - version 1.1.0 and the `HomepagePhotos` union.
  - `parseHomepagePhotos` with every D3 refusal under a `homepage_photos...` path.
  - the writer emits the block in sorted key order.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`:
  - the exported `hasApprovedHomePhotos`, which compares file plus sha256 against `currentSnapshot` (D6).
  - the home slug comes from the sitemap row already read for `sitemapKinds`, with a `SITEMAP_INVALID` halt and no fallback (D7).
  - the convergence route before every design write, halting `PHOTO_REPAIR_REQUIRED` with `change=`/`context=` lines (D8, D9).
  - a `process.stdout.write` line per all-approved group (D10).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`:
  - new check 4, "Home-photo convergence", covering the approved fact, the halt text, the printed line, and the bound by path (`photo-generate.ts:51` `MAX_REQUESTS_PER_JOB = 2`, the plan-hash approval and photo-gate reply as the human gate, and a new plan hash restarting the count).
  - it also states that a run with both the halt and `same_design` pairs writes no design request.
  - the field list now names `homepage_photos`, the Halts entry is updated, and the version moves to 1.1.0 (D11).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`:
  - Step 4 "Make the network home-photo call".
  - the 1.1.0 example block and the block rules.
  - Purpose wording and version 1.1.0 (D12).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`: two guidance lines naming varied business scenes, one at the generation producer's `jobs[].subject` and one beside the placement tie-break. The rule 1.0.0 paragraph is unchanged (D13).
- `.claude/skills/test-audit-design-impeccable/SKILL.md`: the subroutine row names the home-photo call.
- Fixture files (commit `c0629539e`, D14):
  - `unit-outcomes.test.ts`
  - `satellite-review-spine.test.ts`
  - `run-fixtures.ts` `varietyFindingsFor`
  - `verify-rendered-review.test.ts`
  - `all-kind-review.test.ts`
  - `rendered-pairs-test.ts`
  - the three `homepage-chain/review/*/variety-findings.json`

  `run-fixture-network.ts` has no 1.0.0 variety literal. It only rewrites hashes in the chain legs it reads, so it needs no edit. `second-design-verdict.test.ts` reads the negative leg and needs no edit.

## Criterion proofs (all on `d7de22d1f`, with C1 rerun after `b90c79b95`'s annotation change)

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1 | `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts` | 0. 68 pass, 0 fail. | `check-c1-final-1795064920224-265966.log`. After the type fix: `check-c1-after-type-1795065010108-328185.log` (0) |
| C2 verify | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo convergence'` | 0. The 6 `photo convergence` cases PASS. | `check-c2-verify-final-1795064921421-266182.log` |
| C2 legs | `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` | 0. 15 pass. | `check-c2-chain-final-1795064921826-266584.log` |
| Consumers | `bun test` over `verify-rendered-review.test.ts`, `all-kind-review.test.ts`, `second-design-verdict.test.ts` and `satellite-review-spine.test.ts` | 0 | `check-consumers-final-1795064924324-266758.log` |
| C3 | Model-choice reading (plan D15). Function checks are C1's parser cases. | Read by the reviewing seat | — |
| C4 | Doc reading: the variety Step 4, the D9 halt text in verify, and the two photo-gate lines. Guard: `test:photo-relevance-rule`. | 0 | `check-lane-u3-rule-1795064730796-127599.log` |

Red-first evidence and the K1–K7 violation reds are recorded in `plan.md` beside each criterion.

Worker targeted runs:
- U1: `check-u1-{c1,chain,consumers,typecheck}-*.log`, all 0.
- U3: `check-u3-{photo-rule,skills-scan}-*.log`, all 0.
- U2: `check-u2-{convergence,verify-suite,photo-suite,unit,typecheck}-*.log`, all 0. U2 also ran `validate-handoff-schema.test.ts` (298 pass).
- Lane picks: `check-lane-u1-c1-1795064730295-126395.log` (0).

## Checks

- `akrogon verify` on `d7de22d1f`: **red**, 38 s. `hooks:typecheck` exited 2 with TS2769 in the planned currency test (`check-hooks-typecheck-1795064986503-315824.log`). The cause is in the leaf diff: the planned test's `expected: string` annotation. Fixed in `b90c79b95` (`check-hooks-typecheck-fix-1795065009658-326055.log`, 0).
- `akrogon verify` on `b90c79b95`: **green**, 26 s. `verify cheap: 0 check-cheap-1795065039567-329384.log`.

## Removals

None.

## Paid sessions

None. No command reaches a paid model or generation call.

## Known limitations

- An empty-string home `slug` in a sitemap row does not halt in verify. Only a missing home row or a missing slug halts. With an empty slug, the photo path would resolve to `06-images/pages//<file>`. Raised by the U2 worker. It is not covered by any criterion.
- The quality of the convergence call, and the claim that varied business scenes pass rule 1.0.0, stay unproven until the first real multi-site network run (D15, C's standing dissent).
- A new generation plan hash resets the per-job request count. This is existing behavior, now stated in `rendered-review-verify.md` (D11).
- The variety doc's JSON example shows `"call": "converged"`. The rules list states both values.

## Unverified criteria

- C3 is a model-choice reading, with no test by design.
- C4 is doc text read by the reviewing seat.
