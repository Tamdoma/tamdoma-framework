---
slug: copy-gates-cleanup
phase: plan.synthesis
author: A
debate: "no"
base: e8b66d89c
date: 2026-10-09
---

# Plan: copy-gates-cleanup

Debate did not run. This plan comes straight from `brief.md`, `design.md` and the live tree at `e8b66d89c`.

## Notes for review

- N1 (design gap): the design names `hooks/checksums.json`. That file does not exist in the tree. The only copy is under `learnings/history/`. No unit regenerates or edits checksums.
- N2 (brief vs live): criterion 6 says stage 6's "diagnostic stand-in is deleted". No diagnostic stand-in exists. Stage 6 is `test.todo('stage 6 verify: blocked until copy-gates-cleanup merge')` at `client-voice-spine.test.ts:1208-1210`. Deleting that todo is the deletion this criterion asks for.
- N3 (line drift): the design cites `extract-unit-specs.md:117,662-668`. That content now sits at :170 (methodology vocabulary sentence) and :721-727 (audience-language warning). Edits are found by content, not by line number.
- N4 (dependencies): gate-run-receipts (closed under repair-owners) and copy-review-step are merged. local-area-facts is still open, but it owns stage 3 prep only. Stage 6 does not need it.
- N5 (credentials): the design names no credential variable, and `akrogon status` shows no `Missing:` lines. The only outside operation is the granted `claude -p` run on the operator's Claude Code login. Nothing blocks.

## Decisions

- D1 History files. For criterion 1, these count as history and are allowed to keep retired names: `issues/**`, `learnings/history/**`, `learnings/LESSONS.md`, and recorded run output under `.claude/hooks/tests/fixtures/**`. Recorded output means child transcripts (`*.jsonl`), hook captures, and recorded logs or artifacts such as `client-voice-spine/website/{refine,repair}/artifacts/**/test-verify/*.md` and `composition-spine/recordings/**`. These are verbatim recordings and are never hand-patched. Any other file, including hand-written fixtures and test guards, must not contain a retired name. A test guard that has to name a retired token builds it by string concatenation.
- D2 One script. Add `.claude/skills/test-verify/scripts/check-writing-pages.ts`. It runs four deterministic checks over one write phase's pages:
  - Leaked label: moved from `render-ready-core.ts`. It keeps the five prefixes in `_shared/constants/render-ready-prohibitions.json` and checks headings plus markdown anchor text. The taxonomy-particle rule, `standardPageSlugs` and `RenderReadyTableError` are dropped.
  - Structure: frontmatter has `page_type`, `slug` and `route`. Section markers and heading roles match the unit spec. The METADATA delimiter is present. Each page is bound to a manifest unit.
  - Section coverage: every section the unit spec requires has a marker with non-blank copy.
  - Proper-noun source: moved from `proper-noun-core.ts`. It uses a minimal spec index of `content_origin` keyed by output relpath. It has no seo, vocabulary or word-count requirement.

  `render-ready-core.ts` and `proper-noun-core.ts` move with `git mv` into `test-verify/scripts/`. The script has no meta-description length rule.
- D3 Coverage subroutine. `content-writing-coverage.md` keeps its model-judged IA/wireframe cross-reference, which asks whether each section holds real copy. Changes:
  - It gains one Bash step that runs `check-writing-pages.ts` and adds the script's findings to its own.
  - It loses the title substring check, the `WRITE_TITLE_KEYWORD_MISSING` FAIL line and that row of the repairs table.
  - It loses the unit-spec and meta-mapping reads that only fed the title check.
  - Script findings map to the existing kinds: section missing → `missing_sections`, everything else → `violations`. These kinds already exist in `ROUTE_KINDS['content-writing-verify']`.

  `proper-noun-consistency.md` does not change.
- D4 Delete test-content-quality. Delete the whole `.claude/skills/test-content-quality/` folder, after U1 has moved the two cores out of it. That removes the depth floors, the 160-character meta-description failure, the meta-jargon check and their fixtures. Then remove every live reference:
  - `ROUTE_KINDS['content-quality-check']`.
  - `package.json` `test:content-quality` and its entry in `framework:verify:rest-a`. This removes a deleted script's entry and adds no check.
  - The `contracts-verify.ts` pin rows.
  - The `run-batch-lane-trace.ts` gate step.
  - `_shared/constants/meta-jargon-prohibitions.json`.
  - The write-content SKILL.md paragraph at :398-402.
  - The `kit/contracts.md` validator line at :261 and the Audience Language Contract at :454-459.
  - `patterns.md` "Writing Quality Check" at :80-84.
  - The paragraph in `docs/validation.md`.
