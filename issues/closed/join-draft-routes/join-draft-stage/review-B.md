# Slot B review — 2026-10-02

Base: `7be93fcc01e10d10577fb37c3fcd437803f92866`
Reviewed head: `6b960d812667a3271bde585ec53685227755f61a`
Verdict: **fix**

Read plan, locked design, implementation report, ponytail guidance, changed skill input/Join Mode docs, unchanged bring-up/quickref docs, reference index, schemas, offer producer and public bring-up/hub-check paths. Debate is off, so no B position/rebuttal artifacts exist. No AREA.md changes. No peer review read. Worktree was clean.

## F1 — Validate draft eligibility in the public bring-up entry point

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2577-2594` and `:1727-1733`.

Actual source: an operator/agent invokes `scripts/run-bring-up.ts` with a schema-valid bring_up handoff carrying `offer_slug` and `join_stage: draft`. The schema accepts this independently of the project's runtime and recorded hub state. This is the public handoff interface introduced by the leaf, not an arbitrary internal input.

Trace and consequence today:

- With a recorded static hub, `runBringUp` calls `joinContextFor` before the new runtime guard. That calls `runHubCheck`, which reads GitHub, Cloudflare and custom-domain liveness routes. A failing liveness check produces `HUB_CHECK_FAILED` before the required `INVALID_HANDOFF`. A healthy hub still performs the forbidden route fetches before rejecting the handoff.
- With an emdash project lacking `go_live.completed_at`, `joinContextFor` returns null, mode selects create, and `runBringUp` calls `runEmdashBringUp`. The new guard is never reached. A dry-run completes successfully despite the join-only draft flag. The same production branch proceeds into normal create bring-up rather than rejecting the invalid handoff.

Contract hit: plan opening paragraph requires draft stage to be valid only on an emdash join and every other use to halt `INVALID_HANDOFF` before any deployment poll or route fetch. Criterion 4b requires rejection before any fetch. The design likewise makes the input join-only. D2's internal guard placement misses the public path.

Verification: two temporary tests reused the existing fixture producer, parsed handoffs and real `runBringUp`/hub-check code, with existing API/route stand-ins. `bun test <temporary-copy>.test.ts -t review-public-entry` exited 1, 0 pass / 2 fail. Full output is in `review-B-public-entry.log`.

1. Static config, draft handoff, liveness `/` returning 404: observed `HUB_CHECK_FAILED`, with requests to GitHub repo, Cloudflare scripts/domains, `https://www.example.test/` and `https://example.test/`; expected `INVALID_HANDOFF` and no requests.
2. Emdash config, removed `go_live.completed_at`, draft handoff with `dry_run: true`: observed successful return, no exception; expected `INVALID_HANDOFF`.

Required repair: reject draft stage unless the config has an eligible recorded emdash join before hub checking, and prevent draft stage from entering create mode. Keep public-entry regression tests for both scenarios. Existing C4b exercises `runJoinBringUp` directly and cannot catch this failure. These probes concern the new flag and guard placement in this diff, so no unrelated-red base rerun applies.

## Verification and remaining scope

`bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'join draft stage'`: 8 pass, 0 fail, 239 filtered, 42 assertions. Output: `review-B-draft-tests.log`. This targeted rerun checks the specific validation concern against existing coverage.

The report records full-file 247 pass, parity/contracts passing, and selftest 2059 pass. Those checks were not repeated because there is no code change or missing evidence for them. Fail-first evidence is recorded in the report. Route expectations, optional-route handling, retry behavior, error detail and evidence/schema additions otherwise match the design. The smaller draftRoutes parameter deviation preserves prep and go-live code. Changed documentation describes the intended new contract correctly, with enforcement blocked by F1. No other documented behavior changed.

No Nits or operator actions. No code changed. Temporary probe scripts and fixtures were removed after saving the verification logs.

## check.repair — 2026-10-03 (2026-10-02T22:00 UTC)

Repaired A/F1 and B/F1 as one overlapping eligibility defect. No operator actions or items handed to A. A/N1 remains deferred as reviewed.

Commits:

- `7121ac469`: four fail-first public `runBringUp` regression tests: recorded static hub with failed liveness, unrecorded emdash hub, unrecorded static hub, and missing project config. All expect `INVALID_HANDOFF` and zero requests.
- `174077b7f`: pass the optional draft stage into `joinContextFor`; validate the already-loaded join config before registry/account resolution or hub checks. Missing join config or non-emdash runtime now halts `INVALID_HANDOFF`, preventing both premature network calls and entry into create mode. Other callers leave the stage absent and keep their behavior. Internal `runJoinBringUp` guards remain for its direct contract.

Fail-first proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'join draft public'` exited 1 with 4 failures before the repair. Recorded static hub returned `HUB_CHECK_FAILED`; both unrecorded runtimes resolved; missing config raised ENOENT. After the repair the same command exited 0 with 4 pass, 0 fail, 8 assertions. Logs: `review-B-repair-f1-red.log`, `review-B-repair-f1-green.log`.

Done-criteria verification after repair:

- Criteria 1–6: full `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passed, 251 pass / 0 fail, 1202 assertions, 182.56s. Existing draft evidence/schema, exact-404 rejection, other-route rejection, invalid-input arms, absent-stage regression and network-message tests all pass, together with the four new public-entry tests and all existing join/prep/go-live tests. Log: `review-B-repair-full-tests.log`.
- Criterion 7: every configured check ran and exited 0: `bun run hooks:parity`; `bun run contracts:verify`; `bun run hooks:parity && bun run contracts:verify`; `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`; `bun run hooks:selftest`. `AKROGON_BASE=7be93fcc01e10d10577fb37c3fcd437803f92866`. Selftest: 2059 pass / 0 fail, 13136 assertions, 87.62s. Logs: `review-B-repair-check-{parity,contracts,test,test_changed,selftest}.log`.

