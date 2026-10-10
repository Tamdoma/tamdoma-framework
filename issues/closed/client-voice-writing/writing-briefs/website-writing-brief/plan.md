# Plan: website-writing-brief

Synthesis by slot A. Debate is off (`debate: "no"`), so this plan comes directly from `brief.md`, `design.md` and the live worktree at `08a6c3a0d`. hero-role-fields has merged (state `merged`), so this leaf's blocker is cleared.

## Read first

1. `.claude/skills/write-content/SKILL.md` (frontmatter `inputs` :36-50, `kit` :124-127, `libraries` :128-134, `context_loading` :135-169, `routes` :200-204, catalog :224-232, body Steps 2-4b :339-389, page format :440-447, validation :476-487).
2. `.claude/skills/write-batch/SKILL.md` (`batch` :13-42, Turn 1 :71, Turn 2 :73, read rule :69 and :75).
3. `.claude/skills/_shared/scripts/context-build.ts:173-181` (batch workers emit from the parent), `:242-247` (principles by name prefix), `:248-271` (kit and libraries), `:334-343` (`batch.reads` key presence), `:360-404` (`buildSlotRender`).
4. `.claude/skills/_shared/scripts/batch-size-fit.ts:98-120` (`createBatchItems` copies every manifest unit key into `work.items`) and `check-batch-reads.ts:59-96`.
5. `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/pretool/declared-output-window.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts:51-77, 940-942` (`buildDeclaredOutputAuthority`, `matchDeclaredBusinessOutput`), `.claude/hooks/validation/business-write-gate.ts:283-330` (the write-side precedent).
6. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:186-267` and `prep/init-manifest.md:75-112`.
7. `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:120-200`.
8. `.claude/hooks/tests/client-voice-spine.test.ts` (stage todos :290-406, landing stage-4 replay :408-500, `retiredNameHits` :536-561), `.claude/hooks/tests/landing-writer-context.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`.
9. `.claude/workflow/scripts/record-composition-spine.ts:320-450, 608-640` (real prep, then batch-lane create, then slot dispatch for write-content and write-batch) and `fixtures/composition-spine/live/` (input shapes for IA, wireframes and meta-mapping).
10. `.claude/workflow/scripts/lib/session-trace.ts:125-213` and `lib/satellite-replay-consumer.ts:98-174`.
11. Landing precedent: `issues/open/client-voice-writing/writing-briefs/landing-writing-brief/plan.md` (D4 brief items, D5 voice stop, N2-N4).
12. Fixture: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/website/` (README, `business/`).
13. Lessons: `learnings/LESSONS.md` entries 2026-10-08 (the capture child reads the replay test, so remove it from the consumer), 2026-09-29 (a bare consumer needs `bun install`), 2026-09-27 (an absence grep matches its own test, so build literals by concatenation), 2026-09-26 (`--isolate` selftest is authoritative), 2026-09-23 (mark ownership by content, not line numbers), 2026-09-12 (verbatim test assertions break on doc rewrites), 2026-09-26 (a docs gate keyed to one sentence misses a second claim).

Gap: `docs/reference-index.md` has no writing-lane entry beyond the skills AREA link. No missing resource blocks this plan.

## Credentials

The design names no credential variable. `akrogon status website-writing-brief` prints no `Missing:` line. Live runs use the operator's Claude Code login under grant `readiness.yaml` grants[0] (six scratch consumers under `.temp/client-voice/website-writing-brief/`). This plan uses five of them. No blocker.

## Decisions

- **D1 One writer brief file.** New `.claude/skills/write-content/libraries/writer-brief.md` is the website lane's single definition of voice, truth and page job. copy-review-step will read it later as its lens. It states the following with no counts, bans or formulas:
  1. Voice: read `<business_data_path>/brand/approved-copy.md` whole first, then the voice file whole (`brand_voice_path` when the handoff gives one, else `<business_data_path>/brand/voice.md`). Approved copy wins on tone. Lines marked exact wording are used word for word when used. The approval line at the top of each file names approver, date, scope and kind (tone example or exact wording). Newer owner direction supersedes older. Intake forms never count as approved. Approved page text becomes a voice example only when the owner says so.
  2. Customer words come only from sourced quotes in the business records, as recorded.
  3. Wiebe's voice-of-customer method in a few sentences: learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back, then let those words shape headings, proof and objections.
  4. Page job: do what the unit spec says this page is for.
  5. Facts only from records: every number, name, credential, price, result and claim comes from the business records or the spec. No record, no claim.
  6. Clear sentences a busy reader understands on first pass.
  7. Structural outputs, listed as outputs, not style: frontmatter `page_type`/`slug`/`route`, `<!-- section: id -->` markers in spec order, heading roles (one H1, the bare canonical title), the hero hook display line, value proposition and CTA line, real links (routes from the manifest or contact links from the records), proper nouns only from the records, `<!-- METADATA -->` before `## Handoff Notes`, verbatim legal source on legal pages.
  8. Approved text (D9): what counts as approved, how it is marked, and that no later pass changes it.

  Component capacity may be passed as information about the layout, never as a word budget (scope 3a).
