# U7 verdicts — bootstrap per-scenario audit + cf/misc runner fix (F4)

Base: 23fe38631. Final head includes B's restorations (37134335d). "meta" = new two-failure runner-reporting test. Commands run from worktree root.

## design-bootstrap-image-slots/test — per-scenario

| file | scenario/assertion-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|---|
| compositions.test.js | 4-variant portable+deterministic emission | keep | real output contract (no script/href/font-face/data-uri; deterministic) | pass; only check exercising roundel/inline renderers |
| golden-fixtures.test.js | wordmark-stacked byte golden | keep | SKILL.md byte-deterministic output contract | pass; seeded = corrupt golden bytes (pattern proven on manifest fixture) |
| manifest-validator.test.js | golden manifest schema-accept | keep | image-manifest.schema.json is the consumer contract | pass |
| manifest-validator.test.js | negative manifest named errors | keep+extend | required/enum/additionalProperties contract; extended to assert drop_path required + stray_field rejected | combined schema seed fails on drop_path only; it does not prove tolerance coverage. Restored original tolerance assertions now fail each independent const-removal seed |
| manifest-validator.test.js | every advertised slot_id accepted | add | replaces schema-and-data static enum pin with behavior | pass |
| missing-version-json.test.js | version.json ENOENT surfaces | keep | missing input must fail loudly | pass |
| pipeline-contract.test.js | taxonomy parity / wired shape / byte-determinism / portability / drift+halt-before-write cases / slot-plan drift / token gate / synthetic sample / svg_only / targeted subroutines | keep | halts before output writes, byte determinism, advertised-output contract | 20/20 pass |
| primitives.test.js | string-builder escaping pins | keep | escapeText attr/text injection contract (security); nothing else asserts escaping | pass |
| primitives.test.js | geometric primitive fragment pins (roundedRect/circle/polygon) | keep | circle/polygon used by roundel compositions which have no byte-equivalence check; only emission contract for those primitives | pass |
| primitives.test.js | text/alignment pins (viewBox/centerOf/insetBox/baseline/letterSpacing/weight/textNode) | keep | centerOf/insetBox consumed by shared background topographic.mjs + dev-render-satellite renderers; textNode/letterSpacing feed all compositions | pass |
| scaffold.test.js | SKILL.md frontmatter greps (name/workspace/output_scope/argument-hint) | keep | output_scope/workspace/name parsed by hooks/infrastructure/skill-registry.ts at runtime; only static check | pass |
| scaffold.test.js | SKILL.md names targeted subroutine paths | keep | SKILL.md is the agent contract; the subroutine-path reference must resolve | pass |
| scaffold.test.js | SKILL.md five-input key greps | keep | doc-to-code fidelity for the loadHandoff five-key contract (behavior proven by pipeline-contract handoff test) | pass |
| scaffold.test.js | subroutine spec files exist | keep | docs are agent-executed contracts | pass |
| scaffold.test.js | spec prose greps (Files Touched, logo.svg, image-manifest.json, PAGE_SCHEMA_DRIFT) | open | doc-content fidelity, no consumer-named guarantee; delete would need A's no-guarantee-to-seed handling (F3); behavioral coverage already in pipeline-contract targeted-subroutines + drift cases | runs unchanged |
| schema-and-data.test.js | shared library version files pinned {version 1.0.0} | open (unchanged) | original assertions restored under D1; runtime stale-manifest rejection supplies no test-red proof replacing version-file pins | runs unchanged; clean schema-and-data suite passes |
| schema-and-data.test.js | manifest schema pins (schema draft/additionalProperties/tolerance consts/slot enum/drop_path) | open (unchanged) | original assertions restored under D1; positive golden validation does not prove rejection after a tolerance const is removed | each const-removal seed now fails the restored assertion; clean schema passes |
| schema-and-data.test.js | axis vocabulary cardinality floor | open | parameter-axis-vocabulary.json has NO runtime consumer (only this test reads it); SKILL.md + subroutines claim it is a model input - doc says consumed, code does not consume. Mismatch routes to A | runs unchanged |
| schema-and-data.test.js | background weights (rewritten) | replace | guarantee = weightedPick never returns a key missing from backgroundPatterns registry + solid band underrepresented; meaning-checked, not byte-pinned | seeded: weight key renamed to not-a-pattern yields FAIL; restored yields pass (weights-seeded.log / weights-clean.log) |
| slot-plan-parity.test.js | manifest byte-parity slot-plan-fed vs legacy | keep | byte-identical migration guarantee | pass |
| test/helpers/{fixture-loader,golden-file,library-version,schema-validator} | helpers | keep | consumed by kept tests | n/a |

