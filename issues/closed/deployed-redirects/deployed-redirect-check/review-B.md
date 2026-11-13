# Review B — 2026-11-13

Verdict: **fix**.

Base: `a6f4f7379a0326a5f19c3e98a3fd298165bf8150`.
Reviewed head: `71cce0f5bc15157f003587bf66f11ba734810d02`.
Initial blind review of the whole diff. No peer review was read. Code was not changed or committed.

## Fixes

### F1 — Go-live refuses its canonical host before requesting any old URL

Source: a confirmed go-live with the extension's contributed map. `deploy-core.ts:4039` removes the canonical host from `custom_domains`, then passes that reduced list as the probe's `declared_hosts` at line 4047. `domain-readiness.ts:384` requires every requested host to belong to that list, before its canonical-address branch. Every map-row URL is canonical, so the real probe returns `status: 0, hops: []` without requesting it. Alias chains also stop when they reach canonical.

Consequence: a working launch with a nonempty map halts `OLD_URL_CHECK_FAILED` after cutover. This violates brief criterion 6's passing-probe completion and the design's verified canonical-address contract. The local proof replayed the exact caller's host-list shape through the real exported probe: `https://www.example.com/live` returned empty hops and verdict `FAIL/not observed`.

Repair: allow the canonical host alongside the other declared hosts at the probe boundary. Keep request sampling limited to the non-canonical aliases. Add a regression exercising the caller's host list against the real probe, since the go-live stub currently ignores this constraint.

Evidence: `check review-b-behavior: 0 implementation/check-review-b-behavior-1794530312941-2449613.log`, F1 output.

### F2 — A site with no aliases skips required canonical HTTP checks

Source: the documented standalone invocation without `--host`, or go-live whose only declared domain is canonical. `verify-deployed-redirects.ts:113` returns before constructing any host forms when `declared_hosts` is empty.

Consequence: neither `http://<canonical>/` nor the HTTP sample source is requested. A temporary HTTP hop or non-canonical destination can pass unnoticed. Brief host-form behavior, criterion 3, and plan D4 require the canonical HTTP root/sample independently of aliases.

Repair: construct canonical HTTP forms even with no aliases. Regression should assert the root and eligible sample for an empty alias list, including a failing HTTP answer.

Evidence: the F2 output in the same kept proof contains only `https://www.example.com/live` for an empty alias list. No host-form request exists.

### F3 — One `--host` argument is silently ignored

Source: the documented `--host <other declared host>` invocation, also used by the planned CLI test. `parseRepeatableArgs` puts the first occurrence in `single`, but line 372 reads hosts only from `repeated`.

Consequence: the common one-alias invocation never requests that alias and can exit 0 while its root answers 302. This violates brief criteria 3 and 4 and the documented CLI contract. The local HTTP/TLS proof served 302 for `example.com`, ran the real CLI with exactly `--host example.com`, and received exit 0/PASS. The listener received only `www.example.com/live`.

Repair: consume both singleton and repeated host arguments. Add the failing single-alias subprocess regression. The existing CLI test asserts PASS and a nonempty URL list, so it misses the absent host requests.

Evidence: F3 CLI output and listener request list in `check review-b-behavior: 0 implementation/check-review-b-behavior-1794530312941-2449613.log`.

### F4 — Hop exhaustion loses the unobservable result and can pass loops

Source: an approved excluded old URL whose deployed server redirects indefinitely. The brief explicitly includes more than five hops in the unobservable failure contract, including excluded URLs under plan D5. `observeUrl` returns a normal observation after exhausting its loop (`verify-deployed-redirects.ts:325`). The deployed probe permits six requests (`hop <= 5`) and sets only the outer `status` to 0 on exhaustion. Go-live drops that outer status when mapping to observations (`deploy-core.ts:4050`). The verdict sees only nonzero redirect hops and records an excluded row as passing evidence.