- **D2 Injection.** In write-content, `context_loading.always` becomes `[libraries/writer-brief.md]`. Every `context_loading.targets` library list and `libraries.required` entry for the blueprint, humanizer INDEX and reconciliation is removed. `libraries.required` lists the brief, and the optional press-release library stays. In write-batch, `batch.libraries` is removed. If the skill schema requires the key, it is set to `[]`. Batch workers get the brief once, through the parent's `always`. Never pass `rules: []` anywhere (`rule-loader.ts:11` loads every rule).
- **D3 Deletions.**
  - `write-content/libraries/seo-conversion-blueprint.md` and `libraries/humanizer-seo-reconciliation.md`.
  - Six subroutines and their catalog rows, `context_loading` entries and route entries: `research/page-section-intelligence`, `research/competitor-analysis`, `research/entity-extraction`, `seo/blueprint-application`, `structure/paragraph-validation`, `conversion/cta-vectorization`.
  - `_principles/principles-write.md`. With no file, `context-build.ts:242-247` injects nothing for `write-*` skills, and the injector code is unchanged. This also closes landing N4.
  - `_shared/libraries/seo-conversion-manual.md`, which is mechanics only (D8).
  - Before deleting the blueprint, the implementer copies the names of its 12 principles (card at :523) into the retired-name list (D12).
- **D4 Routes.** `default` becomes `[prep/extract-unit-specs, prep/init-manifest]`, the same as `prep`. No blueprint runs `default`, so page writing stays with write-batch.
- **D5 Kit, templates, units and SKILL.md body.** The rule is that text code or a downstream reader consumes stays, and sentence mechanics go.
  - `kit/quickref.md`: delete :61-66 (the false "injected" claim), :70-132, :142-145, :150-158 and :162-187, plus the bracket prompts in the unit templates (:209-232). Keep the decision tree, :146-148 and the structural skeletons.
  - `kit/contracts.md`: delete the Paragraph Structure, Post-Writing Validation, SEO Evidence and CTA Vectorization contracts (:448-539). Brand Voice Application Rules (:541-565) becomes two lines pointing to the writer brief and the `inputs.voice` shape (D6). Keep the Audience Language Contract. Page-Type-Specific Requirements keeps only structural lines: legal fields, commerce micro-copy and required sections. Content counts and placement rules go.
  - `kit/templates.md`: delete the 75 instruction lines that start with `[`, the 15 evidence tables and the retired-term lines. Keep frontmatter, headings, section markers and the hero H1/marker order as hero-role-fields left it.
  - In all 16 `subroutines/units/*.md`: delete the paragraph pass, the evidence table step, every **Apply:** block, the humanizer/reconciliation draft lines and the "professional neutral" fallback tones. Each draft step says to follow the writer brief. Keep the hero display-line mapping that hero-role-fields added (service :200, location :174, industry :199, solution :202). Rewrite only the formula parts of the hero step (service :193 SPO, :195 Vectorized CTA). Keep the verbatim legal rule in `legal-page.md`.
  - The page format drops `## SEO Principles Applied`. The METADATA tail keeps `## Handoff Notes`.
  - SKILL.md body: Steps 2-4b, the evidence-table line and validation lines :476-487 are replaced by "follow `libraries/writer-brief.md`". The frontmatter `description` is restated in the same stance.
  - `targeted/*.md` keep their repair scope. `violations.md` loses only rule-library references.
  - Ownership is by content, not line number (lesson 2026-09-23). Every hero structural field from hero-role-fields stays.
