# Implementation report — deployed-redirect-check (slot A)

Base `a6f4f7379a` (refresh rebase from `21c0a3a14f`, clean). Head `71cce0f5bc`.

## What shipped

8 commits over the criterion-tests commit (`085119c03b`):

- `9b528b7283` (U1): `verify-deployed-redirects.ts` — pure verdict (`buildDeployedRedirectRequests`, `deployedRedirectVerdict`, `emittedSourceForms` third copy) plus the standalone CLI with `VERIFY_DEPLOYED_REDIRECTS_PIN` test seam.
- `d7c92e7c96` (U2): `domain-readiness.ts` per-request hop loop (scheme-aware, `port_http`, declared-host refusal), `collectCustomDomainReadiness` returns `{readiness, resolveVerifiedAddress}`; `contracts.ts` handoff inputs, `RouteObservation.hops`, `GoLiveEvidence.old_url_check`/`old_url_verdict`, `JoinGoLiveEvidence`, `DeployError.old_url_verdict`; `halt-codes.ts` `OLD_URL_CHECK_FAILED` + `OldUrlCheckHalt`; three `data/` schemas; `quickref.md` code list; `deploy-core.ts` join line + `old_url_check` stub.
- `e1954ff45b` (U4): `contributionTargetFindings` narrows to at-least-one attaching blueprint; `extension.yaml` gains the `deployment-go-live` contribution with both paths; `extension.md`, `go-live.md`, `SKILL.md`, `redirect-continuity.md` doc updates. `docs/extensions.md` does not exist (`/home/ivan/Work/infra/tamdoma/framework/.claude/docs/extensions.md`); neither it nor `extension-composition.md` states the every-blueprint rule — no edit needed.
- `4128c5ee14`: live-route rows emit a request so the deployed 200 is actually checked (worker missed it; test asserted the twin-skip incorrectly).
- `819755656b` (U3): `deploy-core.ts` — `parseHandoff` resolves both new inputs; post-readiness/post-`persistLiveCommit` block validates the map (Ajv, draft-07 schema), builds requests with `declared_hosts = custom_domains − canonical`, second `probeRoutes` call (`route_paths: []`), verdict → `OldUrlCheckHalt` on FAIL; `writeFailure` serializes `old_url_verdict`; `writeGoLiveEvidence` sets `run`/`not requested`/skips + `old_url_verdict`; `shouldRestoreAfter` untouched (no DNS restore on this halt).
- `3f8b4c74d2`, `1e0eecebc4`, `71cce0f5b`: A's planned-test corrections (each with `Test-Change:` trailers): void-handler `return` TS2322; `spawnSync` deadlock → async `Bun.spawn`; refusal request must name an undeclared host (`outside.example.test`); inline go-live fixture gains required `old_url_check`; dry/unconfirmed arms needed `createCfRestClient`; `noVoidTypeReturn` handler restructure.

## Mismatch returns honored

- U1: verdict semantics match the tests (observation-driven; unrequested URLs absent); live-route request gap fixed by `4128c5ee14`.
- U3: dry/unconfirmed arms failed on the real CF client before reaching its code — my test bug, fixed by `1e0eecebc4`.

## Proofs (all on head `71cce0f5bc`, post-rebase)

