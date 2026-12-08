# Plan: satellite-spine-trim

Slot A synthesis, plan.synthesis. Sources: leaf `brief.md` + `design.md` (locked), chart forks (fixtures.md, kept-set.md, flaky.md, split.md), standing-design, live checkout `a68771f027`.

## Read-first paths

- `docs/reference-index.md` — area index (grounding)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — fixture tree inventory, step table, capture commands (owned file; updated where the trim invalidates a statement, since T5 requires stamp files like PROVENANCE.md stay truthful and README is the only owned doc)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/PROVENANCE.md` — seed derivation record (owned)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the runner being trimmed
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — spine test 2
- `.claude/hooks/tests/satellite-review-spine.test.ts` — spine test 1
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/*.ts` — regression phases executed by the runner
- `issues/chart/lean-tests/forks/fixtures.md` — trim rules, deletion-run definition, recording rules
- `learnings/LESSONS.md` — relevant lessons: 2026-12-04 unnamed-setup rerun (identity in sources), 2026-11-20 capture inputs stranded by a prep contract change (the T5 lesson), 2026-09-13 bun test path needs `./` prefix, 2026-10-24 Test-Change trailer single line, 2026-11-04 one break per case, 2026-09-30 git-negative fixtures outside repos
- `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` — the binding proof that stays here (not edited, read only)
- `akrogon` installed: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md` — spine definition and model-choice lines

## Environment / grants

`akrogon status satellite-spine-trim` shows `env_names` GOOGLE_OAUTH_REFRESH_TOKEN, GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET with no `Missing:` lines in this pass. No proof or step in this leaf reads them (all replayed, headless, local); no paid call is made (design standing rule, `grants: []` empty and none needed). No operator action required.

## Model-choice readings (standing-design line)

- The choice of which spine outcomes are important (design: "decided by the planner from the spine's stages") is a model choice: it is recorded with reasons in D1-D3 below and read by check-issue; it takes no test or deliberate break. What stays unproven: nothing — each kept outcome's mechanical verdict is proven by T1 plants.
- The choice of which fixture rows/files a reader actually needs beyond what deletion runs show (candidate selection in D6) is a model choice recorded in the implementation report per file; the deletion run is the mechanical cover.
- The brief's "read by 12 satellite audit tests" for `seed/00-network/dilutor-eligibility.json` is a statement with no named source; the plan does not test a count. The deletion run decides factually.

## Decisions

### D1 · satellite-review-spine.test.ts: keep all three cases, drop nothing; add no input-validation wiring

Kept outcomes (from the spine's stages, with reasons):

- S1 · Spine-capable case existence (`spine-capable rendered-review cases exist`): guards T2 no-skip — a case deletion silently emptying the spine must fail, per fixtures recording rules "skips become failures". Cheap (0.08 ms).
- S2 · Pass verdict path (`stage 4: verify passes the distinct case with an empty envelope and synthesized coverage`): the positive gate verdict — empty repairs, p2_coverage synthesized from the judged lattice, acceptance binding `review_record` on the designed site's package. The lattice/p2 synthesis is exercised only here (15 sites), not in the homepage chain (2 sites), so it is not redundant with the chain legs.
- S3 · Fail verdict + staleness path (`stage 4: a same-look pair lands the operator design entry and package drift halts stale`): design-repair entry emission, design-review-request merge, acceptance withheld on the named pair, SITE_REVIEW_STALE halt on package drift. The stale-drift halt exists in no other spine.

No intermediate `staged()` assertions are dropped: they are the stage-1 emission gate verdicts (prep units, manifest emission, capture package-hash binding) the design names as important outcomes, and they cost nothing extra inside the same run.

No input-validation wiring is added: the committed capture inputs this spine replays (`fixtures/unit-outcome/rendered-review/` case seeds + recorded reviews) are outside the leaf's owned folders (walk-replay-fixture-trim / lean-walk-control own them; design exclusion "walk-control replays are walk-replay-fixture-trim's and lean-walk-control's"). The spine already runs the owning skill's prep (`prepare-rendered-review`) as its stage 1 over those inputs, and the T5 spine-start wiring in D4/D5 covers the owned folders only — same T5 reading as leaf-review-B: "a spine whose folder holds committed capture inputs". The out-of-owned-tree input mapping is recorded in the T5 table below as report-listed gaps.

### D2 · homepage-chain-spine.test.ts: drop one case, keep eight

- H1 step registration (kept): the runner's e2e proves the steps execute in order, but H1 is the only guard of the step metadata — `kind: script / run.mode: real` on design-check and site-render. A flip of site-render to recorded would silently un-prove the brief's newest-renderer outcome while the runner still passes. Keep; cost 0.17 ms.
- H2 directions fixture gate (kept): this file IS the owning input validator for `design-plan/homepage-directions.json` (T5 wiring already exists here — the committed hand-written input passes the real `check-homepage-directions.ts` at spine run time). Also pins HAND-WRITTEN.md and the lockup/pinning/arrangement axes the chain design depends on.
- H3 seed design-spec gate (kept): the seed `homepage-design-specs` input validation (`check-design-instructions.ts` per site, arrangements keyed to sitemap kinds). T5 validator layer for seed inputs.
- H4 "the homepage-design stage recordings are deleted" (DROPPED): pins the continued absence of files deleted in a past migration. No product failure it catches exists today: re-committing those recordings would not turn any outcome red, it would only regrow fixture bytes — a test-counting/hygiene concern that belongs to the lean-tests regrowth machinery (K-gates), not a kept outcome of this spine. Ledgered under T2.
- H5 seed page h1/parse (kept): seed input validation through the real `parseMarkdownDocument`; the runner halts BODY_H1_PRESENT but only at the audited render, far into the run; this is the T5 validator layer for seed content pages.
- H6 body-binding contract (kept): replays rebuildSessionBodies + finalBodyFor hash re-derivation over the rebuilt staging. The runner rebuilds bodies but never re-verifies the hash binding per page; this is the only check of that contract on committed bytes (guards the class the paid run jbvtg1 hit).
- H7 link-plan/dilutors presence (kept): cheapest input validation for the two plan artifacts the audit reads.
- H8 identity binding re-derivation (kept): the only check that `_identity_binding_hash` re-derives under the committed trimmed config; the runner never re-derives it for chain sites. Independent coverage.
- H9 pool-citation closure (kept): the only validator of seed `citations.json` closure over `dilutors.json` for the chain seed; the runner's eligibility assertions cover the main fixture network, not the chain seed.

### D3 · run-fixture-network.ts: three trims, everything else kept

Kept outcomes: every step pass/fail row (the pipeline's stage gates), the two-run determinism compare, the six phase modules' outcomes, and the chain review gate legs (planted-pair negative, accept, acceptance freshness).

- R1 (drop): `execBuild`'s `SITE_URL_MISMATCH` assertions on `sitemap.xml`/`robots.txt`. The brief locks "site-address binding stays with site-address-binding.test.ts": that file proves the binding through real builds (criteria 1-7 including byte-equality against frozen dists). The runner's two-line string check is a duplicate guard of the same outcome; removing it does not un-prove anything the binding test does not catch, and the recorded dists' coherence with the ledger domain is still exercised downstream (audits parse the dists; the comparison and status report consume the same artifacts).
- R2 (trim): the three silent skip paths in the chain executors become loud failures, per fixtures recording rules "skips become failures" and T2's "a missing recording fails":
  - `chainRecordingsAbsent` skip in `execChainDisplayCopy` → throw `CHAIN_RECORDING_MISSING`.
  - `execChainSiteRender` missing-package skip → throw `CHAIN_FIXTURE_MISSING`.
  - `execChainVarietyReview` missing package/build-record skips → throw `CHAIN_FIXTURE_MISSING`.
  These paths are unreachable in the committed tree today (recordings exist, design lane ordered), so conversion is behavior-neutral on green and outcome-bearing on broken trees.
- R3 (T5 wiring, additive): a new first runner step `validate-inputs` (kind script, mode real) runs at spine start, before any stage, validating committed capture inputs with the owning skills' existing prep validators, on copies staged inside the run root (never mutating the committed fixtures). Wiring per input family:
  - `homepage-chain/design-plan/homepage-directions.json` → `check-homepage-directions.ts` (same real check H2 uses, here run against the staged copy).
  - `homepage-chain/seed/00-network/homepage-design-specs/*.yaml` → `check-design-instructions.ts` per site.
  - `homepage-chain/recordings/s1-display-copy/*/04-content/home-display.json` → `check-home-display.ts` (the owning skill's output validator) over the staged chain sites.
  - `00-network/pool-observations.json` and `00-network/provider-observations.json` → no separate prep validator exists: `build-providers.ts`/`build-pools.ts` ARE the consuming validators and already run as steps 2-3 of the spine. Recorded as a gap per T5 ("no validator exists") — nothing is built; the steps themselves fail loud on malformed input.
  - `00-network/about-titles-research.json`, `topic-facts-judgments.json`, `topic-ownership-judgments.json`, `operator-ranking.json`, `captures/` → same gap: consumed by build-pools/topic-facts freeze+check steps inside the spine; no separate validator exists. Report-listed.
  - `sites/*/04-content/` weave recordings → no prep validator reads the recording input files themselves (`prepare-briefs.ts` reads plan artifacts regenerated live, not committed recording bytes). Report-listed gap.
  - `sites/*/07-build/`, `07-project/`, `08-domain/` recorded outputs → no validator beyond the schema/exec checks already inside spine steps. Report-listed gap.
  - `homepage-chain/seed/` (control + 00-network + sites minus display-copy) → no whole-seed validator exists; `design-prep.ts` is the owning skill's prep but requires orchestrator state the fixture tree does not carry (it classifies for emission, it is not a validator). Report-listed gap; the per-input validators above (directions, specs, display, specs-vs-sitemap arrangements) cover the parts that have validators.
  - `homepage-chain/audit-evidence/` → ALREADY validated at spine start of use: `assertChainEvidence` in `chainRunBuild` recomputes every bound input hash and version (lighthouse, renderer, chromium) and throws `CHAIN_EVIDENCE_STALE`/`MISMATCH` before any replay; tampering any input in the key set fails loud. This satisfies T5 for this input with no new wiring; the tamper proof is recorded.
  - `homepage-chain/review/negative|accept` + `site-packages/` → hand-written fixtures consumed by the real verify in the spine itself; the spine IS the validator. Report-listed.
- Nothing else in the runner is trimmed: the 24 step rows, determinism compare, and the 7 phase modules are the spine's gate verdicts and planted-fault proofs. The D13 compare is kept: it is the fixture's replay-integrity proof and the chain steps (the expensive part) already run inside the same child runs, so the compare costs the second main-pipeline run only, and losing it would leave the spine unable to detect nondeterministic plan output — an outcome with no other catcher.

### D4 · satellite-review-spine input validation: unchanged

Per D1: inputs live outside owned folders; `prepare-rendered-review` is the owning skill's prep validator and already runs as spine stage 1. Tamper evidence: the existing S3 drift plant (package bytes) plus the implementation-time tamper of one committed seed input prep reads (e.g. corrupting one case site's build-record input in the scratch copy) recorded as going red. No gap on inputs prep reads; inputs prep does not read (recorded review hashes the spine rebinding deliberately normalizes) are report-listed.

### D5 · homepage-chain-spine input validation: already present

H2/H3/H5-H9 ARE the spine-start validation for the committed chain inputs (T5 satisfied by existing cases). The tamper proofs in T1 turn these red.

### D6 · fixture trim: candidate list and procedure

Owned folder: `.claude/workspaces/seo/satellite-network/test/fixture-network/` (7.0 MB tracked, 763 files; `fixture-network-bookstore/` and `three-theme-network/` are NOT owned — no spine reads them).

Deletion candidates (initial inventory, implementation re-verifies each):

- `homepage-chain/recordings/s1-display-copy/dispatch-*/` — `transcript.jsonl` (400K + 360K), `session.json`, `pretool/posttool-*.json`, `subagentstop-*.json`: no tracked test, capture script or runner reads them (grep-confirmed: readers use only `<site>/04-content/home-display.json`; `record-homepage-chain.test.ts` fabricates its own fixtures). `meta.json` and `spend.json` stay (T5 stamps).
- `homepage-chain/seed/00-network/dilutor-eligibility.json` (529K): all 29 pages carry ONE identical eligible set (219 URLs repeated 29×). Compressible candidates: readers consume rows through `eligibleBySlug`/citation closure — the deletion run over the readers decides how many rows/pages may drop. This is a seed artifact (derived), the trim is in-row deduplication by dropping pages no reader cites or trimming the duplicated URL lists only where no reader consumes them; byte-equality is NOT required by any consumer (they rebind or hash-key their own paths).
- `fixture-network/operator-ds/` (`design-system.md`, `tokens.yaml`, 8K): no grep-visible reader anywhere in the repo. Deletion-run candidate.
- `fixtures/` dir inside `satellite-network/test/fixtures` is NOT owned (outside `fixture-network/`); out of scope.
- `00-network/pool-observations.json` (508K): rows no consumer reads — determined by re-running `execPoolBuild` over trimmed copies and diffing its output files (`pools/`, `citations.json`) byte-for-byte, per design question "which service-answer rows each consuming script reads (shown by the consuming script writing the same output before and after)". Same method for `provider-observations.json` (via `execProviderBuild` output `providers.json`) and `about-titles-research.json`, `topic-facts-judgments.json`, `captures/` (via `execTopicFacts` freeze output). IMPORTANT inverse constraint: trimming rows that participate in seeded draws can SHIFT draw indices and change outputs — any row removal that changes output is reverted and the file kept whole; only rows proven output-neutral are dropped.
- Unread duplicates: exact-duplicate scan found only 0.5 MB of duplicates, most legitimate (same font across different package versions; contrast.json across v1/v2 passes — keyed distinct states). No bulk duplicate deletion beyond what the deletion run proves unread.
- PNG/asset files inside `sites/*/07-build/dist`: read byte-wise by audit/packaging steps (hash-sensitive); only files no consumer reads are candidates.
- `tools/record-model-artifacts.ts` (16K): no tracked test, capture script or runner reads it (grep shows zero references), BUT it is the fixture's regeneration tool documented in its own header — the only path to re-record `04-content`/`07-build` when pool/config inputs change. Design fixture rules keep capture machinery for re-recording (verify never re-records, re-record happens in a leaf that changes inputs). T3 deletes only files "no tracked test, capture script or runner reads" — this file IS a capture-side runner (it re-records the recorded model artifacts). Decision: KEEP, reason ledgered for review; if check-issue judges it is not a capture script under the rule, it is a one-file delete whose deletion run is trivially green.

### D7 · deletion-run procedure (T3)

1. Reader inventory: tracked tests/capture scripts/runners naming `fixture-network` (102 test files + 24 non-test readers, exact list below in "Reader list"; regenerated at implementation time with `git grep -l fixture-network -- '*.test.ts' '*.ts'` minus files inside the owned folder itself, so late merges cannot invalidate the plan).
2. BEFORE capture (on the leaf head before fixture edits): for each reader test, run `akrogon run-check --name t3-before-<n> -- bun test --isolate <file>`; record exit + pass/fail counts. For runner/script readers that are capture scripts (`record-homepage-chain.ts`, `capture-chain-evidence.ts`, `record-fixture-weave.ts`, replay runners), no execution — they are paid/granted; their continued readability is proven by the runner staying green and by not deleting their declared inputs (the capture commands' documented inputs stay: seed, home-display sidecars, audit-evidence).
3. Apply candidate deletions/trims in batches (transcripts; operator-ds; eligibility rows; observation rows).
4. AFTER capture: identical commands; criterion: exit + pass/fail/expect counts unchanged for every reader. Any regression → that file/row is a keeper, restored, ledgered.
5. Fast path: readers proven by static inspection to reference only paths outside the edited subtree (e.g. a test reading only `fixture-network/sites/`) are still run once before+after (criterion says every reader), but batched in parallel groups of ≤ 8 with the timings recorded.
6. Final proof artifacts: `find <folder> -type f -size +512k` prints nothing (or the one exception reported with its waiting reader); full-tree inventory diff (before/after file list) ledgered; the whole deletion run cited from kept `run-check` logs.
7. `test:satellite-fixture-network` (the spine itself), `homepage-chain-spine.test.ts`, `satellite-review-spine.test.ts` are reader-adjacent but their T2 records are the stronger per-case proof.

Cost note: ~102 reader test files. Most are milliseconds-to-seconds; the heavy ones are the satellite e2e consumers. Estimated total under two hours wall, run in parallel batches; this is the brief's required evidence and is not optional. No paid launches: every reader is deterministic/local. `issues/timings.jsonl` consulted at implementation for the heavy readers' durations; batching sized from it.

### D8 · T2 per-case output recording procedure

Recording commands (run first thing at implementation, before ANY edit — the plan-time baselines in `implementation/check-plan-baseline-*.log` prove the commands work but implementation re-records on its head):

- `akrogon run-check --name t2-before-runner -- timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — output captured: per-step rows (name, pass/fail, detail) + determinism summary + phase rows. The runner writes `report.json` inside its temp run root which is deleted on exit; the stdout JSON summary is the record (complete per-case output).
- `akrogon run-check --name t2-before-chain-spine -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`
- `akrogon run-check --name t2-before-review-spine -- bun test --timeout=60000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts`
- AFTER (final leaf head): same commands, `--name t2-after-*`. Diff ledgered: expected diffs are exactly H4 removed (case count 9→8, expect count drop) and the runner detail-string changes R1-R3 (skip-path strings gone; step rows otherwise identical). No case skipped: every case present before is either present after or ledgered (H4). Bun prints `(pass)`/`(fail)` per case, so a silently skipped case is visible as a missing line and fails the comparison — that is the mechanical reading of "a missing recording fails": the report ledger must account for every before-line, and check-issue reads the pairing.

### D9 · T1 planted-defect proof runs (implementation, all recorded in report)

All plants in scratch copies (`git worktree add` or file-copy overlays in `/tmp`), never in the committed tree; one break per run (lesson 2026-11-04):

- P1 (S2): corrupt one synthesized p2_coverage input — flip one pair to `same_design: false`→ missing row variant OR simplest deterministic plant: drop one judged pair entry from the synthesized lattice → coverage mismatch red. Command: run S2 with the lattice edit applied in the spine copy. Red proof: `satellite-review-spine` exits non-zero.
- P2 (S3): the S3 case plants two defects inside its own run already (the same_design flip driving the design-repair verdict, and the package-drift bytes driving SITE_REVIEW_STALE). T1 demands deliberately broken copies recorded in the report, so implementation additionally records two scratch-copy plants: (a) the findings lattice written without any same_design pair → no design entry → red; (b) acceptance written onto the reviewed site's manifest before verify → freshness refusal/verify red. These prove the outcome is carried by the verdict path, not by accident.
- P3 (newest renderer, brief-named): copy the worktree to scratch, corrupt one output byte inside `renderers/<RENDERER_VERSION>/render.js` (the frozen newest bundle the audited pass executes) → the audited render emits corrupted dists and the runner turns red (comparison or audit mismatch). The proof that the version under test IS the newest is structural and recorded: `chainRunBuild` re-pins `renderer-upgrade.to_version` to the imported `RENDERER_VERSION` constant unconditionally, and the written `07-build/build-record.json` carries `renderer_version: RENDERER_VERSION` — the report quotes both from the green run's artifacts. Negative control in the same scratch family: reverting the corruption restores green (proves the red was the plant, not environment).
- P4 (H-series): tamper one committed seed input per validator family in the scratch copy: (a) one h1 line into a seed `04-content` page body → H5 red; (b) corrupt one `homepage-design-specs` arrangement key → H3 red; (c) break one direction's arrangement vs kinds key set → H2 red; (d) drop `link-plan.json` from a seed site → H7 red; (e) flip `_identity_binding_hash` → H8 red; (f) add one off-pool dilutor URL → H9 red; (g) corrupt body hash inputs → H6 red. These double as the T5 tamper proofs for the chain inputs.
- P5 (R1): re-derive need — none; R1 is a removal, its outcome is proven by site-address-binding.test.ts staying green (that test is a deletion-run reader).
- P6 (R2 no-skip): delete `recordings/s1-display-copy` in the scratch copy → runner must now FAIL (before trim it would pass with skips; after trim it is red). This is T2's "a missing recording fails" product reading and R2's proof in one run.
- P7 (R3/audit-evidence, T5): tamper one input in the evidence key set (one byte in a staged package token file or the display sidecar) → `assertChainEvidence` throws `CHAIN_EVIDENCE_MISMATCH` before any render replay — recorded red.
- P8 (chain gate legs): already covered by existing in-spine plants (negative leg IS the planted defect; chain-negative phase IS the tamper control) — recorded as such, no duplicate runs.

### D10 · serial-solo structure (waves)

- U1 (wave 1) — spine trims: owns `.claude/hooks/tests/satellite-review-spine.test.ts` (no-op or comment-only adjustments — likely zero edits), `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` (drop H4), `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (R1, R2, R3) + `fixture-network/phases/` only if a skip path lives there (it does not). No shared resources (all runs use tmpdirs). Before anything: re-record D8 baselines.
- U2 (wave 2) — fixture trim + deletion run: owns `.claude/workspaces/seo/satellite-network/test/fixture-network/**` plus `fixture-network/README.md` + `homepage-chain/seed/PROVENANCE.md` updates. Depends on U1: the trimmed spines are the readers the deletion run must satisfy, and baselines must not mix pre/post-trim spines.
- U3 (wave 3) — proofs + report: T1 plant runs (P1-P8), T2 after-records + ledger, T3 scan + inventory diff, T4 scans, T5 stamp audit table (scan of meta.json/evidence.json/PROVENANCE.md completeness; gaps listed, never patched), `implementation/report.md` assembly. Depends on U2 final tree.

Every wave holds one unit → serial-solo: A implements the plan itself with no workers.

Restart boundaries (slow-run): after U1 commit, after each deletion batch in U2, after each proof batch in U3; all state lives in git commits plus the report artifact, so a re-entry resumes from the report.

### D11 · commit/trailer rules

- Test-Change citations (akrogon phase.ts `requireTestChangeCitations`, release dbd2bc02): required for every MODIFIED or DELETED file whose path contains a `test`/`tests`/`fixtures`/`fixture`-family segment or matches `*.test.*` — that includes `run-fixture-network.ts` (lives under `test/`), both spine test files, and every deleted file under `fixture-network/`. One `Test-Change: <path> <source and reason>` line per path, single-line, in the final trailer block; a later empty commit may carry citations. Files deleted in the hundreds-of-files fixture trim are cited in batched empty trailer commits, one line per path, generated by script with the verdict as reason (same pattern the test-cuts leaves use).
- No commit of `.pi-command-logs/` or implementation artifacts into the leaf worktree (the artifacts live in the leaf folder in the main checkout, outside the worktree).
- package.json is NOT edited: the script line `test:satellite-fixture-network` stays as-is (design: no script line except the one named; none is named for removal/addition).

### D12 · T4 proofs

- `grep -rn "capture-seo-planning\|capture-website\|session-trace" .claude/workspaces/seo/satellite-network/test/` → empty; plus scan of owned tree for any `capture-*.ts`/`record-*.ts` outside the known capture-consumers — the only matches are `tools/record-model-artifacts.ts` (kept per D6, ledgered) and the runner itself.
- `git diff --name-only <base>...HEAD` filtered to paths outside owned set must be empty. Owned set: the two spine test files, the runner, `fixture-network/**` incl. README/phases, plus `implementation/` artifacts in the leaf folder.

### D13 · T5 stamp audit procedure

Scan (implementation, scripted): every `meta.json`, `evidence.json`, `PROVENANCE.md`, `recording-meta.json` under the owned tree → extract presence of (model | date | commit/source_revision | capture_command) for model recordings, (source | date | capture_command) for service answers. Known at planning: `s1-display-copy/meta.json` lacks a `model` field (has capture_command, source_revision, recorded_at_utc) → will be report-listed, not patched. `audit-evidence/manifest.json` carries capture_command + captured_at + versions. `recording-meta.json` per site named in README as carrying grant/model/sessions/cost/revision — verified at implementation. `seed/PROVENANCE.md` carries derivation + revision. Service answers: `provider-observations.json`/`pool-observations.json` rows carry per-row `source_url` + `observed_at` but the file-level capture command is unnamed → report-listed if no stamp file covers them. Findings recorded, never patched (T5 locked).

## Condition-to-case trace (per plan.synthesis rule)

- T1 "each kept outcome still goes red": case = the P1-P8 plant runs, one per outcome, run where the outcome's kept state lives (the spine run itself). Red at planning: N/A — no new permanent test is written (proofs are records per chart 3a); the plants are implementation-time recorded runs, exactly what T1 names as its evidence ("recorded in the implementation report"). Traced: the rule's red-at-planning applies to tests written for criteria; T1-T5 each name their proof as records/runs, so no new test file is planned and none is committed red-first.
- T2 "no case skipped": case = the before/after line pairing in D8; H4 is the single ledgered drop. The runner `recordings-absent` behavior change (R2) is proven red by P6.
- T3 "no unread file": case = deletion run D7; "no file over 512 KB" case = the final `find` scan printing empty on the final tree. Rerun trigger: any fixture edit in the leaf.
- T4: scans in D12; `git diff --name-only` on the final head.
- T5 tamper-loud: cases P4/P7 where validators exist; inputs without validators are report-listed gaps (T5 explicitly directs listing, not building).
- Brief-named renderer outcome: P3 covers both the planted render defect and the pinned-version negative.

## Reader list for the deletion run (regenerate at implementation; captured at planning)

Non-test readers/capture scripts/runners (24): `.claude/hooks/tests/test-satellite-network-paths.ts`, `.claude/skills/test-audit-satellite-network/scripts/network-near-similarity.ts`, `.claude/workflow/scripts/capture-chain-evidence.ts`, `.claude/workflow/scripts/lib/consumer-exclusions.ts`, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `.claude/workflow/scripts/record-fixture-weave.ts`, `.claude/workflow/scripts/record-homepage-chain.ts`, `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/workflow/scripts/run-satellite-update-replay.ts`, `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`, `.claude/skills/arch-discover-providers/test/about-titles-stage.ts`, `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts`, `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `.claude/skills/dev-render-satellite/test/record-expectations.ts`, `.claude/skills/write-satellite-content/test/live-plan-run.ts` (if present at impl), `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`, `.claude/skills/write-satellite-content/test/page-brief-baseline-fixture.ts`, `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (test), `.claude/workspaces/seo/satellite-network/test/chain-font-fixture.ts`, `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` (test). Test files (102): the full `git grep -l fixture-network -- '*.test.ts'` set captured at implementation into the report appendix; key consumers include all `dev-render-satellite/test/*` chain readers (19 files), `write-satellite-content/test/*` (13), `_shared/scripts/check-site-design*` (6), hooks tests (14), `arch-discover-providers/test/*` (9), satellite-network workspace tests (13). Wait-bucket: none of the 126 matched files sits in the walk-control or N1 wait buckets per leaf-review-B's partition check at charting; implementation re-verifies by checking the wait-bucket lists in `test-cuts` briefs before trimming any file a wait-bucket test reads (if found, that file is exempt per the shared fixture rule and goes to the exception report).

## Criterion-to-proof map

- T1 → D9 plant runs recorded in implementation/report.md; no `checks` addition (brief names none).
- T2 → D8 before/after run-check logs + report ledger; rerun trigger: any spine or fixture edit. Size: minutes.
- T3 → D7 deletion run logs + final `find` scan + inventory diff. Size: up to hours (parallel-batched); the only slow part of the leaf.
- T4 → D12 scans on final head. Seconds.
- T5 → D13 stamp audit table + P4/P7 tamper reds + gap list. Minutes.
- `checks` impact: `test:satellite-fixture-network` (in `framework:verify:cheap`) and `hooks:selftest` / `test:satellite-network` must stay green; they are existing configured commands already covering these spines — no new check is added, per the brief.

## Open limitation (preserved)

- Inputs with no existing prep validator (research observations, judgments, weave/build recorded outputs, whole-seed) stay validated only by their in-spine consumers; the gap is report-listed per T5 and never patched. This is a real limitation: a tampered input the consumer silently normalizes would pass; the leaf accepts it because building validators is foreclosed ("no validator is built").
- The deletion run cannot prove capture scripts' paid paths (record-homepage-chain, capture-chain-evidence) execute identically — only that their declared inputs remain present and the free spine stays green. Recorded as the deletion run's boundary.

## Implementation notes

(none yet — reserved for locked-means replacements during implementation)
- 2026-12-19 (implement): D3-R3's "staged copies" means isolated scratch trees, not run-root staging: `seedChain` into the run root before `network-init` exposed the chain control ledger to the main network's in-memory hosting assignment and broke `network-pool-build` with `TOPIC_OWNERSHIP_STALE` (`u1-spines-after-trim` iteration vs green `t2-before-runner`). The scratch-copy mechanism keeps the stated result (existing validators over committed bytes at spine start); recorded in the implementation report.
- 2026-12-19 (implement): H6's planted proof is partial — `rebuildSessionBodies` rebases the manifest hash to the rebuilt body, so a corrupted hash self-heals and cannot turn red; the red-proof that exists is the `unverifiable`/`body_missing` guard (proven red). Recorded as an open limitation.

- 2026-12-04 (check.repair B): T1/T5 require kept mechanical defect records. B supplies direct S2 lattice and S3 request/freshness records on the existing review spine, H6's missing-hash guard, and runner-start tamper records using the existing validators. For P2b the scratch consumer's freshness result is deliberately forced to fresh, rather than prewriting acceptance, while the same complete S3 case and assertions run. P3 uses a runtime throw after the newest bundle's shebang; its red log names renderer 1.19.0 and restoration is green. The green invalid-arrangement-value probes show that check-design-instructions only checks unit/key/constraint shape, so the spec tamper uses invalid unit (red) and H3 additionally renames an arrangement key (red). Commands, unchanged case scope, probes, red logs and restored green logs are in implementation/repair-b-plants.json and report.md. No brief/design text or validator is changed.
