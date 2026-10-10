# Implementation report: website-writing-brief (slot A, implement)

Base `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`. Committed head `0d3c3e76e181878bd8498aab9a84c4052d98c897` on branch `website-writing-brief` (289 files, +10137 / -3837). Mode: delegated subagents, waves U1-U3, U4 (+U1b remainder), U5. The B1 re-dispatch ran inline.

**Outcome: every done-criterion is proven, and every `checks` command passes on the head.** The first pass ended `failed` on B1. The operator chose option 2 (design.md "From implementation blocker B1, Taken"), and this pass implements it.

## B1: resolved by B1-2

- **First-pass block:** `[tamdoma][BLOCK][orchestrator-write]` refused mockup-refine's Step 7 write to the writer page. The Skill window grants only `outputs.log_path`, `deliverable_dir` and `business_paths`. First-pass evidence: `implementation/evidence/refine-mismatch/`.
- **Fix (`2a8ab9aaa`):** mockup-refine writes the approved literal into `final.html` and records it as `applied_text`, with `approved: true` in its round block. It never writes the writer page. `write-content` `apply-change` gains `applied_annotations_path` and a Refine sync section. It replaces the `edit_evidence.absent` literal byte for byte and wraps approved entries in the D9 marker. The LBW, NBW and ECOM blueprints dispatch it once per writer page with `mode: direct`, `route: apply-change`, `phase: content-writing-finalize`. The hook window is unchanged.
- **Gate check:** an offline hook rehearsal showed the sync handoff passes pretool-skill with and without a pending mockups-refine gate. The control without `phase` is blocked as `checkpoint-ambiguous`.

## Decision also needed (R1, raised by U5)

`test-content-quality/scripts/content-depth-core.ts:196-202` halts with `INVALID_UNIT_SPECS` when `inputs.voice.vocabulary` is missing, and `meta-jargon-core.ts:19` reads it. The new spec voice shape (D6, `{ sources, neutral_draft_approval }`) has no vocabulary. So `content-quality-check` (LBW/NBW/ECOM) halts on every new spec until copy-gates-cleanup changes it. The design gives that check to copy-gates-cleanup. Either this leaf adds a parse that accepts the new shape (no vocabulary means no exemptions), or copy-gates-cleanup must merge right after this leaf. Not changed here.

## Changed files and reasons

| Commit | Unit | Change |
|---|---|---|
| `87fc86f56` | U1 | New `write-content/libraries/writer-brief.md` (D1). write-content frontmatter: `always` loads the brief, targets empty, `default` = prep, `neutral_draft_approval` input. write-batch: no `batch.libraries`, `source_paths` reads, approved-text rule and `APPROVED_TEXT_CONFLICT`. Kit, templates, 16 units and targeted files stripped of mechanics, with hero fields and the legal verbatim rule kept. extract-unit-specs Step 0 voice sources and `HALT: MISSING_VOICE_SOURCE`. init-manifest `source_paths`. Deleted the 2 libraries, 6 subroutines and `principles-write.md`. Repaired references (context-files, orchestrator :50, creating-components, both apply-change :25, business-data-discovery voice order). D17 test updates with trailers. |
| `1d0235a19` | U2 | `pretool-read.ts` business read guard, `read_business_paths` window field, `businessReadDecision`, typed `work.items[].source_paths`, new `business-read-guard.test.ts` (D10). |
| `c372774de` | U3 | Deleted `seo-conversion-manual.md` and repaired its 6 references. Removed mechanics and page-copy claims from `usability-readability.md` and `r1-r7-execution-method.md`. One title sentence in the 3 meta-tag files. mockup-refine Step 7 approved-literal path with the D9 marker, plus Step 8 `approved: true` (D8, D9, D11). |
| `48acd3307` | A | batch-lane repair joins `source_paths` from the manifest. `report-structure.md:56` drops the removed readability limits. Deleted the orphaned `competitor-content-metrics.js`. |
| `882582ce4` | U4 | New `website-writer-context.test.ts` (D12) and the retired-list exports in `replay.ts`. |
| `2bc052592` | A | `extract-template-family.ts` skips approved markers (U4 found the marker landing in `subheadline`). `on-page-elements-guide.md` drops the 50-60 title rules that reached all 3 planning contexts. Repair reads `spec_path`/`path` only. The test skips the r1-r7 Manifesto section. |
| `850974972`…`be5e98b9d` | U5 | `capture-website.ts`, FIXTURE business copy and inputs, happy/stop/neutral recordings, `replay.ts` helpers, spine stage 3 and 4 website cases, new `website-writer-voice.test.ts` (stop and neutral, refine and repair as todos naming B1). |
| `2a8ab9aaa` | A | B1-2: mockup-refine records content edits and never writes the writer page. write-content apply-change Refine sync. Writer sync step in the 3 website blueprints. Landing blueprint wording. Capture driver: refine-sync session and `{ rounds }` manifest read. |
| `4b5df748c`, `c99c83cfc`, `0dcd45aa1` | A | FIXTURE repair gate inputs (`inputs/repair/`: gate handoff, log-facts gate log, findings with `spec_path` per the test-verify findings contract) and the chained `--case refine+repair` capture. |
| `0d3c3e76e` | A | refine and repair recordings. Four refine tests and four repair tests replace the two `test.todo`. `expectTier` takes an optional pin. README describes the chained capture. |

