# U3 verdicts — cf-* / misc skill test judgment

Base: 23fe38631. Commands run from worktree root. "w2-reg" = note for wave-2 registration (guards real guarantees, currently unregistered). "step" = package.json script entry judgment.

## design-bootstrap-image-slots/test (all unregistered; all now green)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| compositions.test.js | keep (w2-reg) | pass; portable + deterministic SVG emission for all 4 variants | self | n/a | bun test ./.claude/skills/design-bootstrap-image-slots/test/compositions.test.js |
| golden-fixtures.test.js | keep (w2-reg) | pass; byte-exact golden of wordmark-stacked; SKILL.md requires byte-deterministic output | self | corrupt sample SVG → test fails (same pattern proven on manifest fixture) | bun test ./…/golden-fixtures.test.js |
| manifest-validator.test.js (rewritten) | replace (hand-rolled helpers/manifest-validator.mjs deleted) | 2 tests pass: golden accepted; malformed rejected with named missing/enum errors | Ajv compile of schemas/image-manifest.schema.json | removed drop_path from golden fixture → positive test FAILs; reverted → pass | bun test ./…/manifest-validator.test.js |
| missing-version-json.test.js | keep (w2-reg) | pass; missing version.json surfaces ENOENT instead of silent drift | self | n/a | bun test ./…/missing-version-json.test.js |
| primitives.test.js (trimmed) | keep (w2-reg) | 1 test pass; keeps escaping/serialization assertions (security: SVG escaping) | self | n/a | bun test ./…/primitives.test.js |
| primitives: geometric/text pinned-output tests | delete | change detectors pinning literal SVG fragments; covered end-to-end by compositions + golden | compositions.test.js + golden-fixtures.test.js | compositions asserts variant non-equality; golden asserts bytes | bun test ./…/primitives.test.js |
| scaffold.test.js (trimmed) | keep (w2-reg) | 2 tests pass; SKILL.md contract fields (name, workspace, output_scope, input keys) — named contract per manifest | self | n/a | bun test ./…/scaffold.test.js |
| scaffold: targeted subroutine spec prose test | delete | doc-wording grep; scan-skill-shape + pipeline-contract halt-code coverage own the contract | pipeline-contract handoff/halt tests + skills:scan | drift in subroutine docs does not break a named consumer | bun test ./…/scaffold.test.js |
| schema-and-data.test.js | delete | all 4 rows are change detectors re-reading data/schema files; version pins guarded by load-model assertLibraryVersionsMatch; manifest-schema contract now covered by rewritten manifest-validator; vocabulary/weights drift caught by pipeline-contract IMAGE_BOOTSTRAP_TAXONOMY_DRIFT + 10-site sample | manifest-validator.test.js + pipeline-contract.test.js | taxonomy drift case inside pipeline-contract (missing prompt-subject → named halt) | n/a (file removed) |
| slot-plan-parity.test.js | keep (w2-reg) | pass after persona fixture 1.1.0 repair; byte-parity slot-plan-fed vs legacy path | self | n/a | bun test ./…/slot-plan-parity.test.js |
| pipeline-contract.test.js | keep (w2-reg) | 20/20 pass after repairs: persona 1.1.0 + editorial_identity fixture; thank_you moved into taxonomy (empty-slots test now uses not_found only); token-gate test updated to --canonical-path contract + added PATH_DIVERGENCE negative case | self | divergent canonical path case added and passing (exit 1 SATELLITE_TOKEN_PATH_DIVERGENCE) | bun test ./…/pipeline-contract.test.js |

