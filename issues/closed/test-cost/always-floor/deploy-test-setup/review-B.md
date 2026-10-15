# Review B — check.review — 2026-10-14

Verdict: **ready**. No Fixes, Nits or operator actions.

Base: `1394befa26da21553cddc7afcb442d2e1e407324`.
Reviewed head: `cd7d4116e0314417935b576edfc484401bacc616`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/deploy-test-setup`.

Initial blind review of the complete current leaf diff: two commits, one file, 36 additions / 4 deletions in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Read plan, brief, design, implementation report and the relevant skill/index/testing documentation before judging the code. `debate: no`, with no B position/rebuttal artifacts. No peer review read. No code edits, commits or push.

## Criteria and implementation

- **C1 — Coverage retained.** Every existing comparison and expectation stays. The 29 fixture cases still load their own declared additions through `readJoinOffersFile`, call real `compareSites`, and assert their own verdict and not-built routes. Compared retained log test-name sets: all 360 base names remain in the 361-test head lane, with only the new reuse assertion added. Every head name also passes in the final current-head verify log. URL/dist equivalence, request failures, route/context isolation and join-prep tests remain separate real integration checks.
- **C2 — Identical immutable capture inputs reused.** Independently enumerated the actual compare fixtures and recomputed keys from route mode/routes bytes plus sorted relative dist paths and bytes: 58 sites, 43 keys. The two repeated groups contain 14 and 3 sites. No symlinks occur in this fixture tree. No candidate has `routes.json`, so routing candidates through the common helper preserves their previous dist capture mode. All differing inputs retain separate captures. The cache stores the actual capture promise before another caller can reuse it. Every gate case sets the same pass-through fetch wrapper and remains sequential. `compareSites` at `unchanged-output.ts:822–939` reads capture inputs and constructs its own sets/arrays/results without mutating them, so reuse does not couple verdicts. Fresh-context capture and shared-browser ownership remain in the unchanged product API.
- **C3 — Configured gate passes.** The current `akrogon config` has one required `checks.verify`, running full `framework:verify`; it replaces the plan's historical changed/cheap gate names. The final recorded verify covers cheap, selftest and the complete core including the deployment lane. Earlier unrelated reds were superseded by this green run after refresh, so their obsolete-revision comparison records are not passed on this move.

Plan D3 explicitly leaves join-prep's product-owned build/capture calls unchanged. That limitation remains visible in the report; this diff changes only immutable gate fixture capture reuse and preserves the real join-prep behavior.

## Verification evidence

All logs below live under this leaf's `implementation/`.

| Evidence | Revision | Result |
|---|---|---|
| Base deployment lane, `check-cfwd-base-1791978933852-2925132.log` | `287d22b1d` | 360 pass, 0 fail, 222.46 s |
| Planned red, `check-gate-red-1791979330562-4144813.log` | reproduction before reuse | 31 pass, 1 fail, 248 filtered; the new assertion reports counts 14 and 3 |
| Head deployment lane, `check-cfwd-head-1791980889546-2516298.log` | `c71e694c0`, before rebases | 361 pass, 0 fail, 190.04 s |
| Required verify, `check-verify-1791989162078-2055504.log` | final `cd7d4116e` | exit 0; cheap 25.22 s, selftest 3763 pass, deployment 361 pass / 0 fail in 245.00 s, final core lane 483.86 s |

The report records base/head load averages 6.1→16.1 and 11.1→5.4 and gate-loop durations 140.4→107.8 s. These are observations under differing host load, not a controlled 32.5 s performance guarantee. The final lane was slower under concurrent verify load, but the directly checked 58→43 capture reduction is independent of that noise and meets the reuse outcome.

The final proof ran after the latest repair/rebase commit (14:32:26 UTC). Independently confirmed the registered `issues/timings.jsonl` terminal record: run `aa8c0ba9-34e0-471e-937d-35612a88440b`, name `verify`, phase `implement`, exit 0, duration 690497 ms, ending 14:46:02 UTC, matching the retained log. This proves a complete admitted run rather than inferring success from a quiet log. Its recorded configured command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The new counter assertion is meaningful with the gate loop included, as both the red proof and full final lane do. The plan explicitly disclaims a filtered run of the counter alone as evidence. No planned assertion, case or runner configuration was skipped or disabled by the leaf. Existing evidence is current and sufficient, so B ran no additional checks or merge_checks. `git diff --check` passes and the worktree is clean.

## Test-Change trailers

`7b2f078b437d7ce3c7c223fa03f324bc91610a4f`:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts adds the case "gate wiring: fixture sites with identical inputs are captured once" and routes candidate capture through captureFixtureSite; no existing expectation changed
```

Accepted: this adds the criterion-2 reproduction/counter instrumentation. No old expectation changes; the new test is demonstrated red before reuse.

`cd7d4116e0314417935b576edfc484401bacc616`:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan.md D1: captureFixtureSite holds one capture promise per site content key; no assertion or expectation changed
```

Accepted against plan D1/D2 and the actual immutable fixture inventory. This changes setup while retaining every old verdict, including the independent URL/dist and failure/isolation cases. The path matches akrogon's `src/test-files.ts` rule.

## Documentation and disposition

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/guides/testing.md`, the deployment skill's join contract and the capture/compare contract in `unchanged-output.ts`. No documented behavior changed. No AREA.md or lesson removal appears in the diff, and no reusable Nit remains to record.

Requested destination: merge with B's ready verdict. The command's actual result is recorded below.

Phase result: `akrogon phase deploy-test-setup merge --slot B --verdict ready` exited 0 and printed `recorded`. B’s ready verdict is saved. The leaf remains in `check.review` awaiting the other initial review, so merge has not been reached.

## Merge pass — 2026-10-14

Attempt: `7724255c-e442-4b1d-b43a-f9c024068e8e`. Applied top and tested HEAD: `cd7d4116e0314417935b576edfc484401bacc616`. Batch base and refreshed AKROGON_BASE: `1394befa26da21553cddc7afcb442d2e1e407324`. No carried members. No fetch, rebase, code edits or commits.

Read current config, brief, plan, implementation report, both reviews, reference index, skills area and testing guidance. Required filtered set contains only merge_checks.verify because merge_covers includes checks.verify. Ran exactly:

```sh
AKROGON_BASE=1394befa26da21553cddc7afcb442d2e1e407324 akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Exit 0. Run `60f1576d-65ed-4aa8-9e64-41ccacafdd20`, started 14:54:33.626 UTC and finished 15:05:17.059 UTC, 643433 ms. Log: `implementation/check-verify-1791990317058-217123.log`. Fast stage 165.3 s, core 478.0 s, both exit 0. Deployment lane: 361 pass, 0 fail, 207.37 s, including the capture-reuse counter and all original cases. Other verify work ran concurrently on this host, so this timing is not a controlled comparison. Worktree clean and git diff --check passes.

No configured advisory failures. Nit: the successful lint lane reports repository warnings and infos without changing files. No leaf defect or operator blocker.

The batch lands this leaf only. Its issue and epic retain other open leaves, so no completion owner closes with this batch and no broadcast is due unless the merge command prints a completion line.

`akrogon phase deploy-test-setup merged --slot B --check --attempt 7724255c-e442-4b1d-b43a-f9c024068e8e` exited 0 and printed `ok`, accepting the tested top and Test-Change trailers.