The U1b commit (repair test inputs) was dropped, not landed, when repair `source_paths` became optional (plan Implementation notes, D7 refined).

## Commands and results (head `0d3c3e76e`)

| Command | Result | Wall |
|---|---|---|
| `bun run hooks:selftest` | 3032 pass, 5 todo, 0 fail, 207 files | 120 s |
| `AKROGON_BASE=08a6c3a… bun run hooks:parity` | 23 pass, 0 fail | 1 s |
| `bun run contracts:verify` | `contracts: ok` (existing warning in test-audit-backlink-portfolio only) | <1 s |
| `bun run hooks:typecheck` | exit 0 | 2 s |
| `bun test --isolate website-writer-voice.test.ts` | 15 pass | <1 s |
| Deliberate break: repair page literal `same therapist` → `same clinician` | red: `the approved block is byte-identical before and after the repair`, 14 pass 1 fail, restored green | <1 s |
| Deliberate break: refine child transcript Write path set to the writer page | red: `mockup-refine never writes the writer page; the writer sync does`, 14 pass 1 fail, restored green | <1 s |
| Live `refine` (consumer 5, `2a8ab9aaa`) | refine child DONE ($1.08), then the driver crashed before the sync (`.at is not a function`: the manifest is `{ rounds }`). Driver fixed in `4b5df748c`. Evidence `implementation/evidence/refine-sync-crash/`, `refine-live.log` | ~5 min |
| Live `refine+repair` (consumer 6, `0dcd45aa1`) | exit 0. refine 294 s $1.45, refine-sync 22 s $0.28, repair-1 34 s $0.26. Log `implementation/evidence/refine-repair-live.log` | 353 s |

First-pass results (head `be5e98b9d`) still stand for the unchanged stages:

| Command | Result | Wall |
|---|---|---|
| `bun run skills:scan` (at `2bc052592`) | compliant=91, failures=0 | seconds |
| `bun run hooks:verify-libraries` (at `2bc052592`) | PASS, 95 skills | seconds |
| `website-writer-context.test.ts` on base `08a6c3a0d` (fail-first) | 6 pass, 17 fail (leaks of the retired names in write-content prep) | 2 s |
| `business-read-guard.test.ts` deliberate break | red, then reverted green | <1 s |
| U5 deliberate breaks | 16 breaks turned all 17 spine and voice tests red, then reverted green | seconds |
| Live `happy` | PASS, verify PASS | 333 s, $2.11 |
| Live `stop` | `HALT: MISSING_VOICE_SOURCE` | 33 s, $0.34 |
| Live `neutral` | specs `sources: []` with the approval string | 162 s, $0.88 |
| Live `refine` (consumer 4) | blocked (B1) | 100 s, $0.85 |

The first selftest run at `48acd3307` was red. It had 2 failures in `gate-receipts-live-replay.test.ts` (`repair-emit-failed`), caused by this leaf's required repair `source_paths`. Fixed in `2bc052592` (D7 refined).

Grant `readiness.yaml` grants[0]: 6 of 6 consumers used (happy, stop, neutral, refine blocked by B1, refine driver crash, refine+repair). Each case ran once per code state. The only rerun of refine followed a code fix (B1-2), and refine+repair followed the driver fix. There were no parallel copies. No real client folder was read, and nothing was deployed, pushed or published. Cleanup ran on success and on failure. Absence check on head: `test ! -e .temp/client-voice/website-writing-brief` holds, and the capture log shows 0 trust entries under it.