- D5 Blueprints. In LBW, NBW and ECOM, remove the `content-quality-check` phase from:
  - the YAML phase list
  - the flow text
  - the phase table row
  - the phase section
  - the log row

  `content-writing-verify` then hands off straight to `design-system`. PCC rows -008 and -009 in each blueprint collapse into one verify → design-system handoff row with the existing id scheme. No count literal is edited by hand. Any test that counts phases derives the count from the YAML.
- D6 Lanes. Writing lanes stop loading the humanizer:
  - The press-release library (`write-content/libraries/press-release/INDEX.md`) drops its humanizer-contract binding at :5 and its Step 5 "Humanize" loop.
  - `paragraph-structure.yaml` is deleted, along with its known-fail fixture, its rows in the INDEX.md family table, its SKILL.md mention, and its `rule-runner.ts` branch and `types.ts` member.

  Non-writing consumers (cast-draft-changelog, test-audit-backlink-portfolio, r1-r7) keep their explicit non-empty `--rules`. No lane passes an empty rule selection, because `loadRules` treats empty as "all rules".
- D7 Hook. Delete `validate-paragraph-rhythm.ts` and its tests. Also remove:
  - its registration and import in `hooks/index.ts` (:42, :135)
  - its `validation-profile.ts` entries (:36, :51, :56, :68)
  - its cases in `content-path-matching.test.ts`, `hook-syntax.test.ts` and `validation-profile.test.ts`
- D8 Wiebe. Delete `_shared/libraries/copywriting/joanna-wiebe-methodology.md`. Repair the readers by removing the reference and any page-copy mechanics it carried: `test-audit-journey-strategy/subroutines/phases/build-manifesto.md:32,37` and `workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/manifesto.md:15`. Journey and usability analysis stays. The guard tokens in `landing-writer-context.test.ts` and `client-voice-spine.test.ts:1217` are rebuilt by concatenation (D1).
- D9 Deliverable audit. `test-audit-deliverable/libraries/rules/writing.md` loses its page-copy mechanics:
  - Vector Density, Geographical Vectors, Entity Anchoring, Citation Nugget, Vectorized CTAs
  - Paragraph Structure and Problem-Solution-Benefit
  - the SEO Principles Applied table and its examples rule

  It keeps:
  - frontmatter, placeholder, Handoff Notes and internal-link map rules
  - the partitioned rules (Unit Spec, Manifest Tracking, Unit Completeness, Kit, Unit Subroutine, Prep)
  - the universal rules (Heading Hierarchy, No Placeholder, Execution Log, Manifest Required)

  Unit Completeness and Manifest Required still fail a missing page.
- D10 Prep pair. In `write-content/subroutines/prep/extract-unit-specs.md`:
  - remove the methodology-vocabulary sentence and the USP-omission rule (around :170)
  - remove the audience-language warning in Step 6.5 (around :721-727)
  - reword the "never raw methodology labels" comments at :351 and :442 to "Customer-visible benefits restated from source USPs."

  The Step 6.5 depth-field data-gaps scan stays. It is an info/warning scan, not a floor. Lines :200-226 are locked and stay untouched.
- D11 Stage 6. A new capture script, `fixtures/client-voice-spine/scripts/capture-verify.ts`, is built on `capture-shared.ts` and the consumer setup in `capture-review.ts`. It runs one real session:
  - It builds the scratch consumer from the committed tree via `createReplayConsumer`.
  - It seeds the consumer with the stage 5 `review/website/after` pages and the stage 4 website manifest, unit specs and evidence.
  - It dispatches test-verify on route `writing` for phase `content-writing-verify`, at `declaredPin('test-verify')` = claude-opus-5-5/medium.

  The recording is written to `fixtures/client-voice-spine/verify/website/` with `meta.json` (capture command, source revision, date, pin). Stage 6 in the spine then:
  - (a) runs `checkWritingPages` for real on the stage 5 pages and expects no findings
  - (b) plants each of the five prefixes into a copy and expects one `authoring-label-leak` per plant
  - (c) replays the recording: one dispatch to test-verify at its pin, `checkChildTier` pass, the child's Bash call to `check-writing-pages.ts` exits 0, and the recorded log verdict is PASS
  - (d) checks that `meta.json` names the pin and a revision

  `capture-verify.ts --case cleanup` deletes `.temp/client-voice/copy-gates-cleanup/` and its `~/.claude.json` trust entries, then runs the absence check. Following the 2026-10-08 lesson, the replay test and the fixtures are deleted from the consumer before launch.