## cf/misc sweeps — confirmation + changes

### dev-cf-pages-deploy/test

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| deploy-core.test.ts (45) | keep | ledger state machine, redaction, halts-before-mutation, liveness, atomic concurrency, deploy-index schema | pass |
| network-deploy.test.ts (8) | keep | multi-site ordering, NETWORK_INCOMPLETE, dist-hash skip, dry-run purity, STATUS failure recording | pass |
| redeploy-reconcile.test.ts (17) | keep | crash-recovery reconcile at every kill point, dist-drift halt | pass |
| renderer-deploy-contract.test.ts (12) | keep | artifact authority: refuses stale/tampered builds | pass |
| regression/concurrent-ledger-write.test.ts | keep | atomic JSON under concurrent writers (data integrity) | pass |
| subroutines/prep/pick-hosting-account.test.ts (4) | keep | account allocation = spend/quota guarantee | pass |
| subroutines/validation/liveness.test.ts (5) | keep | liveness contract | pass |
| offline-cloudflare/index.ts + self-test.test.ts (6) | keep | proves the offline wrangler/CF seam | pass |
| smoke/real-cloudflare.test.ts | open | operator-gated (CF_SMOKE_TEST=1), self-skips | skipped in suite |
| _helpers/** | keep | fixture infrastructure | n/a |

### dev-cf-workers-deploy/test

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| access-gate.test.ts (29) | keep | Access lifecycle, credential non-leak, truncation recovery - security/spend | pass |
| deploy-core.test.ts (~230 incl. gate-wiring loop over 31 unchanged-output cases, url-equality, buildAtCommit) | keep | workers deploy contract, review-widget CSP, repo provisioning, DNS cutover, join phases | pass |
| emdash-profile.test.ts (~49) | keep | emdash checker/renderers/cf-rest incl. pagination caps | pass |
| review-csp-cases.ts + review-evidence-types.ts | keep | shared case tables + type assertions for deploy-core | n/a |
| fixtures/unchanged-output case dirs | keep | inputs to gate-wiring loop + join materialization | pass |
| fixtures/{access-gate,emdash-project,static-baseline,artifact-authority-project} | keep | provenance documented, consumed | n/a |

### dev-cf-workers-setup/test

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| setup-core.test.ts (22: doctor readiness classes, smoke/provision handoff gates, MISSING_APPROVAL, GO_LIVE_REFUSED) | keep | approval + secret-handling guarantees | pass |

### dev-cf-domain-purchase/test

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| purchase-approval.test.ts (17) | keep | purchase approval gating, per-site caps, stale-approval halts - money | pass |
| run-fixtures.ts (31 cases: idempotency, candidate bounds/format, spend caps, semaphore quota, preflight aggregation, readiness, smoke gate, browser-core plan, CF error classes, halt inventory, atomic index/log writes, canonicalization, link extraction, retry wrappers, zone adoption halts, stableJson) | keep + runner fix | money/spend + halt-path guarantees. Runner was fail-fast: a thrown assert propagated out of run(), suppressing all later cases + the report; pass() and expectHalt() now record fail | pass post-fix; meta-test proves reporting |
| run-fixtures-meta.test.mjs (new) | add | criterion-3 proof: seeds two failing cases, asserts exit!=0 + both names | PASS: corrupted run reports both case failures |
| fixtures/{api,empirical,network} | keep | consumed | n/a |
| traceability-matrix.md | advisory | reviewer/operator mapping doc | n/a |

### dev-index-urls/scripts/test

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| index-urls-runner.test.ts (23: credit/spend guards, retry semantics, redaction, partial-submit ledger, EMPTY_URL_LIST) | keep | money guarantees | pass |
| _helpers/mi-rest-mock.ts | keep | fetch mock infra | n/a |

### dev-lens-connector/scripts

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| verify-connector-fixtures.ts (52 cases: partner/probe, upload gates, site identity, publish identity, resolve/handoff, gallery generator/presentation/CLI/materialization, staging+evidence, review-state, halt inventory) | keep + runner fix | halt-path contract owner. Per-case failures already aggregated, but a thrown exception (missing fixture, unexpected error) aborted run() before reportResults - nothing printed. run() now guards each case group and records it as a failure | pass post-fix; meta-test proves reporting |
| verify-connector-fixtures-meta.test.mjs (new) | add | criterion-3 proof: corrupts two fixtures in scratch copy, asserts exit!=0 + both case names | PASS: corrupted run reports both case failures |
| check-review-evidence.ts / stage-publish-set.ts / generate-gallery.ts / probe-mockup-host.ts | keep | exercised by fixture cases | pass |
| libraries/{connector-halt-codes,review-state}.ts | keep | exercised incl. halt-code inventory | pass |

### dev-build-redirects/scripts

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| redirect-contract/propose-map/review-and-freeze/emit-map.ts | keep | judged through registered test:redirect-continuity (tsc leg + 26 fixture cases) | pass |

### dev-create-pitch

| scenario-group | verdict | guarantee-or-reason | evidence |
|---|---|---|---|
| verify-pitch-motion-coverage.js --self-test | keep | loops cases counting failures; aggregates | pass |
| verify-markdown-leak.js --self-test | keep | 4 fixture cases, aggregates | pass |
| verify-pitch-motion-mount.js | keep | B's repair aggregates both cases + missing-violation detail; proven by runner-reporting test | pass |
| scripts/fixtures/** | keep | consumed by self-tests | n/a |

### Miscellaneous

| file | verdict | evidence |
|---|---|---|
| dev-assemble-batch/**, dev-extract-batch/** | informational | SKILL.md only, no tests |

## Mapping table (removed/replaced by U7)

| old check | replacement proof | seeded break | catching command | fails-seeded | passes-clean |
|---|---|---|---|---|---|
| schema-and-data: weights exact pins (6/10/24/100) | schema-and-data.test.js rewritten: keys-vs-backgroundPatterns registry + positive integers + solid band = min | weight key renamed to not-a-pattern yields FAIL | bun test ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js | yes (weights-seeded.log) | yes |

## Runner fixes (criterion 3)

| runner | before | after | meta-test |
|---|---|---|---|
| dev-cf-domain-purchase/test/run-fixtures.ts | thrown assert propagated, killed run(), suppressed report + later cases | pass()/expectHalt() record fail; all cases + summary reported | run-fixtures-meta.test.mjs (new file) |
| dev-lens-connector/scripts/verify-connector-fixtures.ts | unexpected throw aborted run() before reportResults | each case-group guarded; exceptions recorded as named failures | verify-connector-fixtures-meta.test.mjs (new file) |

## For A (wave-2 / registration)

- Register meta-tests (new names requested): 'bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs' and 'bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures-meta.test.mjs'.
- Open rows needing A's judgment: axis vocabulary (doc claims model input, no code consumer - SKILL.md/subroutine doc drift or dead data), scaffold spec-prose greps (delete candidate, no guarantee to seed), cf smoke test (operator-gated).