## Done-criteria

| # | Status | Proof |
|---|---|---|
| 1 | proven | `website-writer-context.test.ts` (real injector, 4 routes plus 16-unit, 3-repair batch render). Spine stage 4 website scan of the recorded worker context. |
| 2 | proven | Context test (no caps or formulas, brief section present). `writer-brief.md` holds the 8 D1 items. |
| 3 | proven | Spine stage 3 website (recorded specs, real batch-lane create emits `source_paths`, check-batch-reads pass and fail, pretool-read refuses `business/info.md`). Stage 4 worker Reads equal `source_paths`. `business-read-guard.test.ts`. |
| 4 | proven | `website-writer-voice.test.ts` stop and neutral replays. |
| 5 | proven | Context test planning routes (no `50-60`, no template rows). |
| 6 | proven | Spine stage 4 structure, link and proper-noun assertions, recorded verify PASS. |
| 7 | proven | Context test D8 file checks. `grep -rn seo-conversion-manual .claude docs` is empty. |
| 8 | proven | Live refine+repair chain. `website-writer-voice.test.ts` refine block: the round entry is `applied_content` with `approved: true` and the client literal. `final.html` has the literal and not the old line. The writer page has the literal byte for byte inside `<!-- approved: client, hb-a1, 2026-10-09 -->` … `<!-- /approved -->`. The refine child never writes the writer page, and the sync does. Tiers: opus-5-5/medium and sonnet-5-5/high. Marker extraction safety: U4 case. |
| 9 | proven | Live repair on the refine output. `website-writer-voice.test.ts` repair block: the work item carries the manifest `source_paths`, the approved block is byte-identical before and after, the worker's write-batch log has `## Approved-text conflicts` naming hb-a1, and the reply ends `APPROVED_TEXT_CONFLICT homepage`. Tier sonnet-5-5/high. |
| 10 | proven | `hooks:selftest` with stage 3 and 4 website cases blocking, tier checks at sonnet-5-5/high. |

D16 model-judged check (U5): the happy pages are acceptable. They are in the owner's voice, every fact traces to the folder ($145 self-pay, OCS, Sam Whitfield, phone, Summit High School, verbatim testimonials), and no timelines are promised. The planted page (invented "board-certified … since 1998", "Finally, …" CTA, keyword-stuffed H2s, fragments) is rejected by the same rubric. Unproven: quality across real clients, and a live legal page (the fixture has no legal source).

## Known limitations