- D12 Stage 5 stays as is. Stage 5's website check (h) still replays the `02-verify` that copy-review-step recorded under the pre-leaf prompt. Stage 6 is the proof under the current prompt. This leaf does not edit or re-record stage 5.
- D13 Other edits:
  - `paths.test.ts` swaps its `.temp/test-content-quality` sample path for a neutral name.
  - `gate-repairs-adapter.test.ts` points its `content-quality-check` cases at `content-writing-verify` / `violations`.
  - `website-quality-specs.test.ts` is deleted. Its only subject was the vocabulary and meta-jargon checks D4 removes.
  - `validate-handoff-schema.test.ts` drops the test-content-quality rows (:1772-1782, :3825, :4583-4584).
  - `scan-skill-shape.test.ts` and `phase-decomposition-rules.test.ts` drop the phase and skill cases. Their other assertions still run.
  - `render-ready-core.test.ts` is folded into `check-writing-pages.test.ts`. Its taxonomy-fail cases become the taxonomy-pass case.
  - The comment in `run-satellite-live-replay.ts:489` is reworded with no code change.
  - `context-loading-coverage.md` is regenerated with `.claude/hooks/tests/scan-context-loading.ts`.

## Read-first

- `docs/reference-index.md` → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `learnings/LESSONS.md` entries:
  - 2026-09-27: a grep absence check matches its own guard
  - 2026-10-08: the capture child reads the replay test
  - 2026-09-13: `bun test` needs a `./` path
  - 2026-09-26: shared-process ordering, so `--isolate` is authoritative
  - 2026-10-08: zombie under `--isolate`
  - 2026-09-23: mark ownership by content, not line numbers
  - 2026-09-12: doc rewrite vs verbatim test assertions
