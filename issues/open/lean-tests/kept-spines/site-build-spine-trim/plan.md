# Plan: site-build-spine-trim

Slot A plan.synthesis, 2026-12-04. Sources: leaf brief.md, leaf design.md, live tree at worktree main a68771f027.

## 1. Scope read-back

Seven spine test files trimmed to important outcomes; five fixture folders (`composition-spine/`, `schema-spine/`, `csp-spine/`, `mockup-video/`, `mockup-bundle/` under `.claude/hooks/tests/fixtures/`) deep-trimmed to what tracked tests, capture scripts and runners read. No new test file, no new permanent test, no `run-*-proof.ts`, no stamp patching, no re-record, no paid call. Proofs are recorded runs in `implementation/report.md`.

## 2. Decisions

### D1 — "Important outcome" definition and the keep/drop rules (model choice; review reads this)

An important outcome is an objective pipeline result per the design's spine definition: each stage's gate verdict, its finding codes, and its required fields. Concretely a case is kept when it decides, for a real consumer of the pipeline: a verdict (pass/fail, exit code, halt code), a typed classification with a fixed answer set (finding rule codes, gap codes, tier verdicts, coverage MATCHED/MISSING/UNCLASSIFIED classes, members/assignments sets), an exists/does-not-exist fact (emitted files, dist routes, published bytes), byte/value equality against committed recordings (the spine mechanism itself), or a refuse/stop behavior (UNASSIGNED_PAGE, PAGE_DATA_MISFIT, HEADERS_STALE, CSP_STALE, SCHEMA_*).

A case is dropped when it is:

- **R-DUP**: a duplicate of a kept outcome already proven in the same file (same verdict over the same inputs, e.g. recording `DONE` outcome asserted both in log and in meta keys, envelope-key assertions duplicated across stages 6 and 10).
- **R-FORM**: a form/text pin of recorded artifacts — exact transcript strings, exact wording in logs, presentation shape of captured output — that judges how the model wrote rather than what the pipeline produced (the model-choice rule: counts, shares, wording and style are not outcomes).
- **R-DETAIL**: an implementation detail the pipeline does not promise (argv membership pins of the capture launcher, cwd shape, handoff `$schema` boilerplate repeated per recording, `pages` array ordering pins where membership is already proven).
- **R-REC**: recording-hygiene evidence with no independent pipeline outcome where the same recording's real replay already proves the consumption (dispatch count + skill + tier checks collapsed into one per recording; separate `session.json parses` cases go).
- **R-MERGE**: a case whose assertions fold into its sibling without losing coverage (positive+negative pairs sharing one setup merge into one case with both arms).
- **R-STANDIN**: labelled stand-in cases (`[stand-in; owner: ...]` in family-membership) assert fixture presence only — exists checks whose substance is already proven by the real replay cases; dropped, with the stages.json table check kept.
- **R-SCRATCH**: csp-spine `scratch lifetime` cases prove test-harness cleanup (tmp hygiene), not the CSP chain — the leaf that owned scratch-lifetime is gone; dropped.
- **R-RED-CASE**: csp-spine's `red case` describe asserts the test's own assertion helper throws — it tests the test, not the chain; the same drift outcome is already proven by the stage-7 negative. Dropped.

Tier-pin replay checks (`checkChildTier`) are kept **collapsed to one case per recording** (not per dispatch and not duplicated across writer/composer in family-membership, prep/compose/finalize in landing): the tier fact is objective (model/effort per transcript) and cheap, but its value is capture integrity, not pipeline outcome — one case per recording keeps that at minimum cost.

### D2 — Per-case ledger format

`implementation/report.md` carries the per-case ledger: for every case in the before-recording, one line `KEEP <name>` / `DROP <name> — <reason class> — <one-line reason>` / `MERGE <name> → <target> — <reason>`. T2's rule: the after-run's case list plus the ledger's KEEP+MERGE entries must account exactly for the before-run's case list; a case absent from both ledger and after-run fails T2 ("no case is skipped"). The ledger in report.md is the record; plan.md section 4 carries the planned decisions.

### D3 — Spine proof command shape (T2)

