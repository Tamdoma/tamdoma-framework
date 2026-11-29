# Implementation report: transient-5xx-retry

Slot A, implement, 2026-11-28/29. Mode: subagents. Wave 1 ran U1 and U3 in parallel; wave 2 ran U2 (it imports U1's exported predicate). Kept logs are under this folder, and each `check <label>` line names its log.

## Refreshes

- Before wave 1: base `b111a972c6` → `1ff8da8f28`, head `f41b806254` → `4c7c590210`. No conflicts; no main commit touched an owned path.
- After wave 2 (implement end): base `1ff8da8f28` → `864f7b3b9e` (`origin/main`), head `2c4a0cd`-series → `890f8ed02d`. No conflicts; `git diff 1ff8da8f28 864f7b3b9e -- .claude/skills/dev-cf-pages-deploy/` is empty.

Base and committed head at handoff: base `864f7b3b9e`, head `890f8ed02d843b12013ca7692be7b804c1570f21`.

## Units and commits on the lane

| Unit | Worker commit | Lane commit | Files |
|---|---|---|---|
| U1 liveness retry (D1, D2) | `debeda4a0e` | `6d3f642173` | `liveness/index.ts`, `liveness.md` |
| U3 SKILL.md invariant bullet (D5) | `d24b881a3c` | `1a265e0bea` | `SKILL.md` (one bullet) |
| U2 url-smoke rounds (D1 import, D3, D4, D5) | `54b28988fb` | `890f8ed02d` | `url-smoke/index.ts`, `url-smoke.md` |

Test commits on the lane: `746300062a` (red-first criteria tests, planner), `f8bf8b2113` (one-expectation correction, below).

## Changed files and reasons

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — new export `isTransientStatus` (status 500-599, the contract U2 imports); in `checkLiveness`'s attempt loop a transient final response with attempts remaining cancels the body, sleeps `liveness_check_backoff_seconds` and continues; the last attempt falls through to the existing `LIVENESS_HTTP_ERROR` halt with `status_code`. Thrown requests, failover, redirect hops and every permanent halt byte-unchanged; one contract line added to the module header.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md` — prose states the 500-599 retry rule, the permanent-halt cases and `LIVENESS_CHECK_FAILED` for thrown-request budgets. Frontmatter untouched.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — rounds loop: transient 5xx answers and thrown requests join the next round's set with their last status/error; redirects, other non-200 and foreign canonicals are permanent and recorded at once; the stop is decided once per round (no further round when a permanent failure exists, the retry set is empty or `liveness_check_attempts` rounds ran), the backoff wait runs between rounds only; the halt list is permanent entries plus one last-status/error entry per unretried transient URL. Entry string formats, the emitted-URL collection, canonical rule, request funnel and types byte-unchanged. Comment block states the rounds rule.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke.md` — prose rounds rule including the early-stop sentence: a stop on a permanent failure lists 5xx replies that were not retried. Frontmatter untouched.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — `## Invariants` terminal-failure bullet now states the prior-state rollback (`domain_ready`, or `live` on a redeploy) and the `deploy_pending.json` reconciliation exception. Literals `` `deploying` ``/`` `domain_ready` `` retained; no other line changed.
- `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` — test-only, two commits: the red-first criteria cases (planner, `746300062a`) and the one-expectation correction (`f8bf8b2113`).

## Expectation correction (implement-issue exception: one wrong expectation in a planned test)

The U2 worker returned a mismatch, correct as written: the criterion-3 test's round-2 overrides `{ status: 200 }` served an empty body with no canonical, so no implementation could satisfy both the unchanged canonical rule and the test — while done-criterion 3 says the round-2 answers are "200 with a self-canonical". Corrected in `f8bf8b2113` with the `Test-Change:` trailer: the callable overrides return `undefined` past round 1, falling through to the real self-canonical dist bytes. The correction keeps the test red on pre-U2 code (without rounds the round-1 transient answers still halt immediately) and was verified green against the worker's implementation in its worktree before the lane commit (14/14 in `transient-5xx-retry-u2`).

## Proof results

Each row: command, commit it ran on, result. All commands ran through `akrogon run-check` except `akrogon verify` (self-logging).

| Proof | Commit | Result |
|---|---|---|
| `check liveness-criteria` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` | `890f8ed02d` | exit 0, 16/16 pass. `implementation/check-liveness-criteria-1795908269699-334382.log`. Criteria 1-2 green: retry-pass with `attempts: 3` and waits `[7000, 7000]`; exhaustion at exactly 3 attempts with `status_code` 500; 404 and non-HTML halt attempt 1 with zero waits. |
| `check smoke-criteria` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` | `890f8ed02d` | exit 0, 14/14 pass. `implementation/check-smoke-criteria-1795908269909-761406.log`. Criteria 3-4 green: round-2 retry pass with per-URL counts and one `[7000]` wait; exhaustion after exactly 3 rounds; 404/307/foreign-canonical no-retry; mixed-round early stop with 2 entries. |
| `check cf-pages-suite` — `bun run test:cf-pages-deploy` (kept-green verification, not a criterion) | `890f8ed02d` | exit 0, 248/248 pass across 12 files. `implementation/check-cf-pages-suite-1795908739996-771637.log`. Wall time ~8 minutes (log span; suite-internal 35 s of test time plus offline-fixture setup). Includes green `liveness 503 leaves pending` (redeploy-reconcile), the 307 smoke halt tests and the SKILL.md literal contract. |
| `akrogon verify` | `890f8ed02d` | green. `verify setup: 0`, `verify cheap: 0` — `implementation/check-setup-1795908747027-1240961.log`, `implementation/check-cheap-1795908769069-1240961.log` (25 `Done in` lanes, no errors). Printed: `verify leaf 890f8ed02d843b12013ca7692be7b804c1570f21: green`. |

Criterion 5 (the four texts) is proven by the reviewing seat reading `liveness.md`, `url-smoke.md`, the `checkUrlSmoke` comment and the SKILL.md bullet against What, per the brief; the literals half is mechanically pinned by the green `skill contract preserves deploy-mode implementation fields` inside `test:cf-pages-deploy` above.

Earlier wave evidence: `check pick1-changed-tests: 1` after U1's pick showed liveness green and exactly the 2 smoke reds U2 owned; `check pick2-skill-literals: 0`; `check wave2-changed-tests: 0` (30/30) after U2 landed. One run of `wave2-changed-tests` waited out the live `republish-refresh-ideas` land hold before running green — no failure, per the kept-output rule.

No slow run, no paid launch, no grant use anywhere in this leaf: every proof is a local fixture test.

## Worker returns

- U1 (`debeda4a0e`): report complete — targeted 16/16 green (`check u1-liveness: 0 implementation/check-u1-liveness-1795906044169-3169937.log`), biome clean of new errors, no limitations, no unverified criteria.
- U3 (`d24b881a3c`): report complete — literals test green (`check u3-skill-literals: 0 implementation/check-u3-skill-literals-1795906049648-3229136.log`), no limitations. Noted one env step (flock install) per the brief.
- U2 (`54b28988fb`): mismatch return naming the wrong planned expectation (corrected above), implementation complete per the brief — 13/14 green pre-correction with the one fail being the test defect, rounds mechanics exactly as specified in its failing run.

## Docs

Every doc the plan names is updated: `liveness.md`, `url-smoke.md`, the `checkUrlSmoke` comment, the SKILL.md bullet. Checked-stale sweep per plan: `kit/quickref.md` line 23 states terminal requirements that stay true; `admin-emdash-fleet/health.md` and `dev-cf-workers-deploy` use the workers-deploy liveness, untouched; `.claude/skills/AREA.md` and `docs/reference-index.md` carry no retry or halt-timing claims. No AREA.md edits needed.

## Known limitations

- Cost accepted per design: a 5xx that never clears halts after about attempts × backoff (defaults 60 × 30 s) in liveness and again in the smoke; network mode recovers on rerun (the reconcile behavior the SKILL.md bullet now documents).
- `urls_checked` counts distinct emitted URLs (unchanged semantics); the per-round request counts are not logged — no consumer reads them.

## Unverified criteria

None. Criteria 1-4 green in the runs above; criterion 5 is the review-read criterion with its mechanical half green.

## Lessons

No reusable lesson found. The mismatch correction was a leaf-local test defect, already covered by the standing one-expectation-correction exception.
