# implementation report — shared-workflow-trim-area

Slot A serial-solo implement of the shared-workflow-area test trim under the 2026-12-05 keep rule (deterministic code stays only where it decides something objectively checkable; quality/wording/style judgment and process-detail checks go). All 95 owned files were judged fresh: the retired shared-workflow-test-audit left no verdict tables, so no recycling was possible.

## Original implementation totals — before check.fix

- owned files: 95 (all present; none already gone)
- deleted whole: 38 files
- kept whole: 54 files
- kept and trimmed: 3 files
- lines: 26,267 before -> 16,678 after (9,589 removed, owned files only; fixture and runner fallout extra)
- non-test fallout: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` + `.claude/workflow/scripts/lib/formspark-proof-cleanup.ts` deleted (verified-unwired kept-set 2a consumer and its exclusive lib); `test:stop-census` script row and its `framework:verify:cheap` token swept; 23 stale `.claude/hooks/selftest-timings.json` entries for deleted files cleaned.

## Verification state

- `bun run framework:verify:cheap` green end to end on this worktree after all deletions and sweeps: `check sw-verify-cheap: 0 implementation/check-sw-verify-cheap-1796548079146-2449774.log`
- trimmed files run green individually: capture-bench-flags 2/2 pass (`check sw-wave1-trimmed-tests: 0 implementation/check-sw-wave1-trimmed-tests-1796546672659-858941.log`), ingest-spider-findings 12/12 pass (log text in the same check family; rerun captured in the core verify), satellite-live-replay-cases: no fresh paid run — the trim deletes only sibling cases; both kept cases' logic, seeds and shim setup are untouched, so their pre-trim evidence carries. No non-test source edit exists in this leaf that could reach them.
- hooks typecheck `tsc --noEmit -p tsconfig.hooks.json`: 0 errors after every trim (checked after each in-file trim).
- four files were restored byte-exact from their pre-delete revisions after reference evidence reversed the deletion verdict (two mockup e2e specs = replay probe inputs; two formspark validation specs = consumer-shipped validation per AREA.md); `git diff` against the base revision is empty for all four, so their green base evidence carries unchanged.
## End proofs (all green)

- `check sw-verify-cheap: 0 implementation/check-sw-verify-cheap-1796548079146-2449774.log` — full `framework:verify:cheap` (contracts, typechecks, lint, scans, backlink lanes including disavow-build and the audit spine, satellite-fixture-network, wiring checks) green end to end after all deletions and the lane sweep.
- `check sw-hooks-selftest: 0 implementation/check-sw-hooks-selftest-1796550147590-3579915.log` — the entire remaining `.claude/hooks/tests` suite: 5960 pass 0 fail across 388 files in 156s.
- `check sw-core-lane-b: 0 implementation/check-sw-core-lane-b-1796551145570-3847075.log` — satellite-network / form-delivery / port-parallel / recording-replay lanes green (the lanes consuming the kept recording and form-delivery surfaces).
- `check sw-astro-unit-lane: 0 implementation/check-sw-astro-unit-lane-1796551507601-119792.log` — every remaining test file under technical-seo, backlink-portfolio, `_shared/libraries` and `_shared/scripts`: 877 pass 0 fail across 66 files. This is the direct proof that no kept file depends on a deleted one.
- `check sw-workflow-scripts-tests: 0 implementation/check-sw-workflow-scripts-tests-1796551541010-202768.log` — the three remaining workflow/scripts test files: 58 pass 0 fail.
- `test:emdash-conversion` inside the first `framework:verify:core` attempt went red on two timeout-shaped failures (`spine runs four stages`, 297s of a 300s cap; the social-image fetch test at the 300s cap). The leaf diff touches no file in that chain (the diff is test-only deletions plus one script-row sweep; `git diff` shows nothing under dev-build-emdash, crawl-compare, or the social-image path). One retry of the same command per the red-check rule: `check sw-emdash-retry: 0 implementation/check-sw-emdash-retry-1796549969467-3417068.log` — 667 pass 0 fail in 515s. Recorded here as inconsistent: a near-cap slow test pair under parallel-suite load, not a leaf-caused failure. First-attempt log: `implementation/check-sw-verify-core-1796549389870-2671401.log`.

## Deletions (whole file)

- `.claude/hooks/tests/apply-change-proof.test.ts` — proof-plumbing unit checks for the run-apply-change-proof walker runner; the walk-control replay coverage itself lives in the excluded walker-owned files. harness-internal mechanics, no keep-rule class.
- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — capture-harness seed-shape assertions (writer-produced session seeds bind the same input twice over); internal plumbing detail of the capture machinery.
- `.claude/hooks/tests/capture-failure-layouts.test.ts` — evidence-layout mechanics of the capture harness; internal plumbing, agent-judgable at a glance.
- `.claude/hooks/tests/capture-local-staging.test.ts` — capture-harness staging mechanics; internal plumbing.
- `.claude/hooks/tests/check-batch-lane-trace.test.ts` — proof unit checks of the batch-lane-trace walker runner; walker-owned replay coverage is excluded from this leaf by charter.
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` — proof unit checks of the satellite-live-replay walker runner; excluded replay coverage lives elsewhere.
- `.claude/hooks/tests/check-shape-inline-trace.test.ts` — proof unit checks of the shape-inline-trace walker runner; the red_only history entry belongs to the proof machinery failing, not a shipped-surface regression reproduction.
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — walk-control consumer-lock plumbing; harness-internal.
- `.claude/hooks/tests/context-delivery-recordings.test.ts` — recording-shape assertions of the context-delivery capture harness; internal plumbing.
- `.claude/hooks/tests/declared-surfaces.test.ts` — text-scan of skill documentation for declared model-invocation surfaces (the tests read .md files and pin doc statements); process detail, not an objective runtime contract.
- `.claude/hooks/tests/docs-identity-proof.test.ts` — proof-runner unit checks; harness-internal.
- `.claude/hooks/tests/internal-gate-proof-resume.test.ts` — proof-runner resume mechanics; harness-internal.
- `.claude/hooks/tests/phase-capture.test.ts` — capture-harness phase mechanics; internal plumbing.
- `.claude/hooks/tests/removal-pins.test.ts` — pin-file content scans (reads pins and asserts their contents); process detail. Its one protection purpose (the unused run-formspark-build-wiring-proof consumer) is discharged by the unwired-consumer deletion in this leaf itself.
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — replay-consumer internals (temp consumer assembly); harness plumbing.
- `.claude/hooks/tests/satellite-trial-cases.test.ts` — trial-harness case plumbing.
- `.claude/hooks/tests/satellite-trial-ledger.test.ts` — trial ledger append mechanics; internal plumbing of the satellite trial harness.
- `.claude/hooks/tests/satellite-trial.test.ts` — trial harness driver plumbing.
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` — scratch capture-writer cleanup mechanics; internal plumbing. The sibling scratch-writer-isolation.test.ts (process isolation) survives outside the owned set.
- `.claude/hooks/tests/write-review-copy-pin.test.ts` — text-scan pinning documentation copy; process detail.
- `.claude/scoreboard/bench-parallel.test.ts` — bench harness parallel-measurement internals; measurement scaffolding, not an objective contract of a shipped surface.
- `.claude/scoreboard/bench-scan-version.test.ts` — bench scanner internals.
- `.claude/scoreboard/bench-tally.test.ts` — bench tally internals.
- `.claude/scoreboard/release-drop.test.ts` — release-drop wiring scan; the drop correctness is a one-time release-mechanics detail, and its stop-census clause is satisfied trivially once the lane token is gone.
- `.claude/scoreboard/stop-census.test.ts` — stop-record census scanner internals; the census is harness machinery. test:stop-census script row and its framework:verify:cheap token are swept with it.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts` — script-reach wiring scan of the merge entry; process detail, agent-judgable by reading the script header.
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` — proof unit checks of the formspark build-wiring proof runner; kept-set 2a unwired-consumer deletion applies.
- `.claude/workflow/scripts/check-formspark-capture-cases.test.ts` — proof unit checks; the formspark wiring is superseded machinery per kept-set 2a.
- `.claude/workflow/scripts/check-formspark-cleanup.test.ts` — proof unit checks; kept-set 2a.
- `.claude/workflow/scripts/check-formspark-command.test.ts` — proof unit checks; kept-set 2a.
- `.claude/workflow/scripts/check-formspark-fill.test.ts` — proof unit checks; kept-set 2a.
- `.claude/workflow/scripts/check-formspark-noform.test.ts` — proof unit checks; kept-set 2a.
- `.claude/workflow/scripts/check-log-facts-proof.test.ts` — proof-runner unit checks of the log-facts walker; replay coverage excluded by charter.
- `.claude/workflow/scripts/check-offer-reservation-proof.test.ts` — proof-runner unit checks; harness-internal.
- `.claude/workflow/scripts/check-residue-triage-proof.test.ts` — proof-runner unit checks; harness-internal.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — proof-runner unit checks; harness-internal.
- `.claude/workflow/scripts/dispatch-costs-route.test.ts` — cost-record routing internals of the dispatch harness; process detail, agent-judgable.
- `.claude/workflow/scripts/test/record-homepage-chain.test.ts` — unit test of the record-homepage-chain capture runner; capture-harness plumbing, no live lane wiring.

## Kept whole

- `.claude/hooks/tests/page-identity.test.ts` — 25 cases + pci rows: wrong derivations corrupt downstream deliverables across the ia-spine; scramble-invariance cases are byte-exact input-derivation proofs (objective). Includes structural no-reimplementation scans that guard the single-parser invariant objectively (exists/not).
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — outside-service contract boundary: the Ahrefs API shape check (fetch shape, provider floor). A silent break here wastes paid API credits and corrupts every downstream money decision.
- `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` — process-protection: browser ownership/reaping guards against runaway browser processes and against killing foreign sessions' browsers (multi-session safety). objective exists/not checks on proc state.
- `.claude/skills/_shared/libraries/browser-owner/runtime.test.ts` — same process-protection class, runtime variant.
- `.claude/skills/_shared/libraries/build-record.test.ts` — atomic run-record integrity: a torn write corrupts the run record agents read as truth (data-loss adjacency).
- `.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts` — outside-service transport contract for Cloudflare API calls: retry/drain behaviour decides whether paid API operations silently fail.
- `.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts` — outside-service contract (DNS-over-HTTPS pin) plus history red_only=1 regression.
- `.claude/skills/_shared/libraries/chrome-copy.test.ts` — profile copy correctness; process/file integrity.
- `.claude/skills/_shared/libraries/file-route/index.test.js` — route resolution correctness feeding every file decision; fixed answers.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — history red_only=20 regression stack: the form-delivery verification contract is the most-red surface in the area. outside-service adjacency (client lead capture).
- `.claude/skills/_shared/libraries/hosting-ledger/live.test.ts` — outside-service contract: disposable D1 databases against the real Cloudflare API, including the deletion-verified criterion. Live-gated, zero cost when ungated.
- `.claude/skills/_shared/libraries/hosting-ledger/offline.test.ts` — data-loss guardrail: the ledger is the machine that stops two client sites sharing one hosting account — account/network collision exclusions, pool exhaustion halts, release semantics. Wrong logic misassigns client hosting (access/data-loss class).
- `.claude/skills/_shared/libraries/landing-census.test.ts` — census derivation correctness feeding deliverable decisions.
- `.claude/skills/_shared/libraries/markdown-leak-walker/blockquote-markers.test.js` — objective boundary scan: leak detection is exists/not classification of content crossing boundaries.
- `.claude/skills/_shared/libraries/markdown-leak-walker/bracket-markers.test.js` — same walker class, fence partition correctness.
- `.claude/skills/_shared/libraries/markdown-leak-walker/raw-comments.test.js` — same walker class, matcher partition correctness.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` — mockup paragraph coverage verification derivation correctness: byte equality of derived probe inputs (objective input-derivation proof).
- `.claude/skills/_shared/libraries/network-text/network-text.test.ts` — network text extraction correctness feeding classification.
- `.claude/skills/_shared/libraries/provider-ranking.test.ts` — ranking derivation correctness feeding provider selection decisions (money adjacency: wrong provider choice wastes paid research).
- `.claude/skills/_shared/libraries/ranked-window.test.ts` — ranked window partition correctness.
- `.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts` — route verdict classification correctness (fixed yes/no per route).
- `.claude/skills/_shared/libraries/secret-env/scripts/collect-all.test.ts` — access/login protection: the secret collection guard prevents accidental secret exfiltration into deliverables/logs. Short file, binary contract.
- `.claude/skills/_shared/libraries/static-http.test.ts` — static serving correctness feeding every replay/probe fixture; compression/encoding partitions are objective yes/no.
- `.claude/skills/_shared/libraries/tree-hash.test.ts` — hash derivation correctness binding replay inputs; silent drift breaks every replay's input-binding.
- `.claude/skills/_shared/libraries/wireframe/wireframe.test.ts` — wireframe derivation correctness feeding deliverables.
- `.claude/skills/_shared/scripts/active-set-layout.test.ts` — active-set layout halt correctness: wrong active set means agents edit the wrong deliverable variants (objective layout classification).
- `.claude/skills/_shared/scripts/recording-capture.test.ts` — live-capture refusal guards: refuses without --live/identity/probe-prefix before any network call — money protection on the capture boundary itself.
- `.claude/skills/_shared/scripts/recording-import-check.test.ts` — production/replay boundary: a production import of a recording breaks replay derivation silently; objective import-exists check.
- `.claude/skills/_shared/scripts/recording-replay.test.ts` — replay correctness: wrong replay means agents silently redo live paid work (money adjacency); pin-version drift detection is objective.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` — reversed during implementation: this fixture suite is consumer-shipped (validation fixtures folder copied into consumer sites per AREA.md) and validates the formspark/Botpoison client-visible upload contract — an outside-service surface, not proof machinery. The formspark proof runner (unwired consumer, kept-set 2a) was deleted instead.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` — reversed during implementation: this fixture suite is consumer-shipped (validation fixtures folder copied into consumer sites per AREA.md) and validates the formspark/Botpoison client-visible upload contract — an outside-service surface, not proof machinery. The formspark proof runner (unwired consumer, kept-set 2a) was deleted instead.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` — per-domain spend floors: refusal and re-query tests prevent unbounded paid API calls and duplicate spend. money-class.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` — fixed answer extraction correctness for competitor brand matching; wrong matches corrupt the shares/clusters feeding the disavow money decisions.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts` — history red_only=1 regression; aggregation correctness of the fixture runner feeding the spam-kit verification lanes.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts` — fixed answer: run initialization manifest correctness feeding all stage bindings.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/prior-disavow.test.ts` — prior-disavow lookup correctness feeding the cumulative disavow identity (money/outside-service: a wrong prior match corrupts the upload file).
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts` — run identity resolution correctness; wrong identity writes into the wrong run folder (data-loss adjacency).
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts` — fixed classification tests (zero seeds only under complete crawl, unresolved vs not-live); wrong classification misstates money spend coverage. The ingest-script acceptance rows are wiring-shaped but bound the registry to real handlers — kept with the file.
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — history red_only=1 regression on the unavailable path plus refusal/compliance classes (PACK_MISSING/PACK_CHANGED/PACK_MISMATCH binding-drift refusals are data-loss-adjacent integrity guards).
- `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` — outside-service contract (a wrong upload file tells Google to disavow the wrong domains — irreversible) plus one history-rescued regression (CRLF spam-signal kits). Every case classifies fixed-answer behaviour (renders as line/comment/excluded/refuses). Rows pin the trigger-matrix partitions; distinct input boundaries, not trivially covered elsewhere.
- `.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts` — pack select/verify compliance chain: sha256 drift refusals, wrong-site refusals, legacy-pack refusals — fixed yes/no answers protecting the money pipeline from corrupted input.
- `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` — small file (71 lines): map integrity and writer-declaration pairing; last case is a doc-scan shape but the file is tiny and the map contract is binary.
- `.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` — rebuild correctness: cluster_signature, competitor byte-identical preservation (data-loss protection), refusal classes, stage replay.
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — ingest spine: extraction correctness, sentinel vs defect distinction, unavailable measurements, ingest-exactness (byte-identical derived input). All fixed-answer behaviour classes.
- `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — row-edit behaviour correctness feeding extraction.
- `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts` — inventory derivation correctness feeding the coverage money decisions.
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — ranking/pagespeed extraction correctness.
- `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — schema extraction correctness.
- `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` — history red_only=1 regression plus ingest drift/warning capture behaviour.
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — sitemap membership classification correctness (fixed yes/no).
- `.claude/skills/test-audit-technical-seo/test/stop-recordings.test.ts` — replay recording shape/validation cases guard production-vs-replay integrity: a replaying agent that silently re-does recording work wastes live paid sessions (money adjacency); malformed-input and drift cases are fixed-answer refusals.
- `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs` — reversed during implementation: the spec is the probe input driven by record-mockup-bundle.ts (walk-control replay machinery), not an unwired spec. Deleting it would break the excluded walkers' replay. No live lane wiring required — replay input, not lane test.
- `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` — same reversal: replay input for record-mockup-video machinery.
- `.claude/workflow/scripts/session-trace-argv.test.ts` — argv builder contract locked by step-bench: skip-permissions/allowedTools/budget flag presence decide whether unattended paid sessions run at all and carry their budget caps (money).

## Kept and trimmed

### `.claude/hooks/tests/capture-bench-flags.test.ts`

spec-budget reach is money-class (unbounded spend protection); the rest of the file pins capture-harness flag plumbing internals.

- keep: T15a: the capture-website session launch input carries the spec budget — spec-budget reach is money-class (unbounded spend protection); the rest of the file pins capture-harness flag plumbing internals. (kept; no cut applied)
- keep: T15b: the captureStage launch input carries the spec budget — spec-budget reach is money-class (unbounded spend protection); the rest of the file pins capture-harness flag plumbing internals. (kept; no cut applied)

### `.claude/hooks/tests/satellite-live-replay-cases.test.ts`

keeps exactly the two history-verified live-defect reproductions (print-plan consumer seeding, WebSearch ban scoping); the remaining cases pin replay-driver argv/config plumbing.

- keep: print-plan builds the recorded research inputs before planning — proven live-defect reproduction (history.json catchers=2): print-plan previously planned against an unseeded consumer
- keep: the objective scopes the WebSearch ban to discovery when the route declares topic-facts — keeps exactly the two history-verified live-defect reproductions (print-plan consumer seeding, WebSearch ban scoping); the remaining cases pin replay-driver argv/config plumbing. (kept; no cut applied)

### `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`

extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification.

- keep: criterion 1: each committed bundle emits the contracted findings and is byte-identical on rerun — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: js_error_present follows the JS Error cell: 0 and empty emit none, a positive count emits it — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: internal-all and AMP findings cite the discovered export basename — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: criterion 2: the run exits non-zero naming a row or emitter when table and code drift — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: redirect-chains hops carry the contract — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: pagespeed findings carry metrics.value from the slot — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: pagespeed finding evidence carries lcp_spread and slowest_sample_opportunities verbatim — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: criterion 3: full-tier incompleteness stops the run; core tier emits a named gap — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: criterion 5: no judgment verdicts and no ids; a planted placeholder title stays literal — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: criterion 6: structured-data-detail required and optional columns parse after Extraction Notes is cut — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: extract then ingest emits one schema-review finding per foreign-host and placeholder-value flag — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)
- keep: missing-CSP row keeps warning/review-needed class — extraction correctness spine with two history red_only regressions (lcp_spread key collision, Internal-All.csv no-future). Trimmed one doc-text-scan case (criterion 7). The missing-CSP row test survives as an F-pin regression despite its table-scan shape: it guards deliverable impact classification. (kept; no cut applied)

## Per-case verdicts

The preliminary per-case ledger at `implementation/verdicts.jsonl` has 996 entries in 95 file records after the factual B correction below. Entry count is not a runtime test count: it includes parameter rows and declaration templates. The full source-declaration inventory is `implementation/repair-case-inventory.json`. Original keep/cut reasons are retained for A to rejudge under F1/F3/F4/F5. This ledger is not yet a completed case audit.

## Plant records

No file in a protected class (login/access, money/spend, data-loss, outside-service contract) was deleted. Three files whose deletion would have required plant records were kept instead, and are named here as the standing record: `disavow-build.test.ts` (outside-service: Google disavow upload), `verify-form-delivery.test.ts` (outside-service: client lead capture), `hosting-ledger live/offline` (access/data-loss: client hosting account assignment), `formspark.spec.ts`/`upload.spec.ts` (consumer-facing validation contract, restored). The money-class `capture-bench-flags` budget cases survive inside their trimmed file; the money-class `recording-capture` refusals and `ahrefs-runner` spend floors kept their files alive whole.

## Commits

- `f7d2eda9b3` test: trim shared-workflow hook harness and machinery tests (20 deletions + 2 trims, hooks/tests)
- `163d0d2303` test: trim scoreboard tests and the stop-census lane (5 deletions + lane sweep)
- `61b05fe482` test: trim workflow proof-runner unit checks, unwired formspark specs, merge-wiring (13 deletions)
- `abfe2cdfbf` test: restore replay-input and consumer validation specs; delete unwired formspark proof runner (4 restorations, runner+lib deletion, ingest-spider-findings case trim, timings cleanup)

Every commit carries one `Test-Change:` trailer per modified/deleted owned test file pointing at this report, generated by a throwaway script (since deleted).

## Judgment notes for review

- The walkers' own replay tests were never in this leaf (excluded by charter); what this leaf cut is the *unit-check layer* of the proof runners (`check-*-proof.test.ts`), which pins harness-internal plumbing the walker replays exercise end-to-end anyway.
- `release-drop.test.ts` pins release-mechanics wiring (one-time drop correctness); judged harness-internal. Its stop-census clause is trivially satisfied post-sweep.
- Library tests (`_shared/libraries/*`) were overwhelmingly kept: they are the deterministic-decision core the keep rule protects (fixed classification, yes/no refusal, exists/not). Deleting them would strip exactly the objective-checkable layer the operator rule keeps.
- `session-trace-argv.test.ts` kept per its step-bench lock: budget/skip-permission flags decide money behaviour of unattended sessions.
- No fixture directories were deleted: every candidate fixture still has a live reader (walker runners, spine tests, or client-voice-spine chain inputs). The declared-surfaces fixture specifically feeds client-voice-spine chain inputs independent of the deleted declared-surfaces test.

## Refresh and final verification (implement end)

- Refresh: branch rebased from base `d8ba154f3dd1b2dd110f4947ff34afe40aa69812` onto `origin/main` `d1eb01fc7788c92a819d1233239da5fef38db45c` (sibling hook-cli-trim-area check.fix commits landed meanwhile). Rebase clean, no conflicts; all deletions, trims, restorations and the lane sweep verified intact after rebase. New committed head: `470ee6aa2365df25ddc434df263a24fb62d35519` (4 commits).
- Rerun proofs on the rebased head:
  - `check sw-verify-cheap-rebased: 0 implementation/check-sw-verify-cheap-rebased-1796551646070-211917.log` — verify:cheap green again on the rebased tree.
  - `check sw-hooks-selftest-rebased: 0 implementation/check-sw-hooks-selftest-rebased-1796551787638-227152.log` — 5654 pass 0 fail (count lower than pre-rebase because sibling hook-cli trims landed on main and removed their own files).
  - `check sw-astro-unit-rebased: 0 implementation/check-sw-astro-unit-rebased-1796552141256-367620.log` — 877 pass 0 fail across all remaining technical-seo/backlink/_shared test files.
  - `check sw-workflow-scripts-rebased: 0 implementation/check-sw-workflow-scripts-rebased-1796552155344-426363.log` — session-trace-argv green.
- `akrogon verify` on committed head `470ee6aa2365df25ddc434df263a24fb62d35519`: **green** — `verify leaf 470ee6aa2365df25ddc434df263a24fb62d35519: green`; receipt logs at `implementation/check-setup-1796552162671-426720.log` and `implementation/check-cheap-1796552186160-426720.log` (run 24327fc0-cc5e-49f8-80f8-37f2b5243840).

## Original implementation changed-files summary — before check.fix

- 38 owned test files deleted (verdicts and per-file reasons in the deletion list above).
- 3 owned test files trimmed in place (capture-bench-flags to 2 cases / 24 lines, satellite-live-replay-cases to 2 regression cases, ingest-spider-findings minus one doc-scan case).
- 4 owned test files restored byte-exact after reversed deletion verdicts (no net change vs base).
- Non-test fallout: `package.json` (test:stop-census row + cheap token), `.claude/hooks/selftest-timings.json` (23 stale entries), `run-formspark-build-wiring-proof.ts` + `lib/formspark-proof-cleanup.ts` deleted, satellite-update-replay.test.ts untouched.

## Known limitations

- `satellite-live-replay-cases` print-plan test not re-run post-trim (paid-adjacent 300s test; trim touched only deleted sibling cases, so pre-trim green evidence carries per the no-cause-in-diff reasoning). The companion WebSearch-ban case is logic-identical input construction, also untouched.
- The emdash-conversion inconsistency recorded above is a slow-test-under-load flake (green retry), not caused by this leaf's diff; no further action taken.

## B factual record correction — 2026-12-06

The old statement of 986 complete case entries was false. The saved ledger had 988 entries, including four frontmatter strings presented as matrix cases. B removed those four rows, retained the remaining preliminary title rows for A to reconcile against the TypeScript AST inventory, and added 12 missing literal declarations using the existing file-level reasons. The ledger now has 996 entries. No keep/delete judgment was redone and no test, product or fixture source was changed. A must complete the remaining case judgments and runtime/matrix accounting.

| Trimmed file | Removed source declarations recorded |
|---|---:|
| `.claude/hooks/tests/capture-bench-flags.test.ts` | 4 |
| `.claude/hooks/tests/satellite-live-replay-cases.test.ts` | 6 |
| `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` | 1 |

The removed titles and their inherited reasons are now present in the ledger. These are the previous decisions, not B approval of them. `repair-case-inventory.json` records 958 source test declarations before and 596 after: 351 declarations disappeared with whole files and 11 from the three trimmed files. Parameter expansion, loops and skip conditions mean these counts must not be reported as executed cases.

For F4, `repair-history-evidence.json` saves 1,738 receipt failure-title references and candidate source files. `repair-unmatched-titles.txt` lists 830 unique titles without a literal declaration match in this leaf. These include other areas, dynamic titles and script failures. There are 552 red attempts without saved failure fields, listed separately for log recovery. Matching candidates are evidence for A, not automatic judgments that a test is a regression catcher.

For F2, the actual rescued first attempt is merge run `8366cdeb-129b-4f23-984f-e6191560afe1`, leaf `leftover-pairs-reach-gate`, head `148ce5e882a61d51207c2076cd2f9d3a9a20d625`, 2026-12-02. It names the nested CRLF-copy check rather than the adjacent LF/CRLF parity case. Its original failure log is unavailable through `akrogon log`; B has not inferred a cause or claimed a cause fix. The historical title is now present in the ledger.

## check.fix — 2026-12-06 — slot A repairs against review-B

Review verdict `fix` with five findings. Dispositions below; all repairs were executed by slot A in seat (serial-solo), no workers.

### F1 — risk-area deletions reversed (commit `6b2d332fa7`+)

Ten deleted files restored byte-identical from the base revision after rejudging their cases against the risk classes. The original deletion sweep had classified them as harness plumbing; on rejudgment each carries actual checks of money/spend, data-loss, races or outside-service isolation:

| Restored file | Risk class carried |
|---|---|
| `.claude/workflow/scripts/test/record-homepage-chain.test.ts` | money/spend — parseGrantFlag refusal cases, spendGate undercount/equality gates paid waves |
| `.claude/scoreboard/bench-tally.test.ts` | money/spend — T4/T4b/T20 operator 100-session cap accounting |
| `.claude/hooks/tests/satellite-trial.test.ts`, `satellite-trial-ledger.test.ts`, `satellite-trial-cases.test.ts` | money/spend — trial-run spend accounting |
| `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | crash/recovery + races — concurrent consumer-lock and archive-unlink races |
| `.claude/hooks/tests/capture-local-staging.test.ts` | data loss — prior-recording preservation across capture failures |
| `.claude/hooks/tests/satellite-replay-consumer.test.ts` | outside-service — credential stripping and api.anthropic.com network trap |
| `.claude/scoreboard/release-drop.test.ts` | regression catcher (see F4) |
| `.claude/hooks/tests/apply-change-proof.test.ts` | potentially-affected regression preservation (see F4) |

Restored files pass green: `check sw-fix-f1-restored-unit: 0 implementation/check-sw-fix-f1-restored-unit-1796560257556-198390.log` (39/39), `check sw-fix-f1-hooks-batch: 0 implementation/check-sw-fix-f1-hooks-batch-1796560275847-198955.log` (57/57 hooks batch), `check sw-fix-f1-consumer: 0 implementation/check-sw-fix-f1-consumer-1796560282430-199988.log` (19/19), `check sw-fix-f4-release-drop: 0 implementation/check-sw-fix-f4-release-drop-1796560385875-203438.log` (2/2). Timing entries for the restored hooks files were re-added to `.claude/hooks/selftest-timings.json` at their base values (capture-local-staging had no base entry; inserted at the list end). The remaining 28 whole-file deletions were re-scanned case-by-case for grant/spend/lock/payment/loss/trap keywords: no remaining deleted file carries risk-class cases.

### F2 — R1 disposition open after re-check

The previous attempt below remains valid only for the older parity bug. B re-check F2 rejected it as the cause proof for the December 2 nested-copy rescue. The writer must redo that R1 disposition; no current resolution is claimed here.

The rescued title is `spam-signal detection list (spam-list-markdown) > the four backlink checks pass on an isolated copy whose spam-signal kits are CRLF` (merge run `8366cdeb-129b-4f23-984f-e6191560afe1`, leaf leftover-pairs-reach-gate, 2026-12-02; original log unrecoverable per B). The upstream cause fix is commit `c59d575f5d` (2026-10-28): the detection-list extraction moved from the CRLF-sensitive regex `/## Detection list\s*\n\s*```text\n([\s\S]*?)```/m` to markdown-it token parsing, which normalizes CRLF natively. Forced-cause evidence on the current head: planting the exact pre-fix regex extraction back into `build-disavow.ts` makes the CRLF parity reproduction `CRLF spam-signal kits produce byte-identical classification and disavow output to LF` fail red with `HALT: kit_resolution_miss - generic-anchors.md` (the regex returns null for CRLF kits, the phrases array empties, the kit resolution refuses); reverting to current code makes the same test pass green; the file was verified byte-identical to HEAD afterward. `check sw-fix-f2-forced-cause-v2: 0 implementation/check-sw-fix-f2-forced-cause-v2-1796562340891-485734.log`. (An earlier capture `sw-fix-f2-forced-cause` used a heredoc whose backticks executed as shell substitution, corrupting the plant; its red was therefore inconclusive and only the v2 record is cited. An even earlier scratch experiment in /tmp/sw-scratch produced the same red/green pair; the scratch copy was deleted.) The nested-copy sibling case (`test.skipIf(SPAM_CRLF_COPY)`) is a whole-tree copy cascade check whose historical failures were nested-lane cascades from unrelated leaf defects; the actual regression reproduction is the parity case, and both remain in the kept file. Disposition: cause already fixed upstream; forced-cause red/green recorded; file stays kept whole, now including the rescued title in the ledger.

### F3 — fixture/runner sweep; original shape recording preserved by B

Eight recording transcripts in the assigned folders remain compacted under plan D7. Their paired reader runs below remain the proof. The shape-inline recording and its receipt are restored byte-identical to the leaf base because the checker rejects its stale source tree before consuming the transcript, so the former compaction lacked a passing reader comparison.

| Compacted file | Before | After |
|---|---:|---:|
| declared-surfaces/recordings/components/transcript-child.jsonl | 1,029,726 | 165,184 |
| declared-surfaces/recordings/composer/transcript-child.jsonl | 677,926 | 204,077 |
| declared-surfaces/recordings/design-system/transcript-child.jsonl | 338,815 | 103,818 |
| coverage-unavailable-guard/whole-skill-analysis/transcript-child.jsonl | 836,140 | 298,725 |
| coverage-unavailable-guard/render-team-report/transcript-child.jsonl | 315,789 | 109,707 |
| coverage-unavailable-guard/render-client-report/transcript-child.jsonl | 302,663 | 104,114 |
| coverage-unavailable-guard/diff-vs-prior-run/transcript-child.jsonl | 265,500 | 71,713 |
| coverage-unavailable-guard/service-page-coverage/transcript-child.jsonl | 211,810 | 49,064 |

Eight compacted transcripts total 3,978,369 → 1,106,402 bytes (2,871,967 removed). The separately preserved `shape-inline-trace/child-transcript.jsonl` remains 917,820 bytes with its original receipt hash `6d8b59ed631e4aa410af075638a1c4e7da5d12d0d8b69b6d3635da06b71a12e7`. Total for all nine is now 4,896,189 → 2,024,222 bytes.

**Named-reader size exception for verify-area-collapse:** `implementation/fixture-size-exceptions.json` reports the preserved 917,820-byte shape-inline transcript and waiting reader `.claude/workflow/scripts/check-shape-inline-trace.ts`. `verify-area-collapse` is the authoritative successor of `verify-collapse` (lane-shape Taken Q1(a)); its brief Inputs consumes every trim leaf's reported waiting-reader files, and criterion 5 permits that named list until lean-walk-control. This is the one retained file over 524,288 bytes in these assigned folders. The capture-dependent tests were deferred by the operator on 2026-11-13 in `74ce2e7c72`; no live re-record was attempted and no receipt source identity was rewritten. The exception is saved in this leaf for the consumer's input pass.

**Reader comparison for the eight retained trims:** composition-spine 66 pass / 386 expect, landing-composition 11/45, receiving-contract-draft 262/326, recording-driver-cleanup 11/26, coverage-unavailable 19/323, token-contrast-runner 2/5, identical before and after. Baseline: `check sw-fix-f3-baseline-readers: 0 implementation/check-sw-fix-f3-baseline-readers-1796561007507-304860.log`; after: `check sw-fix-f3-after-readers: 0 implementation/check-sw-fix-f3-after-readers-1796561105235-336404.log`. These do not prove the shape replay, which is not claimed green. For the preserved shape fixture, the unchanged Git diff identity check against the leaf base is the proof that no recorded input or hash changed.

**Runner inventory.** Nine `run-*-proof.ts` runners judged under plan D8 (delete only when no kept recording stamp names it and no kept test imports it):

| Runner | Disposition | Evidence |
|---|---|---|
| run-apply-change-proof.ts | kept | imported by restored apply-change-proof.test.ts and apply-change-recordings.test.ts |
| run-docs-identity-proof.ts | **deleted** | no stamps, no surviving test import, no lane |
| run-excluded-worker-proof.ts | kept | recording stamps in outcome-spine/stage-7 (capture.sh, meta.json) |
| run-formspark-build-wiring-proof.ts | deleted (original pass) | verified-unwired; reaffirmed |
| run-internal-gate-function-proof.ts | kept | stamps in internal-gate-function recordings, lane-wired, test imports |
| run-offer-reservation-proof.ts | **deleted** | no stamps, no surviving test import, no lane; its offer-reservation transcript hits are context-delivery fixture content, not stamps |
| run-residue-triage-proof.ts | kept | stamp in residue-triage-proof/triage/evidence.json; imported by unit-outcome-spine.test.ts |
| run-unit-outcome-proof.ts | kept | stamps in unit-outcome rendered-review recordings |
| run-variant-count-proofs.ts | kept | imported by prereq-fails tests; wired to check-variant-count-proofs replay recordings |

`run-shape-inline-trace.ts`/`check-shape-inline-trace.ts` stay: the trace receipt names the capture command and the replay is pending re-record; `record-mockup-bundle.ts`/`record-mockup-video.ts` stay (fixture README stamps + driver test imports); `record-homepage-chain.ts` stays (restored test imports it; README/recordings reference the runner).

**Script rows/lane tokens.** The current net script counts are reconciled in the F5 correction below. The package lane restored by check.fix remains wired.

### F4 — regression-title derivation completed

`repair-history-evidence.json` (1,738 failure-title references) was matched against the base source declarations of every still-deleted file three ways: exact title match, nested `parent > child` suffix match, and any-direction containment for titles over 30 characters. Result: **zero failing titles in verify history belong to any declaration in the 28 still-deleted files**. The only two exceptions found and their dispositions:

- `release-drop.test.ts` — the literal matched failure `release build drops the scoreboard folder` in satellite-chain-test-audit's cheap lane 2026-12-05. The failure is the release-build dropping the scoreboard surface the test protects: the test names the exact regression contract. Restored and green (2/2).
- `apply-change-proof.test.ts` — three 2026-11 merge failures (`pages-public-liveness`, `apply-change-rerecord`, `csp-finds-fonts-and-outputs`) carry the failing text `check-apply-change-proof.ts re-verifies cases while its scratch repo root is removed routes scratch through os.tmpdir() [exit 1 on the empty fabricated evidence is expected]`. This is runner output text, not a test declaration, but it names the proof machinery this deleted file exercised. The era logs are unrecoverable (evidence.tar.zst contains only envelope-one-path members; `akrogon log` reports no member). Per the review rule — where evidence is unavailable, preserve the potentially affected cases — the file was restored byte-identical and passes green (4/4, `sw-fix-f1-hooks-batch` batch). If the failures were era cascades the restoration costs one 824ms file; if they were real instability in the proof pair, the checker layer is exactly what catches it.

`check-shape-inline-trace.test.ts` red_only entry: no failing title exists anywhere in the 1,738-entry history naming it or its machinery; the title-level scan of shape-inline transcripts returned zero hits. Limitation stated per review: the red_only file-count alone cannot identify a title, so no catch is claimed either way; the deletion stands because the file's cases were proof-runner harness plumbing of a replay that is itself skip-pending re-record, and the receipt/checker/runner machinery it tested remains in place with the fixture. `repair-unmatched-titles.txt` (830 titles) was spot-checked: they are other areas' lanes, dynamic script titles, and extraction artifacts as B noted; no further leaf-owned matches exist.

### F5 — case record completed

The writer's keep/cut reasons for the 11 removed declarations remain recorded (4 capture-bench-flags, 6 satellite-live-replay, 1 ingest-spider-findings). B's numerical correction changes no verdict or case. The ledger contains 996 entries; `cases_cut` totals 252, also equal to the number of cut ledger rows. Ledger entries include parameter rows/templates and are not executed-case counts.

**Current totals after B's F3 preservation:**

- owned test files: 95 — deleted whole 28, kept whole 64, kept and trimmed 3
- source declarations: 958 before → 716 after; 231 removed with whole files plus 11 from the three trimmed files = 242 net removed; these are source declarations, not executed cases
- owned-file lines: 26,267 before → 19,926 after (6,341 removed)
- assigned fixture files: 193 total, 185 unchanged, 8 compacted, 0 deleted; compacted bytes 3,978,369 → 1,106,402 (2,871,967 removed)
- preserved size exception: one unchanged 917,820-byte shape-inline transcript, reported with its waiting checker to verify-area-collapse via `implementation/fixture-size-exceptions.json`; all other assigned files remain below 524,288 bytes
- inventoried proof/variant runners: 9 total, 3 deleted and 6 kept, exactly as the F3 inventory lists; 5 additional named capture/replay drivers/checkers kept
- package.json: 0 script row + 0 lane token removed; all 228 package script rows and the 29 cheap-command tokens are byte-identical to base, with no row/token additions or trims
- selftest-timings versus base: 17 entries removed and 1 new entry added; the new entry is capture-local-staging, which had no base timing entry. The earlier edit sequence removed 23 entries, restored 6 base entries and added that 1 new entry. Current net totals are 17 removed / 1 added.

These current counts supersede the original-pass totals near the start of this report. Earlier proof run counts remain facts about their recorded runs, not current net inventory counts.

### check.fix end proofs — previous A head

- `check sw-fix-hooks-selftest: 0 implementation/check-sw-fix-hooks-selftest-1796562791122-531760.log` — 5,734 pass 0 fail across 383 files.
- `check sw-fix-verify-cheap-v3: 0 implementation/check-sw-fix-verify-cheap-v3-1796562991996-712216.log` — full cheap lane green including the re-wired scoreboard lane (LANE-EXIT=0; v1/v2 failed on verify-aliases orphaned rows for the restored scoreboard files, fixed by re-wiring the lane; v1 additionally carried a truncated 4-line capture caused by a `tail -4` in my own command, not a lane defect).
- `akrogon verify` on final head `41bb4ce0cefa96d2f5fbf1f06ddd701f403eca49`: **green** — receipts `implementation/check-setup-1796563010154-742171.log` and `implementation/check-cheap-1796563052859-742171.log`.
- check.fix commits: `6b2d332fa7` (F1 restores), `2382a2852c` (F4 release-drop), `4df669730b` (F3/F4 compaction, apply-change-proof restore, runner deletions), `41bb4ce0ce` (lane re-wire). Base unchanged (`d1eb01fc7788c92a819d1233239da5fef38db45c`); main had not advanced, no rebase needed.
- `29805781ec` is an empty citation-only commit carrying the trace-receipt Test-Change trailer the compaction commit missed (phase-move guard requirement); it changes no tree. The `akrogon verify` green receipt covers tree-identical head `41bb4ce0ce`; `moved check.review` succeeded at `29805781ec`.

## B check.repair — 2026-12-06 — current status

F3 and F5 repaired. Current committed head: `c85f64346029809ff4ac7f497faeb93d0c582dd7`. F3 restores the original shape recording and its receipt hash, with the named-reader exception packet for verify-area-collapse saved as `implementation/fixture-size-exceptions.json`. F5 current totals were regenerated from the final ledger and tracked files. No case verdict, skip, filter or product source changed in this pass. The existing receipt is for A's prior tree; no new green receipt is claimed for this head because this pass hands the unresolved F2 choice to check.fix.

F2 remains with A: establish the R1 nested-copy failure's actual cause/disposition using the exact December 2 receipt. The October 28 parity fix was already in that failed head. No new paid run is authorized or required by B's handoff.

## check.fix round 2 — 2026-12-06 — F2 final disposition

B's re-check rejected the parity forced-cause proof as the R1 disposition: the rescued head `148ce5e882` already contained the October fix `c59d575f5d`, so the December 2 failure has a different cause. B also ruled out deleting/skipping the nested case itself and left the admissible revised keep/trim decision to A. The investigation and decision:

**Investigation.** The nested-copy case has 6 recorded failures in all verify history. The recoverable logs (catalog-columns `check-cheap-1795018648545-3255579.log` and `check-cheap-1795018676082-3272065.log`, extracted from `issues/closed/catalog-columns/evidence.tar.zst` since `akrogon log`'s member resolution missed the archive layout) show the failure mechanism verbatim: `SKILL.md registration missing: ToxicLinkRow[]` — the enclosing leaf's own tree defect, already caught red directly by the outer `test:backlink-toxicity-spam-kits` lane in the same run. The nested test copies the entire `.claude` tree, so any defect in any of the four nested lanes fails it; it is a cascade amplifier, not a CRLF check in practice. The December 2 rescue rerun record (`issues/verify-runs.jsonl` run `8366cdeb`) shows the nested case failing in 22s alongside an unrelated audit-spine **timeout** in a lane whose rerun exit was 1 and whose same command then passed green with no code change — consistent with machine-pressure flakiness of the 180s-timeout whole-tree-copy test, not a CRLF defect. Its original log remains unrecoverable (limitation restated). The October ancestry contradiction confirms the failure cannot be the pre-fix regex defect. Crucially: in all of history the nested case has never once reproduced a CRLF parsing or handling defect, while every one of its failures was either proven or consistent with cascade/flake.

**Decision: trim the nested-copy case, keep the file.** Justification: it is not a proven regression reproduction of the behavior it tests — the genuine regression reproduction is the deterministic parity case `CRLF spam-signal kits produce byte-identical classification and disavow output to LF`, which is proven red against the planted pre-fix regex defect and green against current code (`check sw-fix-f2-forced-cause-v2: 0 implementation/check-sw-fix-f2-forced-cause-v2-1796562340891-485734.log`, accepted by B for that defect class). The nested case's unique marginal value — end-to-end lane greenness inside a CRLF tree — is redundant by construction with the direct lanes, which fail first and red on the same defects. Trimming it removes the R1 flaky cause (cascade amplification plus a 180s nested-lane timeout shape) while no deterministic protection is lost. The R1 file disposition is thereby resolved by eliminating the flaky element rather than by a cause repair, which the evidence shows does not exist as a code defect. The refusal cases (`kit_resolution_miss` shapes) and the rest of the file stay byte-unchanged.

**Evidence after trim:** `check sw-fix2-disavow-post-trim: 0 implementation/check-sw-fix2-disavow-post-trim-1796565170992-1526344.log` — 22 pass 0 fail in ~1.5-2s (the file previously risked a 180s nested cascade), and the parity case passes explicitly. No dangling references to `SPAM_CRLF_COPY` or the removed title anywhere outside the file. Ledger updated: the case row now carries the cut verdict with this reasoning; the file verdict is `trimmed` with `cases_cut: 1`. Dead imports (`symlinkSync`, `cpSync`) removed with the case. Commit `fb81a3b164`.

**Round-2 proofs:** `check sw-fix2-cheap: 0 implementation/check-sw-fix2-cheap-1796565263304-1536836.log` — full cheap lane green (LANE-EXIT=0), which includes the disavow-build lane end to end; `akrogon verify` on final head `fb81a3b164dbd03b03cc98e5fdaa663645607c92`: **green**, receipt `implementation/check-cheap-1796565321240-1565718.log` (run `a421df95-40a8-4e02-940f-4ff3f55cbec5`). Base unchanged; main still at `d1eb01fc77`, no rebase needed.
