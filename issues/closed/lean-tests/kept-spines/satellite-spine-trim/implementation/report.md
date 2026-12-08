# satellite-spine-trim — implementation report

Slot A serial-solo implementation of `plan.md` (D1–D13). All proofs are local, free, and recorded through `akrogon run-check`; no paid launches, no grants used. Worktree `/home/ivan/.akrogon/worktrees/framework/satellite-spine-trim`, base `a68771f027`, head at submission time: U1 spine-trim commit + U2 fixture-trim commit + citation supplement.

## T1 · planted-defect proof records, completed by B

All final plants run on detached scratch head `21432f7527` under `$TMPDIR`, with one mutation per run and byte-for-byte restoration in `finally`. Product code and permanent tests in the leaf are unchanged by B. Complete command argv, exit status, scratch root and kept log path are recorded per run in `implementation/repair-b-plants.json`.

Commands run from that scratch root, each wrapped by `akrogon run-check --leaf <this leaf> --name repair-b-<name> -- sh -c 'cd "$1" && shift && exec "$@"' sh <scratch> <argv>`:

- H: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`
- S: `bun test --timeout=60000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts`
- R: `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`

B read the logs back with `akrogon log`. Red results below are deliberate defects, not failing unmodified checks. Green probes are explicitly excluded from the defect proof.

| Record | Mutation or restored outcome | Command | Exit | Kept log in implementation/ |
| --- | --- | --- | --- | --- |
| p1-s2-coverage | Drop the first synthesized pair before S2 writes findings. The real gate reports VARIETY_COVERAGE_MISSING. | S | 1 | `check-repair-b-p1-s2-coverage-1796402102423-2465653.log` |
| p2a-s3-design-request | Change the S3 pair input from same_design true to false. The design-entry count becomes 0 instead of 1. | S | 1 | `check-repair-b-p2a-s3-design-request-1796402104845-2468559.log` |
| p2b-s3-staleness | Force the scratch verify consumer freshness result to fresh. S3 rejects the resulting VARIETY_FINDINGS_STALE response instead of the required SITE_REVIEW_STALE route. | S | 1 | `check-repair-b-p2b-s3-staleness-1796402107425-2470985.log` |
| p4a-h5-body-h1 | Inject a body h1 in site-1 contact.md after its frontmatter. H5 identifies that line. | H | 1 | `check-repair-b-p4a-h5-body-h1-1796402107905-2473468.log` |
| p4b-h3-spec | Non-proving probe: change the home arrangement value to invalid-arrangement. The owning validator only checks spec keys, so this stays green. | H | 0 | `check-repair-b-p4b-h3-spec-1796402108399-2473925.log` |
| p4c-h2-directions | Remove home from site-1 directions arrangements. H2 names the missing sitemap kind. | H | 1 | `check-repair-b-p4c-h2-directions-1796402108909-2474341.log` |
| p4e-h8-identity | Replace seed site-1 identity binding with 64 zeroes. H8 reports the re-derived mismatch. | H | 1 | `check-repair-b-p4e-h8-identity-1796402109387-2474831.log` |
| p4f-h9-citation | Replace one seed dilutor URL with https://off-pool.invalid/planted. H9 names the off-pool URL. | H | 1 | `check-repair-b-p4f-h9-citation-1796402109848-2475257.log` |
| p4g-h6-unverifiable | Remove generation.body_sha256 from the first site-1 manifest page. H6 reports home unverifiable. | H | 1 | `check-repair-b-p4g-h6-unverifiable-1796402110310-2475745.log` |
| p4d-h7-missing-plan | Remove seed site-1 link-plan.json. H7 names the absent file. | H | 1 | `check-repair-b-p4d-h7-missing-plan-1796402110770-2476112.log` |
| t5-start-directions | Remove home from directions arrangements. The runner reports validate-inputs CHAIN_INPUT_INVALID as its first failed step. | R | 1 | `check-repair-b-t5-start-directions-1796402118273-2476664.log` |
| t5-start-spec | Non-proving probe: invalid nested arrangement value. Existing spec validation does not cover that content, so the runner stays green. | R | 0 | `check-repair-b-t5-start-spec-1796402141995-2484319.log` |
| p3-renderer | Superseded startup probe: prepend a throw before the shebang. The frozen renderer fails syntax; the runtime probe below demonstrates execution with valid syntax. | R | 1 | `check-repair-b-p3-renderer-1796402145620-2502667.log` |
| p3-renderer-restored | Restore renderer bytes. Full runner and two-run comparison are green. | R | 0 | `check-repair-b-p3-renderer-restored-1796402167721-2505710.log` |
| p6-missing-recording | Move only s1-display-copy out of the scratch recordings tree. Display-copy fails CHAIN_RECORDING_MISSING and dependent stages fail. | R | 1 | `check-repair-b-p6-missing-recording-1796402170845-2519189.log` |
| p7-evidence | Add planted_tamper=true to the seed contact brief. Audited render fails CHAIN_EVIDENCE_MISMATCH on content.briefs. | R | 1 | `check-repair-b-p7-evidence-1796402174995-2521829.log` |
| plants-restored-home | All initial mutations restored byte-for-byte: 8 pass / 59 expects. | H | 0 | `check-repair-b-plants-restored-home-1796402175462-2524449.log` |
| plants-restored-review | All initial mutations restored byte-for-byte: 3 pass / 30 expects. | S | 0 | `check-repair-b-plants-restored-review-1796402177833-2524724.log` |
| plants-restored-runner | All initial mutations restored: both runs and 353-file comparison pass, including existing negative phases. | R | 0 | `check-repair-b-plants-restored-runner-1796402199514-2526349.log` |
| p4b-h3-arrangement-key | Rename the seed spec home arrangement key to planted_kind. H3 detects the mismatch against sitemap kinds. | H | 1 | `check-repair-b-p4b-h3-arrangement-key-1796402243702-2551686.log` |
| p4b-h3-spec-unit | Set seed spec unit to invalid-unit. H3 records the real spec validator refusal. | H | 1 | `check-repair-b-p4b-h3-spec-unit-1796402244103-2551884.log` |
| t5-start-spec-unit | Set seed spec unit to invalid-unit. The runner first reports validate-inputs CHAIN_INPUT_INVALID from check-design-instructions. | R | 1 | `check-repair-b-t5-start-spec-unit-1796402251239-2552037.log` |
| spec-restored-home | Restore spec: 8 pass / 59 expects. | H | 0 | `check-repair-b-spec-restored-home-1796402251749-2556931.log` |
| spec-restored-runner | Restore spec: full runner and comparison green. | R | 0 | `check-repair-b-spec-restored-runner-1796402275601-2557315.log` |
| p3-renderer-runtime | Insert throw new Error("PLANTED_RENDERER_DEFECT") immediately after the newest renderer shebang. Both real design-check/render paths fail through renderer 1.19.0. | R | 1 | `check-repair-b-p3-renderer-runtime-1796402301210-2585190.log` |
| p3-runtime-restored | Remove the runtime throw: full runner and comparison green. | R | 0 | `check-repair-b-p3-runtime-restored-1796402323367-2586377.log` |

P8 remains covered by the existing in-spine negative phases. The restored R logs include `CHAIN_NEGATIVE PASS`, the real negative/accept review legs, and the other unchanged phase verdicts. The initial report's unkept P9 claim is superseded by direct S2/S3 proof on their own lattice and freshness paths.

P3 proves execution of the current newest bundle, not only a source-version claim: its red output names `renderer 1.19.0` and the scratch bundle's deliberate runtime exception; restoring only that file gives green. The imported `RENDERER_VERSION` is 1.19.0. `chainRunBuild` re-pins renderer-upgrade to that constant and its build-record writer carries the same renderer version.

Known limits: H6 rebases an existing string hash before comparison, so it proves the reconstructed staging and catches missing/unverifiable bindings rather than validating the original committed hash. The existing spec validator checks top-level unit/key/constraint shape, not nested arrangement values. H3 separately checks arrangement-key coverage against the sitemap. These limitations are reported, with no new validator built, as T5 requires.

## T2 · per-case before/after output

| suite | before | after | expected diff |
|---|---|---|---|
| run-fixture-network | `check-t2-before-runner-…log` green, both determinism runs pass | `check-t2-after-runner-…log` green, both pass | step detail strings only: no `skipped` rows anywhere (grep count 0 after; the three silent skip paths are now loud failures), `validate-inputs` row added as first step |
| homepage-chain-spine | `check-t2-before-chain-spine-…log` 9 pass / 63 expects | `check-t2-after-chain-spine-…log` 8 pass / 59 expects | exactly H4 removed — no case skipped, no case added |
| satellite-review-spine | `check-t2-before-review-spine-…log` 3 pass / 30 expects | `check-t2-after-review-spine-…log` 3 pass / 30 expects | byte-identical outcome |

No skip strings exist in the after-runner output (`skipped` count: 0).

## T3 · fixture trim

Inventory snapshots kept in this folder: `inventory-before.txt` (763 files, 6.6 MB) and `inventory-after.txt` (750 files, 5.37 MB).

Deletions initially received targeted after-only runs. The completed full before/after comparison below supplies T3 evidence for every declared reader:

1. `recordings/s1-display-copy/dispatch-{1,2}/transcript.jsonl` (756K) — unread by any tracked test, capture-script or runner; the replay consumes only the home-display sidecars; capture script regenerates dispatch internals on re-capture.
2. `recordings/s1-display-copy/dispatch-{1,2}/{session,subagentstop,pretool,posttool}*.json` — same reasoning; recording stamps stay in `meta.json` and `spend.json`.
3. `homepage-chain/seed/00-network/dilutor-eligibility.json` (541K, over the 512 KiB cap) — never consumed in the chain run: chain dilutor consumers read only `dilutors.json` + `citations.json` closure (H9); the fit binding is validated in-run only for the main network, whose eligibility is generated, not committed. File content: 29 pages carrying one identical 219-URL set.
4. `operator-ds/{design-system.md,tokens.yaml}` — no reader anywhere in the repo; the status-report suite asserts the OPERATOR_DS removal is real, so absence is the tested state.

Keeper ledger (candidates considered and kept, with reasons):

- `pool-observations.json` (505K) and `provider-observations.json` — no row could be proven output-neutral (no exact duplicates: 1310 slug_pool rows / 219 citations all unique); output-neutrality cannot be proven without the paid capture it replays, and no validator exists to check a trimmed row set. Under the cap; untouched.
- `citations.json` (both networks) — consumed by closure (H9) and the fit binding hash; every row load-bearing.
- `audit-evidence/**` contrast/lighthouse/exiftool JSON — replayed byte-consumers of the audited pass (`assertChainEvidence` + manifest states); the P7 plant proves tampering one byte turns the spine red, so they are read, not dead weight.
- `tools/record-model-artifacts.ts` — capture-side regeneration machinery; kept per plan D6, verified compile-clean by `bun test` loading in the verify sweep.

File-cap audit: largest remaining file is `pool-observations.json` at 505K (< 512 KiB); no file over the cap (`find`-equivalent scan over the full tracked inventory in `inventory-after.txt`).

Unread-file audit: census after trim maps every remaining file to a consumer: `control/`, `00-network/`, `sites/<id>/{04-content,07-build,07-project,08-domain}`, `homepage-chain/seed/**`, `site-packages/**`, `review/**`, `audit-evidence/**`, `design-plan/**`, `recordings/{meta,spend}.json` and the two home-display sidecars are copied or read by the runner/phase executors; `phases/**` are the regression modules themselves; `README.md` + `PROVENANCE.md` are the tree's own documentation. Zero files outside a consumed subtree (census script output: 0 files outside coverage).

## T4 · ownership scans

- `grep -rl step-bench` over all owned files: zero hits — no step-bench capture scripts in the owned folders.
- `git diff a68771f027...HEAD --name-only` filtered outside owned paths: zero files — every edit is inside `.claude/workspaces/seo/satellite-network/test/` (owned) plus `.claude/hooks/tests/satellite-review-spine.test.ts` (owned, actually untouched: it needed no trim).
- One temporary cross-boundary mutation for P3 (`renderers/1.19.0/render.js`) was restored byte-for-byte in the same pass; the diff audit confirms nothing outside owned paths survives.

## T5 · input-validation wiring and stamp audit

Wired at implementation (R3): the runner's new first step `validate-inputs` gates the two committed chain inputs that had no existing validation — `design-plan/homepage-directions.json` through the real `check-homepage-directions.ts` and the seed `homepage-design-specs/*.yaml` through the real `check-design-instructions.ts` — in an isolated scratch copy of the committed bytes. Implementation note: the scratch copy is mandatory; staging through `seedChain` into the run root before `network-init` shifted the main network's hosting assignment (in-memory hosting ledger sees the seeded chain control ledger's network key) and broke `network-pool-build` with `TOPIC_OWNERSHIP_STALE`. Isolation preserves tamper-proofing (validators read byte-copies of the committed inputs only) without polluting the run.

Already wired before this leaf: home-display sidecars (check-home-display inside execChainDisplayCopy), audit-evidence rebind (`assertChainEvidence` key recompute + version pins), directions gate mid-chain, seed spec/h1/identity/closure gates in the spine (H2/H3/H5/H8/H9), provider/pool/ownership/judgments binding hashes in the producer stages.

Report-listed input-validation gaps (no validator exists; none built, per T5):

1. `pool-observations.json` / `provider-observations.json` / `topic-ownership-judgments.json` raw rows — replayed into real build steps whose own binding checks gate staleness, but no schema/content validator of the recorded rows themselves exists.
2. `review/*/site-review.json` and `variety-findings.json` content beyond what `parseSiteReviewValue`/verify parse structurally — verdict faithfulness rests on the lattice proofs (P1/P2), not input validation.
3. `recordings/s1-display-copy/meta.json` **missing the `model` stamp** — recording rules require model/date/commit/capture-command; the file carries capture_command, source_revision, recorded_at_utc, grant and cost but no model field. Not patched (T5 forbids hand-patching recording stamps); listed here as the audit outcome. The audit-evidence manifest carries versions (lighthouse 12.8.2, chromium 1243, renderer 1.19.0) + captured_at + capture_command and passes.

## Locked-decision deviations

None. One means-level adjustment inside D3-R3's stated result (validators wired "on staged copies"): the staging mechanism is an isolated scratch tree rather than the run root, recorded above. This is within the locked result (existing validators, committed bytes, spine start) and needs no plan edit beyond this note; added to `plan.md` implementation notes below.

## Cost

Zero paid spend. Total wall time of implementation pass within the akrogon session budget; all commands free local runs.

## Leaf verify receipt

`akrogon verify` run 02a14d84-489d-4dd0-af67-342073b47fc9: setup green (`check-setup-1796399423104-2197823.log`), cheap green (`check-cheap-1796399462657-2197823.log`), receipt: `verify leaf b7d06a6a8c0569868745e9ac3b8d19a7250c0186: green`.

## T5 completed stamp audit, check.repair 2026-12-04

This audit completes the earlier partial T5 account. Evidence: `check-repair-b-stamp-audit-1796402191074-2535271.log` (exit 0), read with `akrogon log`. No recording stamp was patched and no recording was regenerated.

| Retained input family | Existing record | Audit result or missing fact |
| --- | --- | --- |
| Main network `sites/site-{1,2,3,4}/04-content/` model recordings | Each site's `recording-meta.json` | All four carry model, `recorded_at_utc`, `source_revision`, and `capture_command`. Models are recorded for batch and judgment sessions. |
| Chain seed `sites/site-{1,2}/04-content/` model recordings | Both `recording-meta.json` files | Both carry model, date, revision and capture command. They describe the source weave, with seed transformations documented separately in PROVENANCE. |
| Chain display-copy model recording | `homepage-chain/recordings/s1-display-copy/meta.json` | Date, revision and capture command present. Model is missing. This remains a reported gap. |
| Derived two-site seed | `homepage-chain/seed/PROVENANCE.md` | Date 2026-11-04, source revision `0986905531ec32110c9a84f12114448ad2b8d32c`, fixture-runner derivation command and transformations present. The seed itself is a deterministic derivation, with the six underlying model recordings audited above. The obsolete eligibility-file description is corrected by `21432f7527`. No missing recording facts were added to this stamp. |
| Captured audit service answers | `homepage-chain/audit-evidence/manifest.json` | Tool sources/versions, `captured_at`, and `capture_command` present, with per-state input/evidence bindings. No model or source-revision stamp is required for these service answers. |
| Provider research answers | `00-network/provider-observations.json` | Nested facts carry `source_url` and `observed_at`. No capture command or separate capture stamp exists. Missing capture command is a gap. The source/date are nested in field facts, correcting review-A's top-level-only reading. |
| Pool research answers | `00-network/pool-observations.json` | Rows carry `source_url` and `observed_at`. No capture command or separate stamp exists. Missing capture command is a gap. |
| Topic-facts service captures | `00-network/captures/*.json` (13 files) | URL/final URL, captured date and response/hash are recorded. No capture command or separate stamp exists. Missing capture command is a gap. |
| About-title research | `00-network/about-titles-research.json` | Only title rows are committed. No model/date/revision/capture-command stamp exists. Producer identity and recording metadata are not established by this tree and remain gaps. |
| Recorded build/project outputs | Main `sites/*/{07-build,07-project}/` and derived chain seed copies | Build records carry renderer version, input hashes and dist hash. These have no dedicated source/date/capture-command stamp. Build provenance remains incomplete, including capture date/command. The weaving stamp proves the content recording, not the subsequent renderer invocation. |
| Domain-purchase service outputs | Main `sites/*/08-domain/domain-purchase.json` | Synthetic fixture run/account identities and approval timestamp are present. No external service-capture stamp or capture command exists. This is a fixture response, with its missing service provenance explicitly retained as a gap. |
| Hand-written directions, site packages, review fixtures and judgment inputs | Hand-written labels, package manifests, source fixture files | These are fixtures rather than captured model/service sessions. No capture identity is invented for them. |

Input-validation gaps also include the plan's other raw research/judgment families (`about-titles-research`, topic-facts and ownership judgments, operator ranking), committed weave/build/project/domain outputs and the whole derived seed. Existing consumers check their mechanical bindings, but no separate prep validator over these recorded bytes exists. The out-of-owned-tree rendered-review recordings pass the existing real prep stage in the review spine; no new validator is added.

## T3 completed deletion comparison, check.repair 2026-12-04

The complete 102-reader inventory is `implementation/repair-b-reader-list.txt`. No reader or case was filtered, skipped, disabled or edited. All 102 files were run before and after, including any wait-bucket reader matched by the declared inventory. All other leaves' reader tests remain byte-unchanged. There is no waiting-reader size exception in the retained tree.

Baseline is detached U1 `0c78062d9a942f331afe9907c57a7654412c76d4`: trimmed spines with all pre-deletion fixture bytes. After is repair head `21432f7527e7b81f3f932fbf8fb1c96820b922ec`: all fixture deletions plus the provenance correction. Tests, helpers, config and lockfile are identical across those roots except the intended fixture removals and provenance text. Each command is `bun test --isolate ./<reader-file>` in its recorded root, wrapped by `akrogon run-check --leaf <leaf> --name repair-b-t3-<before|after>-<index> -- sh -c 'cd "$1" && bun test --isolate "$2"' sh <root> ./<reader-file>`. Full argv, root, duration, exit and log are retained in `repair-b-readers-{before,after}.json`.

Every file is green on both sides. Both sides execute 1729 cases, 21256 assertions, zero failures and zero skips. Per-file case names/results and assertion counts are unchanged, ignoring timings and completion order. `repair-b-deletion-comparison.json` records every file's counts and both log paths. `check repair-b-deletion-comparison: 0 .../implementation/check-repair-b-deletion-comparison-1796402534538-2714084.log` records no red exits, count differences or case differences. B read all 204 logs with `akrogon log`, then read this comparison log back.

The planned non-test capture scripts were not launched: their seed, design-plan, sidecars, packages and audit-evidence inputs remain, and the free replay is green. This retains D7's explicit boundary that paid capture behavior is not executed by the deletion run. No paid call or grant was used.

| Reader | Before / after pass | Before / after asserts | Before log | After log |
| --- | --- | --- | --- | --- |
| `.claude/hooks/tests/check-satellite-live-replay.test.ts` | 32 / 32 | 96 / 96 | `check-repair-b-t3-before-001-1796401999211-2410994.log` | `check-repair-b-t3-after-001-1796402171496-2519391.log` |
| `.claude/hooks/tests/checkpoint-approval-skill.test.ts` | 6 / 6 | 79 / 79 | `check-repair-b-t3-before-002-1796401996128-2410996.log` | `check-repair-b-t3-after-002-1796402168435-2519392.log` |
| `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | 10 / 10 | 66 / 66 | `check-repair-b-t3-before-003-1796402000206-2410998.log` | `check-repair-b-t3-after-003-1796402172812-2519737.log` |
| `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` | 13 / 13 | 579 / 579 | `check-repair-b-t3-before-004-1796402053941-2410999.log` | `check-repair-b-t3-after-004-1796402226683-2522141.log` |
| `.claude/hooks/tests/fixture-weave-recorder.test.ts` | 18 / 18 | 60 / 60 | `check-repair-b-t3-before-005-1796402001282-2411527.log` | `check-repair-b-t3-after-005-1796402177950-2523068.log` |
| `.claude/hooks/tests/gate-input-scope.test.ts` | 8 / 8 | 20 / 20 | `check-repair-b-t3-before-006-1796402000251-2413242.log` | `check-repair-b-t3-after-006-1796402179004-2526467.log` |
| `.claude/hooks/tests/manual-gate-entry.test.ts` | 5 / 5 | 57 / 57 | `check-repair-b-t3-before-007-1796402000826-2413613.log` | `check-repair-b-t3-after-007-1796402179582-2527013.log` |
| `.claude/hooks/tests/no-design-blocked-surface.test.ts` | 1 / 1 | 1 / 1 | `check-repair-b-t3-before-008-1796402000724-2413656.log` | `check-repair-b-t3-after-008-1796402180053-2527507.log` |
| `.claude/hooks/tests/resolve-gate.test.ts` | 42 / 42 | 168 / 168 | `check-repair-b-t3-before-009-1796402004769-2413989.log` | `check-repair-b-t3-after-009-1796402184269-2528050.log` |
| `.claude/hooks/tests/satellite-replay-consumer.test.ts` | 19 / 19 | 309 / 309 | `check-repair-b-t3-before-010-1796402001232-2414091.log` | `check-repair-b-t3-after-010-1796402184667-2531015.log` |
| `.claude/hooks/tests/satellite-review-spine.test.ts` | 3 / 3 | 30 / 30 | `check-repair-b-t3-before-011-1796402003557-2414475.log` | `check-repair-b-t3-after-011-1796402186978-2531657.log` |
| `.claude/hooks/tests/satellite-trial-ledger.test.ts` | 17 / 17 | 55 / 55 | `check-repair-b-t3-before-012-1796402001423-2414543.log` | `check-repair-b-t3-after-012-1796402187124-2533279.log` |
| `.claude/hooks/tests/satellite-trial.test.ts` | 15 / 15 | 257 / 257 | `check-repair-b-t3-before-013-1796402004594-2414754.log` | `check-repair-b-t3-after-013-1796402190262-2533386.log` |
| `.claude/hooks/tests/scratch-root-inventory.test.ts` | 8 / 8 | 13 / 13 | `check-repair-b-t3-before-014-1796402008057-2415809.log` | `check-repair-b-t3-after-014-1796402194573-2534804.log` |
| `.claude/skills/_shared/libraries/network-text/network-text.test.ts` | 20 / 20 | 79 / 79 | `check-repair-b-t3-before-015-1796402004968-2416215.log` | `check-repair-b-t3-after-015-1796402194949-2537816.log` |
| `.claude/skills/_shared/libraries/page-measure.test.ts` | 56 / 56 | 307 / 307 | `check-repair-b-t3-before-016-1796402110922-2416307.log` | `check-repair-b-t3-after-016-1796402302219-2537940.log` |
| `.claude/skills/_shared/libraries/site-design.test.ts` | 48 / 48 | 141 / 141 | `check-repair-b-t3-before-017-1796402006464-2416439.log` | `check-repair-b-t3-after-017-1796402228005-2546971.log` |
| `.claude/skills/_shared/scripts/check-site-design-content.test.ts` | 1 / 1 | 3 / 3 | `check-repair-b-t3-before-018-1796402006952-2418093.log` | `check-repair-b-t3-after-018-1796402228438-2547275.log` |
| `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` | 7 / 7 | 21 / 21 | `check-repair-b-t3-before-019-1796402029157-2418672.log` | `check-repair-b-t3-after-019-1796402250197-2547408.log` |
| `.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` | 2 / 2 | 6 / 6 | `check-repair-b-t3-before-020-1796402008913-2419706.log` | `check-repair-b-t3-after-020-1796402251071-2556107.log` |
| `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` | 10 / 10 | 85 / 85 | `check-repair-b-t3-before-021-1796402054572-2420128.log` | `check-repair-b-t3-after-021-1796402300050-2556774.log` |
| `.claude/skills/_shared/scripts/check-site-design.test.ts` | 55 / 55 | 202 / 202 | `check-repair-b-t3-before-022-1796402053940-2430073.log` | `check-repair-b-t3-after-022-1796402325065-2586059.log` |
| `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` | 7 / 7 | 1895 / 1895 | `check-repair-b-t3-before-023-1796402055716-2440775.log` | `check-repair-b-t3-after-023-1796402304106-2586740.log` |
| `.claude/skills/arch-discover-providers/test/build-providers.test.ts` | 73 / 73 | 173 / 173 | `check-repair-b-t3-before-024-1796402054273-2440776.log` | `check-repair-b-t3-after-024-1796402304454-2588051.log` |
| `.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` | 3 / 3 | 21 / 21 | `check-repair-b-t3-before-025-1796402054677-2440985.log` | `check-repair-b-t3-after-025-1796402304876-2588388.log` |
| `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` | 30 / 30 | 795 / 795 | `check-repair-b-t3-before-026-1796402065692-2441112.log` | `check-repair-b-t3-after-026-1796402316360-2588744.log` |
| `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` | 7 / 7 | 26 / 26 | `check-repair-b-t3-before-027-1796402056423-2441217.log` | `check-repair-b-t3-after-027-1796402318057-2597560.log` |
| `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` | 3 / 3 | 139 / 139 | `check-repair-b-t3-before-028-1796402056054-2441568.log` | `check-repair-b-t3-after-028-1796402318402-2599351.log` |
| `.claude/skills/arch-discover-providers/test/topic-facts.test.ts` | 12 / 12 | 109 / 109 | `check-repair-b-t3-before-029-1796402056918-2441687.log` | `check-repair-b-t3-after-029-1796402319254-2599663.log` |
| `.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts` | 1 / 1 | 4 / 4 | `check-repair-b-t3-before-030-1796402056790-2441905.log` | `check-repair-b-t3-after-030-1796402319612-2600313.log` |
| `.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts` | 4 / 4 | 11 / 11 | `check-repair-b-t3-before-031-1796402058198-2442030.log` | `check-repair-b-t3-after-031-1796402321031-2600723.log` |
| `.claude/skills/arch-discover-providers/test/topic-ownership.test.ts` | 17 / 17 | 125 / 125 | `check-repair-b-t3-before-032-1796402057863-2442119.log` | `check-repair-b-t3-after-032-1796402321988-2601868.log` |
| `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` | 4 / 4 | 51 / 51 | `check-repair-b-t3-before-033-1796402061349-2442382.log` | `check-repair-b-t3-after-033-1796402325495-2602626.log` |
| `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` | 14 / 14 | 800 / 800 | `check-repair-b-t3-before-034-1796402062836-2442520.log` | `check-repair-b-t3-after-034-1796402329491-2605103.log` |
| `.claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts` | 8 / 8 | 63 / 63 | `check-repair-b-t3-before-035-1796402061532-2442890.log` | `check-repair-b-t3-after-035-1796402325690-2605409.log` |
| `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` | 22 / 22 | 941 / 941 | `check-repair-b-t3-before-036-1796402066954-2442993.log` | `check-repair-b-t3-after-036-1796402330689-2605677.log` |
| `.claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts` | 9 / 9 | 38 / 38 | `check-repair-b-t3-before-037-1796402066791-2443167.log` | `check-repair-b-t3-after-037-1796402333136-2606923.log` |
| `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | 21 / 21 | 90 / 90 | `check-repair-b-t3-before-038-1796402067219-2444122.log` | `check-repair-b-t3-after-038-1796402332128-2607360.log` |
| `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | 91 / 91 | 626 / 626 | `check-repair-b-t3-before-039-1796402112339-2444398.log` | `check-repair-b-t3-after-039-1796402373207-2607819.log` |
| `.claude/skills/design-satellite-homepage/test/log-outputs.test.ts` | 3 / 3 | 31 / 31 | `check-repair-b-t3-before-040-1796402067305-2444543.log` | `check-repair-b-t3-after-040-1796402333456-2608075.log` |
| `.claude/skills/dev-build-emdash/test/write-profile.test.ts` | 67 / 67 | 451 / 451 | `check-repair-b-t3-before-041-1796402105612-2444764.log` | `check-repair-b-t3-after-041-1796402365656-2608231.log` |
| `.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` | 13 / 13 | 43 / 43 | `check-repair-b-t3-before-042-1796402068532-2444856.log` | `check-repair-b-t3-after-042-1796402366804-2626864.log` |
| `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` | 15 / 15 | 146 / 146 | `check-repair-b-t3-before-043-1796402069400-2445637.log` | `check-repair-b-t3-after-043-1796402367643-2627399.log` |
| `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` | 54 / 54 | 395 / 395 | `check-repair-b-t3-before-044-1796402070565-2445971.log` | `check-repair-b-t3-after-044-1796402368813-2627696.log` |
| `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` | 16 / 16 | 121 / 121 | `check-repair-b-t3-before-045-1796402070767-2446377.log` | `check-repair-b-t3-after-045-1796402369005-2628100.log` |
| `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` | 8 / 8 | 59 / 59 | `check-repair-b-t3-before-046-1796402076086-2446577.log` | `check-repair-b-t3-after-046-1796402373718-2628215.log` |
| `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` | 15 / 15 | 687 / 687 | `check-repair-b-t3-before-047-1796402100836-2448847.log` | `check-repair-b-t3-after-047-1796402396461-2629118.log` |
| `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` | 3 / 3 | 13 / 13 | `check-repair-b-t3-before-048-1796402102799-2467067.log` | `check-repair-b-t3-after-048-1796402375425-2629488.log` |
| `.claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts` | 2 / 2 | 4 / 4 | `check-repair-b-t3-before-049-1796402103610-2468966.log` | `check-repair-b-t3-after-049-1796402376227-2630595.log` |
| `.claude/skills/dev-render-satellite/test/home-display-freshness.test.ts` | 1 / 1 | 8 / 8 | `check-repair-b-t3-before-050-1796402104078-2469768.log` | `check-repair-b-t3-after-050-1796402376667-2631416.log` |
| `.claude/skills/dev-render-satellite/test/home-display-render.test.ts` | 16 / 16 | 67 / 67 | `check-repair-b-t3-before-051-1796402105599-2470202.log` | `check-repair-b-t3-after-051-1796402378197-2631697.log` |
| `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` | 10 / 10 | 138 / 138 | `check-repair-b-t3-before-052-1796402109769-2471632.log` | `check-repair-b-t3-after-052-1796402382449-2633034.log` |
| `.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts` | 2 / 2 | 10 / 10 | `check-repair-b-t3-before-053-1796402106760-2471661.log` | `check-repair-b-t3-after-053-1796402383507-2636229.log` |
| `.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts` | 5 / 5 | 292 / 292 | `check-repair-b-t3-before-054-1796402110674-2472937.log` | `check-repair-b-t3-after-054-1796402385827-2637353.log` |
| `.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts` | 4 / 4 | 37 / 37 | `check-repair-b-t3-before-055-1796402111241-2475632.log` | `check-repair-b-t3-after-055-1796402387308-2639380.log` |
| `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` | 4 / 4 | 404 / 404 | `check-repair-b-t3-before-056-1796402121427-2476512.log` | `check-repair-b-t3-after-056-1796402396809-2640786.log` |
| `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` | 10 / 10 | 34 / 34 | `check-repair-b-t3-before-057-1796402131133-2476929.log` | `check-repair-b-t3-after-057-1796402415545-2649077.log` |
| `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` | 5 / 5 | 42 / 42 | `check-repair-b-t3-before-058-1796402112130-2477236.log` | `check-repair-b-t3-after-058-1796402397567-2649526.log` |
| `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` | 7 / 7 | 55 / 55 | `check-repair-b-t3-before-059-1796402113610-2478115.log` | `check-repair-b-t3-after-059-1796402398870-2650255.log` |
| `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` | 15 / 15 | 93 / 93 | `check-repair-b-t3-before-060-1796402115213-2478336.log` | `check-repair-b-t3-after-060-1796402401323-2650898.log` |
| `.claude/skills/dev-render-satellite/test/photo-display-bound.test.ts` | 1 / 1 | 8 / 8 | `check-repair-b-t3-before-061-1796402115149-2480141.log` | `check-repair-b-t3-after-061-1796402402612-2651995.log` |
| `.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` | 7 / 7 | 36 / 36 | `check-repair-b-t3-before-062-1796402118068-2481442.log` | `check-repair-b-t3-after-062-1796402405181-2652279.log` |
| `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | 30 / 30 | 417 / 417 | `check-repair-b-t3-before-063-1796402128313-2481544.log` | `check-repair-b-t3-after-063-1796402416398-2653425.log` |
| `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 26 / 26 | 406 / 406 | `check-repair-b-t3-before-064-1796402166309-2483927.log` | `check-repair-b-t3-after-064-1796402458030-2656586.log` |
| `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` | 11 / 11 | 851 / 851 | `check-repair-b-t3-before-065-1796402124620-2487022.log` | `check-repair-b-t3-after-065-1796402419166-2656913.log` |
| `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts` | 3 / 3 | 6 / 6 | `check-repair-b-t3-before-066-1796402125018-2489400.log` | `check-repair-b-t3-after-066-1796402419506-2657805.log` |
| `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` | 15 / 15 | 60 / 60 | `check-repair-b-t3-before-067-1796402125539-2489896.log` | `check-repair-b-t3-after-067-1796402419923-2658017.log` |
| `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` | 12 / 12 | 86 / 86 | `check-repair-b-t3-before-068-1796402126846-2490556.log` | `check-repair-b-t3-after-068-1796402421026-2658252.log` |
| `.claude/skills/dev-render-satellite/test/site-package-render.test.ts` | 9 / 9 | 82 / 82 | `check-repair-b-t3-before-069-1796402129580-2491113.log` | `check-repair-b-t3-after-069-1796402423347-2658737.log` |
| `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` | 35 / 35 | 76 / 76 | `check-repair-b-t3-before-070-1796402128667-2492735.log` | `check-repair-b-t3-after-070-1796402423658-2659561.log` |
| `.claude/skills/test-audit-satellite-network/test/package-audit.test.ts` | 3 / 3 | 5 / 5 | `check-repair-b-t3-before-071-1796402128916-2493269.log` | `check-repair-b-t3-after-071-1796402423911-2659828.log` |
| `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | 18 / 18 | 57 / 57 | `check-repair-b-t3-before-072-1796402135205-2493489.log` | `check-repair-b-t3-after-072-1796402429329-2660006.log` |
| `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` | 4 / 4 | 19 / 19 | `check-repair-b-t3-before-073-1796402131921-2493878.log` | `check-repair-b-t3-after-073-1796402431361-2662304.log` |
| `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts` | 5 / 5 | 30 / 30 | `check-repair-b-t3-before-074-1796402132422-2494922.log` | `check-repair-b-t3-after-074-1796402432466-2663072.log` |
| `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` | 24 / 24 | 215 / 215 | `check-repair-b-t3-before-075-1796402132115-2495600.log` | `check-repair-b-t3-after-075-1796402432654-2663417.log` |
| `.claude/skills/write-satellite-content/test/direction-gate.test.ts` | 15 / 15 | 81 / 81 | `check-repair-b-t3-before-076-1796402138897-2495828.log` | `check-repair-b-t3-after-076-1796402438542-2663529.log` |
| `.claude/skills/write-satellite-content/test/expected-work.test.ts` | 7 / 7 | 24 / 24 | `check-repair-b-t3-before-077-1796402133073-2495999.log` | `check-repair-b-t3-after-077-1796402439102-2665556.log` |
| `.claude/skills/write-satellite-content/test/finalize-network.test.ts` | 23 / 23 | 212 / 212 | `check-repair-b-t3-before-078-1796402134270-2496498.log` | `check-repair-b-t3-after-078-1796402440123-2665742.log` |
| `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` | 4 / 4 | 14 / 14 | `check-repair-b-t3-before-079-1796402134899-2497279.log` | `check-repair-b-t3-after-079-1796402440689-2666115.log` |
| `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | 51 / 51 | 492 / 492 | `check-repair-b-t3-before-080-1796402135604-2497647.log` | `check-repair-b-t3-after-080-1796402441339-2666305.log` |
| `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` | 2 / 2 | 1238 / 1238 | `check-repair-b-t3-before-081-1796402137492-2498002.log` | `check-repair-b-t3-after-081-1796402443252-2666429.log` |
| `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` | 67 / 67 | 2013 / 2013 | `check-repair-b-t3-before-082-1796402136973-2498482.log` | `check-repair-b-t3-after-082-1796402444418-2667293.log` |
| `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` | 11 / 11 | 82 / 82 | `check-repair-b-t3-before-083-1796402137734-2499210.log` | `check-repair-b-t3-after-083-1796402445060-2667583.log` |
| `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` | 25 / 25 | 194 / 194 | `check-repair-b-t3-before-084-1796402137931-2499451.log` | `check-repair-b-t3-after-084-1796402445438-2667959.log` |
| `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` | 9 / 9 | 173 / 173 | `check-repair-b-t3-before-085-1796402138602-2499671.log` | `check-repair-b-t3-after-085-1796402446150-2668181.log` |
| `.claude/skills/write-satellite-content/test/verify-network.test.ts` | 212 / 212 | 2013 / 2013 | `check-repair-b-t3-before-086-1796402144585-2499829.log` | `check-repair-b-t3-after-086-1796402451590-2668405.log` |
| `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | 15 / 15 | 74 / 74 | `check-repair-b-t3-before-087-1796402139416-2500097.log` | `check-repair-b-t3-after-087-1796402452302-2670338.log` |
| `.claude/workflow/scripts/test/record-homepage-chain.test.ts` | 25 / 25 | 67 / 67 | `check-repair-b-t3-before-088-1796402139256-2500293.log` | `check-repair-b-t3-after-088-1796402452619-2670532.log` |
| `.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts` | 1 / 1 | 4 / 4 | `check-repair-b-t3-before-089-1796402143580-2500613.log` | `check-repair-b-t3-after-089-1796402456898-2670641.log` |
| `.claude/workspaces/seo/satellite-network/test/chain-design-close.test.ts` | 1 / 1 | 3 / 3 | `check-repair-b-t3-before-090-1796402139793-2500795.log` | `check-repair-b-t3-after-090-1796402457238-2671975.log` |
| `.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts` | 1 / 1 | 0 / 0 | `check-repair-b-t3-before-091-1796402143532-2501094.log` | `check-repair-b-t3-after-091-1796402460519-2672125.log` |
| `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` | 6 / 6 | 318 / 318 | `check-repair-b-t3-before-092-1796402148828-2503811.log` | `check-repair-b-t3-after-092-1796402462623-2672510.log` |
| `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` | 8 / 8 | 27 / 27 | `check-repair-b-t3-before-093-1796402190216-2503897.log` | `check-repair-b-t3-after-093-1796402502641-2673408.log` |
| `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` | 2 / 2 | 5 / 5 | `check-repair-b-t3-before-094-1796402144928-2505065.log` | `check-repair-b-t3-after-094-1796402462920-2674073.log` |
| `.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` | 15 / 15 | 54 / 54 | `check-repair-b-t3-before-095-1796402145313-2505250.log` | `check-repair-b-t3-after-095-1796402463253-2674307.log` |
| `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` | 8 / 8 | 59 / 59 | `check-repair-b-t3-before-096-1796402145793-2505507.log` | `check-repair-b-t3-after-096-1796402463673-2674755.log` |
| `.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts` | 10 / 10 | 17 / 17 | `check-repair-b-t3-before-097-1796402146374-2505819.log` | `check-repair-b-t3-after-097-1796402464211-2675229.log` |
| `.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` | 1 / 1 | 1 / 1 | `check-repair-b-t3-before-098-1796402146760-2506273.log` | `check-repair-b-t3-after-098-1796402464544-2675718.log` |
| `.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` | 3 / 3 | 55 / 55 | `check-repair-b-t3-before-099-1796402148368-2506662.log` | `check-repair-b-t3-after-099-1796402465892-2676125.log` |
| `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` | 4 / 4 | 0 / 0 | `check-repair-b-t3-before-100-1796402154942-2508008.log` | `check-repair-b-t3-after-100-1796402471704-2677325.log` |
| `.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` | 1 / 1 | 0 / 0 | `check-repair-b-t3-before-101-1796402152197-2508355.log` | `check-repair-b-t3-after-101-1796402474526-2680874.log` |
| `.claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts` | 2 / 2 | 11 / 11 | `check-repair-b-t3-before-102-1796402153421-2511215.log` | `check-repair-b-t3-after-102-1796402475556-2681904.log` |

## check.repair verification

Only branch change from the reviewed head is provenance commit `21432f7527e7b81f3f932fbf8fb1c96820b922ec`, with its required Test-Change trailer. No product code, permanent test, fixture recording or script configuration changed in B's repair. Existing T2 before/after recordings remain valid: the runtime inputs are unchanged by the provenance edit, and the complete current reader run again proves the same 8/59 homepage spine and 3/30 review spine. Current-head leaf verification also runs the full fixture runner and two-run comparison.

`akrogon verify` run `4f4eb450-5b61-4bd4-9121-f9077d4d3ddd` is green on `21432f7527e7b81f3f932fbf8fb1c96820b922ec`: setup `check-setup-1796402504691-2688096.log`, cheap `check-cheap-1796402540669-2688096.log`. No merge-check command was run. No retry or known-red disposition was needed. All red records in this repair are the deliberate plants listed in T1.

Final scope/cap evidence: `check repair-b-final-audit: 0 .../implementation/check-repair-b-final-audit-1796402633151-2731783.log`, read back. Head `21432f7527`, clean worktree, 17 total owned paths, no outside edits, 750 fixture files, maximum 517390 bytes, none over 512 KiB, no step-bench capture files. Final inventory is `implementation/repair-b-inventory-final.txt`.

Cleanup evidence: `check repair-b-cleanup: 0 .../implementation/check-repair-b-cleanup-1796402649202-2732556.log`, read back. Both detached scratch worktrees and the temporary helper directory are confirmed absent. All needed evidence is in the authoritative leaf folder. No fixture, script or helper from this repair remains in the code worktree. The reusable Nit lesson remains uncommitted in the registered checkout as required.