- **D6 Voice in prep.** `extract-unit-specs.md` Step 2.7 is rewritten:
  - Resolve the voice sources in order: `<business_data_path>/brand/approved-copy.md` when it exists, then the voice file (`brand_voice_path` or `<business_data_path>/brand/voice.md`) when it exists.
  - Each unit spec gets `inputs.voice: { sources: [<paths in order>], neutral_draft_approval: <string|null> }`. It has no digest, no `core_theme`/`tone`/`sample_phrases`/`vocabulary` and no caps. The files themselves are the voice, passed whole.
  - When neither file exists and the handoff has no `inputs.neutral_draft_approval`, prep halts with `HALT: MISSING_VOICE_SOURCE` before it writes any spec or manifest.
  - With the approval, `sources` is `[]`, the approval string is copied in and the log records it.
  - `neutral_draft_approval` is added to write-content `inputs.optional`. The halt code and input name match landing (landing N3).
  - The national and ecommerce `voice: null` defaults (:427-428, :525-526) and Step 2.6b's allowed `voice.*` field follow the new shape. `brand_voice_path` keeps `embed_as: inputs.voice`, so `context-embed.ts` stays satisfied.
- **D7 `source_paths`.** `init-manifest.md` writes `source_paths` on every manifest unit. It equals the unit's `inputs.voice.sources` and is ordered. voc-research-step later appends research to the same list.
  - `createBatchItems` already copies it into `work.items`. If a run shows it dropped, `batch-lane.ts`/`batch-size-fit.ts` is fixed there.
  - write-batch `batch.reads` adds `source_paths` to `create`, `review` and `repair`. The worker body says to read every `source_paths` entry whole and read no other business-folder file.
  - `check-batch-reads.ts` already checks that list entries exist (:85-90). It gets an empty-list test only if the D11 test shows a gap. The emitted list must be present and may be empty for the neutral case.
- **D8 Reference files.**
  - `seo-conversion-manual.md` is deleted, and its references are repaired: `journey-strategy-methodology.md:16,31`, `report-build-method.md:11`, `usability-readability.md:14`, `test-audit-journey-strategy/subroutines/phases/build-reach.md:31,36`, `reference-7r-audit/reach.md:14`.
  - `usability-readability.md` loses Readability hard limits (:16-24), Always (:44-50) and the claims at :9 and :11-12. It keeps scannability as an analysis lens, plus Krug and the Nielsen heuristics.
  - `r1-r7-execution-method.md` loses :447-519 and the "governs page copy" claims at :15, :33-34, :232 and :447. It keeps :521 (worldview-seed) and the R1 audit row :79 (audits an existing site, not page copy) and :251 (the strategy manifesto, not page copy).
  - `write-content`'s own `_shared/subroutines/loading/context-files.md:44,70,77,93,101` references are repaired.
- **D9 Approved text.**
  - Approval sources: `brand/approved-copy.md` lines marked exact wording, and page passages wrapped in the approved marker. Two own-line HTML comments wrap the passage: `<!-- approved: <who>, <source>, <YYYY-MM-DD> -->` before it and `<!-- /approved -->` after it. Own-line comments are skipped by `writer-extractor.ts:213` and stripped by `candidate-binding.js:73`. U4 proves that `extract-template-family.ts` output is unchanged by the marker.
  - mockup-refine Step 7: a `content` annotation whose comment gives the exact new wording is a client-approved replacement, because Lens snapshots are the client review. That literal is written byte for byte into the HTML working copy and into the writer page inside the approved marker (`who` = client, `source` = Lens annotation id, date = snapshot `pulledAtIso` date). The manifest entry records `approved: true`. A content edit without a literal is derived under the writer brief and gets no marker.
  - write-batch Turn 2 adds: when a repair item flags text inside an approved block, or an approved-copy exact-wording line on the page, leave it byte-identical, write `## Approved-text conflicts` in the batch log (unit, passage, flagged item, approval source) and end the return text with `APPROVED_TEXT_CONFLICT <unit_id>`. Unit writers and targeted subroutines never edit approved blocks.
  - `_shared/business-data-discovery.md` gets one precedence line above :13 ("Voice order: `brand/approved-copy.md`, then `brand/voice.md`, each read whole. Approved copy wins on tone.") and an `approved-copy.md` row in the discovery table.
- **D10 Business read guard.** This is the mechanism behind "a worker naming a business-folder path outside `source_paths` is refused".
  - `buildDeclaredOutputAuthority` adds `read_business_paths` to the window when any handoff `work.items` entry carries `source_paths`. The value is the union, normalized.
  - `pretool-read.ts` checks a Read by a subagent (`agentId` non-empty) of a path that resolves inside `.spec/shared/business/`. While any live window declares `read_business_paths` and none lists the path, it blocks with `[tamdoma][BLOCK][business-read-undeclared] path=<p>`.
  - Main-session reads, non-business reads and lanes without `source_paths` are untouched.
  - It follows the window-level matching that `business-write-gate.ts:303` uses. Known limit: a non-batch subagent reading business files while a `source_paths` batch window is open is refused too. Batch waves dispatch only slot workers, so this is accepted (N5).