Per-case output before/after uses `bun test --isolate --reporter=junit --reporter-outfile=<path> ./<test file>` (bun's junit reporter exists at AKROGON_BASE, verified `--help`). Each `<testcase>` row is normalized (strip time/line attributes) into a sorted name list plus pass/fail state. Before-runs happen on the untrimmed tree inside the test commit wave; after-runs on the trimmed tree. Diff must be exactly the ledgered drops/merges. `family-membership-spine` + `composition-spine` + `extract-template-family-spine` are run with the composition fixtures intact and again after the fixture trim — but the criterion's before/after pair is spine-edit-before vs spine-edit-after with fixtures unchanged; fixture deletion is proven by T3's deletion run, not by T2's diff.

### D4 — Planted-defect red proofs (T1)

Each kept outcome needs a red run on a deliberately broken copy. Kept negative cases already in the spine are planted-defect proofs by construction (they mutate a copy: csp's youtube-drop, schema's rewriteJsonLd negatives, composition's mutated bindings, media's ghost url). For kept positive outcomes with no negative pair, the implementer plants one defect per outcome family per spine — a mutation on a fixture copy or input — and records red output in report.md. The defects are enumerated in section 5 per spine. These are run records, not permanent tests (no test file is added).

### D5 — Fixture trim mechanism (T3)

Per folder, in order:

1. **Static scan**: `git grep` (tracked tree) for every file or dir name; capture scripts `record-*.ts`, `capture*.ts`, `prove-*.ts`, bench scripts and e2e specs count as readers; the spine tests themselves count.
2. **Transcript strip**: every `transcript*.jsonl` in owned folders is rewritten to compact tool-event form — one JSON object per line keeping exactly the fields consumers read (see D6), dropping `message.content` payloads except the text of `assistant` entries needed by scans named in D6, progress/hook rows no consumer reads, and `api-request-blob` rows (schema-spine names them explicitly as mirrors). The strip target is ≥70% byte reduction per transcript; the exact field list is a trim detail proven by the deletion run, not a promise.
3. **Deletion run**: candidate files (no static reader) are deleted; then every tracked test that names the folder — the complete list in section 6 — is run green, plus the spine files themselves. Any red implicates a deleted file: restore, ledger as read. Result: survivors are exactly files a reader names or the deletion run proved read.
4. **Duplicates**: byte-identical pairs where one copy is named by no reader/provenance lose the unnamed copy. The mockup-video intro-clip pair (`delivery/media/web/videos/tour/…` vs `delivery/assets/videos/tour/…`) is decided by which path the provenance/staging chain hashes: a path a capture or provenance names stays.
5. **Size sweep**: after trim, any file over 512 KB remaining in the five folders is listed in report.md with its waiting reader (the exception list belongs to `verify-root-collapse`; this leaf reports, does not register).

Expected outcome class (from D-scan): transcripts dominate (~7 MB of the owned tree). `family/`, `live/`, `stage11-site`, `happy` are small but partially unread — the deletion run decides file by file.

### D6 — Transcript consumer contract (what the strip must keep)

Fields read by tracked consumers, gathered from live reads:

- `type` — every scan filters on it (`assistant`, `user`).
- `agentId`, `sessionId` — `checkChildTier` identity match.
- `effort`, `message.model` — `checkChildTier` tier match.
- `message.content` array entries of `assistant` rows, with `type`/`name`/`input` for tool_use blocks — the scan tests read tool_use `file_path`, `command` (csp, schema, composition finalize, media binary-write scans).
- `tool_use_id` pairing for the finalize IA-read (`content` of the tool_result) — composition-spine's finalize test reads result content text for the IA row regex.
- Rows of `type` `user`/`assistant` only; `isSidechain`-style bookkeeping fields only where `checkChildTier` or a scan reads them.

No consumer reads: timestamps, uuids, parentUuid, gitBranch, cwd, version, userType, isMeta, promptId, entrypoint, hook payloads, api-request-blob mirrors — dropped unless a scan names one (the deletion run catches a miss).

### D7 — Service-answer rows: none in owned folders (open question answered)

The five owned folders hold no service answers (no dataforseo/formspark/ahrefs/lens rows). All recordings are model sessions or derived artifacts. The "which service-answer rows each consuming script reads" question resolves to: not applicable here; nothing to trim by rows. Verified by scan in the inventory unit; the scan output lands in report.md.

### D8 — Prep validators per spine (T5, open question answered)

The leaf adds **no validator**. Where the owning skill has an existing input validator CLI, the spine invokes it at test start (`beforeAll` or first test) over the committed inputs it replays; tamper-red is proven by a mutation run recorded in report.md. Where none exists, report.md names the input and the gap. Mapping decided from live surfaces:

| Spine | Committed capture inputs it replays | Existing validator | Invoked at start |
|---|---|---|---|
| composition-spine (+extract/family-membership) | `family/ia/architecture.md`, `family/ia/page-plan.yaml` | `arch-create-ia/scripts/check-page-plan.ts` (`--ia` `--plan` input validation, `*_INVALID` codes) | yes — composition-spine (once, covers the three sibling files reading the same inputs) |
| composition-spine | `live/wireframes/` | `arch-create-wireframe/scripts/check-prep.ts` exists but validates disclosures/overrides against evidence and business inputs the spine does not carry — it is not an input validator for this replay surface | no — gap reported |
| composition-spine | `family/content/` writer census + `live/secondary.txt` | `_shared/scripts/family-membership.ts check` | yes — already run inside composition/family-membership cases; hoisted invocation at start added |
| composition-spine | `family/design-system/tokens.yaml`, `live/design-system/tokens.yaml` | none found (token-contrast verifies authored tokens, not fixture reads) | no — gap reported |
| schema-spine | `recordings/*/output/schema-recommendations.md` | `test-audit-technical-seo/scripts/check-seo-plan.ts` (already run in spine) + `parseSchemaPlan` hard parse in stage 4 | yes — already present; start-position hoisted |
| csp-spine | `inputs/analytics-config-on.yaml`, `forms.yaml`, `embeds.json`, `font-delivery.json`, `privacy-context.yaml` | none found — write-policy compile failure is the closest existing gate but validates consumption, not the input | no — gap reported per input |
| media-intake-spine | mockup-bundle/mockup-video `delivery/` provenance trees | the provenance itself is self-authenticating: `stageMockupBundle` re-hashes and `resolveReviewedBundle` verifies bytes; ISA `check` CLI validates compositions/pool inputs | yes — ISA check already run; staging hash verification already inherent; no addition |

"At start" means before the first stage case of the trimmed file — a `beforeAll` block or the first test — so a tampered input fails fast and loud. Tamper-red proof: one mutation per validator (corrupt one input byte/row) run once per spine, red output recorded.

### D9 — thin-build trim

Keep the four static-HTML member cases (full/single/empty/prose) — they decide the thin-state classification (exists/attribute state machine). Drop the Chromium stacking case (R-DETAIL-adjacent: visual styling outcome — padding and computed colors are rendering cosmetics, not a pipeline verdict; also the expensive lane). Reason recorded: the thin-state mechanism is fully exercised by the static dist markers the same build emits.

### D10 — csp-spine trim

Keep: stage-1 collapsed recording case; stage 2-3 compile on/off (merge into one case with two arms? No — different inputs, both verdicts important; keep both); stage-4 build bytes+identity (merge staleness-sha case in as second arm); freshness green+CSP_STALE red; stage-5 prep byte-equal on/off; stage-6 worker response CSP; stage-7 built pass + frame-src negative; stage-8 served pass + frame-src negative. Drop: `scratch lifetime` ×2 (R-SCRATCH), `red case` (R-RED-CASE), stage-table shape cases fold into one (R-DUP — stage table is bookkeeping).

### D11 — Wave structure

```
Wave 1: U1 inventory+baseline (alone)
Wave 2: U2 composition chain, U4 csp chain, U6 media chain   (3 parallel workers)
Wave 3: U3 schema chain, U5 small spines                     (2 parallel workers)
Wave 4: U7 closeout (alone)
```

U3/U5 wait on Wave 2 because U3's deletion run must execute shared readers (`batch-lane-fixtures`, `section-reader` etc.) while U2 mutates overlapping reader sets, and heavy concurrent astro/ffmpeg runs risk resource interference; U5's extract/family-membership spines read composition fixtures that U2 trims. U7 alone because it runs the widest sweep. Parallelism beyond this is unjustified: serial order is driven by shared fixture paths (dependency) not choice. This is not serial-solo: waves 2 and 3 hold 2-3 independent units each.

### D12 — No env inputs needed; no paid calls

`inputs: []` in readiness.yaml; all proofs are free local replays. No `Missing:` lines exist in `akrogon status`. The `GOOGLE_OAUTH_*` env_names on the leaf are repo-wide config, unused by any spine or proof command here.

### D13 — Proof command equivalence

All proof commands use `bun test` directly (the configured runner semantics: `hooks:selftest` is `bun test` over the same files; per-file `bun test --isolate ./path` matches the repo's runner idiom per test:csp-spine/test:thin-build script lines). Reader tests outside `hooks/tests` run through their existing script line where one exists (`test:thin-build`, `test:playback-probe`, `test:extract-template-family`…) or direct `bun test ./path` where the lane composes them the same way.

### D14 — Ledger for brief/design conflicts

None found. One design/brief tension noted for review: brief T5 says the spine "runs it at start" for the validator; composition/schema already run their validators mid-file. D8 hoists invocation to the start position, satisfying the letter of T5 at minimum diff.

## 3. Read-first paths

- `.claude/hooks/AREA.md`, `.claude/guides/testing.md` — test conventions (verify: no spine docs found referencing these fixtures; docs impact reviewed in U7).
- `.claude/hooks/tests/fixtures/mockup-video/README.md`, `mockup-bundle/README.md` — the stamp/provenance contracts for the two media folders.
- `.claude/workflow/scripts/lib/session-trace.ts` — `checkChildTier` exact field reads (D6).
- `.claude/scoreboard/bench.ts`, `bench-parallel.ts` — step-bench consumers: `capture-website.ts` reads only `composition-spine/live/design-system/tokens.yaml` from owned folders (T4 freeze target); nothing else in owned folders feeds bench.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — T4 input proof.
- `learnings/LESSONS.md` — relevant lessons applied: `bun test <path>` needs `./` prefix (all proof commands use it); no async-expect wrapper on browser-heavy promises (thin-build already complies); error messages must not name paths deleted on failure.
- `.claude/workflow/scripts/record-composition-spine.ts`, `record-mockup-bundle.ts`, `record-mockup-video.ts` — capture scripts reading `composition-spine/live/` + `family/ia/architecture.md` (reader set).

## 4. Per-spine keep/drop/merge plan (planned ledger; report.md carries final)

### 4.1 composition-spine.test.ts (106 cases → ~40)

KEEP: stage-table single merged check; stage-2 collapsed recording case (dispatch+skill+tier+DONE); `produced composition is template-composition-v1 service` (required fields); `every recorded section carries a contract-shaped binding` (structure verdict); vocabulary-manifest consumer-key case; all six stage-3 normalization cases (objective unions/ids/counts/collision codes); stage-5: `unmodified zero findings` + the mutated negative matrix — drop exact duplicates of the same rule: keep one negative per distinct rule code (`broken-relation`, `unbound-unit`, `blank-shown`, `n1-unresolved`, `props-misfit`, `unresolved-ref`, `placeholder-target`, `binding-invalid`, `props-unavailable`, positive arms for crossed-claims/link-CTA/ref-list) — the V11 P18 set collapses from 8 to 2 (one positive crossed-claim, one negative), the literal-shape set (#643) collapses to 1 merged case, media-asset cases merge to 1, cta negative set (~8 cases) collapses to one case per distinct rule; `CLI derives shared-source consumers` keep; `CLI prints unmatched writer unit as EVIDENCE` keep (exit-code + classification outcome); stage 6 byte-equality cases keep (the spine mechanism); stage-6 envelope case keep one copy (drop the stage-10 duplicate); stage 7 both cases; stage-10 collapsed recording case + `output page reads derived data` (required fields) + handoff root-route + getStaticPaths (drop spec-members pin R-DETAIL — membership already proven in stage 6 inputs); finalize: keep `drafted handoff binds ia_path` (classification), `Gate 0 read the IA` (behavioral, uses transcript content), `recorded run finishes with gates passing` (verdict), collapsed tier case; drop `resolver draft RESOLVED` (R-DUP of handoff binds case); landing: keep prep-plan classification, composed-page verdict, gates-pass verdict, collapsed tier case; drop `names copy recording`/component-exists pins (R-REC/R-DETAIL); stage 9: keep zero-findings positive + one negative per action rule (`action-missing`, `condition-resolved` target semantics, `placeholder-target` is already covered in stage 5 — drop duplicate); keep flagged-CLI clean-run case; stage 11 both cases; stage 12: all — the typed coverage positives, red lane, and synthetic variants are each a distinct classifier outcome (image-asset classing, label-body relation, noncanonical shown, secondary archetype, unclassified path, nested unclassified, literal-CTA link classing); component loader: keep needs-creation, inline, matched-unreadable, root-resolution cases (distinct exists/refuse outcomes).

### 4.2 schema-spine.test.ts (32 cases → ~20)

KEEP: producer recording cases collapsed (one per producer recording incl. the planning-check replay — merge the two per-stage pairs into one case each); stage-4 parse cases (3 scopes + local-routes); stage-5 injector; stage-6 create shape; stage-7 collapsed recording + facts-import + worker-never-reads-facts + member-bindings; stages 8-9 build+records (merge noindex into it as one arm? no — noindex is a distinct required-field outcome but trivially cheap: fold into build case as one assertion, ledgered MERGE), gate pass, graph-equality, mutation-propagation, opening-hours fidelity; stage 11 generated-404 + planned-route-missing; stage 10: keep the real-gate-failure end-to-end case, drop the staged-emit-only duplicate (R-DUP — same verdict, weaker proof); negative matrix: all six (distinct finding codes); office-coordinates: both (distinct token/geo verdicts).

### 4.3 csp-spine.test.ts (20 cases → ~13)

Per D10. Additionally the two stage-table cases merge into one.

### 4.4 media-intake-spine.test.ts (20 cases → ~14)

KEEP: stage-1 photo intake; stage-2 video intake; stage-3a audit gaps; stage-3a repair identity; stage-3a provenance collapsed to one tier case (merge into audit case? no — distinct recordings; keep as one collapsed case); stage-3b real assign incl. UNASSIGNED_PAGE refuse; by_page family; recorded template repair pre-assembly; two-member distinct fills; stage-4: collapsed tier case, drop binary-write scan (R-REC — transcript hygiene of the capture, not a pipeline outcome; ledgered), connected replay + red arm + walk folders (merge walk into replay as assertions? keep separate — distinct outcome class: mount isolation); stage-5 same shape; stage-6 all three (map/publish/check/build, brand lane, red restore).

### 4.5 family-membership-spine.test.ts (17 cases → ~10)

KEEP: recordings-index (meta contract), stage-1 manifest members, stage-1 batch assignments+fit, stage-2 writer census, stage-4 resolver, writer/composer tier collapsed to ONE case covering both recordings, wireframe-briefs propagation, all stage-8 hero cases except: drop `hero without display props skips` (R-DUP — zero-finding positive already covered) — no: it is a distinct classification rule (skip vs findings), KEEP; drop nothing else in stage 8 except merging the two negative H1/H2 arms into one case. DROP: all 8 stand-in cases (R-STANDIN).

### 4.6 extract-template-family-spine.test.ts (3 cases → 3)

All kept — already minimal, all real outcomes, C-flagged catcher.

### 4.7 thin-build.test.ts (5 cases → 4)

Per D9.

## 5. Planted defects per spine (T1 additions beyond existing negatives)

- composition: corrupt one byte in `family/content/writer/service-pages/plumbing.md` → stage-6 byte-equality red; drop one member from recorded `pages[]` copy → stage-5 zero-findings red. Recorded.
- schema: delete `recordings/worker/output/site/src/pages/index.astro` copy → stage-7 output-files red.
- csp: corrupt `inputs/forms.yaml` copy → compile red or surface assertion red.
- media: flip one byte in a committed pool photo copy → stage-4 provenance hash red (already inherent — record it as the planted run).
- family-membership: remove one member from writer census copy → stage-1 red.
- thin-build: remove one item from full-faq copy → thin-marker red.
- extract-template-family: alter one golden byte → byte-equality red (the golden compare is the outcome).

## 6. Reader lists per fixture folder (deletion-run scope, T3)

Static name-scan result at plan time (loose scan; inventory unit re-verifies with exact path extraction):

- **composition-spine**: spine trio (composition/family-membership/extract-template-family), `client-voice-spine.test.ts`, `conditional-consumer-ts-binding.test.ts`, `family-artifact.test.ts`, `family-resolver.test.ts`, `family-secondary-conflicts.test.ts`, `batch-lane-fixtures.test.ts`, `csp-spine.test.ts`, `extracted-entries-regressions.test.ts`, `finished-site-review.test.ts`, `heading-only-ref.test.ts`, `page-data-guidance.test.ts`, `receiving-contract-draft.test.ts`, `recording-driver-cleanup.test.ts`, `recording-driver-inputs.test.ts`, `removal-pins.test.ts`, `wireframe-readers-move.test.ts`, `dev-build-astro/test/section-reader.test.ts`, capture scripts `record-composition-spine.ts`, `record-mockup-bundle.ts`, `record-mockup-video.ts`, `capture-website.ts` (tokens.yaml only), fixture capture scripts under other folders (composition names appear in `client-voice-spine/scripts`, `csp-spine/scripts`, `finished-site-review/scripts`, `image-slot-assignment/scripts`).
- **schema-spine**: schema-spine.test.ts, `batch-lane-fixtures.test.ts`, `batch-library-map.test.ts`, `handoff-resolver.test.ts`, `validate-handoff-schema.test.ts` (wait-bucket: verify-pin-unlock territory — still run), `ia-spine.test.ts`, `keyword-intent.test.ts`, `recording-driver-cleanup.test.ts`, `dev-build-astro/test/section-reader.test.ts`, `test-audit-technical-seo/test/meta-row-edits.test.ts`.
- **csp-spine**: csp-spine.test.ts, `prereq-fails.test.ts`, `recording-driver-cleanup.test.ts` (harness/prereq.ts is not a test — a shared import).
- **mockup-video**: media-intake-spine.test.ts, `driver-failure-mode.test.ts`, `scratch-writer-isolation.test.ts`, `playback-probe.test.ts` (test:playback-probe lane), `dev-cf-workers-deploy/test/live/media-range-live.ts` (live-lane script — reader but not verify-tracked; ledger if unwired), `e2e/mockup-video-playback.spec.mjs` (unwired e2e — N1-waiting class; run if runnable, ledger otherwise), `record-mockup-video.ts`, `integrations/lens/scripts/prove-mockup-video.ts`.
- **mockup-bundle**: media-intake-spine.test.ts, `mockup-bundle.test.ts`, `site-media-publisher.test.ts`, `context-acceptance-consumer-lock.test.ts` (+ lib `context-acceptance-consumer.ts`), `driver-failure-mode.test.ts`, `recorder-proof-isolation.test.ts`, `scratch-writer-isolation.test.ts`, `recording-driver-cleanup.test.ts`, `e2e/mockup-bundle.spec.mjs` (unwired), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `prove-mockup-video.ts`.

Wait-bucket note: `validate-handoff-schema.test.ts` is `--path-ignore`d in hooks:selftest and is the only ignored reader; it still runs in the deletion run (T3 requires it). Unwired e2e specs: attempt `playwright test` once; if unrunnable in this harness, ledger exact error, no repair (out of scope — wiring is test-wiring's).

## 7. Wave checklist (owned paths per unit)

### U1 — Inventory + baselines (Wave 1, alone)
Owns: `implementation/baseline/` (new dir in leaf worktree), `plan.md` updates. No product files.
- Re-run exact reader scan; write the authoritative reader list per folder into report skeleton.
- T2 before-runs: junit capture per spine file (7 runs) on untrimmed tree → committed in the test commit.
- T4 frozen-path manifest: enumerate capture scripts in owned folders + their input closure; record sha256 manifest. Includes `tokens.yaml` ×2, capture scripts themselves, everything `capture.ts`/`capture-finalize.ts`/`capture-landing-composition.ts`/schema/csp capture scripts read inside owned folders.
- Service-answer scan (D7 evidence).
- Stamp audit for T5: enumerate every `meta.json`/`evidence.json`/`PROVENANCE.md`/`README.md` stamp in owned folders; record which of model/date/commit/capture-command each carries — gaps listed, not patched.
- Verify `arch-create-wireframe/scripts/check-prep.ts` applicability for D8.

### U2 — Composition chain (Wave 2)
Owns: `.claude/hooks/tests/composition-spine.test.ts`, `family-membership-spine.test.ts`, `extract-template-family-spine.test.ts`, `fixtures/composition-spine/`.
Shared readers executed (never edited): the composition reader list in section 6.
- Trim three spine files per 4.1/4.5/4.6; validator hoist per D8; T2 after-run diff vs ledger; planted reds per section 5; fixture trim per D5/D6; deletion run over full composition reader list.
- Depends on: U1 baselines.

### U3 — Schema chain (Wave 3)
Owns: `.claude/hooks/tests/schema-spine.test.ts`, `fixtures/schema-spine/`. Same shape as U2 for schema readers.
- Depends on: U1; sequenced after U2 to avoid concurrent heavy-build interference with overlapping readers.

### U4 — CSP chain (Wave 2)
Owns: `.claude/hooks/tests/csp-spine.test.ts`, `fixtures/csp-spine/`. Same shape; csp reader list small. Planted defects mostly exist; record compile-tamper red.
- Depends on: U1.

### U5 — Small spines (Wave 3)
Owns: `.claude/skills/dev-build-astro/test/thin-build.test.ts`. Trim per D9; planted red; no fixtures.
- Depends on: U1 (parallel with U3).

### U6 — Media chain (Wave 2)
Owns: `.claude/hooks/tests/media-intake-spine.test.ts`, `fixtures/mockup-video/`, `fixtures/mockup-bundle/`. Trim per 4.4; transcript strip in both folders' recordings; deletion run incl. `mockup-bundle.test.ts`, `site-media-publisher.test.ts`, playback-probe lane, unwired e2e attempt; duplicate-mp4 decision run.
- Depends on: U1.

### U7 — Closeout (Wave 4, alone)
Owns: `implementation/report.md` assembly. No product files.
- Full ledger reconciliation (T2 exact accounting), consolidated red records (T1), final size sweep + >512KB exception list (T3), frozen-path sha re-verification (T4), stamp gap list + validator-gap list (T5), docs sweep verdict.

## 8. Interfaces needed

- `bun test --reporter=junit --reporter-outfile` — exists in installed Bun (verified `--help`).
- `akrogon run-check --name <label> -- <cmd>` for every proof run.
- No new interfaces.

## 9. Criterion → proof mapping

**T1** — proof: per-spine trimmed-suite green run + the negative-case pairs inside it + planted-defect red runs (section 5), each through `akrogon run-check`, outputs recorded in report.md. Size: minutes per spine (composition/schema heavy builds may be tens of minutes — unknown until first run; restart boundary: per-file runs are independent). Rerun trigger: any later edit to the same spine or its inputs.

**T2** — proof: junit name-list diff per spine file before/after + ledger. Command: `bun test --isolate --reporter=junit --reporter-outfile=<f> ./<spine-file>` then normalization+diff shell one-liner recorded verbatim in report. Size: same as T1 (shared runs — the T2 capture comes free from the same invocations). Rerun trigger: same.

**T3** — proof: deletion run per folder: the reader list commands green after deletion + `find` sweep output showing survivors + size table + exception list. Size: hours (the full reader set includes heavy spine files; each folder's run independent — restart boundary per folder). Rerun trigger: fixture content change.

**T4** — proof: sha256 manifest of frozen paths before/after, byte-identical; report lists paths. Command: `sha256sum` over the manifest + `git diff --stat` empty for those paths. Size: seconds. Rerun trigger: any fixture edit.

**T5** — proof: stamp audit table in report.md (facts present per stamp, gaps listed unpatched); validator-at-start runs green + tamper-red mutation runs recorded; validator-gap list. Size: minutes. Rerun trigger: input or spine edit.

No done-criterion requires new proof machinery: junit reporter, sha256sum, git grep, bun test all exist at AKROGON_BASE. No new permanent test files — proofs are recorded runs per standing-design's records-not-tests rule. The validator-at-start invocations (D8) are product additions inside existing spine files (the spine IS the product surface here), not new test files.

## 10. Condition traceability check

Each plan decision checked against its criterion's conditions:

- T2 "no case skipped": the ledger accounting rule (D2) is the check; a case missing from both after-run and ledger fails the reconciliation step in U7 — violation reachable only if a unit drops a case without ledgering: caught by exact-count reconciliation in closeout.
- T3 "a path a reader or capture names stays": static scan must precede deletion; violation (deleting a named file) is caught by the deletion run red. Recording: deletion-run logs per folder.
- T3 "no file over 512 KB except reported": final sweep is size-sorted `find` output; unreported oversize fails closeout reconciliation.
- T4 "byte-unchanged": sha manifest comparison; any drift is caught in every wave's final re-verification, not just closeout (fixture units re-verify their own folder's frozen paths).
- T5 "fails loud on tampered copy": the tamper-red run is the proof; a validator that passes a tampered input yields a green mutation run — that outcome fails the criterion and is reported as-is (it is a property of the existing validator, not patchable here).
- D6 strip correctness: violation (stripping a field a consumer reads) turns consumer tests red in the deletion run — caught there, restore-and-keep-more.
- No freshness/retry/time-window conditions in the criteria. No model-choice counts anywhere: the kept/drop ledger is A's model choice read by check-issue per the design.

## 11. Docs

No agent or human doc names these spines' case lists or fixture internals (checked: AREA.md files, testing.md, README index — zero references). `mockup-video/README.md` and `mockup-bundle/README.md` inside owned folders describe fixture contents and may need one-line updates if their described inventory changes — folded into U6. No other doc affected.

## 12. Notes for review

- D1 is the model-choice core: which outcomes are important. Check-issue reads this plus the final ledger.
- D8's validator map is the honest reading of a fuzzy term ("prep validator"); gaps are reported per input rather than papered over.
- The chromium case drop in thin-build (D9) is the single most consequential drop: its visual-stacking assertions have no cheaper replacement in the file. Reason recorded; operator may reverse at review.

## Implementation notes

2026-12-04, implement A, findings from the U1 inventory run at a68771f027cb807fdd90e9891556d4f9f59483f2 (full data in implementation/inventory.md):

- **Family architecture path corrected**: the design's `fixtures/family/ia/architecture.md` does not exist; the real frozen input is `fixtures/composition-spine/family/ia/architecture.md`, hashed in `baseline/t4-frozen-paths.txt`. Refines the T4 path list, changes no locked decision.
- **Stamp gaps stay frozen**: composition stage-2, stage-10 and csp stage-1 `meta.json` files lack `capture_command`. The brief freezes capture inputs byte-for-byte and T5 forbids patching, so the gaps are reported as known limitations rather than repaired. Provenance JSONs and pool READMEs are file-hash maps and docs, not recording stamps; the T5 criterion targets `meta.json` stamps. Reading recorded under the plan-issue model-choice rule.
- **Design case-count drift**: schema-spine has 38 describe-level cases (design said 32), family-membership 24 (design said 17). Ledger rules the trim; counts are estimates.
- **Duplicate scope wider than designed**: mockup-video carries several byte-identical asset/media pairs beyond the one named pair; the deletion run in U6 resolves each per file.
- **tsconfig.hooks.json include-lines** cover `composition-spine/stage11-site/**`, `schema-spine/fixture-site/**` and `schema-spine/recordings/**` — file deletions there must keep `test:typecheck` green.
- **`arch-create-wireframe/scripts/check-prep.ts` is not applicable** to composition wireframe inputs: it validates disclosure text against evidence and business inputs the spine does not carry. No wireframe-input validator exists — D8 gap confirmed.
- **Transcript strip rule refined** (D6 clarification): consumers read envelope fields (type, agentId, sessionId, effort, message.model) plus specific tool_use/tool_result blocks a test inspects (the finalize IA-read pair). Keep those; strip prompts, file contents and unasserted results.
- **Planted-red mechanics**: units mutate copies of test files/fixtures in $TMPDIR for planted runs, never the committed files.

## check.fix plan correction — 2026-12-04

F2 correction (review-B, handed to A as recorded-model-choice exception): three price-cell-evidence cases in composition-spine stage 5 are restored — `unpriced spec-table rows produce no price parts or price findings`, `a price ref on an unpriced row fails unresolved-ref`, `a price ref on an unpriced row fails n1-unresolved when the source is shared`. The R-DUP judgment was wrong because no kept case catches the real Korvat regression (price-cell-evidence brief AC1-AC4, Tamdoma/tamdoma-framework#557): B's paired run showed the trimmed spine green 63/63 over the reverted pre-fix matcher while the base file went red exactly at these three. Corrected rule for D1's application: a dropped case that is the only catcher of a real past regression is never R-DUP — the duplicate deletion requires naming the surviving test that catches the same bug, and here none does. Executable check for the corrected rule: `akrogon run-check --name checkfix-red-price-matcher` style deliberate-break runs — any future drop of a regression-linked case requires a red-on-break proof of a surviving catcher.
