# Territory map C: remove writing constraints, write from client voice + Copyhackers VOC

Slot C, blind. Date 2026-10-07. Paths are relative to /home/ivan/Work/infra/tamdoma/framework unless prefixed `consumer:` (= "/home/ivan/Work/personal/MDConsultingNY/Archival Aesthetics", HEAD f5f9e45a, read only). Line numbers are from `cat -n` on the files as inspected today.

## 0. Route decisions on the seeds

- #187 is the main report. R1-R27 is a complete site-local rehearsal of exactly this intent; R10 (lines 255-290) and R11 (292-319) are the operator's decision record, R12 (321-347) is what broke.
- #189 belongs to this category as a second destination (fact checking as a deterministic prep artifact, not an LLM loop). It is not a writing-style constraint; it is a cost and convergence problem that the stripped brief exposes (no research in batch workers produced generic panels, R21).
- #188 is off route. It is the satellite drip engine (`run-drip-cadence.ts` filename at :587, missing pool inputs, hard-coded `liveDrafts` templates). No writing constraint is involved. Leave it in its own door.
- 176-186, 190-194: deploy, analytics, gates, satellite, em-dash kit, verify. None imposes a writing rule. No other seed joins.

## 1. Inventory of writing constraints (F codes)

Class legend: **remove** (style rule written for older models), **keep** (a parser, renderer, gate or other consumer depends on it), **unclear** (operator must pick, see K codes). "Consumer v2" notes what the Archival Aesthetics test already did to it.

### 1a. write-content skill body and kit