- **D11 SEO title sentence.** In `meta-tag-generation.md` (:119-138, checklist :171), `national-meta-tag-generation.md` (:122-144, :183) and `ecommerce-meta-tag-generation.md` (:122-138, :184), the template table, the 50-60 length line and the length checklist item become one sentence: "The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive." Separator, brand-position and uniqueness lines that are not length or template rules stay. The 60-character cap in `meta-plan-summary.js` is a check and stays with copy-gates-cleanup.
- **D12 Committed context test** `.claude/hooks/tests/website-writer-context.test.ts`, which spawns the real CLI as in `landing-writer-context.test.ts`.
  - write-content on routes `prep`, `default`, `finalize` and `apply-change` with a direct-mode handoff.
  - write-batch through `inject-context.ts --render meta-batch-slot-1 <handoff>`. The handoff's `work.items` covers all 16 unit types and the three repair kinds.
  - test-audit-technical-seo planning routes for local, national and ecommerce.
  - It asserts:
    - None of the deleted file tokens appear: the D3 files and subroutine ids, plus `humanizer-contract/INDEX`.
    - No retired name appears: the brief list, the 12 principle names copied in D3, "45 words", "21+ words", vectorized, "12 principles" and the word-cap regex.
    - The writer contexts contain a `writer-brief.md` library section.
    - No `## Principles` section appears for any `write-*` skill.
    - The meta-tag contexts carry no `50-60` and no `[Primary Keyword]`/`[Primary Value Prop]`/`[Store Name]` rows.
    - The three D8 files hold no retired name or word cap.
  - The retired list is exported once from `fixtures/client-voice-spine/replay.ts` and reused by the spine website case. Literals are built by concatenation (lesson 2026-09-27).
  - A principle name that also appears in non-mechanics framework text is excluded with its reason written in the test.
- **D13 Live runs.** The driver is `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case <happy|stop|neutral|refine|repair>`. Each case gets its own consumer `createReplayConsumer('.temp/client-voice/website-writing-brief/<case>-<pin>')` on a clean committed tree.
  - Consumer setup:
    - The spine and website replay tests and their fixtures are removed from the consumer (lesson 2026-10-08).
    - `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` are dropped.
    - `availableModels` lists claude-sonnet-5-5 and claude-opus-5-5.
    - Hook state is seeded and the lease is released between sessions.
  - Seed: the chart fixture `business/` goes into `.spec/shared/business/`. FIXTURE-marked structure inputs for four pages go under `fixtures/client-voice-spine/website/inputs/` (IA, wireframes, meta-mapping), shaped like `composition-spine/live`. The four pages are homepage, `services/sports-injury`, the Summit location page and contact.
  - Cases:
    - `happy`: write-content prep (route `prep`, sonnet-5-5/high), then real `batch-lane.ts create`, then write-batch through a real slot dispatch (sonnet-5-5/high), then content-writing-verify (test-verify `writing`, opus-5-5/medium).
    - `stop`: prep without `brand/voice.md`. Expects `MISSING_VOICE_SOURCE` and no spec.
    - `neutral`: prep without `brand/voice.md` and with `neutral_draft_approval`. Expects specs with `sources: []` and the approval.
    - `refine`: design-create-mockup route `mockup-refine` (opus-5-5/medium) on the happy homepage page and manifest, a FIXTURE variant HTML and a FIXTURE Lens snapshot holding one content annotation with an exact replacement literal.
    - `repair`: real `batch-lane.ts repair` from a FIXTURE findings file that flags a sentence inside the refine output's approved block, then a write-batch slot dispatch.
  - Recording goes under `fixtures/client-voice-spine/website/<case>/`: `meta.json` (capture command, source revision, date, pins), session record, captures, child transcripts, handoffs, deliverables and logs. Consumer paths are replaced. Paths derive from `--case`, never the leaf slug.
  - Cleanup removes the scratch folder and its `~/.claude.json` trust entries, then runs the grant's absence check, on success and on failure.