`git diff --check 6b960d812...HEAD` passed. No merge checks ran. No plan/design edits or unrelated code changes. Generated deploy-test fixtures from this pass were removed, and verification logs were saved in this leaf. Reviewed repaired head: `174077b7f`.

## merge — 2026-10-03

Prior reviewed head: `174077b7f168f0d6e80c9bb82d8cba6bb04ecea9`.
Fetched/rebased target: `origin/main` at `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`.
Rebased head: `a3599069854e69443dff3b748269de74cba453e9`.
Refreshed `AKROGON_BASE` from `akrogon config`: `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`.

Rebase completed without conflicts. `git range-diff 7be93fcc01e10d10577fb37c3fcd437803f92866..174077b7f168f0d6e80c9bb82d8cba6bb04ecea9 b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423..a3599069854e69443dff3b748269de74cba453e9` shows all five commits unchanged (`=`); saved in `review-B-merge-range-diff.log`. Worktree was clean.

All configured checks ran after rebase and exited 0: parity, contracts, test, test_changed (with refreshed base), selftest. Logs: `review-B-merge-check-{parity,contracts,test,test_changed,selftest}.log`.

Merge check `bun run framework:verify` exited 2 in `skills:typecheck`. The first failure is TS2307 resolving `markdown-it` in `.claude/skills/dev-render-satellite/scripts/render-page.ts:8`, followed by callback implicit-type errors. Full failing output: `review-B-merge-check-verify.log`. The failing file is outside this leaf's diff. No push attempted, no completion or broadcast invoked. Returning to check.fix as required by the merge skill.

Failing compiler output:

```text
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(78,39): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(78,47): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,37): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,45): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,50): error TS7006: Parameter '_options' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,60): error TS7006: Parameter 'env' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(97,32): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(97,40): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(98,32): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(98,40): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,30): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,38): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,43): error TS7006: Parameter 'options' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,52): error TS7006: Parameter 'env' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,57): error TS7006: Parameter 'self' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,35): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,43): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,48): error TS7006: Parameter 'options' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,57): error TS7006: Parameter 'env' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,62): error TS7006: Parameter 'self' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,34): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,42): error TS7006: Parameter 'idx' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,47): error TS7006: Parameter 'options' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,56): error TS7006: Parameter 'env' implicitly has an 'any' type.
skills:typecheck      | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,61): error TS7006: Parameter 'self' implicitly has an 'any' type.
skills:typecheck      | Exited with code 2
```

## check.review re-check — 2026-10-03

Prior rebased reviewed head and current head: `a3599069854e69443dff3b748269de74cba453e9`.
Base remains `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`.
Verdict: **ready**.

Reviewed only A's check.fix report and repair delta from the rebased head recorded at merge. `git diff --exit-code a3599069854e69443dff3b748269de74cba453e9 HEAD` exited 0; no code, package manifest, lockfile or documentation changed, and the worktree is clean. A installed the already-declared dependencies with `bun install`.

Confirmed `package.json` declares `markdown-it` (^15.0.2) and `@types/markdown-it` (^14.2.0), and `Bun.resolveSync` resolves both inside this worktree's node_modules. Checked `implementation/checkfix-merge-verify.log`: `skills:typecheck | Done in 1.91s`, no TS errors, and the full framework pipeline reaches its last `SHUTDOWN_PROOF PASS` stage. This clears the failed merge check recorded above. Existing F1 repairs and their passing criterion/check evidence remain unchanged. No new blocking finding, Nit or operator action was introduced.

No rerun: no code change, no missing verification evidence, and the dependency-resolution concern is resolved by the installation and complete post-install verification log. No documented behavior changed.

## merge resumed — 2026-10-03

Prior reviewed head: `a3599069854e69443dff3b748269de74cba453e9`.
Fetched/rebased target: `origin/main` at `b049838f100cbe0364ff423c8e65aab8fce39cc9`.
Rebased head: `8b5a4decce17719345be6f45630454a45e3ff1c6`.
Refreshed `AKROGON_BASE` from `akrogon config`: `b049838f100cbe0364ff423c8e65aab8fce39cc9`.

Rebase completed without conflicts. All five commits retain their patch content (`=` in `review-B-merge-resume-range-diff.log`). Main added changes in unchanged-output and deploy test coverage; package manifest and lockfile did not change. The prior dependency installation remains present. All configured checks followed by framework verification are rerunning because integration changed.

All configured checks exited 0 on rebased head `8b5a4decce17719345be6f45630454a45e3ff1c6`: parity, contracts, test, test_changed with refreshed AKROGON_BASE, and selftest. Merge check `bun run framework:verify` also exited 0 and completed through `SHUTDOWN_PROOF PASS`. Logs: `review-B-merge-resume-check-{parity,contracts,test,test_changed,selftest,verify}.log`. The complete run verifies the new main integration and clears the former dependency-resolution failure. No advisory failures or new findings. Completion owner's brief (join-draft-routes / its only leaf join-draft-stage) gathered before folder movement.

Push succeeded: `git push origin HEAD:main` fast-forwarded `b049838f1..8b5a4decc`. Authenticated `git fetch origin` followed by `git merge-base --is-ancestor 8b5a4decce17719345be6f45630454a45e3ff1c6 origin/main` exited 0, confirming the verified head landed on remote main. No force push or additional code changes.