Consequence: the standalone command exits 0/PASS for an excluded redirect loop. The real probe's exhausted result also becomes PASS when converted exactly as go-live converts it. Other row kinds can be mislabeled as a wrong answer instead of `not observed`. This violates brief criterion 3's unobservable classification and the explicit maximum-hop behavior in the brief/design and plan D5/D7.

Repair: retain an explicit incomplete-observation outcome through both transports into the shared verdict, and enforce the same five-hop bound. Add a local listener regression showing a loop fails as `not observed` for the CLI and the go-live observation conversion.

Evidence: F4 in the kept proof shows CLI exit 0/PASS after five 301s and a real probe result with six 301s, outer status 0, and converted verdict PASS.

### F5 — Required deliberate-break evidence for individual verdict rules is absent

Source: the standing design requires each new verdict rule to show a deliberate break turning its case red. Plan's condition trace defers these demonstrations to implementation. The report and kept implementation logs contain base failures from an absent module/API and green final runs, but no demonstrations disabling individual implemented rules and making their assertions fail.

Consequence: the promised verification that the new assertions detect broken rule behavior has not been supplied. The absent-module failure establishes import/API absence, not that the 301, exact target, terminal status, disposition and host-form assertions detect their respective violations. This is a material verification gap under the standing design and check.review's new-behavior proof rule.

Repair: use the existing planned runner and cases to record the required temporary deliberate breaks, restore each change, and record the final green run. No new proof machinery or broader suite is required. This is a missing recording for existing machinery, for A under the check.repair handoff rule.

## Verification evidence

All paths below are relative to this leaf. Cited logs were read back using `akrogon log`.

- Setup: `check review-b-setup: 0 implementation/check-review-b-setup-1794530251383-2446950.log`. Ran the printed frozen install under the repository install lock before the dependency-using proof.
- Focused local proof: `check review-b-behavior: 0 implementation/check-review-b-behavior-1794530312941-2449613.log`. Zero is the proof script's completion status. Its output demonstrates the wrong product results described in F1–F4. It used the real CLI and exported builder/probe/verdict with local HTTP/TLS listeners, no external requests. All listeners closed and the temporary script, certificates and map were deleted.
- Current planned redirect command: `check review-b-redirect-current: 0 implementation/check-review-b-redirect-current-1794530315628-2449650.log`, `bun run test:redirect-continuity`: typecheck green, 61 pass, 0 fail. This supplies the current run missing from the report, whose cited redirect run precedes the final fixture edit in `71cce0f5bc`.
- Implementation's planned deploy command: `implementation/check-cf-workers-deploy-1794529974978-2191384.log`: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, 426 pass, 0 fail. Its test file/helpers were not changed afterward. Go-live's injected probe hides F1.
- Implementation's planned manifest command: `implementation/check-extension-verify-gates-1794529976770-2260631.log`: `bun test .claude/hooks/tests/extension-verify-gates.test.ts`, 23 pass, 0 fail. Its test inputs were not changed afterward.
- `implementation/check-hooks-typecheck-1794529981715-2260904.log`: green hooks typecheck.
- Implementation's `akrogon verify` cheap run is recorded green in the report on the reviewed head, with output in `implementation/check-cheap-1794530169956-2384611.log`. Read back its output, including its head/base identity and completed runner summaries. No full-suite rerun was needed for this review. `merge_checks` were not run.
- Planned red logs were read back: redirect suite 57 pass/4 absent-module failures, deploy suite 422 pass/4 missing-behavior failures, manifest suite 22 pass/1 target-rule failure. These do not supply F5's individual-rule demonstrations.
- `git diff --check a6f4f7379a...HEAD` is clean. Reviewed head remained unchanged and the code worktree remained clean.

The commands match plan C1–C7. No planned test or runner was disabled, filtered or skipped. No proof-command replacement was recorded or needed. The report's original stale redirect proof was replaced by the current review run above. Current green tests do not negate the traced defects.

## Test-Change trailers