## dev-cf-pages-deploy/test

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| deploy-core.test.ts (45 tests) | keep | pass; ledger state machine, redaction, halts-before-mutation, liveness, atomic concurrency, deploy-index schema — all real guarantees | self | n/a | bun run test:cf-pages-deploy |
| network-deploy.test.ts (8) | keep (w2-reg) | pass; multi-site ordering, NETWORK_INCOMPLETE, dist-hash skip, dry-run purity, STATUS failure recording | self | n/a | bun test ./…/network-deploy.test.ts |
| redeploy-reconcile.test.ts (17) | keep (w2-reg) | pass; crash-recovery reconcile at every kill point, dist-drift halts, unrelated-version halt | self | n/a | bun test ./…/redeploy-reconcile.test.ts |
| renderer-deploy-contract.test.ts (12) | keep (w2-reg) | pass; artifact authority — refuses stale/tampered builds, names drifted input | self | n/a | bun test ./…/renderer-deploy-contract.test.ts |
| regression/concurrent-ledger-write.test.ts (1) | keep (w2-reg) | pass; Windows-safe atomic JSON under concurrent writers | self | n/a | bun test ./…/concurrent-ledger-write.test.ts |
| subroutines/prep/pick-hosting-account.test.ts (4) | keep (w2-reg) | pass; account allocation (round-robin/sticky) is a spend/quota guarantee | self | n/a | bun test ./…/pick-hosting-account.test.ts |
| subroutines/validation/liveness.test.ts (5) | keep (w2-reg) | pass; liveness contract (html title, settle, attempts) | self | n/a | bun test ./…/liveness.test.ts |
| offline-cloudflare/index.ts + self-test.test.ts (6) | keep (w2-reg) | pass; self-test proves the offline wrangler/CF seam every other test depends on | self | n/a | bun test ./…/offline-cloudflare/self-test.test.ts |
| smoke/real-cloudflare.test.ts | open | self-skips without CF_SMOKE_TEST=1; operator-gated live proof, runs unchanged | n/a | n/a | CF_SMOKE_TEST=1 bun test ./…/smoke/real-cloudflare.test.ts |
| _helpers/{site-fixture,network-fixture,cf-rest-mock,wrangler-shim} | keep | fixture infrastructure consumed by all above | n/a | n/a | n/a (not tests) |

## dev-cf-workers-deploy/test (registered via test:cf-workers-deploy, whole dir)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| access-gate.test.ts (29) | keep | pass; Access app/token lifecycle, readback mismatch, delete proof, credential non-leak, record-truncation recovery — security + spend | self | n/a | bun run test:cf-workers-deploy |
| deploy-core.test.ts (~230) | keep | pass; full workers deploy contract, review-widget CSP, repo provisioning, DNS cutover, join phases, capture | self | n/a | bun run test:cf-workers-deploy |
| emdash-profile.test.ts (~49) | keep | pass; emdash checker/renderers/cf-rest client contract incl. pagination caps | self | n/a | bun run test:cf-workers-deploy |
| review-csp-cases.ts, review-evidence-types.ts | keep | shared case tables + compile-time type assertions consumed by deploy-core | n/a | n/a | bun run test:cf-workers-deploy |
| fixtures/unchanged-output/run-fixtures.ts | merge → delete | runner unregistered and fully redundant: deploy-core gate-wiring loop consumes all 31 expect.json cases plus url-equality and buildAtCommit tests | deploy-core.test.ts gate-wiring loop | corrupted 01-clean-added-offer/expect.json pass flag → "gate wiring: 01-clean-added-offer" FAILs; reverted → pass | bun run test:cf-workers-deploy -t 'gate wiring' |
| fixtures/unchanged-output/<28 case dirs> | keep | consumed by gate-wiring loop + join fixture materialization | n/a | n/a | bun run test:cf-workers-deploy |
| fixtures/{access-gate,emdash-project,static-baseline,artifact-authority-project} | keep | provenance documented; consumed by access-gate/emdash/static-parity tests | n/a | n/a | bun run test:cf-workers-deploy |

## dev-cf-workers-setup/test (unregistered)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| setup-core.test.ts (22) | keep (w2-reg) | 22/22 pass after fixture repair (create project_root dir so git remote-get-url exits 128 instead of ENOENT on missing dir); doctor readiness classes, smoke/provision handoff gates, MISSING_APPROVAL, GO_LIVE_REFUSED — approval + secret-handling guarantees | self | n/a | bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts |

## dev-cf-domain-purchase/test (unregistered)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| purchase-approval.test.ts (16) | keep (w2-reg) | pass; purchase approval gating, per-site caps, stale-approval halts — money/spend guarantees | self | n/a | bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts |
| run-fixtures.ts (15 cases) | keep (w2-reg) | pass 15/15; spend caps, registrar halt codes, terminal purchase log, retry wrapper — money guarantees; aggregates all failures already | self | n/a | bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts |
| fixtures/{api,empirical,network} | keep | consumed by the above | n/a | n/a | n/a |
| traceability-matrix.md | advisory | mapping doc for the operator; consumed by leaf reviewers, not a check | n/a | n/a | n/a |

## dev-index-urls/scripts/test (registered)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| index-urls-runner.test.ts (23) | keep | pass; Monkey Indexer REST — credit/spend guards, retry semantics, redaction, partial-submit ledger, EMPTY_URL_LIST before fetch — money guarantees | self | n/a | bun run test:index-urls-runner |
| _helpers/mi-rest-mock.ts | keep | fetch mock infrastructure | n/a | n/a | n/a |