| Code | File:line | What it forces | Class | Consumer v2 |
|---|---|---|---|---|
| F1 | `.claude/skills/write-content/SKILL.md:128-134` `libraries.required`: seo-conversion-blueprint, humanizer-contract INDEX, humanizer-seo-reconciliation | Three style libraries injected into every route | remove | removed; `bindings: []` in quickref |
| F2 | `SKILL.md:135-168` `context_loading` targets bind the same three libraries per subroutine | Same libraries re-bound per step | remove | removed |
| F3 | `SKILL.md:199-203` routes default = [research/page-section-intelligence, prep/extract-unit-specs, prep/init-manifest, research/competitor-analysis, research/entity-extraction, seo/blueprint-application, structure/paragraph-validation, conversion/cta-vectorization] | Six style/research subroutines run on every default dispatch | remove the six; keep prep pair | default = prep pair only (consumer SKILL.md:190-194) |
| F4 | `SKILL.md:203` `targeted` route | Mixed bundle | locked (workflow-point-repairs/apply-change-routes retires it) | still present in consumer |
| F5 | `SKILL.md:273` Purpose: "topical/geographical entity vectors... emotionally resonant" | Frames the skill as a vector-density writer | remove (rewrite purpose sentence) | stripped |
| F6 | `SKILL.md:308-320` Step 0.5 business data discovery mandatory for business/team | Reads the shared folder before writing | keep (this is the voice source) | kept |
| F7 | `SKILL.md:322-329` Step 0.7 page-section-intelligence WebSearch | Per-run SERP research per page type | remove (replaced later by operator's SEO section framework) | removed |
| F8 | `SKILL.md:335-340` Step 2 load libraries | Loads F1 | remove | removed |
| F9 | `SKILL.md:352-370` Step 4a "12 principles" at draft time | Simulated Specificity, SPO, Trojan Horse, Entity Anchoring every 3 sentences, Citation Nugget 40-60 words, Finally/Even if/Without, Paragraph Structure | remove | removed |
| F10 | `SKILL.md:372-387` Step 4b 11 humanizer rules + "Evidence table required" | Density caps on vocabulary, em-dash, hedging etc. at draft time | remove from writer (see K2 for the gate) | removed |
| F11 | `SKILL.md:438-445` Page Format requires `## SEO Principles Applied` table | A 12-row self-report table in every page under METADATA | remove | removed |
| F12 | `SKILL.md:449-455` Validation Contract: content-quality-check phase, test-content-quality, pv-skip markers | Writer must satisfy the deterministic gate | unclear (K2) | removed |
| F13 | `SKILL.md:473-485` checklist "Content Quality" + Quality Criteria "Location in first 100 words, vectorized CTAs, brand re-anchoring every 3 sentences" | Local SEO sentence rules | remove | removed |
| F14 | `SKILL.md:6-7` `model: claude-sonnet-5-5`, `effort: high` | Writer model | unclear (K5); consumer switched to opus-5-5 medium (R25) | opus-5-5 / medium |
| F15 | `kit/quickref.md` v1.2.0 lines 4-5 bindings blueprint; 70-132 12 principles; 138-148 Validation Shortcuts (geo first 100 words, re-anchoring, citation nugget, vectorized CTA); 150-158 paragraph rules; 162-187 gotchas (pronoun drift, generic CTAs, token distance, abstract headers); 191-272 unit templates with "[Emotional hook + service intro + location context]", "[Citation Nugget]", evidence table | The default-loaded brief is the blueprint in miniature | remove, replace with the v2 three-rule brief (consumer quickref 78 lines) | replaced by v2.0.0 |
| F16 | `kit/quickref.md:138-148` rows "no placeholder, no disclaimer in narrative, H1 bare title" | Structural render rules mixed into the style table | keep, move into Bare Necessities | kept as Bare Necessities 36-41 |
| F17 | `kit/contracts.md:60-94` unit spec `voice` shape: core_theme, tone, sample_phrases max 5, page_guidance, vocabulary use/avoid max 10 | Caps on how much voice evidence reaches the writer (R10 X26) | remove the caps; keep the field | caps still present in consumer contracts (diff shows file differs, not inspected line by line) |
| F18 | `kit/contracts.md:451-457` Paragraph Structure Rules pointer; 461-469 Post-Writing Validation mandates structure/paragraph-validation fix_mode | Rewrite pass on every unit | remove | removed |
| F19 | `kit/contracts.md:473-501` SEO Evidence Contract | 12-row evidence table | remove | removed |
| F20 | `kit/contracts.md:505-540` CTA Vectorization Contract ([Action]+[Service]+[Location]) | Formula CTAs ("Book Botox in Fort Lauderdale") | remove | removed |
| F21 | `kit/contracts.md:544-566` Brand Voice Application Rules + Expected Voice File Format table (Core Theme/Tone/Vocabulary required) | Forces a voice file format the client's file does not use; consumer voice.md is prose with Do/Do-not lists | remove the format requirement; keep "read the voice file" | unclear in consumer |
| F22 | `kit/contracts.md:570-578` Audience Language Contract (no SEO/AEO/CRO jargon in rendered copy) | Methodology words never reach the reader | keep (deterministic meta-jargon check reads it) | kept |
| F23 | `kit/contracts.md:582-622` Page-Type Requirements: "Location in first 100 words", "At least 2 internal links", case studies 2 metrics, 3 product specs | Numeric content rules | remove the sentence-position and count rules; keep "links point to real routes" | partially removed |
| F24 | `kit/templates.md` service 22-119, location 123-205, homepage 209-283, national/ecommerce 428-906: "[Emotional hook with location context - 2-3 sentences]", "[Citation Nugget - 40-60 words]", "[SPO paragraph]", "[Russian Doll logic]", "[Trojan Horse pattern]", "[Token proximity]", 12-row table | Section templates are blueprint prompts | remove the bracketed style prompts; keep the heading/shape skeleton (S3) | stripped |
| F25 | `kit/templates.md:362-393` FAQ/Process/Benefits blocks with SPO/Trojan Horse | Same | remove the style words | stripped |
| F26 | `subroutines/units/service-page.md:164-176` Step 3 apply 12 principles/paragraph rules/CTA vectorization/humanizer; 184-289 Steps 4-8 "Apply:" lists; 298-311 Step 9a Paragraph Validation Pass; 321-342 Step 10 evidence table; 354-362 Step 12 validation shortcuts; 291-296 min 2 internal links | Per-section style mandates | remove | consumer file differs (stripped per R11) |
| F27 | `service-page.md:178-182` Step 3.5 "If voice null, professional neutral tone" | Fallback voice | unclear; better: halt when voice file absent (K4) | present |
| F28 | 15 other unit files (`units/*.md`) share F26's shape (grep hits in consumer diff; not read line by line) | Same per unit type | remove, same pass | stripped per R11 |
| F29 | `subroutines/structure/paragraph-validation.md` (163 lines; categories, 45 words/3 sentences, production violation examples 95-130) | Mandatory restructuring pass | remove file | deleted |
| F30 | `subroutines/conversion/cta-vectorization.md` (98) | CTA formula, entity headers 46-55 | remove file | deleted |
| F31 | `subroutines/seo/blueprint-application.md` (82) | 12 principles + local additions 41-47 | remove file | deleted |
| F32 | `subroutines/research/entity-extraction.md` (199), `research/competitor-analysis.md` (116), `research/page-section-intelligence.md` (203), `scripts/competitor-content-metrics.js` (158) | Geo/topical vectors, competitor word counts, SERP section intelligence | remove files; competitor word counts feed `target_word_count` (see F44) | deleted (script kept in consumer, differs) |
| F33 | `libraries/seo-conversion-blueprint.md` v6.0 (550 lines; §12.5 "ALL 12 principles must be applied" 468-486; scoring 490-513) | The blueprint | remove file | deleted |
| F34 | `libraries/humanizer-seo-reconciliation.md` (53; line 11 "SEO wins on keyword anchors"; line 53 "Apply both contracts before brand voice") | Puts two contracts above the client voice | remove file | deleted |
| F35 | `subroutines/prep/extract-unit-specs.md:240-267` Step 2.7 voice extraction (sample_phrases max 5, vocabulary max 10, "File not found: voice_data = null, professional neutral tone") | Discards the strongest voice evidence (X26) | remove caps; pass the voice file path or whole text through; halt or warn when absent (K4) | differs, not line-checked |
| F36 | `extract-unit-specs.md:35-40, 78` `word_count_targets`, `entity_vectors` inputs; `:357,476,577` `target_word_count` | Competitor-derived length targets | unclear (K6); content-depth advisory reads it (F44) | present |
| F37 | `extract-unit-specs.md:117, 308-311, 662-668` USP restated as "evidence-faithful customer-visible benefit", no SEO/AEO/CRO words | Audience-language rule at prep | keep (pairs with F22) | kept |
| F38 | `extract-unit-specs.md:593` | locked by analytics-setup/privacy-context-record | locked | n/a |
| F39 | `.claude/skills/write-batch/SKILL.md:15-17` batch.libraries humanizer-contract INDEX + reconciliation | Workers load both contracts | remove | removed |
| F40 | `write-batch/SKILL.md:6-9` sonnet-5-5 high, allowed-tools Read/Write/Bash, two-turn contract 68-74 | Workers cannot research | keep the tool limit (cost), feed facts via spec (#189 fact pool) | kept |
| F41 | `write-batch/SKILL.md:35-37` repairs missing_sections / violations | `violations` repair kind exists for the content-quality gate | keep missing_sections; `violations` follows K2 | present |

### 1b. Shared libraries and principles

| Code | File:line | What it forces | Class |
|---|---|---|---|
| F42 | `_principles/principles-write.md:8-9` Clear Beats Clever ("Choose the simple word over the impressive one"), :12 Every Word Earns Its Place (hedging), :15 Structure (short paragraphs, important thing first) | Generic register rules; contradicts an "elevated, editorial" client voice (consumer voice.md:9-10) | remove; consumer kept only Audience and Voice + proper nouns (consumer principles-write.md 1-9) |
| F43 | `principles-write.md:24-28` compose under humanizer-contract, hard-fail absolute, "contracts first, brand voice underneath" | Ranks the contract above the voice | remove; invert to "voice file wins" |
| F44 | `test-content-quality/scripts/content-depth-core.ts:9-26` CONTENT_DEPTH_FLOORS (homepage 840, service 780, buying-guide 1800 words...), BELOW_TARGET_FRACTION 0.6 | Advisory word floors per page type | unclear (K6). Advisory only, severity 'advisory' line 32 |
| F45 | `_shared/libraries/usability-readability.md:9-24` "applies to ALL output text (injected into every skill)", hard limits 45/3/1 | Claims universality; actual loaders are only journey-strategy skills (grep: test-audit-journey-strategy phases, r1-r7, seo-conversion-manual, report-* libs) | keep for journey-strategy reports; fix the "every skill" claim; never bind to write-content |
| F46 | `_shared/libraries/seo-conversion-manual.md` (47) same 12 principles; `r1-r7-execution-method.md:447-519` "Web-copy obligation (R3 + R4, governs page copy everywhere)" | Journey-strategy pack asserts it governs page copy | keep inside journey strategy, delete the "governs page copy everywhere" claim (one sentence edit) |
| F47 | `_shared/libraries/conversion-copy.md` (48) Rule of One, VOC two mirrors, Seven Sweeps; `copywriting/joanna-wiebe-methodology.md` (199) | Already the Copyhackers method, loaded only by write-draft-landing-copy, write-draft-pitch-copy, journey build-manifesto | keep; bind to write-content (K3) |
| F48 | `_shared/libraries/humanizer-contract/*` (INDEX 138, SKILL 568, rules/*.md), `humanizer-validator/*` (rule-runner.ts, kit/rules/*.yaml, fixtures) | Package used by cast-draft-changelog (SKILL.md:4,50,101,117) and test-audit-backlink-portfolio (:185,271) | keep on disk, unbound from writing (R11 did this) |
| F49 | `humanizer-validator/kit/rules/paragraph-structure.yaml:7` `contract_source: write-content/subroutines/structure/paragraph-validation.md`, severity hard-fail | Validator rule points at a file R11 deletes; `validators:rule-consistency` (package.json:142) checks contract sources | keep the rule but repoint `contract_source` (or drop the rule) or rule-consistency fails |
| F50 | `humanizer-validator/scripts/lib/rule-runner.ts:35-45` case-insensitive substring match (`vital` hits "vitality", `highlight` hits "highlights") | Over-fires on honest words | keep package; this bug only matters where the validator still gates (cast, backlink) |
| F51 | `persuasion-doctrine/*` (3 docs) | Not loaded by write-content (grep shows no binding) | no action |

### 1c. Hooks, scripts, phases, audits

| Code | File:line | What it forces | Class |
|---|---|---|---|
| F52 | `.claude/hooks/validation/validate-paragraph-rhythm.ts:56-62` THRESHOLDS 45/3/21/wall-of-text; :186-272 BLOCKED on Write | PreToolUse blocks any page under deliverables/writing/pages exceeding limits | remove; registered at `hooks/index.ts:41,131`, profile `infrastructure/validation-profile.ts:37` BLOCK, :52 WARN, :57 OFF, :70 'quality' |
| F53 | `hooks/validation/validate-body-blocks.ts` every H2 has a body block (:109-120) | Structural | keep |
| F54 | `hooks/scripts/scan-section-shape-alignment.ts` | Section shape vs contract | keep (structural) |
| F55 | `.claude/workspaces/website/blueprints/local-business-website.md:53-58` phase `content-quality-check` (test-content-quality, route writing, repairs_with write-batch); :497-516 Phase Index row 9; :739-753 phase text "Humanizer, paragraph-structure, meta-description validation", "Block design until violations resolved". Same in national-brand and ecommerce blueprints. `workflow/patterns.md:82-84` mandates the phase and says checkpoint true (the blueprint says false, drift) | Deterministic style gate between writing and design | unclear (K2). Consumer removed the phase (consumer blueprint 484-501 has no row) |
| F56 | `test-content-quality/SKILL.md` (opus-5-5 low), `scripts/content-quality-core.ts:4-5` imports humanizer-validator; :294 "deterministic validation through humanizer-validator pass-1 rules plus paragraph-structure rules and proper-noun source matching"; scripts meta-jargon-core, proper-noun-core, meta-description-core, render-ready-core, content-depth-core | One skill mixes four structural checks with the humanizer | split (K2): keep proper-noun, meta-jargon, render-ready, meta-description; drop humanizer + paragraph-structure |
| F57 | `package.json:28` test:content-quality, :120 validators:verify-fixtures, :142 validators:rule-consistency, all in framework:verify:core (:149) | Fixtures assert humanizer behaviour | keep but fixtures must match whatever K2 picks |
| F58 | `_shared/scripts/gate-repairs.ts` mapping for content-quality-check (R12 line 339: removing it broke test-content-quality) | Phase-to-repair mapping | keep the mapping even if the phase goes |
| F59 | `hooks/tests/*` hardcoding phase indexes (R12 line 337: phase-actor, hook-state, classify-spec-bash-mutation, user-phase-gate) and catalog count 88 (line 338) | Any blueprint or subroutine removal breaks tests | fix tests to derive from YAML (prerequisite leaf) |
| F60 | `test-verify/subroutines/verify/content-writing-coverage.md:51-58` WRITE_TITLE_KEYWORD_MISSING: title must contain primary keyword | One SEO rule in the deterministic verifier | unclear (K7). R11 kept it |
| F61 | `test-audit-deliverable/libraries/rules/writing.md:9-12` SEO Principles table 12 rows Critical; 24-27 vector density; 29-32 geo first 100 words High; 34-37 entity anchoring; 39-42 citation nugget; 44-47 vectorized CTAs High; 49-57 paragraph structure; 59-62 Problem-Solution-Benefit 3 paragraphs; 74-77 internal linking map | The LLM audit would fail every v2 page | remove these rows; keep 19-22 frontmatter, 64-67 placeholder (locked wording by placeholder-binding-scope), 69-72 Handoff Notes, 81-144 partitioned/universal structure. Consumer writing.md already reduced to frontmatter, Audience and Voice, True Claims, placeholder, Handoff Notes, linking map + structure |
| F62 | `test-audit-deliverable/subroutines/checks/quality-criteria.md`, `category-rules.md` (differ in consumer, not read) | Audit criteria | review in the same leaf as F61 |
| F63 | `design-create-components/subroutines/prep/content-shape-extraction.md:60,94,100` | Reads paragraph shapes (bold-lead, heading-plus-prose, cta-block) | keep; shape detection, not a sentence rule |
| F64 | `cast-draft-changelog` humanizer gate; `test-audit-backlink-portfolio/validation/anti-ai-smell` | Other consumers of the humanizer package | out of scope; untouched |
| F65 | `_shared/constants/authoring-lexeme-denylist.json`, `markdown-leak-walker` | Authoring labels leaking into rendered strings | keep (render-ready) |

## 2. What must stay (S codes) and who consumes it

| Code | Element | Where defined | Consumer |
|---|---|---|---|
| S1 | Frontmatter page_type, slug, route, title (+ meta title/description) | `kit/contracts.md:266-278`; audit writing.md:19-22 | dev-build-astro extraction, test-verify meta-content-coverage (`test-verify/.../meta-content-coverage.md:60` rows {route,title,description,primary_keyword}), meta-description-core (160 chars) |
| S2 | `<!-- section: {id} -->` markers in wireframe order | `contracts.md:292-318`; templates.md:397-425 | section-contract hook, scan-section-shape-alignment, dev-extract-batch, design-create-components content-shape-extraction |
| S3 | Heading levels and shape kinds (H1 bare title, H2 per section, H3 per item, numbered steps, FAQ H3+answer, tables, trailing CTA link) | `contracts.md:320-342` (331-342 locked by composition-contract), templates.md:287-301 (289-296 locked) | section-shape contract, hero-role-fields leaf (writer hero hook becomes display line), body-blocks hook |
| S4 | Render-Ready Field Contract | `contracts.md:242-260` | render-ready-core, authoring-lexeme-denylist, H1 purity (hero-role-fields) |
| S5 | `<!-- METADATA -->` delimiter + `## Handoff Notes` (Completed, Decisions, Open) | `contracts.md:280-290` minus item #4 (SEO table) | extraction stops at delimiter; audit reads Open |
| S6 | manifest.yaml and `_batch-assignments.yaml` | `contracts.md:346-447`; `prep/init-manifest.md`, `finalize/sync-manifest.md`, `_shared/scripts/batch-lane.ts` | write-batch, content-writing-finalize, content-writing-verify, test-content-quality preflight (manifest_path required, content-quality-core.ts:56,136-154) |
| S7 | Unit spec YAML shape (inputs.business.*, inputs.seo.*, voice, internal_links, sections) | `contracts.md:60-224`; extract-unit-specs 280-600 | write-batch units, test-verify coverage, content-depth-core |
| S8 | Internal links point to real routes | quickref v2:39; contracts.md Page-Type links (keep "real", drop "at least 2") | test-verify render/nav-closure |
| S9 | Audience Language Contract + proper-noun source | contracts.md:570-578; principles-write (consumer) 8-9; `test-content-quality/subroutines/validation/proper-noun-source.md` | meta-jargon-core, proper-noun-core |
| S10 | Prose-only edits in built JSON | quickref v2:41 | dev-build-astro data files |
| S11 | Parallel Unit Contract / forbidden reads, tool-use budget | contracts.md:7-58, 226-238 | batch-lane cost model |
| S12 | gate-repairs content-quality-check mapping | gate-repairs.ts | test-content-quality (R12:339) and gate-run-receipts leaf readers |

## 3. Forks the operator must decide (K codes)

**K1. Where the v2 brief lives.** O1: quickref.md v2 as the whole brief (consumer approach, 78 lines) and SKILL.md body reduced to orchestration. O2: keep SKILL.md prose steps and rewrite them. O1 risk: unit subroutines still carry per-section "Apply:" text (F26/F28) and will re-import the old rules unless cut in the same pass. O2 risk: two places to drift. Pick O1, and cut the 16 unit files to section skeletons in the same leaf.

**K2. Fate of the content-quality-check phase and test-content-quality.** O1: delete the phase and the humanizer binding entirely (R11). O2: keep the phase but strip it to the four structural checks (render-ready, proper-noun, meta-jargon, meta-description) and drop humanizer + paragraph-structure from `content-quality-core.ts`. O3: keep the humanizer as advisory report only. O1 invites losing the proper-noun and meta-jargon gates, which are true-claim checks and cheap; and R12 showed index-based tests break. O2 keeps the receipt readers (gate-run-receipts leaf, done-criterion 4 names content-quality explicitly) working and keeps fixtures meaningful. O3 still spends Opus on a report nobody acts on. Pick O2. Rename nothing; the phase name stays so gate-run-receipts, gate-repairs.ts and tests are untouched.

**K3. How Copyhackers enters the writer.** O1: one paragraph in quickref v2 (consumer §3, lines 26-30). O2: bind `_shared/libraries/copywriting/joanna-wiebe-methodology.md` (199 lines) as a library. O3: bind `conversion-copy.md` (48 lines). O2 risks: lines 138-144 prescribe "smart no-nonsense best friend" tone with fragments and parentheticals, which is a tone and will fight an "elevated, editorial, restrained" client (consumer voice.md:9-10, 24-26, where the client rejected exactly that register). Lines 186-199 are a 10-item checklist that reads as a new ban list. O1 risks thinness but is what the test ran (R12 result acceptable). Pick O1 plus a short VOC input section (see §4), and state explicitly that the voice file outranks the Copyhackers tone notes. Do not bind the 199-line file to write-content.

**K4. Missing or thin voice file.** O1: neutral professional fallback (F27, F35:267). O2: halt prep with a named missing input. O3: warn and write from audience.md plus owner copy. O1 is a silent fallback and produced the flat copy in R1. O2 blocks sites with no voice.md. Pick O3 for warn, but O2 when both voice.md and audience.md are absent; the brief says voice comes from the folder, so no folder means no run.

**K5. Writer model and effort.** O1: Opus 5.5 medium for write-content and write-batch (R25 operator leaning, consumer runs it). O2: Opus for write-content prep, Sonnet high for batch workers. O3: leave Sonnet. #189 says model is not the main cause of loops. Batch workers write 8 units per agent (ec497c7ba sets units_per_agent_per_round 8), so O1 multiplies cost per page. Pick O2, with `skill-effort-pins.test.ts` updated (it exists at hooks/tests and will assert the pins).

**K6. Word count targets and depth floors.** O1: delete `target_word_count`, competitor metrics script and CONTENT_DEPTH_FLOORS. O2: keep the advisory floors as a thin-page warning only. The client's own voice says "one or two paragraphs per section, then stop" (voice.md:28), so an 780-word service floor contradicts the voice. Pick O1 for competitor-derived targets; keep content-depth as advisory with floors lowered or sourced from the later SEO section framework, not from competitors. If the operator wants zero numbers, O1 entirely.

**K7. Title must contain primary keyword (F60).** O1: keep (R11 kept it; it is one substring check in test-verify). O2: drop. The planned SEO section framework will likely own title and H1 rules. Pick O1 for now, mark it as the one SEO rule that survives, so the later framework knows where to attach.

**K8. principles-write.md.** O1: consumer's two-section version. O2: keep Clear Beats Clever. "Choose the simple word over the impressive one" is a register and the Archival client wants curatorial vocabulary (voice.md:17-18). Pick O1.

**K9. Journey-strategy pack claims (F45, F46).** O1: leave them alone (they load only in journey skills). O2: delete the "every skill" and "governs page copy everywhere" sentences. Pick O2, two-line edit, so a future context_loading change cannot re-import them by reading the claim.

## 4. Practitioner questions: what VOC needs, what the folder holds, what happens with none

**What the method needs as input.** Copyhackers' own research page lists the sources: surveys (on-site, thank-you page, email), interviews, usability tests, and message mining of reviews and comments on Amazon, TripAdvisor and similar, then line-by-line content analysis for repeated phrases (https://copyhackers.com/2022/06/copywriting-research/, read 2026-10-07). Wiebe's rule: "99% of the work is research", copy is assembled from customer language (https://wistia.com/learn/marketing/joanna-wiebe-conversion-copywriting, read 2026-10-07). For a business with no customers, the advice is to use the target customers' words from where they already talk: competitor reviews, forums, social comments, review mining (https://designacademy.io/customer-research-with-no-customers/, read 2026-10-07; Copyhackers "Where Stellar Messages Come From" ebook referenced there). The search found nothing stronger than these; no primary Copyhackers page specifically on zero-customer businesses surfaced in two searches.

**What the shared folder holds today (consumer).** `.spec/shared/business/`: brand/voice.md (65 lines; client-approved voice with Do/Do-not lists, lines 12-32, and a worked example path at :34), goals/audience.md (31 lines; two psychographic profiles, pain points "gamble", "fear of overdone", :17-21), business/usp.md (positioning paragraph :12-16), media/testimonials.md ("None available", :3), business/info.md:6 "no operating history, reviews, or patient database", `_source-intake-forms.md` (86 lines), services/*.md (8), team/*.md, locations/fort-lauderdale. So the folder holds the **owner's** words and an **inferred** audience, and zero customer words. The one true VOC source is the owner-written homepage copy named at voice.md:6 (`workspaces/website/user/content-inputs-2026-09-16-homepage-client-copy.md`), which is owner voice, not customer voice.

**What happens with no customer words (#187 R12).** The writer treats audience.md pain points as if they were quotes. That is Wiebe's "hypothesis" tier, and `conversion-copy.md` already says to label inferred phrasing as a hypothesis. Without that label the model writes confident mind-reading ("You probably are not here to…"), which is exactly the opener the client rejected (voice.md:25-26) and the chain in R9. Practical consequence for the brief: VOC has three tiers and the brief must name them: (1) verbatim customer words from testimonials/reviews/intake quotes, swipe untouched; (2) owner-written copy, strongest voice evidence; (3) audience.md inferences, usable for message selection (what to address) but not as quoted inner monologue. The later fact pool (#189) is the natural place to add a `customer_language` section mined from competitor reviews in the same market when tier 1 is empty. That is a prep-time research artifact, not a writer constraint, and it is cheap once per site.

## 5. Pitfalls over the lifetime (P codes)

- **P1. Ban generalization.** R9 (line 250) and R10 (line 290): every ban on a misuse became avoidance of the form. The v2 brief must stay positive ("write to the reader as you") and avoid Do-not lists outside the client's own voice file. The 199-line Wiebe file (K3) and the humanizer rule files are both ban lists in disguise.
- **P2. Re-import through unit subroutines.** 16 unit files and templates.md carry the blueprint text in bracket prompts. Stripping SKILL.md and quickref while leaving one "[Citation Nugget]" placeholder brings the whole blueprint back by association. grep for the principle names after the cut (list: SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, 45 words, 21+ words, vectorized) and require zero hits under write-content and write-batch.
- **P3. Index-based tests.** R12:337-338: phase-index and catalog-count hardcodes break on every blueprint edit. Fix the tests before removing anything, or K2 O2 (keep the phase) sidesteps it.
- **P4. Validator contract_source drift.** F49: paragraph-structure.yaml points at a deleted file; `validators:rule-consistency` is in framework:verify:core.
- **P5. Journey-strategy pack re-imports.** F45/F46 claim universality. Any later "load the shared quality layer" step re-binds 45/3/1.
- **P6. #189 cost loop.** The stripped brief removes per-page research; batch workers have no web (F40); result is generic panels (R21). Then LLM audits judge "same angle" by opinion and never converge (R24:447). The fix is a prep-time fact pool with explicit assignment and a script check, not a writer rule. If this door ships the brief without the pool, the first live run reproduces R21.
- **P7. Fact pool over-build.** R26: the pool run itself cost 30+ minutes and 11 sub-agents. The pool leaf needs a hard budget (one agent, N entries per area, stop) and a script verifier, not another LLM audit.
- **P8. Operator's later SEO section framework.** It will want to own: section list per page type, title/H1 keyword, meta description, maybe FAQ presence. Today those live in wireframes (section order), test-verify (F60), meta-description-core and the deleted page-section-intelligence. Leave a named attachment point: the unit spec `sections[]` and `inputs.seo.*` fields (S7), and do not delete `inputs.seo` even though nothing styles from it now. Do not let the later framework reintroduce sentence rules; keep it at section and heading level.
- **P9. Voice file format.** F21 expects a Core Theme/Tone/Vocabulary table; real voice files are prose. Any parser of voice.md is a constraint in disguise. Pass the file whole.
- **P10. Audit and writer criteria diverge.** #189 cause 4. The audit rules (F61) must be derived from the same brief, or every audit finds rules the writer never had.
- **P11. Client-specific rules leaking upstream.** R4: "don't create the entire new blueprint around the client's comments". The Archival voice (no "free consultation", no checkmark lists) is that client's voice.md, never framework text.
- **P12. Consumer drift.** The consumer vendored .claude differs from framework in 120+ files (diff output). The destination is the framework; the consumer gets a re-vendor, not a merge of its local edits (several, like R27 deploy fixes, are site-only).

## 6. Split into destinations and leaves

Destination A: **writing-brief** (framework write-content, write-batch, principles, audit).
- A1 `brief-v2`: quickref v2 + SKILL.md routes/body + delete 6 subroutines, 2 libraries, competitor script; cut 16 unit files and templates.md to skeletons; contracts.md remove F17 caps, F18-F21, F23 numbers; write-batch libraries; principles-write. Done when grep in P2 is empty and `contracts:verify`, `skills:scan`, `hooks:parity` pass. Depends on: nothing, but must not touch contracts.md:331-342, templates.md:289-296 (composition-contract), SKILL.md:203 targeted (apply-change-routes), legal-page.md and extract-unit-specs.md:593 (privacy-context-record).
- A2 `voice-passthrough`: extract-unit-specs Step 2.7 without caps, K4 behaviour, voice.md passed whole. Depends on A1 (same files, do it in A1 if the locked line 593 is far enough away; it is, 2.7 is lines 240-267).
- A3 `audit-rules-align`: test-audit-deliverable writing.md and quality-criteria to the v2 brief (F61, F62, P10). Depends on A1 for the brief text; respects placeholder-binding-scope wording for the completion judgment.
- A4 `paragraph-hook-retire`: delete validate-paragraph-rhythm.ts, registration, profile entries, its test. Independent. Keep body-blocks.
- A5 `journey-claims`: F45/F46 two sentence edits. Independent.

Destination B: **content-quality-gate** (K2).
- B1 `gate-structural-only`: content-quality-core drops humanizer + paragraph-structure, keeps proper-noun, meta-jargon, render-ready, meta-description, depth advisory (K6); fixtures and `test:content-quality` updated; blueprint phase text (:739-744) and patterns.md:82-84 reworded; F49 contract_source repointed or rule removed. Depends on A1 only for the blueprint prose. Must keep the phase name and gate-repairs mapping for gate-run-receipts.
- B2 (only if K2 picks O1) `phase-removal`: tests to YAML-derived indexes first (P3), then phase removal in 3 blueprints + patterns.

Destination C: **fact-pool** (#189).
- C1 `prep-fact-pool`: one research pass in prep, per area N sourced facts with quotes, explicit per-page assignment into unit specs, hard budget; batch workers draw only from assignment. Depends on A1 (spec shape S7 extension) and sits beside privacy-context-record in extract-unit-specs.md.
- C2 `fact-pool-verify`: script check (facts trace to source quote, no cross-page repeat) in test-verify content-writing-coverage; audit no longer judges repeats. Depends on C1.
- C3 `customer-language-pool`: optional VOC tier-1 substitute (competitor review mining) added to the same pool when testimonials.md is empty. Depends on C1.

Real dependencies: A1 before A2, A3, B1, C1. A4, A5 independent. C2 after C1. Locks: composition-contract and apply-change-routes own lines inside A1's files, so A1 lands as line-scoped edits, not file rewrites of contracts.md and SKILL.md routes. gate-run-receipts constrains B to keep the content-quality run directory shape.

Off route: #188 (satellite drip).