All trailers in `a6f4f7379a0326a5f19c3e98a3fd298165bf8150..HEAD`:

| Commit | Exact path | Cited source and judgment |
|---|---|---|
| `085119c03b` | `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | Plan D1–D6, new recorded-hop and CLI cases. Authorized additions, no prior expectation removed. |
| `085119c03b` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | Plan D7–D11, probe/readiness/go-live/join cases and stub request support. Authorized additions. |
| `085119c03b` | `.claude/hooks/tests/extension-verify-gates.test.ts` | Plan D13, one-of-many and absent-target fixtures. Authorized additions. |
| `3f8b4c74d2` | `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | TS2322 fixture correction, asynchronous subprocess to keep listeners running, live-route request expectation. The changed live-route expectation is justified by brief criterion 2: that row must itself be checked, while the redirect twin stays suppressed. No regression protection lost. |
| `3f8b4c74d2` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | Refusal case moved to an actually undeclared host, plus required evidence field. Justified by D7's declared-host contract and D11's schema change. |
| `e1954ff45b` | `.claude/hooks/tests/extension-verify-gates.test.ts` | D13 and binding design correction explicitly authorize changing the gate implementation to at least one attaching blueprint. |
| `1e0eecebc4` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | CF client injected for dry/unconfirmed arms before their early returns. Fixture correction preserves the intended no-old-URL-request assertions. |
| `71cce0f5bc` | `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | Void-handler lint correction with the same status table. Accepted. Current run recorded above. |

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches the existing hook/deploy test files and fixture paths. Fixture files in this diff are all new. The redirect fixture filename is outside that rule, but its explicit trailers were still reviewed. No existing assertion or fixture was deleted without an outcome-based source.

## Docs, scope and grants

Read the reference index, skills area, changed behavior docs, unchanged extension authoring contract and contribution-composition runbook. The manifest contribution paths match the inventory and approved-map producers. The narrowed gate matches the binding design and runtime target-phase merge. No `AREA.md` changed, no index pointer changed, and no lesson removal is in the diff. The documented deployed-check behavior defects are F1–F4.

`grants: []`, no required environment names, no paid or live operations. Local proof/setup/check launches need no covered-operation count lines. No abandoned review capture remains. No reusable Nit is held.

## Operator actions

None.

## check.repair — 2026-11-13

Started at reviewed head `71cce0f5bc15157f003587bf66f11ba734810d02`. Repaired head: `9c3399dfd4`. Read both initial reviews and the current brief, design, plan, report and skill references. Review A F1/F2 are the same product defect and its missing regression as review B F1, covered together below. No locked decision or existing test expectation changed. Each behavior Fix has a separate reproduction-test commit followed by its product-fix commit.

### Repairs and fail-before/pass-after evidence

All evidence paths are relative to this leaf, and were read back with `akrogon log`.

| Finding | Test commit → fix commit | Red evidence | Green evidence |
|---|---|---|---|
| A F1/F2, B F1 | `21244c5394` → `85c3b0772f` | `check repair-b-f1-red-path: 1 implementation/check-repair-b-f1-red-path-1794530535644-2479468.log` | `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794530547035-2480204.log` |
| B F2 | `c88782aae7` → `5126a4598f` | `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1794530565969-2480719.log` | `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1794530585792-2485132.log` |
| B F3 | `ec80ec9209` → `cb968e28e0` | `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1794530604922-2503699.log` | `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1794530618758-2523720.log` |
| B F4 | `69e9747d6b` → `9c3399dfd4` | `check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1794530665002-2577075.log` | `check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1794530687124-2591029.log` |

- F1: the probe's allowed set includes its already-verified canonical hostname alongside the supplied aliases. The reproduction uses the real TLS probe with both an empty alias list and one alias, and refuses any redundant canonical address resolution. Before repair it returned empty hops/status 0. After repair it records 200. Existing undeclared-host refusal remains tested by the original C5 case.
- F2: removed the early return suppressing canonical HTTP requests without aliases. The reproduction proves root plus sample requests exist and that a 302 HTTP root fails. Before repair the host-form list was empty. After repair the same planned redirect runner passes all 62 cases.
- F3: the CLI reads the singleton `host` value as well as repeated values. A real CLI subprocess against local HTTP/TLS listeners now exits 1 for the single declared alias's 302. Before repair the exact invocation exited 0. Existing repeated-argument parsing remains unchanged.
- F4: CLI exhaustion supplies its existing observation error field. The request probe stops after five responses, and go-live preserves its completion status as an observation error when status is 0. The reproduction runs both the real CLI and `runGoLive` with the real local probe against excluded redirect loops. Before repair CLI exited 0 and go-live completed. After repair both fail, every excluded URL is `not observed`, and each retained hop list has exactly five 301 replies. Existing readiness `route_paths` behavior is unchanged.

One reproduction test was added per product defect. All reproduction-test commits carry `Test-Change:` trailers citing the corresponding review finding and actual caller/CLI source. No original assertion was weakened or removed, and no new test framework, helper file, dependency or configuration was added.

The first F1 diagnostic used a bare `.claude/...` Bun filter and matched no files: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794530526331-2479278.log`. It is not behavior evidence. The corrected ad-hoc command uses the explicit `./.claude/...` path already present in the plan. The table cites that completed reproducing run, not the invocation error. No planned proof command changed.

