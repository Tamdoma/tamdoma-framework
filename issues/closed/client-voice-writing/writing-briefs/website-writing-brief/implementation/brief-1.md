# Brief 1: website writer skills (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u1` (detached at `08a6c3a0d`). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

The website writers (write-content, write-batch) get their voice, truth and page job from one new writer brief and nothing else. Plan decisions D1-D7, the write-batch and discovery parts of D9, and the D17 test updates.

## 2. Acceptance criteria

1. `.claude/skills/write-content/libraries/writer-brief.md` exists and covers the eight D1 items below with no word counts, caps, bans, formulas or keyword-placement rules.
2. `bun .claude/skills/_shared/scripts/inject-context.ts write-content <direct handoff>` for routes `prep`, `default`, `finalize`, `apply-change`, and `write-batch` with a batch handoff, each emits a `## Library: libraries/writer-brief.md` section and no `## Principles` section. Neither emits any of: `seo-conversion-blueprint`, `humanizer-seo-reconciliation`, `humanizer-contract/INDEX`, the six deleted subroutine ids, SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, "45 words", "21+ words", vectorized, "12 principles", "professional neutral", or a word-cap phrase matching `\b\d+(\s*[-–]\s*\d+)?\s+words?\b`.
3. These files are deleted and no live file in the repo still references them, except history fixtures/recordings and the one noted YAML in section 5: `write-content/libraries/seo-conversion-blueprint.md`, `write-content/libraries/humanizer-seo-reconciliation.md`, `write-content/subroutines/{research/page-section-intelligence,research/competitor-analysis,research/entity-extraction,seo/blueprint-application,structure/paragraph-validation,conversion/cta-vectorization}.md`, `_principles/principles-write.md`.
4. Every hero structural field added by hero-role-fields stays (contracts Render-Ready Field Contract :242-264 including the line naming hook = display line, value-prop = supporting text, CTA line = button label, the display-line mapping in units service :200, location :174, industry :199, solution :202, and the template hero H1/marker order). Every existing test that pins them still passes.
5. `bun run hooks:verify-libraries`, `bun run skills:scan` and `bun run sections:scan` pass. Every test file under `.claude/hooks/tests` that references write-content, write-batch or a deleted file passes with `bun test --isolate <file>`.

## 3. Read first

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D1-D7, D9, D17 and Implementation notes are binding).
- `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-batch/SKILL.md`.
- `.claude/skills/_shared/scripts/context-build.ts:173-271` (how libraries, kit and principles are emitted).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:186-267, 420-530` and `prep/init-manifest.md:75-112`.
- Pattern to copy: the landing lane's brief and voice handling in `.claude/skills/write-draft-landing-copy/` (its library file and its `HALT: MISSING_VOICE_SOURCE` / `inputs.neutral_draft_approval` wording).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/skills/write-content/**`, `.claude/skills/write-batch/SKILL.md`, `.claude/skills/_principles/principles-write.md`, `.claude/skills/_shared/subroutines/loading/context-files.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` (only its line 25 principles reference), `.claude/workflow/orchestrator.md` (only row :50), `.claude/docs/creating-components.md` (only :305-312 Category Principles), `.claude/hooks/tests/context-loading-coverage.md`, `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/parallel-execution-mandate.test.ts`, plus any other `.claude/hooks/tests/*.test.ts` that fails only because it pins removed write-content surface. No prerequisites. No shared test resource. Wave 1 with U2 (hook files) and U3 (shared journey libraries, meta-tag files, mockup-refine).