- **D14 Spine.**
  - In `client-voice-spine.test.ts`, stage 3 gets a blocking `website` case, and the todo stays only for voc-research-step, local-area-facts and selected-page-rewrite.
  - Stage 3 replays the happy prep recording. The model output is replayed and the scripts are real. It asserts:
    1. `checkChildTier` passes at sonnet-5-5/high.
    2. Every recorded spec's `inputs.voice.sources` is exactly `[<voice.md path>]` and holds no digest keys and no "professional neutral".
    3. A real `batch-lane.ts create`, run on the recorded specs, manifest and assignments in a temp repo, emits `work.items` whose `source_paths` equal the recorded ones.
    4. `check-batch-reads.ts` passes on them and fails when an entry names a missing file.
    5. The real `pretool-read` hook, through `runCliHook`, allows a subagent read of the listed voice path and refuses `business/info.md` under that window.
  - Stage 4 replaces the website-lane todo with the happy write recording. It asserts:
    1. `checkChildTier` passes at sonnet-5-5/high for the slot worker.
    2. The child's injected context (the rendered skill body plus assistant text) has no D12 token or retired name. Hook messages owned by copy-gates-cleanup (the paragraph-rhythm WARN) are excluded by named entry kind, with the reason written.
    3. The worker's business-folder Reads equal `source_paths`.
    4. Every page has frontmatter `page_type`/`slug`/`route`, one section marker per spec section in order, `<!-- METADATA -->`, a hero with H1, hook paragraph and CTA link, and only links whose targets are manifest routes or `tel:`/`mailto:` from the records.
    5. The real proper-noun core (`test-content-quality/scripts/proper-noun-core.ts`, that family only) passes on the pages.
    6. The recorded content-writing-verify log is PASS.
  - No diagnostic stand-in exists for stage 3 or 4 website today (grep at `08a6c3a0d`), so none is deleted. The todo lines are replaced instead.
- **D15 Voice and approved-text replay** `.claude/hooks/tests/website-writer-voice.test.ts`:
  - `stop`: the child returns `MISSING_VOICE_SOURCE`, and no spec or manifest exists.
  - `neutral`: specs exist with `sources: []` and the approval string, and the log names it.
  - `refine`: the writer page contains the annotation literal byte for byte between the approved markers, `final.html` contains the same literal, and the manifest entry has `approved: true`.
  - `repair`: the approved block is byte-identical before and after, the batch log has the conflict section, and the return text ends with `APPROVED_TEXT_CONFLICT`.
  - A tier check runs on every dispatch.
- **D16 Model-judged check.** The implementing seat records it in the implementation report and does not commit it.
  - Known-acceptable: the happy pages read like `voice.md` (plain, warm, names the body part and goal, honest timelines, no hype), use no fact the folder lacks, and keep every D14 structural output.
  - Known-unacceptable: a copy of one page with a planted invented credential ("board-certified in sports medicine since 1998") and formula phrasing (a "Finally, ..." CTA, keyword-stuffed H2s, fragments). The same rubric must reject it.
  - Unproven: quality across real clients.
- **D17 Fail-first.**
  - `website-writer-context.test.ts` runs red on the base tree before U1 lands. Run it from a `git worktree add` of `08a6c3a0d` with the test copied in, and save the output.
  - Tests that assert removed surface are deleted or updated, each with its reason: `inject-context.test.ts:404-422` (batch library titles), and the deleted-subroutine ids in `validate-handoff-schema.test.ts:3400, 4489, 4596-4597` and `parallel-execution-mandate.test.ts:497, 507`.
  - `business-read-guard.test.ts` shows one deliberate break: comment out the block, see red, revert.

## Notes for review

- **N1** Brief vs design on the voice: the brief says prep "puts the voice into each unit spec unchanged". The design (voice-voc agreed items and fact-pool F6) says declared files are passed whole and shared whole files reach workers through `source_paths`. The design wins: the spec carries the ordered source paths, the workers read the unchanged files whole, and no digest exists.
- **N2** The approved-copy path `brand/approved-copy.md` matches landing, pitch and dev-create-pitch. No framework code parses approval lines. They are read by the model.
- **N3** Lens snapshots carry no author identity. Every annotation in a refine round is treated as the client's, and "approved" means it gives the exact wording.
- **N4** Open limitation until copy-gates-cleanup merges: `content-quality-check` (LBW, NBW, ECOM) still runs the humanizer and paragraph rules with `repairs_with: write-batch`, and `validate-paragraph-rhythm.ts` still warns at 45 words. Pages from the new brief can fail that phase. Its repairs then send mechanics items back to write-batch. `test-audit-deliverable/libraries/rules/writing.md` still asks for the evidence table. All are excluded checks.
- **N5** D10 is window-level, the same as the write gate. A precise agent-to-dispatch mapping is not available before the Skill receipt binds the agent (lesson 2026-09-18).
- **N6** The fixture has no legal source, so no live legal page is written. The verbatim legal rule is proved only by the D12 context check and the check seat reading `legal-page.md`.
- **N7** Sibling leaves voc-research-step, copy-review-step, selected-page-rewrite and local-area-facts are all blocked by this leaf and edit the same files later. They build on D1, D6, D7 and D9 as defined here.
- **N8** Retired names remaining after this leaf, outside writer context, are leak guards that forbid the label (`authoring-lexeme-denylist.json`, `markdown-leak-walker.md`, `verification-gates.json`), sibling-owned (`test-audit-deliverable` `writing.md`, `validate-paragraph-rhythm.ts`), outside this lane (`design-create-components/.../content-shape-extraction.md`), or history fixtures (recordings, `extract-template-family-fixtures`). The final grep lists each hit with its class in the report.

