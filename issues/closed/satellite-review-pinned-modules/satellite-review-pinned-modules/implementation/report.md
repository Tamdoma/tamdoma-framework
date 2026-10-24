# Implementation report: satellite-review-pinned-modules

Base: `bce7309df` (origin/main at refresh; branch was already up to date, no rebase moves). Head: `f8c2c5d5c`. Mode: subagents, one wave of 3 workers (u1, u2, u3), all returned clean, commits cherry-picked serially.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — planned criterion cases (commit `38efd054d`, red on base): prep pinned-table handoff (c1), pre-pin request re-dispatch (c4A), gate `REVIEW_MODULE_NOT_PINNED` halt + in-table merge guard (c2), resume `pinned_modules` assertion (c4B).
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — doc-enumerates-no-ids pin (c3) and `mergeReviewFindings` `pinned` argument updates (commit `38efd054d`).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — D1–D3: `pinnedBySite` resolution via `resolveRendererVersion` + `loadVariantModuleTable` on all paths, `unitFor` emits `pinned_modules` (four proposal slots), `CAPTURE_CONTRACT_VERSION` "3"→"4" (worker commit `cdce9a1e8`, cherry-picked `64a9392c8`).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — D2/D4–D6: `mergeReviewFindings` gains `pinned` param and halts `REVIEW_MODULE_NOT_PINNED` before `ASSIGNMENT_CONFLICT`; `verifyRenderedReview` resolves the map for `result === 'fail'` reviews only (worker commit `7d727e0b0`, cherry-picked `7d998dae4`).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — D7: Step 3 enumerations replaced by `pinned_modules` direction; findings table directs `slots` at `pinned_modules`; gate/`renderer_upgrade` route named once (worker commit `30159b15a`, cherry-picked `f8c2c5d5c`).
- `.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts` — D8: deleted, now-false expectation (same commit).

## Commands run and results

| Command | Head | Result | Log |
|---|---|---|---|
| `run-fixtures.ts --only 'pinned'` (base, at plan) | `38efd054d` | red: `pinned_modules mismatch: undefined`, `pre-pin request was reused: units=0`, `verifyRenderedReview did not halt` | `implementation/check-pinned-cases-red-1792740908458-1446866.log` |
| `bun test verify-rendered-review.test.ts` (base, at plan) | `38efd054d` | red: `doc must not enumerate module id brand-left` | `implementation/check-doc-enumeration-red-1792740896699-1444384.log` |
| `run-fixtures.ts --only 'prep'` | `64a9392c8` | 0, all 17 prep cases pass | `check-post-u1-prep-...2194282.log` |
| `run-fixtures.ts --only 'pinned'` | `7d998dae4` | 0, all 4 pinned cases pass | `check-post-u2-pinned-...2216162.log` |
| `bun test verify-rendered-review.test.ts` | `f8c2c5d5c` | 0, 16/16 | `check-post-u3-doc-...2219415.log` |
| `run-fixtures.ts --only 'pinned'` (criterion 1/2/4A proof) | `f8c2c5d5c` | 0, 4/4 pinned cases | `check-criterion-pinned-...2221269.log` |
| `run-fixtures.ts --only 'resumes on a matching fingerprint'` (criterion 4B) | `f8c2c5d5c` | 0 | `check-criterion-resume-...2221582.log` |
| `bun test verify-rendered-review.test.ts` (criterion 3) | `f8c2c5d5c` | 0, 16/16 | `check-criterion-doc-...2224848.log` |
| `bun run test:audit-satellite-network` (checks-adjacent full skill suite) | `f8c2c5d5c` | 0, run-fixtures green + 53/53 bun tests | `check-skill-suite-...2225072.log` |
| `akrogon verify` (checks.cheap on fresh checkout) | `f8c2c5d5c` | green: `verify cheap: 0`, `verify leaf f8c2c5d5c: green` | `check-cheap-...2267035.log` |
| `bun test ./.claude/skills/dev-render-satellite/test/` | `38efd054d` (pre-U3) | red: 1 fail `regression F3: an old-pin assignment repair remains parseable by its renderer` (1080 pass) | `check-render-satellite-pre-u3-...1998484.log` |
| same command, retry | `f8c2c5d5c` | red: same single F3 fail (1064 pass) | `check-render-satellite-retry-...2278636.log` |

Wall time for minutes-size commands: `--only 'prep'` ~45 s, `--only 'pinned'` ~30 s, `test:audit-satellite-network` ~90 s, dev-render-satellite dir ~156–176 s, `akrogon verify` ~4 min.

## Pre-existing red (inconsistent, not leaf-caused)

`dev-render-satellite/test/profile-repair.test.ts` 'regression F3' fails in the full-directory `bun test` run on both the pre-U3 head (`38efd054d`) and the final head (`f8c2c5d5c`) — identical failure, single test, 1000+ other tests pass. Cause per worker investigation: `photo-gate`'s `activateRunRoot` caches the repo root to a deleted fixture dir and `setRepoRootOverride` does not clear the cache; a test-ordering/isolation bug on the base. The leaf diff touches no file in its path (diff = two review scripts, one doc, one deleted doc-test). The command is not a `checks` command, so `verify --known-red` — which reruns `checks` at merge-base — has no evidence to add; recorded here with both logs per the retry rule.

## Criterion → proof

1. Prep hands each site its own pinned table: `check-criterion-pinned` green — units on 1.8.7 and 1.0.0 each carry their own `loadVariantModuleTable` slots; handoff `work.items` carry it verbatim.
2. Gate halts off-table proposals, in-table passes: `check-criterion-pinned` green — `REVIEW_MODULE_NOT_PINNED` names site/slot/module/1.8.7/`renderer_upgrade`, no `repairs.json`; `hero-split` merges into one repair entry.
3. Doc enumerates no ids, no newest-version requirement: `check-criterion-doc` green — doc matches no id from any frozen table, names `pinned_modules`; `review-doc-modules.test.ts` deleted.
4. Pre-pin completed requests never resume; unchanged new requests resume: `check-criterion-pinned` green (old '3'-contract fixture re-dispatches all units, `units=2`), `check-criterion-resume` green (stored manifest reused byte-identical, r2 item carries `pinned_modules`).

## Known limitations

- The gate names `renderer_upgrade` as the route but does not open that intent; upgrade planning stays with `satellite-upgrade-recovery`/`satellite-upgrade-seed-release` (design exclusions).
- `CAPTURE_CONTRACT_VERSION` "4" forces one recapture per network on the first post-merge prep run — intended (criterion 4A).
- The F3 directory-run red above is unverified-by-us beyond the retry; it is outside this leaf's surface and criteria.

No unverified done-criteria.