Changes:
- **writer-brief.md (D1).** Plain prose, short. Sections:
  1. Voice: read `<business_data_path>/brand/approved-copy.md` whole first, then the voice file whole (`brand_voice_path` when the handoff gives one, else `<business_data_path>/brand/voice.md`). Approved copy wins on tone. Lines marked exact wording are used word for word when used. The approval line at the top of each file names approver, date, scope and kind (tone example or exact wording). Newer owner direction supersedes older. Intake forms never count as approved. Approved page text becomes a voice example only when the owner says so.
  2. Customer words only from sourced quotes in the records, as recorded.
  3. Wiebe's voice-of-customer method in a few sentences: learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back, then let those words shape headings, proof and objections.
  4. Page job: do what the unit spec says this page is for.
  5. Facts only from records: every number, name, credential, price, result and claim comes from the business records or the spec. No record, no claim.
  6. Clear sentences a busy reader understands on first pass.
  7. Structural outputs: frontmatter `page_type`/`slug`/`route`, `<!-- section: id -->` markers in spec order, heading roles (one H1, the bare canonical title), the hero hook display line, value proposition and CTA line, real links (manifest routes or contact links from the records), proper nouns only from the records, `<!-- METADATA -->` before `## Handoff Notes`, verbatim legal source on legal pages. Component capacity, when given, is layout information, never a word budget.
  8. Approved text: sources are `brand/approved-copy.md` exact-wording lines and page passages wrapped in `<!-- approved: <who>, <source>, <YYYY-MM-DD> -->` (own line, before) and `<!-- /approved -->` (own line, after). No writer, unit, targeted subroutine or repair changes an approved passage.