### Handed to A

- B F5: missing deliberate-break recordings for the new verdict rules under standing design and criteria 1–3. The existing `bun run test:redirect-continuity` runner and recorded-hop cases can make and demonstrate each temporary rule violation, restore it, and record final green. This is the skill's missing-case/capture/recording exception, not missing machinery. B's four fail-first regression proofs above do not replace these individual-rule demonstrations.

### Repair verification

- `check repair-b-setup: 0 implementation/check-repair-b-setup-1794530508816-2478931.log`: frozen install under the repository install lock, before proofs.
- `check repair-b-redirect-final: 0 implementation/check-repair-b-redirect-final-1794530709589-2611427.log`: exact planned `bun run test:redirect-continuity`, typecheck green and 62 pass/0 fail on `9c3399dfd4`. The original C1–C4 tests were authored before this repair and remain unchanged.
- `check repair-b-deploy-final: 0 implementation/check-repair-b-deploy-final-1794530764212-2611435.log`: exact planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, 429 pass/0 fail on `9c3399dfd4`. The original C5–C6 probe, readiness, go-live and join cases all pass unchanged, providing planned proof B did not author. This final run includes all three deploy-file regression tests after their latest edit.
- `check repair-b-typecheck: 0 implementation/check-repair-b-typecheck-1794530710598-2611466.log`: `bun run skills:typecheck`, green on the repaired head.
- `check repair-b-lint: 0 implementation/check-repair-b-lint-1794530706582-2611454.log`: installed Biome lint over the five changed files, exit 0 with existing warnings/information.

Only local listeners and fixtures were used. Their `finally` blocks close listeners and the existing `afterEach` removes each fixture root and asserts absence. No paid/live operation, grant usage or operator action. No reusable Nit is held. No temporary helper was retained.

The original C7 manifest/schema-gate proof remains valid: neither its production manifest, gate implementation, schemas nor fixtures changed in repair. No package or lockfile changed. `git diff --check 71cce0f5bc...HEAD` passes and the worktree is clean. `akrogon verify` and `merge_checks` were not run because the remaining handoff requires `check.fix`, whose move runs no checks under the skill.

## check.review re-check — 2026-11-13

Verdict: **ready**. All prior findings are closed. No new Fix, Nit or operator action.

Prior reviewed base/head: `a6f4f7379a0326a5f19c3e98a3fd298165bf8150` / `71cce0f5bc15157f003587bf66f11ba734810d02`.
Handed-off base/head: `917c8811715f82720cc2b0ad3b2aedec8f878d4e` / `32b3e2fe88a001fc52960b3ce79602f7d2e22448`.