## dev-lens-connector (registered via test:lens-connector)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| verify-connector-fixtures.ts (52 cases) | keep | pass 52/52; executable owner of documented halt-path contract (identity, handoff, upload, resolve, publish, review-state); aggregates all failures already | self | n/a | bun run test:lens-connector |
| check-review-evidence.ts, generate-gallery.ts, probe-mockup-host.ts, stage-publish-set.ts | keep | exercised through connector fixture cases above (staging, evidence, gallery, probe classification) | self | n/a | bun run test:lens-connector |
| libraries/{connector-halt-codes,review-state}.ts | keep | exercised incl. halt-code inventory case | self | n/a | bun run test:lens-connector |

## dev-build-redirects scripts + step verdict

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| scripts/{redirect-contract,propose-map,review-and-freeze,emit-map}.ts | keep | typecheck leg passes; contract code judged through test:redirect-continuity | self | n/a | bun run test:redirect-continuity |
| step test:redirect-continuity chain | keep + flag for w2 | passes; A && B chain (tsc leg && fixture leg) hides fixture-leg failures when tsc red — wave-2 restructure per plan D5 (verify-* fixture leg owned by test-cleanup-shared) | self | n/a | bun run test:redirect-continuity |

## dev-create-pitch

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| verify-pitch-motion-coverage.js --self-test | keep | pass; blocking gate; integration fixtures + shared motion-runtime browser fixtures | self | negative fixture leg inside self-test | node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test |
| verify-markdown-leak.js --self-test | keep (w2-reg for self-test) | pass; blocking gate; 4 fixture cases (pass/fail/missing/empty) | self | fail fixture inside self-test | node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test |
| verify-pitch-motion-mount.js | keep (w2-reg for self-test) | added --self-test + pass/fail-no-mount fixtures; all four blocking checks proven; production path unchanged | new self-test | fail-no-mount fixture exercises missing mount + missing reduced-motion + component observer | node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js --self-test |
| scripts/fixtures/** | keep | consumed by the two self-tests | n/a | n/a | n/a |
| kit/pattern-motion-observer.js | keep | exercised via motion-runtime browser fixtures in coverage self-test | self | n/a | test:motion-coverage |
| step test:motion-coverage second half | keep | passes; A && B chain flagged for U1/U4 restructure (pitch half aggregates internally) | self | n/a | bun run test:motion-coverage |

## Miscellaneous / informational

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| dev-assemble-batch/** | informational | SKILL.md only, no test files exist | n/a | n/a | n/a |
| dev-extract-batch/** | informational | SKILL.md only, no test files exist | n/a | n/a | n/a |
| test:migrate-deploy-workers:typecheck | keep (policy) | RED at base: shutdown-core.ts:74-75,115 strict-null errors (narrowing across await); file not owned — flagged for shared leaf | n/a | n/a | bun run test:migrate-deploy-workers:typecheck |

## Wave-2 registration notes

Guards real guarantees but currently unregistered: all 8 remaining design-bootstrap-image-slots test files, dev-cf-pages-deploy tests beyond deploy-core (network-deploy, redeploy-reconcile, renderer-deploy-contract, regression, subroutines, offline-cloudflare self-test — smoke stays open/skipped), dev-cf-workers-setup setup-core, dev-cf-domain-purchase test + run-fixtures, pitch markdown-leak/motion-mount self-tests.

## Mapping table (removed/replaced rows)

| old check | replacement proof | seeded break | catching command | fails-seeded | passes-clean |
|---|---|---|---|---|---|
| helpers/manifest-validator.mjs + its two tests | manifest-validator.test.js (Ajv vs image-manifest.schema.json) | drop_path removed from golden fixture | bun test ./…/manifest-validator.test.js | yes (1 fail) | yes |
| primitives geometry/text pinned outputs | compositions + golden fixture tests | variant non-equality + golden bytes already asserted | bun test ./…/primitives.test.js | n/a (coverage kept) | yes |
| scaffold subroutine-spec prose grep | pipeline-contract halt/handoff tests | subroutine wording has no named consumer | bun test ./…/scaffold.test.js | n/a | yes |
| schema-and-data.test.js (file) | manifest-validator + pipeline-contract taxonomy halt | missing prompt-subject → IMAGE_BOOTSTRAP_TAXONOMY_DRIFT inside pipeline-contract | bun test ./…/pipeline-contract.test.js | yes (existing case) | yes |
| unchanged-output/run-fixtures.ts | deploy-core.test.ts gate-wiring loop (same 31 cases + url-equality + buildAtCommit) | flipped 01-clean-added-offer/expect.json pass | bun test ./…/deploy-core.test.ts -t 'gate wiring: 01-clean-added-offer' | yes (1 fail) | yes |
