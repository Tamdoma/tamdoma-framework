# Checks

## Question
Agreed without a question (A,B,C): delete content-quality-check, keep checks move into content-writing-verify (see Findings).
Q1: Title must contain the primary keyword: remove now, or keep until the SEO framework?
Q2: Render-ready: keep the five leaked-label checks and drop the taxonomy-particle heading rule, or keep both?
Q3: What catches nonsense and false claims: one read inside the writing gate with one bounded fix, or one report-only read in finalize for the operator?
Q4: Do satellite articles get the same review step after content-finalize, using editorial_identity as the voice, or stay with their existing deploy and rendered reviews?

### Carries
- Map K2, K3, K8, F10 traps. Lock gate-run-receipts criterion 4. placeholder-binding-scope owns the phrase list.

## Findings
- Exchange 2026-10-07: slots/checks-brief-B/C.md, checks-B.md, checks-C.md, merged slots/checks-merged.md (with Rebuttals applied), rebuttals checks-rebuttal-B.md, checks-rebuttal-C.md.
- Agreed (A,B,C): delete content-quality-check in LBW, NBW, ECOM after gate-run-receipts; proper-noun, structure and coverage live in content-writing-verify; humanizer and paragraph families leave writing lanes (never rules=[]), paragraph-structure.yaml deleted; methodology-word check and its prep pair removed; depth floors removed; meta-description 160 hard failure removed (Google Search Central, no fixed limit); research checks at the research skill's exit, usable-quote check in prep; test-audit-deliverable writing.md loses page-copy mechanics and ad hoc audits use the writer's brief.
- Practitioner: Copyhackers Seven Sweeps (copyhackers.com/edit-believability-sweeps-3-4, copyhackers.com/ai-prompt/how-to-use-chatgpt-to-edit), read 2026-10-07. Reader lens bounded to sense, backed claims, owner voice.

- Final-shape check 2026-10-07: A draft slots/checks-final-shape.md, returns slots/checks-final-check-B.md, checks-final-check-C.md.
  - Website SEO titles are authored in seo-planning's meta-tag generation (test-audit-technical-seo planning/meta-tag-generation.md:119-138 template table, national-meta-tag-generation.md:170, ecommerce-meta-tag-generation.md:169), copied into specs (extract-unit-specs.md:142-152,300) and rendered from meta-mapping (dev-build-astro shared-data-prepass.md:190-197, content-extraction.md:28,156) (B F1, C F1).
  - The hero H1 is a separate field using the canonical entity verbatim (service-page.md:189,198) (B F2, C F1).
  - Landing has no title author: no SEO planning (advertising-landing-page.md:1277,1394) (C F2). Pitch slide titles are outline work in dev-create-pitch, and write-draft-pitch-copy has no title field (C F3, B F2).
  - Review after finalize works: finalize only syncs manifest status (sync-manifest.md:5-9,39). The review handoff declares the writer pages directory as deliverable_dir (declared-output-window.ts:22-32, validate-orchestrator-work.ts:338-347). Precedent mockup-refine writes writer files (whole-skill-mockup-refine.md:173-176) (B F3, C F4).
  - Placement: landing copy-execution, copy-review, copy-verify (advertising-landing-page.md:23-36). Pitch pitch-copy, pitch-copy-review, narration-synthesis (client-pitch-presentation.md:18-23), with no verify after (B F4, C F6).
  - Unresolved factual defects must not vanish into notes while phases continue (B F5). Satellites are in scope 1a and have no copy review (B F6). test-audit-satellite-network audits deploy readiness, liveness and similarity (SKILL.md:5-6) (A).
  - Second new skill moves skill-effort-pins to 95. Later phase index pins shift (C F8).

## Taken
Operator 2026-10-07, verbatim: "1a - but It needs some kind of a prose rule to steer it to contain the concepts in the title. So for example, if we are talking about the keyword Botox in Summit New Jersey, it should include Summit New Jersey and Botox in the title, which eventually should be persuasive.And this is not only for local but for everything else, so the main concepts and entities should be in the title but they don't have to be the exact match. | 2a | 3a - We need a subphase after the main content is written done by a smarter model. So for example, if Opus 5.5 on medium effort is writing the content, maybe we should hae OPA 5.5 high, or maybe not even a smarter model, maybe Sonnet 5.5 medium is also good enough because of the costs to see if the main writer missed something. |" Restated once ("elid").

- Agreed without a question (A,B,C): content-quality-check deleted in LBW, NBW, ECOM after gate-run-receipts delivers (criterion 4 amended). Proper-noun, structure, coverage and render-ready live in content-writing-verify. Humanizer and paragraph families leave writing lanes (never rules=[]), paragraph-structure.yaml deleted, methodology-word check and its prep pair removed, depth floors removed, meta-description 160 hard failure removed. Research checks run at the research skill's exit, the usable-quote check runs in prep. test-audit-deliverable writing.md loses page-copy mechanics.
- Q1-1a: `WRITE_TITLE_KEYWORD_MISSING` and the substring check removed (content-writing-coverage.md:51,58). One prose sentence replaces the title template table and its 50-60 length line in seo-planning's meta-tag guidance, once for local, national and ecommerce: the SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily exact-match, and is persuasive. Landing: the hero subroutine (write-draft-landing-copy/subroutines/sections/hero.md:44) emits a page title under the same sentence (C F2). The hero H1 and pitch slide titles are untouched.
- Q2-2a: the five leaked-label prefixes stay and move into content-writing-verify. Taxonomy-particle heading rule removed (render-ready-core.ts:156-172).
- Q3-3a: a review step after the main writing, by a model chosen in the writer-model fork (operator named Opus 5.5 high or Sonnet 5.5 medium by cost).
  - Phases: `content-writing-review` between content-writing-finalize and content-writing-verify (LBW, NBW, ECOM), `copy-review` between copy-execution and copy-verify (landing), `pitch-copy-review` between pitch-copy and narration-synthesis (pitch). One new skill owns all three.
  - Inputs: all affected pages, the writer's brief, voice.md with its approval declaration, approved copy, research.md, fact sources.
  - Lens: does it make sense, is every claim backed by a record, does it sound like the owner, did the writer miss what the brief asked for. Seven Sweeps as the reader's lens, not a checklist.
  - It edits concrete defects in place, each logged with passage, conflicting source or brief line and reason. A claim no record supports is removed or narrowed to what the record supports, never left with a note (A, resolving B F5). Approved text is never edited, only flagged (voice-voc 5a). Taste remarks go to Handoff Notes.
  - Edits keep frontmatter, section markers and the METADATA delimiter (C F5). Pitch edits touch prose fields only (C F6). B F4 asks for a pitch-native post-edit check, settled in leaf design.
  - No repairs.json, no L3 loop. It does not edit titles, which render from meta-mapping (B F1).
- Q4-4a (operator 2026-10-07 "4a"): satellites get the same review skill as `content-review` between content-finalize and content-verify (seo/blueprints/satellite-network-v2.md:33-41), judged against each satellite's editorial_identity, not the client voice. It replaces the removed LLM-tic lists with a reader. Edits keep injected links and assembly markers.

Foreclosed: satellites without a copy review (4b), keeping content-quality-check, keyword substring titles (1b), taxonomy-particle rule (2b), report-only review (3b), review through write-batch repairs.