- `bun run test:redirect-continuity` — 61/61 fixtures, tsc clean → `check-redirect-continuity-1794529904022-2182780.log`
- `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 426/0 → `check-cf-workers-deploy-1794529974978-2191384.log`
- `bun test .claude/hooks/tests/extension-verify-gates.test.ts` — 23/0 → `check-extension-verify-gates-1794529976770-2260631.log`
- `bun run hooks:typecheck` — clean → `check-hooks-typecheck-1794529981715-2260904.log`
- `akrogon verify` (cheap suite on fresh checkout) — **green** on `71cce0f5bc`. First run red only on lint `noVoidTypeReturn` in my own fixture handler; fixed by `71cce0f5b` and reran green. Lint red was NOT base red — errors were all in my file.

## Done-criteria linkage

1. Emitted-forms + exact 301→200 judged — C1 test green.
2. External/merged-https hop-0 exact Location; live-route single 200; excluded recorded — C2 green.
3. Host forms over declared hosts — C3 green.
4. `not observed` fails incl. excluded — C3 green.
5. Post-readiness go-live check, `OLD_URL_CHECK_FAILED` naming URLs, evidence `run`+verdict — C6 fail+pass arms green.
6. No map ⇒ `not requested`, no probing; join ⇒ `not run (join mode)`; schemas carry the fields — C6 absent arm + join test green.
7. Standalone CLI in extension docs; contribution lands on blueprints with `deployment-go-live` — C4 + gates conjunction test green.
8. `run`/`not requested`/`skipped (dry run)`/`skipped (cutover not confirmed)` values — C6 dry/unconfirmed arms green.

## Known limitations

- `technical-seo-fix`'s live check is a documented manual step (by design).
- A `redirect`/`merged` row's twin that's a new non-inventory page is still requested — recorded plan limitation.
- Verdict `urls` derives from observations; a requested URL the probe never answers comes back `{status:0}` → `not observed` → FAIL, matching the contract.

## Unverified criteria — none.

## check.fix pass (2026-11-13)

Refresh: rebased `71cce0f5bc` onto `origin/main` → base `917c8811715f`, head `b17f03b98e` (B's 8 repair commits replayed clean). Pre-demo green: `check redirect-continuity: 0 implementation/check-redirect-continuity-1794530854441-2699597.log` (62/0).

### F5 — deliberate-break demonstrations for the new verdict rules

Each break applied to `verify-deployed-redirects.ts`, proven red under `bun run test:redirect-continuity` through `akrogon run-check`, then restored (`git checkout`):

| Rule | Break | Red case(s) | Log |
|---|---|---|---|
| R1 redirect hop0 = 301 | `hop0.status >= 300 && < 400` | 302 hop passes | `check-db-r1-1794530872630-2706254.log` |
| R2 exact Location | resolve-equality removed | `/new/` Location passes | `check-db-r2-1794530878435-2708958.log` |
| R3 exactly 2 hops | `>= 2` + final-hop judge | second 301 hop passes | `check-db-r3b-1794530891967-2716169.log` |
| R4 target = 200 | `hops[1].status >= 200` | 404 target passes | `check-db-r4-1794530899261-2719843.log` |
| R5 external literal Location | `hop0.location !== undefined` | outside `/other` passes | `check-db-r5-1794530905137-2722762.log` |
| R6 live-route = 200/1 hop | `>= 200` any hop | 307 answers pass | `check-db-r6-1794530918446-2730518.log` |
| R7a live-route requested | `entryForms` returns `[]` | `/blog` row never requested | `check-db-r7a2-1794530932960-2742033.log` |
| R7b twin-skip + both forms | `variant === source` only | `/old/` form never requested | `check-db-r7b-1794530937711-2749124.log` |
| R8 host hops = 301/308 | `300–399` allowed | 302 host hop passes (both cases) | `check-db-r8-1794530944663-2756127.log` |
| R9 canonical end | end-check skipped | off-host end passes | `check-db-r9-1794530949811-2757920.log` |
| R10 not observed | `recorded` | error/`status:0` recorded not failed | `check-db-r10-1794530956418-2759996.log` |
| R11 excluded recorded | falls to row judge | 200/404 excluded rows judged `fail` | `check-db-r11b-1794530976990-2761752.log` |

Two first-pass non-demonstrations (`db-r3` masked by `hops[1]` judge, `db-r7a` wrong line, and `db-r11` unbalanced brace breaking module load) were corrected and rerun; only the red logs above stand as evidence.

### Final proofs on repaired head `b17f03b98e`

- `check redirect-continuity: 0 implementation/check-redirect-continuity-1794530982538-2762501.log` — 62/0 after all restores.
- `akrogon verify` on `b17f03b98e` — **green** (cheap suite, fresh checkout); deploy/gates/typecheck proofs unchanged since B's repair-final runs (`check-repair-b-deploy-final`, `check-repair-b-redirect-final`, `check-repair-b-typecheck`).