## Checklist by wave

### Wave 1 (disjoint paths, no shared test resource, no dependencies)

- **U1 Website writer skills.** Owns `.claude/skills/write-content/**`, `.claude/skills/write-batch/SKILL.md`, `.claude/skills/_principles/principles-write.md`, `.claude/skills/_shared/subroutines/loading/context-files.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` (the principles reference only), `.claude/workflow/orchestrator.md` (row :50 only), `.claude/docs/creating-components.md` (:305-309 only), `.claude/hooks/tests/context-loading-coverage.md`, `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` and `.claude/hooks/tests/parallel-execution-mandate.test.ts` (the D17 lines). Covers D1-D7, D9 (write-batch and discovery parts) and D17 test updates.
  - [ ] Copy the 12 principle names out of the blueprint before deleting it, recorded in the report for U4.
  - [ ] `bun run hooks:verify-libraries` regenerates coverage. `bun run skills:scan` and `bun run sections:scan` stay green.
- **U2 Business read guard.** Owns `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state-core.ts` (window type), new `.claude/hooks/tests/business-read-guard.test.ts`. Covers D10 and its D17 break.
- **U3 Reference files, SEO titles and mockup-refine.** Owns `.claude/skills/_shared/libraries/{seo-conversion-manual,usability-readability,r1-r7-execution-method,journey-strategy-methodology,report-build-method}.md`, `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-reach.md`, `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/reach.md`, the three `test-audit-technical-seo/subroutines/planning/*meta-tag-generation.md`, `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`. Covers D8, D11 and the D9 mockup-refine part. It uses the D9 marker text and the D1 path exactly as written here.

### Wave 2 (needs U1-U3 landed)

- **U4 Context test and marker safety.** Owns `.claude/hooks/tests/website-writer-context.test.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` (the retired-list export only). Prerequisites: U1, U2, U3. Covers D12 and the D17 red run. It adds one case: a written page with and without the D9 marker yields identical `extract-template-family.ts` and `candidate-binding.js` output.

### Wave 3 (needs U4 landed, final skill commit)