- N4 still open: content-quality-check, the paragraph-rhythm WARN and `test-audit-deliverable` `writing.md` still enforce the old mechanics. See also R1.
- `humanizer-validator/INDEX.md:8` and `kit/rules/paragraph-structure.yaml:7` still name the deleted `paragraph-validation.md`. Both are the copy-gates-cleanup check.
- Manifests written before this leaf lack `source_paths`, so batch create refuses them until prep reruns. Repair still works without the field.
- `write-content/libraries/press-release/INDEX.md` (optional, not injected) still references `humanizer-contract/INDEX.md`.
- A subagent reading business files while a `source_paths` batch window is live is refused even when it is not the batch worker (window-level, N5). `source_paths: []` blocks every subagent business read in that window.
- A partial-paragraph approved literal splits the paragraph in the writer page markdown (U3).
- F2: Lens resolve takes one `--deliverable-dir`, but refine `edit_evidence.paths` span the mockups folder and the writer folder. This predates the leaf.
- F3: the FIXTURE client wording drops "NJ" from the hero line. It is kept as the client's literal, and the repair finding targets it.
- R1 stays open (no operator decision): content-depth-core and meta-jargon-core need `inputs.voice.vocabulary`.
- Recordings keep some harness paths (CLAUDE.md, transcript paths), as the landing recording does. Each case ran on the commit that was current when it ran. The last commit is test-only.
- Retired-name grep over `.claude/`: hits remain only in leak guards, sibling-owned checks, other lanes (skill-description schema and template, arch-create-wireframe's own page-section-intelligence, design-create-components), humanizer packages, history fixtures and the test files that hold the lists.

## Unverified criteria

None.

## check.fix (2026-10-09)

Input: `review-B.md` check.repair `Handed to A` (H1-H5). Before head `6f717d196`. After head `930a78817`. Base `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`.

### Repairs and commits

- **H1 (A F2 / B F2) coverage after the writer sync.**
  - `c8a25ba26` adds the fixture `kit/fixtures/refine/final-after-sync`. It failed before the fix: `mode variant-fan-out != expected mockup-refine; checked_files [variant-01-alpha.html] != expected [final.html]` (30 pass, 1 fail).
  - `ccdeaf86a` adds the `mockup-refine` coverage mode, which pairs `final.html` only. After the fix: 31 pass, 0 fail.
  - `4f572c18d` removes refine Step 10. All four blueprints now run `run-coverage.ts --handoff <refine handoff>` after the sync, and a non-zero exit is `HALT: REFINE_COVERAGE_FAILURE`.
  - `97ef33156` makes the capture driver run that step.
  - `930a78817` catalogues the library's new `annotations_path` read in `KNOWN_RUNNER_KEY_DEFECTS`. The first selftest failed on it.
  - Live result: `refine coverage: COVERAGE pass matched=30 missing=0 invented=8`. `_coverage-report.json` records mode `mockup-refine` and status pass.
- **H2 (B F3) landing writer sync.**
  - `4f572c18d` gives the landing blueprint a Writer sync paragraph: `write-draft-landing-copy`, `mode: direct`, `route: apply-change`, `phase: copy-execution`.
  - The same commit gives the landing wrapper the optional `applied_annotations_path` input and a Refine sync section with no marker.
  - `0ec2449d9` adds `refine-writer-sync-gate.test.ts`. The real checkpoint-gate rule admits that dispatch under a pending mockups-refine gate and still blocks `design-components`. Deliberate break (the gate also blocks any matched phase): the admission test went red, 1 pass, 1 fail. Restored: 2 pass.
- **H3 (A F5) replacement span.**
  - `4f572c18d`: refine records `replaced_text`, the exact replaced text, never widened. Both writer syncs replace `replaced_text` inside the `absent` literal.
  - `943368122` adds the extending annotation `hb-a2`.
  - Live result: `absent` was `Self-pay is $145 per visit. Sam Whitfield`, `replaced_text` was `Self-pay is $145 per visit`, and the page reads `Self-pay is $145 per visit, including your first evaluation. Sam Whitfield at the front desk handles insurance questions.` The surrounding text survived.
- **H4 (B F5) durable conflict log.**
  - `2d0ab1c29`: write-batch leaves `local_plans` out of its log.
  - Live result: the repair reply is `PARTIAL` (not HALT), ending `APPROVED_TEXT_CONFLICT homepage`. The log `2026-10-09-website-repair-r2-b1.md` is saved in the recording, with `## Approved-text conflicts` naming `hb-a1`.
  - `46a53fa6b`: the replay reads the saved log and rejects a HALT or FAILED reply.
- **H5 fresh captures.**
  - `3a37c01d6` happy, recorded on head `97ef33156`.
  - `943368122` refine inputs rebuilt from the new happy homepage.
  - `43f2b748b` refine and `dcfc5a43e` repair, recorded on head `943368122`.
  - Stop and neutral were not re-recorded. Prep and its prompts are unchanged since their capture.
- Deliberate breaks for the three new replay assertions (hand-edited recording copies, restored afterwards): extending-edit text removed from the page, the saved log moved away, and the coverage label renamed. Result: 14 pass, 3 fail. Restored: 17 pass.

### Commands (head `930a78817`, logs in `implementation/evidence/check-fix-A/`)

| Command | Result | Wall time |
|---|---|---|
| `capture-website.ts --case happy` | exit 0, cost $2.05 | 337 s |
| `capture-website.ts --case refine+repair` | exit 0, refine $1.26, repair $0.17 | 320 s |
| parity | exit 0, 23 pass | 1 s |
| contracts | exit 0, `contracts: ok` | 1 s |
| test | exit 0 | 2 s |
| test_changed (`AKROGON_BASE` set) | exit 0 | 2 s |
| `bun run hooks:typecheck` | exit 0 | 1 s |
| selftest | exit 0, 3040 pass, 5 todo, 0 fail | 120 s |
| Changed tests and consumers (coverage library, website-writer-voice, client-voice-spine, website-writer-context, business-read-guard, refine-writer-sync-gate) | exit 0, 116 pass, 4 todo, 0 fail | under 10 s |
| `verify-refine-fixtures.ts` | exit 0, PASS | under 5 s |

The first selftest run on `46a53fa6b` failed one case, `input-manifest-vocabulary`, because of the new `annotations_path` read. It was fixed in `930a78817` and rerun green. No red check needed a base comparison.

### Grant use

- Grant `grants[0]` (operator, 2026-10-07), operation "launchSkillSession writing runs on the website fixture". The bound allows reruns after a code fix.
- Two scratch consumers were used, each run once: `happy-sonnet-5-5-high` and `refine-opus-5-5-medium+repair-sonnet-5-5-high`.
- Cleanup ran after each. Absence check after both: `test ! -e .temp/client-voice/website-writing-brief` is true, and 0 `~/.claude.json` project keys sit under that path. Nothing is retained.

### Known limitations after check.fix

- The landing sync has no live recording. No landing fixture is in the grant. Its proof is the real gate rule plus the blueprint and wrapper contract.


## check.fix F6 (2026-10-09)

Input: review-B check.repair `Handed to A` F6 (head `930a78817`). The approved marker wrapped the whole hb-a2 passage, so sentences the client never approved were protected too.

Repair: an approved literal that is part of a block now takes an inline marker, directly against the literal, inside its paragraph. A whole block keeps the own-line marker. An own-line marker mid-paragraph cannot work, because CommonMark ends the paragraph at an own-line `<!--` HTML block.

| Commit | Change |
|---|---|
| `0a5d69dc3` | tests (red): coverage fixture `kit/fixtures/refine/inline-approved-span/`, two inline cases in `website-writer-context.test.ts`, the hb-a2 boundary test in `website-writer-voice.test.ts` |
| `80bce264e` | `writer-extractor.ts` and `extract-template-family.ts` drop inline approved markers from text lines |
| `11f9685e8` | writer-brief §8 defines the inline form; write-content apply-change step 2 wraps exactly `applied_text`; write-batch Turn 2 says "inside an approved marker" |
| `219474e6d` | refine recapture |
| `9844157c6` | repair recapture |

Before (on `0a5d69dc3`):
- Coverage fixture: `status fail != expected pass; failed_files [final.html]`.
- `an inline approved span leaves extract-template-family.ts output identical`: fail (`toBe`).
- `the approved marker wraps only the hb-a2 literal, inline, and the paragraph keeps its other text`: fail on the old recording.
- The candidate-binding inline case already passed, because `candidate-binding.js` strips all comments.

After:
- Coverage plus `website-writer-context`: 59 pass, 0 fail (on `80bce264e`).
- Recorded refine homepage line 32: `We accept most commercial plans. <!-- approved: client, hb-a2, 2026-10-09 -->Self-pay is $145 per visit, including your first evaluation<!-- /approved -->. Sam Whitfield at the front desk handles insurance questions.` hb-a1 (a whole block) keeps the own-line form.
- Recorded refine coverage: `COVERAGE pass matched=30 missing=0 invented=8`.
- `website-writer-voice` plus `client-voice-spine`: 55 pass, 4 todo, 0 fail.

Test changes: in `website-writer-voice.test.ts`, the extending test's whole-page `toContain(absent.replace(...))` moved into the new boundary test, which checks the same text after stripping the hb-a2 markers. Source: review-B F6 (inline markers now sit inside that text).

Live runs (grant, rerun after the code fix, once each, on clean head `11f9685e8`):
- `capture-website.ts --case refine+repair`: exit 0, wall 293 s. refine $0.99, refine-sync $0.20, repair $0.25.
- Cleanup and absence: `test ! -e .temp/client-voice/website-writing-brief` gives absent, and `jq -r ".projects | keys[]" ~/.claude.json` shows 0 paths under it.
- happy, stop and neutral were not recaptured. Their sessions write no approved marker, and the §8 change only governs marked text. B's F6 acceptance names refine and repair.

Checks on `9844157c6` (`AKROGON_BASE=08a6c3a…`):
- `bun run hooks:parity`: 23 pass, 1 s.
- `bun run contracts:verify`: `contracts: ok`, 1 s.
- `bun run hooks:typecheck`: exit 0, 1 s.
- `bun run hooks:selftest`: 3043 pass, 5 todo, 0 fail, 121 s.
- `verify-refine-fixtures.ts`: PASS, exit 0.
- Website, coverage, gate and handoff-schema tests: 441 pass, 4 todo, 0 fail.