### Scope and rebase audit

Computed `git range-diff a6f4f7379a0326a5f19c3e98a3fd298165bf8150..71cce0f5bc15157f003587bf66f11ba734810d02 917c8811715f82720cc2b0ad3b2aedec8f878d4e..32b3e2fe88a001fc52960b3ce79602f7d2e22448` through run-check and read its kept output: `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1794531056379-2781852.log`.

All nine original commits match unchanged. The additions are B's eight repair commits, replayed without product/test changes, plus empty citation commit `32b3e2fe88`. Reviewed the resulting repair diff from rebased original head `6123134d2b` through the handed-off head. Main's domain-purchase and satellite changes are outside this repair review. No conflict resolution changed this leaf's patches.

The report's final proof head `b17f03b98e` and current head `32b3e2fe88` have the same tree, `a979a53a7ef85cda1a81d03809cfb0b432d13c97`. The final commit supplies only a trailer, with no source, test, fixture or runner change.

### Earlier findings

| Finding | Re-check result |
|---|---|
| A F1/F2 and B F1 | Closed. The real probe includes its verified canonical host in the allowed set, with a fail-before/pass-after TLS regression for empty and singleton alias lists. Unrelated hosts remain refused. |
| B F2 | Closed. Canonical HTTP root and sample are built without aliases. The added regression checks both requests and a rejected 302 response. |
| B F3 | Closed. The CLI consumes a singleton `--host`, with a real subprocess/TLS regression proving a 302 alias exits 1. |
| B F4 | Closed. Both transports stop at five responses and preserve incomplete observation into the verdict. The CLI and real `runGoLive` loop regression proves `not observed` and a five-hop list. |
| B F5 | Closed. Read all twelve cited deliberate-break logs in the report's check.fix table. Each contains the intended runtime assertion failure, rather than merely an import failure, and the restored module's final planned proof passes. |

F5 evidence read back: `check-db-r1-1794530872630-2706254.log`, `check-db-r2-1794530878435-2708958.log`, `check-db-r3b-1794530891967-2716169.log`, `check-db-r4-1794530899261-2719843.log`, `check-db-r5-1794530905137-2722762.log`, `check-db-r6-1794530918446-2730518.log`, `check-db-r7a2-1794530932960-2742033.log`, `check-db-r7b-1794530937711-2749124.log`, `check-db-r8-1794530944663-2756127.log`, `check-db-r9-1794530949811-2757920.log`, `check-db-r10-1794530956418-2759996.log`, `check-db-r11b-1794530976990-2761752.log`, all under `implementation/`. The R3b and R11b deliberate edits also produce type diagnostics, but their fixture runner completes and independently fails the intended second-hop and excluded-row assertions. The unsuccessful preliminary demonstrations are not used as proof.

### Final verification and trailers

- Read back `implementation/check-redirect-continuity-1794530982538-2762501.log`: restored planned `bun run test:redirect-continuity` passes typecheck and 62/0 fixtures after the last deliberate edit. Current head has that exact tree.
- Read back `implementation/check-cheap-1794531005828-2763218.log`: the report's green `akrogon verify` cheap run completes on `b17f03b98e`, whose tree equals current head. No known-red disposition is needed.
- Retain the 429/0 deploy proof and original gate proof recorded above. The rebase did not change their exercised scripts, tests, helpers, schemas, fixtures or lockfile. Main's package change adds a domain-purchase test to a different command; the planned deploy and redirect commands are unchanged.
- No original test was removed, filtered, disabled or weakened in the repair. `git diff --check 6123134d2b..HEAD` passes. The worktree is clean. No rerun was needed because the applicable completed proofs cover the current inputs.

The original trailer judgments above carry through the nine unchanged commits, as proven by the range-diff. Additional trailers in the repair range:

| Commit | Exact path | Source judgment |
|---|---|---|
| `83233bfe85` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | A F1/F2 and B F1, the real confirmed-go-live canonical host contract. Accepted fail-first reproduction. |
| `021ce44278` | `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | B F2, documented no-alias invocation and canonical HTTP checks. Accepted fail-first reproduction. |
| `e240b3cdcc` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | B F3, documented singleton host argument and actual 302 alias. Accepted fail-first reproduction. |
| `5cd8df244e` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | B F4, deployed excluded loop through CLI and go-live HTTP/TLS boundaries. Accepted fail-first reproduction. |
| `32b3e2fe88` | `package.json` | Plan D14's addition of the deployed module to the existing tsc list. Citation-only empty commit, with no runner or expectation change. |

No documentation contract changed during repair. Reopened the extension's standalone-command docs and go-live behavior page and confirmed the fixes implement those existing claims. No AREA/index or lesson change is in the repair diff. No reusable Nit remains to record. All operations were local reads or Git comparisons, with no paid/live launch or grant count to audit.

## merge — 2026-11-13

Attempt `9cb1b046-011b-4777-842b-b4f2e148cb9d`, applied top `bcd2d5417bac117b64424f3c9650a25fcb6b394e`, rebase target `85abc872344c45dd39b53c6f1c29834a2b80fc63`. The command handed over red run `e3530c8e-909e-41d9-be74-0c9f485c4188`. The worktree was clean and already at the supplied top, so no fetch or rebase was performed.

Read that run's receipt in `issues/verify-runs.jsonl` and its kept output with `akrogon log`: `implementation/check-verify-1794537213049-1038157.log`. Exact failing command: `bun run framework:verify`, exit 1, invoked by `akrogon verify --attempt 9cb1b046-011b-4777-842b-b4f2e148cb9d`. The runner completed its own summary. Its receipt identifies:

- `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads`: the owning deploy skill manifest omitted `approved_redirect_map_path` and `existing_url_inventory_path`, although the runner reads both. The existing assertion reports exactly those two fields.
- `(script) test:remote-image`: the normal remote-image build reported `[FAIL] no network attempts during build: GET /; GET /`. Its earlier `CONNECT cdn.shopify.com:443` output belongs to the deliberate proxy control and is not a separate product failure. The remote-image harness, fixture and copied Astro skill are untouched by this leaf and do not import its deploy/verdict modules.

Mechanical manifest repair `9083d05d71`: declared both already-supported optional path inputs in the owning `dev-cf-workers-deploy/SKILL.md`. Before: neither key appeared in its input manifest. After: both are optional `type: path` entries, matching the go-live subroutine and accepted handoff schema. No test expectation, locked decision or behavior changed. This is the merge skill's permitted schema/manifest repair. Started a fresh full merge verify on this committed head through `akrogon verify --attempt 9cb1b046-011b-4777-842b-b4f2e148cb9d`.

Full rerun **green** on `9083d05d712d8cd527ea013c7923ddad765818cf`: receipt `e96e15a0-b1d9-405c-8ead-52b2c040e558`, `verify verify: 0 implementation/check-verify-1794537841954-1358022.log`, exact command `bun run framework:verify`, completed 2026-11-13T02:44:02.754Z. Read back the kept log. The manifest assertion passes, redirect fixtures pass 62/0, and the normal remote-image build reports all assertions passed. The earlier remote-image failure did not recur on unchanged remote-image inputs and is recorded as inconsistent between the original and repaired-head runs. No known-red exception or base-red filing is used. The leaf's own criteria passed within the full suite. Worktree remains clean at the tested head.

Completion context gathered before the push: parent `ISSUE.md`, `exact-final-urls/brief.md`, and this leaf's brief. Together they deliver exact final redirect targets, independent emitted-form checks, live deployed checks at launch and standalone, visible failing URLs, and the operator recrawl step.