- `.claude/skills/test-content-quality/scripts/{render-ready-core,proper-noun-core,content-quality-core}.ts`, `test/run-fixtures.ts` (the source of fixtures to port)
- `.claude/skills/test-verify/SKILL.md` (route `writing`, Step 4 repairs epilogue), `subroutines/verify/content-writing-coverage.md`
- `.claude/skills/_shared/scripts/gate-repairs.ts:20-30`
- `.claude/hooks/tests/client-voice-spine.test.ts` (:64 import, :398-430 `expectWebsitePages`, :1097-1105 `expectRecordedVerify`, :1208 stage 6)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/{capture-shared,capture-review}.ts`, `recordings/README.md`
- `.claude/workflow/scripts/lib/session-trace.ts:197,213`, `lib/satellite-replay-consumer.ts`, `run-batch-lane-trace.ts:491,613`
- The three website blueprints, at the line spots listed in D5's sources: LBW 63-67, 534, 553, 820-833, 1291, 1602-1603. NBW and ECOM have the same structure.

## Interfaces

```ts
// .claude/skills/test-verify/scripts/check-writing-pages.ts
export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source';
export type WritingPageFinding = {
  page: string;          // output relpath
  unit_id: string;       // manifest unit bound to the page
  check: WritingPageCheck;
  kind: 'missing_sections' | 'violations';
  detail: string;        // label, field or section id
};
export type WritingPagesInput = {
  contentRoot: string;           // write phase output_path
  manifestPath: string;
  unitSpecsPath: string;
  properNounEvidencePath: string;
};
export function readWritingPagesInput(writePhaseHandoffPath: string): WritingPagesInput;
export function checkWritingPages(input: WritingPagesInput): WritingPageFinding[];
// CLI: bun check-writing-pages.ts <write-phase-handoff.json>
//   prints {"findings":[...]}; exit 0 none, 1 findings, 2 usage or unreadable input (named path in stderr)
```

`proper-noun-core.ts` keeps its exported functions. It defines its own `ProperNounSpecIndex = ReadonlyMap<string, { content_origin: ... }>` in place of importing `UnitSpec` from `content-depth-core`.

## Waves

### Wave 1

- U1 verify script
  - Owns:
    - `test-verify/scripts/check-writing-pages.ts`
    - `test-verify/scripts/render-ready-core.ts` and `test-verify/scripts/proper-noun-core.ts` (moved by `git mv`)
    - `test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` (import path)
    - `test-verify/subroutines/verify/content-writing-coverage.md`
    - `hooks/tests/check-writing-pages.test.ts` (new)
    - `hooks/tests/fixtures/check-writing-pages/{lbw,nbw,ecom}/` (new: manifest, unit specs, pages and evidence for a local service page, a national solution page and an ecommerce product page, every invented fact marked FIXTURE)
    - `hooks/tests/render-ready-core.test.ts` (deleted, cases folded in)
    - the `client-voice-spine.test.ts:64` import line only
  - Shared resource: none.
  - Prerequisites: none.
  - Fail-first: the planted-label, structure and proper-noun fail fixtures are committed first and go red against a stub that returns `[]`. They turn green with the moved checks. The taxonomy-particle heading and the 175-character meta description are run against the old `validateRenderReadyFields` / `meta-description-core`, which fail them. They then pass under the new script.
- U2 paragraph-rhythm hook
  - Owns:
    - `hooks/validation/validate-paragraph-rhythm.ts`
    - `hooks/index.ts`
    - `hooks/infrastructure/validation-profile.ts`
    - `hooks/tests/{validate-paragraph-rhythm,content-path-matching,hook-syntax,validation-profile}.test.ts`
  - Shared resource: none.
  - Prerequisites: none.
  - The removed rule's test is deleted. The reason goes in the commit message: retired by the checks fork "Agreed without a question".
- U3 rule stock in libraries and prompts
  - Owns:
    - `_shared/libraries/copywriting/joanna-wiebe-methodology.md`
    - `test-audit-journey-strategy/subroutines/phases/build-manifesto.md`
    - `workspaces/strategy/.../reference-7r-audit/manifesto.md`
    - `hooks/tests/landing-writer-context.test.ts` (concatenated guard)
    - `test-audit-deliverable/libraries/rules/writing.md`
    - `write-content/subroutines/prep/extract-unit-specs.md` (D10 spots only)
    - `write-content/libraries/press-release/INDEX.md`
    - `_shared/libraries/humanizer-validator/{INDEX.md,SKILL.md,kit/rules/paragraph-structure.yaml,kit/fixtures/known-fail/paragraph-structure/,scripts/lib/rule-runner.ts,scripts/lib/types.ts}`
  - Shared resource: none.
  - Prerequisites: none.

### Wave 2

- U4 delete test-content-quality
  - Owns:
    - `.claude/skills/test-content-quality/` (whole folder)
    - `_shared/scripts/gate-repairs.ts`, `hooks/tests/gate-repairs-adapter.test.ts`
    - `_shared/constants/meta-jargon-prohibitions.json`
    - `package.json`
    - `workflow/scripts/{contracts-verify,run-batch-lane-trace,run-satellite-live-replay}.ts`
    - `workflow/patterns.md`, `docs/validation.md`
    - `write-content/SKILL.md`, `write-content/kit/contracts.md`
    - `hooks/tests/{website-quality-specs,validate-handoff-schema,paths,scan-skill-shape}.test.ts`
    - `hooks/tests/context-loading-coverage.md` (regenerated)
  - Shared resource: none.
  - Prerequisites: U1, because the cores must leave the folder before the folder is deleted.
- U5 blueprints
  - Owns:
    - `workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`
    - `hooks/tests/phase-decomposition-rules.test.ts`
  - Shared resource: none.
  - Prerequisites: none. It sits in wave 2 only because wave 1 is full.

### Wave 3

- U6 spine stage 6 and recording
  - Owns:
    - `hooks/tests/client-voice-spine.test.ts` (stage 6, plus the retired-name concatenation at :1217, plus removal of the `[paragraph-rhythm]` attachment exclusion at :906-909)
    - `hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` (new)
    - `hooks/tests/fixtures/client-voice-spine/verify/website/` (recording)
    - `hooks/tests/fixtures/client-voice-spine/recordings/README.md` (one stage 6 entry)
  - Shared resource: the operator's Claude Code login and the scratch path `.temp/client-voice/copy-gates-cleanup/website-opus55-medium`, under the readiness.yaml grant.
  - Prerequisites: U1 through U5 committed. The consumer archives HEAD, and the grant allows one run on the final commit.

## Affected docs

- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`: script step added, title check removed (U1).
- `.claude/skills/write-content/SKILL.md`: content-quality paragraph removed (U4).
- `.claude/skills/write-content/kit/contracts.md`: validator line and Audience Language Contract removed (U4).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: prep pair removed (U3).
- `.claude/skills/write-content/libraries/press-release/INDEX.md`: humanizer binding and Step 5 removed (U3).
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` and `SKILL.md`: paragraph-structure family removed (U3).
- `.claude/skills/test-audit-deliverable/libraries/rules/writing.md`: mechanics removed (U3).
- `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-manifesto.md` and `reference-7r-audit/manifesto.md`: Wiebe references removed (U3).
- The three website blueprints: phase and PCC rows (U5).
- `.claude/workflow/patterns.md`: "Writing Quality Check" removed (U4).
- `.claude/docs/validation.md`: test-content-quality paragraph removed (U4).
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated (U4).
- `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md`: stage 6 recording entry (U6).
- AREA files and `docs/reference-index.md` name none of these surfaces. No change.

## Done-criteria → proof

All `bun test` paths use `./` and `--isolate`.

| # | Proof command | Catches | Size | Rerun when |
|---|---|---|---|---|
| C1 retired names | `rg --hidden -l -i -e 'test-content-quality' -e 'content-quality-check' -e 'paragraph-structure' -e 'paragraph-rhythm' -e 'ParagraphRhythm' -e 'WRITE_TITLE_KEYWORD_MISSING' -e 'joanna-wiebe-methodology' -e 'meta-jargon' -e 'CONTENT_DEPTH_FLOORS' -e 'audience.language' -g '!.git' -g '!node_modules/**' -g '!issues/**' -g '!learnings/**' .` lists only D1 recorded-output paths | a live reference to a retired name, including self-matching guards | seconds | any edit to a doc, test or script |
| C2 verify checks | `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` and `bun run test:proper-noun-consistency` | a fixture where LBW, NBW or ECOM fails structure, coverage, proper-noun or render-ready; a planted prefix that slips through on any fixture; a taxonomy-particle heading or 175-character description that fails | seconds | change to `check-writing-pages.ts`, the cores or the fixtures |
| C3 lanes | `rg --hidden -n -i 'humanizer\|paragraph-structure' .claude/skills/write-*` returns nothing, and `bun run validators:rule-consistency` exits 0 | a writing lane still binding the humanizer; a dangling rule-family row or type | seconds | humanizer-validator or write-* edit |
| C4 phases | `bun test --isolate ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/blueprint-call-refs.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts ./.claude/hooks/tests/gate-repairs-adapter.test.ts`, then `bun run contracts:verify` | a phase list out of step with the PCC rows; a broken handoff chain; a stale pin row; a gate-run-receipts replay that no longer passes | minutes | blueprint, gate-repairs or contracts-verify edit |
| C5 deliverable audit | `rg -n -e 'Vector Density' -e 'Entity Anchoring' -e 'Citation Nugget' -e 'Vectorized CTAs' -e 'Paragraph Structure' -e 'Problem-Solution-Benefit' -e 'SEO Principles Applied' -e 'Geographical Vectors' .claude/skills/test-audit-deliverable/libraries/rules/writing.md` returns nothing, and a reviewer reads the file and confirms Unit Completeness and Manifest Required still fail a missing page | mechanics left in the rule pack; the missing-page rule removed by mistake | seconds | writing.md edit |
| C6 spine stage 6 | `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`; stage 6 tests (a)-(d) pass and the file has no `test.todo` for stage 6 | the script not running on stage 5 output; a planted label passing; a recording at the wrong tier or without the script call | minutes | spine, script or recording change |
| C6 live capture | `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record`, run once on the final U1-U5 commit | the real test-verify run not calling the script or not passing at its pin | minutes | only after a code fix |
| C6 cleanup | `capture-verify.ts --case cleanup`, then `test ! -e .temp/client-voice/copy-gates-cleanup && ! jq -r '.projects \| keys[]' ~/.claude.json \| grep -F .temp/client-voice/copy-gates-cleanup` | scratch or trust entries left behind | seconds | after every capture attempt, on success and on failure |
| checks.test | `bun run hooks:parity && bun run contracts:verify` | parity and contract drift | minutes | any hook or contract edit |
| checks.selftest | `bun run hooks:selftest` | whole hooks suite, including the blocking spine | minutes | any edit after the last green run |

`framework:verify` is a merge check that the merge step owns. This plan does not add it.

## Restart boundaries

- B1: wave 1 and wave 2 are file-only work. Restart from the last green C1-C5 run.
- B2: the live capture (C6 live) is the only slow run that costs money. It starts only after U1-U5 are committed and C1-C5 plus `hooks:selftest` (without stage 6) are green. If it fails, its evidence stays under the scratch path for diagnosis. Fix the code, commit, run cleanup, then record once more, as the grant allows. Never loop, and never run copies in parallel.
- B3: once the recording is committed, stage 6 replays offline. A stage 6 test failure after that is a code or test fix, not a new capture. The exception is when the fix changes `content-writing-coverage.md` or `check-writing-pages.ts`, because the chain rule then calls for one fresh run.
- B4: if `hooks:selftest` stalls with no output, check `ps` for a zombie `bun` child (2026-10-08 lesson), SIGTERM the test pid, and rerun the named file alone before the whole suite.

## Open limitations

- L1: stage 5's website check (h) still replays a `02-verify` recorded under the pre-leaf coverage prompt (D12).
- L2: the model-judged part of content-writing-coverage is recorded only on the website (LBW) fixture. NBW and ECOM are proven through the script part only.
- L3: the press-release library loses its humanizer step, but no real press-release run is made because the grant covers only the test-verify run. Proof is C3 plus reading the file.
- L4: the test-audit-deliverable change is proven by reading the rule pack (C5). There is no live audit run, again because the grant does not cover one.

## Grant record

`readiness.yaml` grants[0] (operator, 2026-10-07) covers:
- the C6 live capture: one test-verify `content-writing-verify` run on the website fixture
- the stage 6 recording
- scratch cleanup

Bound: once on the final commit, a rerun only after a code fix. Stop line: no real client folders, no deploy, push or publish, no review sites. Created IDs and results go in the implement artifact.

## Implementation notes (2026-10-09)

- IN1 (refines D2 and Interfaces): the CLI takes the test-verify gate handoff (`$ARGUMENTS`), not the write handoff. It reads `inputs.phase_handoff_path` (the write-batch handoff) for `inputs.manifest_path` and `inputs.output_path`, and reads `inputs.proper_noun_evidence_path` from the gate handoff. Each unit's spec comes from the manifest unit's `spec_path`, so `unitSpecsPath` is dropped from `WritingPagesInput`. `readWritingPagesInput(verifyHandoffPath)` replaces `readWritingPagesInput(writePhaseHandoffPath)`.
- IN2 (refines D2 structure): the structure check follows the rules of the spine's `expectWebsitePages` (`client-voice-spine.test.ts:398-430`):
  - frontmatter `page_type` and `slug` are non-empty
  - `route` equals the manifest unit route
  - section markers equal the spec's `inputs.sections` in order
  - `<!-- METADATA -->` comes after the last marker
  - the hero section has an H1

  The link-target check stays in the spine only, because the design's structure list does not name it.
- IN3 (refines U1 tests): the fixture matrix calls `checkWritingPages` with absolute paths. One CLI case spawns the script with `CLAUDE_PROJECT_DIR` set to a temp root. It is a separate process, so the repo-root cache is not shared (2026-09-28 lesson).
- IN4 (refines D4): `run-batch-lane-trace.ts` uses `content-quality-core.runContentQuality` as its deterministic gate (:41, :674-710), and its mutation is a meta-jargon sentence (:36, :746). U4 retargets it:
  - The gate becomes `checkWritingPages` on the trace consumer.
  - repairs.json is built with `mapFindings('content-writing-verify', …)` in the same envelope shape.
  - The mutation becomes a planted `TODO:` heading before `<!-- METADATA -->`.

  Proof is `hooks:typecheck` plus `check-batch-lane-trace.test.ts`. The live trace is not run, because the grant does not cover it (open limitation L5).