- **U5 Live runs, spine and replay.** Owns `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/website/**`, `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 and stage 4 website cases), new `.claude/hooks/tests/website-writer-voice.test.ts`. The shared test resource is the operator's Claude Code login and `.temp/client-voice/website-writing-brief/` (grant `readiness.yaml` grants[0]). Prerequisites: U1-U4 committed, clean tree. Covers D13-D16.
  - [ ] Capture `happy`, then `stop` and `neutral`, then `refine` (consumes the happy recording), then `repair` (consumes the refine recording). Each runs once on the final commit, and a case reruns only after a code fix. No parallel copies of one case.
  - [ ] D16 judgement in the report.
  - [ ] Cleanup plus the absence check from the grant, on success and on failure.
  - [ ] Final retired-name grep over `.claude/`, with each hit classified per N8 in the report.

### Docs

- `.claude/skills/write-content/libraries/writer-brief.md` (agent doc, new): U1.
- write-content `SKILL.md` and `kit/*`, write-batch `SKILL.md` (agent docs): U1.
- `.claude/skills/_shared/business-data-discovery.md` (agent doc): U1.
- `.claude/skills/_shared/subroutines/loading/context-files.md` (agent doc): U1.
- `.claude/workflow/orchestrator.md:50` principles column for `write` (agent doc): U1.
- `.claude/hooks/tests/context-loading-coverage.md` (generated): U1.
- Journey reference files and the meta-tag and mockup-refine subroutines (agent docs): U3.
- `.claude/docs/creating-components.md:305-309` "Each category has a principles file" (human doc): U1, which notes that `write` has none and the lane writer briefs hold that role.
- `fixtures/client-voice-spine/website/README.md` (recapture steps): U5.

## Done-criteria proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate .claude/hooks/tests/website-writer-context.test.ts` and the spine stage-4 website injected-context scan | Deleted file still injected, principles still injected, retired name in real write-content or write-batch context | seconds | Edit under `write-content/`, `write-batch/`, `_principles/`, `context-build.ts` |
| 2 | Same context test (no caps or formula tokens, brief section present), plus the check seat reads `writer-brief.md` for the eight D1 items by meaning | A count, ban or formula slipping back. A brief item missing | seconds | `writer-brief.md` edit |
| 3 | Spine stage 3 website case (recorded specs, real batch-lane create, real check-batch-reads, real pretool-read refusal), `bun test --isolate .claude/hooks/tests/business-read-guard.test.ts`, stage 4 worker Reads equal `source_paths` | Digest or caps back in specs. `source_paths` dropped between manifest and `work.items`. A worker reading an undeclared business file | seconds replay, minutes live | Edit to Step 2.7, init-manifest, batch-lane, check-batch-reads, pretool-read or window code triggers a fresh `happy` capture where a prompt changed |
| 4 | `bun test --isolate .claude/hooks/tests/website-writer-voice.test.ts` (`stop`, `neutral`) | Prep drafting with no voice source, or refusing an approved neutral draft | seconds replay, minutes live | Step 2.7 or input-manifest edit triggers fresh `stop`/`neutral` captures |
| 5 | Context test meta-tag routes (no `50-60`, no template rows), plus the check seat reads the one sentence in all three files | Template table or length line left in one scope | seconds | Edit to any meta-tag-generation file |
| 6 | Spine stage 4 website structural, link and proper-noun assertions, plus the recorded content-writing-verify PASS | New brief dropping a structural output that verify, extraction or the hero check needs | seconds replay, minutes live | Any writer prompt change |
| 7 | Context test reads of the three D8 files, plus `grep -rn "seo-conversion-manual" .claude` returning nothing | Mechanics or a "governs page copy" claim left, a dangling reference | seconds | Edit to journey reference files |
| 8 | `website-writer-voice.test.ts` `refine` case, plus the U4 marker-safety case | Approved literal paraphrased, marker missing, marker breaking extraction | seconds replay, minutes live | mockup-refine Step 7 edit triggers a fresh `refine` capture |
| 9 | `website-writer-voice.test.ts` `repair` case | Repair editing approved text, conflict not reported | seconds replay, minutes live | write-batch Turn 2 edit triggers a fresh `repair` capture |
| 10 | `bun run hooks:selftest` (stage 3 and 4 website blocking, tier checks at sonnet-5-5/high from the recorded transcripts) | Stage missing from the blocking spine, tier drift, a recording hand-patched or missing | minutes | Any change to recordings or the spine file |

Leaf checks: `bun run hooks:typecheck`, the `test` check (`hooks:parity` and `contracts:verify`) and the `selftest` check. No merge check or whole-suite run is added beyond the repo config.

## Restart boundaries

Only the live capture is slow.
- Each case is its own boundary with its own consumer.
- Inside `happy`, each session (prep, write, verify) is a boundary. A failed session reruns from that session while the consumer's `.spec` state from earlier sessions is intact. Otherwise the consumer is rebuilt and the case restarts at prep.
- `refine` depends only on the committed `happy` recording, and `repair` only on the `refine` recording.
- A code fix to a prompt invalidates every recording made before it. A test-only change does not.
- Recordings are committed only from runs on the final skill commit.

## Implementation notes (2026-10-09)

- D2: `context_loading.always` has the shape `{ libraries: [...] }`. Every `targets` entry becomes `{ libraries: [] }`. `context-build.ts:257-266` emits `always.libraries` for both write-content routes and write-batch workers, so the brief arrives as `## Library: libraries/writer-brief.md`. `batch.libraries` is optional in `context-build.ts:262` and is removed.
- D3: `humanizer-validator/kit/rules/paragraph-structure.yaml:7` names the deleted `structure/paragraph-validation.md` as `contract_source`. No code reads that field for kit rules (`verify-rule-consistency.ts:83` checks adapters only). The rule is the paragraph-rhythm check that copy-gates-cleanup owns, so the line is left unchanged and listed under N4 in the report.
- D10: `ParsedHandoff` (`.claude/hooks/types/index.ts:219`) has no typed `work`. U2 adds the typed optional `work.items[].source_paths` it reads, so U2 also owns `.claude/hooks/types/index.ts`. `pretool-skill.ts:374` opens the window for every Skill call that carries a handoff, slot dispatch included, so no change is needed there.
- D7 refined: write-batch `batch.reads` requires `source_paths` for `create` and `review` only. `batch-lane.ts` repair joins `source_paths` from the dispatch manifest when the row has it, and the worker reads it whole when carried. Requiring it on repair broke `gate-receipts-live-replay.test.ts`, whose committed receipts replay manifests recorded before the field, and a live re-record is outside the grant.
- D9 refined: `extract-template-family.ts` put the approved marker into the hero `subheadline` (U4 marker case). It now skips own-line approved markers in `parseSections`. `candidate-binding.js` output was already identical. mockup-refine records `approved: true` on its own `_applied-annotations.json` entry, not in the writer `manifest.yaml`. Repair finds approved text by marker, so no manifest field is needed.
- D11 widened: `test-audit-technical-seo/libraries/on-page-elements-guide.md` is injected into all three planning contexts and carried the same 50-60 title rules. Its optimal-length line, 50-60 audit row and title-recommendation length lines go, and the keyword-near-beginning line becomes the one sentence.
- D12 refined: the D8-file word-cap check skips the r1-r7 `## Manifesto` section, which D8 keeps.
- D3 note: `humanizer-validator/INDEX.md:8` and `kit/rules/paragraph-structure.yaml:7` still name the deleted `paragraph-validation.md`. Both belong to the paragraph-rhythm check that copy-gates-cleanup owns (N4).

## Implementation notes (2026-10-09, after B1)

- B1-2 (design "From implementation blocker B1, Taken"): mockup-refine writes approved wording into `final.html` and records it as `applied_text` in its round block, with the writer-page literal as `edit_evidence.absent`. It never writes the writer page. `write-content` `apply-change` gains the optional input `applied_annotations_path` and a Refine sync section. It replaces each latest-round `applied_content` literal and wraps `approved: true` entries in the D9 marker. The Skill write window in `hook-state-tracking.ts` is unchanged.
- Writer sync dispatch: the website blueprints (LBW, NBW, ECOM) dispatch write-content once per writer page with `mode: direct`, `route: apply-change`, `phase: content-writing-finalize`. Blueprint mode would require the full skill inputs. The phase is an earlier-phase discriminator, so `checkpoint-gate.ts` allows it while the mockups-refine gate is pending. Without it, the spawn is blocked as `checkpoint-ambiguous`. The landing blueprint's writer (write-draft-landing-copy) has no sync step and is a recorded limitation.
- M2 (Step 10 coverage never pairs `final.html`) is not fixed. The live refine still hits it in a new form: coverage runs before the writer sync, so it finds the new literal missing from the writer page. This is recorded as a limitation.
- Capture: `capture-website.ts --case refine+repair` runs both cases in one consumer and records each case to its own folder. This uses grant consumer 6. Consumer 5 was used by a driver crash, which was fixed by reading `{ rounds }`.

## Implementation notes (2026-10-09, check.fix)

These notes replace the two limitation lines in the "after B1" notes (landing sync and M2). The items come from B's `Handed to A` list.

- Coverage after sync (A F2 / B F2): refine no longer runs coverage. After refine returns, and after the writer sync when it ran, the orchestrator runs `run-coverage.ts --handoff <refine handoff>`. A non-zero exit is `HALT: REFINE_COVERAGE_FAILURE` before the checkpoint. All four blueprints (LBW, NBW, ECOM, landing) carry this. M2 is fixed in the coverage library: the new `mockup-refine` mode (`chosen_variant_path` plus `annotations_path`, no `composition_maps_path`) pairs `final.html` only.
- Landing writer sync (B F3): the landing blueprint dispatches `write-draft-landing-copy` with `mode: direct`, `route: apply-change`, `phase: copy-execution`, `landing_copy_path` and `applied_annotations_path`. The landing wrapper has its own Refine sync section with no approved marker, because landing has no marker rule. The section lives in each writer wrapper, not in the shared skeleton, because injection loads only the skill's own subroutine file (the recorded sync child never saw the shared skeleton).
- Replacement span (A F5): `applied_content` entries record `replaced_text`, the exact text `applied_text` replaces, never widened. The sync finds the `absent` literal and replaces only `replaced_text` inside it. An unwidened `absent` gives the same result as before.
- Durable conflict log (B F5): write-batch leaves `local_plans` out of its log. The injected unit and repair sections are write-content subroutines, so the log-route validator refused them under write-batch.

## Implementation notes (2026-10-09, check.fix F6)

- D9 refined: the approved marker has two forms. A whole approved block keeps the own-line comments. An approved literal that is part of a block takes inline comments directly against it, and the rest of the block stays outside them. `writer-extractor.ts` and `extract-template-family.ts` drop inline markers. `candidate-binding.js` already strips every comment. The rule that nothing changes approved text covers both forms.
