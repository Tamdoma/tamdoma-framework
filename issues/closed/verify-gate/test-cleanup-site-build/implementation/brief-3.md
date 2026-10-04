# Sub-brief U3: cf-* / misc skill test judgment

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u3` (detached at base `23fe38631`).
Leaf folder (artifact target, NOT a code tree): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.

## 1. Goal

Judge every assertion/scenario in this unit's owned test files of leaf `test-cleanup-site-build`, repair kept checks at the cheapest level, and produce evidence artifacts per plan.md D1–D5, D8–D9. Verdict question (locked): "if a real guarantee broke — required behavior, security, money/spend, data — would this check catch it?" Verdicts: `keep` / `merge` or `replace` (name surviving or replacement proof; lands and passes before removal) / `advisory` (name who uses the signal) / `delete` / `open` (missing evidence, runs unchanged). Split mixed files. Slow, old, red, snapshot never reasons. Exact-output checks block only for a named contract or consumer; otherwise meaning or advisory.

## 2. Acceptance criteria

1. Every owned file/scenario has a verdict row with evidence in the verdict artifact (§8).
2. Every removed/replaced/advisory-ized check has a seeded-break proof per D3: fixture-mode break under the proof's fixture root or seeded scenario in the runner; never mutate production code to seed; expected answers hand-written.
3. Every multi-case runner you change reports all failures: meta-test copies fixture root to `os.tmpdir()` scratch, corrupts two cases, runs runner as child process, asserts exit≠0 + both case names. Unchanged runners need none.
4. Owned scripts exit 0 alone after your change (§4 list). `test:cf-pages-deploy` at BASE passes but covers only `deploy-core.test.ts`; the other ~9 test files in that dir are unregistered — verdict per D2 (guarding real guarantees → note for wave-2 registration; else delete/open). `test:cf-workers-deploy` runs the whole `test/` dir already.
5. `dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` self-skips without `CF_SMOKE_TEST=1` (operator-gated) — verdict `open`, leave unchanged; never request credentials.
6. No `package.json` edits; no edits outside owned paths; no files under `issues/`; extend existing tests before adding files.
7. `bun run hooks:parity && bun run contracts:verify` pass.
8. Commit your chunk only; return the commit ID.

## 3. Read-first

- `learnings/LESSONS.md` — `bun test <path>` needs `./`; fixture shims `chmod 0755`; blocking-spawn fixture servers in a Worker thread; `spyOn(fs, ...)` works cross-module for walk-count/read-order assertions; scratch outside git repos for git-negative fixtures.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` + `network-fixture.ts` — existing fixture infrastructure (wrangler shim pattern).
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — reference fixture-case runner.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/design-bootstrap-image-slots/test/**` — 9 `.test.js`, UNREGISTERED; plus judge whether they run at all today (no script exists — node/bun direct).
- `.claude/skills/dev-cf-pages-deploy/test/**` — all: `deploy-core.test.ts` (registered), `network-deploy.test.ts`, `redeploy-reconcile.test.ts`, `renderer-deploy-contract.test.ts`, `regression/concurrent-ledger-write.test.ts`, `subroutines/**`, `offline-cloudflare/**`, `smoke/real-cloudflare.test.ts`, `_helpers/**`, `fixtures/**`.
- `.claude/skills/dev-cf-workers-deploy/test/**` — `access-gate.test.ts`, `deploy-core.test.ts`, `emdash-profile.test.ts`, `review-csp-cases.ts`, `review-evidence-types.ts`, `fixtures/unchanged-output/**` (28 cases; note `run-fixtures.ts` inside — check if registered/consumed).
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — UNREGISTERED.
- `.claude/skills/dev-cf-domain-purchase/test/**` — `purchase-approval.test.ts`, `run-fixtures.ts`, `traceability-matrix.md`, fixtures. UNREGISTERED.
- `.claude/skills/dev-index-urls/scripts/test/**` — `index-urls-runner.test.ts` + `_helpers/mi-rest-mock.ts` (registered via `test:index-urls-runner`).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` + `check-review-evidence.ts`, `generate-gallery.ts`, `probe-mockup-host.ts`, `stage-publish-set.ts`, `scripts/libraries/**` — judge connector test coverage.
- `.claude/skills/dev-build-redirects/scripts/{redirect-contract,propose-map,review-and-freeze,emit-map}.ts` — owned via `test:redirect-continuity`'s typecheck leg (the fixture leg `test-verify/scripts/verify-redirect-continuity-fixtures.ts` is NOT yours — test-cleanup-shared owns test-verify; judge only your four files + the step's two-leg `&&` chain, flag for wave-2 restructure per plan D5).
- `.claude/skills/dev-create-pitch/scripts/verify-{pitch-motion-coverage,pitch-motion-mount,markdown-leak}.js` + `scripts/fixtures/**` + `kit/pattern-motion-observer.js` — `test:motion-coverage` second half; `pitch-motion-mount` and `markdown-leak` appear unregistered — check.
- `.claude/skills/dev-assemble-batch/**`, `.claude/skills/dev-extract-batch/**` — verify no test files exist; record informational row.
- `test:migrate-deploy-workers:typecheck` targets: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `subroutines/**`, `.claude/skills/dev-cf-workers-deploy/scripts/**` — typecheck scope, informational row (policy check stays).

Owned scripts to keep exit-0: `test:cf-pages-deploy`, `test:cf-workers-deploy`, `test:index-urls-runner`, `test:lens-connector`, `test:redirect-continuity`, `test:motion-coverage` (second half — first half is U1), `test:migrate-deploy-workers:typecheck`.

Baseline: all PASS except `test:emdash-kit` (U2).

## 5. Do-not

- Do not edit `package.json`, `issues/config.yaml`, anything under `issues/` — wave 2 registers verdicts; artifacts on the branch are rejected.
- Do not touch `test-verify/scripts/**` or `test-audit-technical-seo/**` — shared-leaf scope; only our folders' half of `test:redirect-continuity`.
- Do not touch `dev-build-astro/**` (U1/U2), `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` behavior (U1 informational).
- Do not delete before replacement lands and passes; do not weaken kept checks; no fallbacks/broad catches.
- Mismatch → back to A with evidence; exception: revised brief.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Inventory owned files; enumerate assertions; run each unregistered file once to see if it even executes (`bun test ./<file>` or `bun <run-fixtures.ts>`).
3. Verdict per row; repair kept checks at cheapest level.
4. Replacements before removals + seeded-break proofs; meta-tests for changed runners.
5. Run owned scripts; paste results.
6. `bun run hooks:parity && bun run contracts:verify`.
7. Verdict artifact, commit, return.

Advisory size: ~20 test files + helpers + verify scripts, under ~110 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun run test:cf-pages-deploy` `bun run test:cf-workers-deploy` `bun run test:index-urls-runner` `bun run test:lens-connector` `bun run test:redirect-continuity` `bun run test:migrate-deploy-workers:typecheck` `bun test ./<changed file>` `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test`.

## 8. Done-when, evidence and report

Write verdict rows to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/implementation/verdicts-u3.md` (plain file write; NOT committed): `file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command`. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
