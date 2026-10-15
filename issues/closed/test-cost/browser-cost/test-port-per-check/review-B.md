# Review B: test-port-per-check

Date: 2026-10-14
Phase: check.review (initial, blind)
Base: e4a0ce85414b1ff966860d174b7196e634d655ab
Reviewed head: fc59aa9741db5d142e51e004f566713d6be7ac50
Verdict: nits

## Findings

No blocking Fixes or operator actions.

N1 — `.claude/skills/AREA.md:29` still says formspark is not wired into `framework:verify:core`. The new `test:port-parallel` core member invokes its real Playwright suite, so that coverage description is outdated. Reproduction: follow `package.json`'s core member to `kit/scripts/lib/port-parallel.test.ts`, whose formspark case runs both copies. Deferred because the documented ad-hoc command remains valid and the suite is covered by both core and the current changed-test selection. Promote to a Fix if the documented command fails or coverage is absent from a required gate. This is a leaf-specific coverage-description correction, not a reusable mechanism requiring a lesson entry. Documentation authorship remains with A.

## Verification

- Read brief, design, plan and implementation notes, report, ponytail guidance, reference index, skills AREA, testing guide, affected configs/specs/server fixtures, existing motion runner and fixture-install implementation. Debate is off, so no positions/rebuttal artifacts exist. No peer review was read.
- Reviewed all 18 changed files. No AREA file or lesson removal is in the diff. The six configs have no fixed port or server reuse. Both real fixture servers bind 0 by default and publish the bound address only after listen succeeds. Readiness and baseURL use that same origin. Explicit PORT remains a bind request with a named bind failure.
- Four Astro runners already bind 0 and export their allocated URL. Their changed configs throw naming the missing environment variable and use the supplied URL. No runner change is needed.
- Concurrent proof executes real motion runners, each of which copies its fixture into a distinct fresh root via `createFixtureRoot`; formspark executes in two separate copied fixture directories. Each pair starts through `Promise.all`, checks both terminal exit codes and disjoint bound-port sets. Real page assertions still run. This covers the independent fixture trees needed for concurrent checkouts.
- Required check evidence is current: selftest at 1ed0321cd (3754 pass, 0 fail, 109.28s), cheap at c2df26ca9 (all steps Done), and test_changed at c2df26ca9 (113/142 lanes selected, including port-parallel 2 pass, 0 fail, 48.13s). Reviewed the corresponding `implementation/check-selftest-1791950803764-2340141.log`, `check-cheap-1791955000761-3398728.log` and `check-test_changed-1791956452279-503991.log`, together with report results. These runs follow the final test/helper edits. Only trailer-only empty commits follow c2df26ca9. No code, test, helper, runner or fixture changed afterward. No required check rerun is justified.
- Those required commands are the configured `akrogon run-check` wrappers: locked frozen copyfile install, `akrogon guard own-modules`, then respectively `bun run hooks:selftest`, `bun run framework:verify:cheap` and `bun run test:changed`. No planned test was skipped, filtered or disabled. The parallel proof is reachable from checks, not only merge.
- Reviewer rerun after locked setup: `bun test ./.claude/hooks/tests/port-contract.test.ts`, exit 0, 10 pass / 0 fail / 26 assertions, 1.97s. Full output: `implementation/review-B-port-contract.log`. Covers distinct bindings, occupied requested port, missing URL failures and injected URL preservation.
- Additional live server proof at reviewed head: spawned each `serve.mjs` with PORT absent and piped stdin, fetched `/reveal.html` (motion) or `/static-botpoison.html` (formspark), observed HTTP 200, closed stdin, observed exit 0 within five seconds, and verified connection to its bound port was refused afterward. Each subprocess was awaited and no started process remained.
- Red-first evidence in plan names the actual fixed-port collisions in both real lanes and missing-URL failure in all four Astro configs. Current passing cases exercise those outcomes. The direct contract test's removed fetch is also covered by the real browser proofs and the additional HTTP read-back above.
- Worktree remains clean at the reviewed head. No code edits, commits, merge checks or external mutations performed.

## Test-Change trailers

Path matching checked against installed akrogon `src/test-files.ts`. The trailers below are all those present in `e4a0ce85414b1ff966860d174b7196e634d655ab..fc59aa9741db5d142e51e004f566713d6be7ac50`.

- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/fixture-server.mjs leaf brief-2 — new worker fixture spawning serve.mjs (planned new file, W1-U2)`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/package.json leaf brief-2 — type:module + @playwright/test pin for copied fixture dirs (planned new file, W1-U2)`
- `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts plan.synthesis red-first proof; moved to kit/scripts/lib by A (verify-aliases single-owner rule)`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/fixture-server.mjs leaf brief-1 — new worker fixture spawning serve.mjs; stdout-piping tweak by A in a263046f0 for the proof's bound-port log assertion`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts leaf brief-2 — webServer/port replaced by fixture-server.mjs (planned change, W1-U2)`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/serve.mjs leaf brief-2 — bind PORT ?? 0, print bound port, stdin-EOF exit (planned change, W1-U2; fstat guard fix in 94e335f90)`
- `Test-Change: .claude/skills/dev-build-astro/test/action-activation/playwright.config.ts leaf brief-3 — required ACTION_BASE_URL env, fallback removed (planned change, W1-U3)`
- `Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts leaf brief-3 — required HERO_BASE_URL env, fallback removed (planned change, W1-U3)`
- `Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts leaf brief-3 — required LEAD_BASE_URL env, fallback removed (planned change, W1-U3)`
- `Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts leaf brief-3 — required MPA_BASE_URL env, fallback removed (planned change, W1-U3)`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts leaf brief-1 — webServer/8177 removed (planned change, W1-U1)`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/serve.mjs leaf brief-1 — bind PORT ?? 0, print bound port, stdin-EOF exit (planned change, W1-U1)`
- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts added 'test:port-parallel' to heavyLanes; the new core member must be named by the lane-union expectation (package.json change introduced it)`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/port-parallel.test.ts moved to kit/scripts/lib/port-parallel.test.ts; ROOT depth corrected`
- `Test-Change: .claude/hooks/tests/port-parallel.test.ts moved to .claude/skills/test-audit-design-impeccable/test/port-parallel.test.ts; spawnEnv strips JEST_WORKER_ID/BUN_TEST_WORKER_ID; ROOT depth corrected`
- `Test-Change: .claude/hooks/tests/port-contract.test.ts replaced EOF-waiting stdout read with chunked getReader and dropped the extra fetch; real output (bind-0 serves exit on stdin EOF under bun test, so no server stays up to fetch)`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts derives expected origins from the allocated baseURL and imports from ./fixture-server.mjs; no expectation semantics changed`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts changed import source to ./fixture-server.mjs for per-run port allocation; no expectation changed`

Judgment: accepted. Briefs 1–3 and plan W1-U1/U2/U3 authorize the fixture/config/import changes. The formspark origin assertions retain their original field semantics while replacing the old fixed origin with the allocated one. verify-aliases gains the actual new core member. The moved new parallel proof preserves the real lane cases, changes ROOT depth to its location, and removes runner worker envs that Playwright rejects. The contract reader change corrects waiting for EOF from a live server. Its dropped fetch does not remove the batch's real serving proof. New fixture/package files implement the planned standalone runtime. The final two commits add citations without code changes.