- **write-content SKILL.md (D2-D5).** `context_loading.always: { libraries: [libraries/writer-brief.md] }`. Every `targets` entry `{ libraries: [] }`, deleted subroutines removed from `targets`. `libraries.required: [{ path: libraries/writer-brief.md }]`, optional press-release stays. `routes.default: [prep/extract-unit-specs, prep/init-manifest]`. Catalog rows for deleted subroutines go. Body Steps 2-4b, the evidence table line, `## SEO Principles Applied` in the page format, and validation lines :476-487 are replaced by "follow `libraries/writer-brief.md`". Add `neutral_draft_approval` (string, operator approval for a neutral draft) to `inputs.optional`. Restate `description` in the same stance.
- **write-batch SKILL.md.** Remove `batch.libraries`. `batch.reads` becomes `create: [spec_path, source_paths]`, `review: [spec_path, path, source_paths]`, `repair: [spec_path, path, source_paths]`. Work body: read every `source_paths` entry whole and no other business-folder file. Turn 2 repair adds: when a repair item flags text inside an approved block or an approved-copy exact-wording line on the page, leave it byte-identical, add `## Approved-text conflicts` to the batch log (unit, passage, flagged item, approval source), and the reply ends with `APPROVED_TEXT_CONFLICT <unit_id>` per conflicting unit.
- **Kit (D5).** `kit/quickref.md`: delete :61-66, :70-132, :142-145, :150-158, :162-187 and the bracket prompts in the unit templates. `kit/contracts.md`: delete :448-539 (Paragraph Structure, Post-Writing Validation, SEO Evidence, CTA Vectorization). Replace Brand Voice Application Rules :541-565 with two lines pointing to the writer brief and the `inputs.voice` shape. Keep Audience Language, naming, render-ready, unit artifact, manifest and batch-assignment contracts. Page-Type-Specific Requirements keeps only structural lines. `kit/templates.md`: delete instruction lines starting with `[`, every evidence table and retired-term lines. Keep frontmatter, headings, section markers, hero H1/marker order. Ownership is by content, not line number.
- **16 units (D5).** Delete paragraph passes, evidence-table steps, **Apply:** blocks, humanizer/reconciliation lines, "professional neutral" fallback tones. Draft steps say follow the writer brief. Rewrite only the formula parts of the service hero step (:193 SPO integrity, :195 Vectorized CTA). Keep display-line mappings and the verbatim legal rule.
- **targeted/*.md.** Keep repair scope. `violations.md` drops rule-library references. `apply-change.md:25` (both lanes) points to the lane's writer brief instead of principles-write (landing: its own brief library).
- **extract-unit-specs Step 2.7 (D6).** Resolve voice sources at the start of the subroutine, before any spec is written: `<business_data_path>/brand/approved-copy.md` if it exists, then `brand_voice_path` or `<business_data_path>/brand/voice.md` if it exists. Each spec gets `inputs.voice: { sources: [<paths in order>], neutral_draft_approval: <string|null> }`. No `core_theme`, `tone`, `sample_phrases`, `vocabulary`, caps. If neither exists and handoff has no `inputs.neutral_draft_approval`: `HALT: MISSING_VOICE_SOURCE` and write nothing. With approval: `sources: []`, approval copied, logged. Update 2.6b's `voice.*` allowance and the national/ecommerce `voice: null` defaults to this shape.
- **init-manifest (D7).** Every manifest unit gets `source_paths`, equal to its spec's `inputs.voice.sources`, ordered (may be `[]`).
- **Deletions (D3)** and reference repair: `context-files.md:44,70,77,93,101`, `orchestrator.md:50` principles column for `write` becomes `none`, `creating-components.md` Category Principles notes that `write` has no principles file and lane writer briefs hold that role.
- **business-data-discovery.md (D9).** Above the line "Explicit handoff paths always override discovery…" add: "Voice order: `brand/approved-copy.md`, then `brand/voice.md`, each read whole. Approved copy wins on tone." Add an approved-copy row to the discovery table.
- **Tests (D17).** `inject-context.test.ts:421-422`: replace the two batch-library assertions with one asserting `## Library: libraries/writer-brief.md`. `validate-handoff-schema.test.ts:3400, 4489, 4596-4597` and `parallel-execution-mandate.test.ts:497, 507`: replace deleted subroutine ids with existing ones that keep each test's purpose, or delete a case whose only subject is the deleted subroutine. Regenerate `context-loading-coverage.md` via `bun run hooks:verify-libraries`.

## 5. Do-not, reasons and exceptions

- Do not edit `context-build.ts`, `inject-context.ts`, hook code, batch-lane scripts, the journey shared libraries, meta-tag files or mockup-refine. Other units own them, and concurrent edits conflict. Exception: none. Return a mismatch.
- Do not touch `humanizer-validator/kit/rules/paragraph-structure.yaml`, `validate-paragraph-rhythm.ts`, content-quality scripts, `test-audit-deliverable` or `meta-plan-summary.js`. They are checks that copy-gates-cleanup owns.
- Do not delete humanizer packages under `_shared/libraries/`. The design keeps them on disk.
- Do not remove any hero-role-fields structural field. hero-role-fields is merged and its tests pin them.
- Do not pass `rules: []` anywhere. `rule-loader.ts:11` loads every rule for an empty list.
- Do not edit fixtures or recordings under `tests/fixtures/`. They are history.
- Do not change an existing test expectation except where this brief names it or the deleted surface is its only subject. Cite the reason in the Test-Change trailer.
- A conflict between this brief and the code returns a mismatch with evidence instead of a scope change. Exception: a revised brief from A.

Reasons restated: other units own those paths, checks belong to copy-gates-cleanup, history fixtures must not be hand-patched, and hero fields are a merged contract.

## 6. Ordered steps

1. Copy the 12 principle names from `seo-conversion-blueprint.md` (card near :523) into your report (A needs them for U4).
2. Write `writer-brief.md` (criterion 1).
3. Edit write-content SKILL.md frontmatter and body, write-batch SKILL.md (criteria 2, 3).
4. Kit, templates, units, targeted (criteria 2, 4).
5. extract-unit-specs and init-manifest (D6, D7).
6. Deletions and reference repair: `grep -rn` each deleted filename over `.claude docs` (criterion 3).
7. Discovery line, orchestrator row, creating-components lines.
8. Run the injector for each route and write-batch and grep the output for the criterion-2 tokens (criterion 2).
9. Update tests, run `hooks:verify-libraries`, `skills:scan`, `sections:scan`, then `bun test --isolate` on every test file referencing write-content/write-batch/the deleted files (criterion 5).

Advisory size: about 30 files and up to 150 turns. Much of it is deletion.

## 7. Commands

`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`, plus `bun test --isolate <file>` for each test file you change or that references the changed surfaces.

## 8. Done-when, evidence and report

Commit your chunk in the worktree (no co-author line). Each commit changing an existing `.claude/hooks/tests/*` file ends with one `Test-Change: <exact path> <source and reason>` trailer per changed test file. Return the commit ID, the 12 principle names and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
