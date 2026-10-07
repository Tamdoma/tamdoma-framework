# Intake: client-voice-writing

## Scope
Destination framework. Remove writing constraints written for older models from the writing lanes. Client voice from the shared business folder, Joanna Wiebe voice-of-customer method, no sentence mechanics. Grouping proposed in CHART.md.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#187
- GitHub: Tamdoma/tamdoma-framework#189
- Operator: /chart-issues note 2026-10-07 and mid-turn addition

## Source: Tamdoma/tamdoma-framework#187
# write-content service copy repeats one subject across sibling blocks and writes mind-reading, confessional, explain-the-science sentences; client rejected it as unusable

Source: Tamdoma/tamdoma-framework#187
URL: https://github.com/Tamdoma/tamdoma-framework/issues/187

Unverified intake.

## Observation

A client rejected the service-page copy that `write-content` produced on a client project, Archival Aesthetics, a luxury med spa. The client said: "Almost everything that has been written is unusable. Some of it does not even make sense. The writing should assume the reader is intelligent and looking for an air of sophistication."

The rejected copy shows two families of defects.

**Family 1: repetitive sibling blocks.** Blocks under one H2 repeat one subject and one sentence frame. On the Botox page, all 12 "Areas of Focus" blocks open "Botox relaxes the muscle...". Other service pages open every block with "[Service] improves your..." or "Your practitioner...". The 13 location panels, the FAQ answers and the process steps repeat the same frames. Counts at baseline across the eight service JSON files:
- "your practitioner": 296
- "you drive": 48
- "relax … muscle": 19
- "stimulate … collagen": 19

**Family 2: proposal-style sentences.** The client quoted these lines from the earlier draft:
- "If what worries you is walking out looking worked-on, tell us that first. It shapes the plan more than any treatment does."
- "You are not asking to look like someone else. You probably are not here to become someone different. That is a narrower target than simply looking better."
- "We would rather talk you out of a treatment than watch it change something you like. If less will get you where you want to go, we will say so, and we will tell you why."
- "We use Botox to relax the muscle that folds the skin."
- "Which of the three suits you depends on your skin type and, on this coast, on the season."
- "A course of laser hair removal targets pigment in the follicle. Your skin tone and your hair color both change the settings your provider selects."
- "Starting early usually means needing less later."
- "Coming back to the same providers means being remembered."
- "Bring whatever you are thinking about, including the part you would rather not say out loud."

The common patterns are reading the reader's mind, putting fears in the reader's head, confessional reassurance, explaining the science, decorative local color, one-line morals, and a register that talks down to the reader.

## Location

- Skill: `write-content`, the service-page unit and the other unit subroutines.
- Libraries: `.claude/skills/write-content/libraries/seo-conversion-blueprint.md` (v6.0), `kit/quickref.md`, `kit/templates.md`, `kit/contracts.md`, `humanizer-seo-reconciliation.md`, `_shared/libraries/humanizer-contract`, `_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts`, `_principles/principles-write.md`.
- Audit: `test-audit-deliverable/libraries/rules/writing.md`.

## Reproduction

Run `write-content` on a service page for a luxury brand whose voice file bans mechanism explanations and asks for a curatorial register. The output follows the blueprint patterns instead of the voice file. It happened on all eight service pages of this project. Frequency: every page.

## Expected behavior

- The client brand voice sets register, point of view and sentence shape, and outranks SEO patterns.
- Sibling blocks read as one section, with the heading carrying the subject.
- Copy assumes an intelligent reader. It does not invent scenes, read the reader's mind, explain mechanisms the voice file bans, or add local color.

## Urgency

High. The client called the copy unusable, and every `write-*` skill loads the same rules, so other clients get the same output. Workaround: the project rules were rewritten in the local vendored `.claude` copy (see the local fix under Suspected cause). The page rewrites on this project are still pending.

## Suspected cause

Agent view, confirmed by reading the rules and matching them to the output. The blueprint was written for earlier, weaker models (Opus 4.5-4.7) as sentence formulas. Current models follow those formulas literally, and the formulas outrank the client voice.

Family 1 causes:
- **C1. Entity Anchoring.** The rule to re-anchor the entity every 3 sentences forced the service name into every block (blueprint §5, checklist row 7).
- **C2. Token Proximity.** The 5-7 word brand-to-benefit distance welded "Botox" to every claim (blueprint §2.2, `cta-vectorization.md`).
- **C3. Strict SPO.** A strict subject-predicate-object frame gave every sentence the same shape (blueprint §3).
- **C4. Humanizer "reuse the stable term".** This rule plus the ban on elegant variation pushed one subject across all siblings (`humanizer-contract/rules/formulaic-sentences.md`).
- **C5. No sibling-variety check.** Every check runs per paragraph, so nothing compares sibling blocks.
- **C6. Repair loop without voice.** Script-enforced paragraph caps (45 words, 3 sentences) are followed by a repair loop that has no voice context.
- **C7. Substring matching.** Patterns matched inside other words. "there is a" matched "here is a", and "vital" matched "vitality" (`rule-runner.ts`).
- **C8. Wrong source for the humanizer contract.** It was written for backlink reports and is applied to luxury service copy.
- **C9. Voice ranked below SEO.** Brand voice sat below SEO density in the composition order (`humanizer-seo-reconciliation.md`, `principles-write.md`).
- **C10. No re-read.** `write-batch` does not re-read the finished page.

Family 2 causes:
- **C11. Simulated Specificity Level 2.** Marked "Required", it modeled invented second-person scenes ("You might sit down at 9:00 AM...").
- **C12. Trojan Horse.** It paired an emotional hook with a mechanism. Its own Botox example, "Stop letting stress lines define your face. Dr. Macha uses Botox to relax overactive muscles", has the shape the client rejected.
- **C13. Vectorized VOC and Jargon Safety Rail.** These taught explain-the-science copy. The example "The laser targets the melanin in the follicle..." is near-verbatim in the rejected copy.
- **C14. Fragments.** §7.1 "every 2-3 emotional fragments" plus break-after-hook signals produced aphorisms.
- **C15. Conversion patterns.** §10 "Finally / Even if / Without", the service-page "Even if… objection handling" and the hero "Emotional hook with location context" produced confessional reassurance.
- **C16. Forced local color.** "Geo in first 100 words", the "[local context]" template placeholders, FAQ "[Question with location context]" and the entity-extraction geographic vectors produced "on this coast, on the season".
- **C17. Writing principles.** `principles-write.md` said "Choose the simple word over the impressive one… Cleverness is a tax on comprehension". It set no register for a sophisticated reader and is loaded by every `write-*` skill.
- **C18. USP turned into a fear.** Nothing stopped the writer from restating the brand USP "never overdone or worked-on" as a reader fear.

Local fix in the vendored copy. The operator authorized it as a test on this one site. It is not committed to the framework. 38 files changed, +742/−1272.

1. **`seo-conversion-blueprint.md` rewritten as v7.0.**
   - It has 8 principles instead of 12, and each one cites a published source: Google Search Central (helpful content, spam policies, SEO Starter Guide, AI features), the Quality Rater Guidelines (E-E-A-T, YMYL), NN/g (Morkes & Nielsen 1997, F-pattern, inverted pyramid), WCAG 2.2 (1.1.1, 1.3.1, 2.4.4), Hansen & Wänke 2010, Oppenheimer 2006 and the FTC Endorsement Guides 2023.
   - An Authority Order puts the brand voice first, then verified facts, then the principles.
   - The principles:
     1. Brand Voice and Reader Register
     2. Useful, Specific, True
     3. Search Intent and Natural Language
     4. Clear Subjects, Varied Sentences, with a weak/strong Botox sibling example
     5. Answer First, Concise, Scannable
     6. Definition Paragraph
     7. Clear Next Step
     8. Structure and Readability. Paragraph limits match the validator, and §8.3 says cut before split, split at the topic shift, and vary openers.
   - Removed because no source backs them, or because they produced the defects: Simulated Specificity, Vector Space/Token Proximity/Bursty, SPO, Trojan Horse, Entity Anchoring, Russian Doll, emotional fragments, Double Duty, and the Finally/Even if/Without patterns.
2. **Every dependent file moved to the new names and numbers.**
   - `kit/quickref.md`, `kit/templates.md`, `kit/contracts.md`.
   - `SKILL.md`: the purpose line, the 4a list and the quality criteria.
   - All 16 `subroutines/units/*.md`: 8-row evidence tables that allow "not applied: reason", plain hero statements, FAQ answers that start with the answer, and no location-context placeholders.
   - `seo/blueprint-application.md`, `structure/paragraph-validation.md`, `conversion/cta-vectorization.md` (proximity step removed), `research/entity-extraction.md` (place names only as usable facts).
   - `humanizer-seo-reconciliation.md`: bound to @7.0, carve-outs renamed, a new "Elegant variation vs clear subjects" carve-out, and voice outranks SEO patterns.
   - `_shared/libraries/seo-conversion-manual.md`, `r1-r7-execution-method.md`, `usability-readability.md`, `journey-strategy-methodology.md`.
   - `test-audit-deliverable/libraries/rules/writing.md`: audit rules for reader register, literal sense, active voice and sibling sections (final state after the revisions below).
   - The dev-build-astro writer fixtures.
3. **Humanizer contract.** `formulaic-sentences.md` and `SKILL.md` #11 now say the fix is never to open every sentence or sibling with the stable term.
4. **`principles-write.md`.** "Clear Beats Clever" now says to match the brand-voice register, assume an intelligent reader, prefer the precise word, and never talk down.
5. **`rule-runner.ts`.** The substring test is replaced with word-aware regex matching: a word boundary, plus an optional plural or past-tense suffix.
6. **Verification.**
   - Passed: `hooks:typecheck`, `validators:verify-fixtures` (0 FAIL), `validators:rule-consistency`, `test:content-quality` (0 FAIL), `hooks:verify-libraries` and `contracts:verify`.
   - `hooks:verify`: exit 0.

Still open: C5 (no script check for sibling variety), C6, C8 and C10. The skill-description rules in `_template/SKILL.md`, `schemas/*.yaml`, `meta-create-skill` and `docs/creating-components.md` still use SPO, Token Proximity, Russian Doll and Entity Anchoring for skill descriptions. They were left alone because they do not govern page copy.

Files read: the files named above (local vendored copy, not the destination source; provenance commit `fc9552bd`, framework release 3285e9a1), `.spec/shared/business/brand/voice.md`, `.spec/shared/business/business/usp.md`, and `website/src/data/service/*.json`.

Not inspected: the upstream source of these files. Whether the upstream copies already differ from release 3285e9a1. What would disprove this: write-content output that shows the same defects with the v7 rules loaded.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: `--author @me` created since 2026-10-04 (limit 20), "seo-conversion-blueprint" (limit 10; #115 matches only on the word "blueprint" in an unrelated testing report), and "write-content repetitive copy" (limit 10).


## Revision log (after filing)

Every change made after this issue was filed, what triggered it, and why.

### R1. First Botox pilot: the new rules produced flat, passive copy

- **What ran:** `write-content` (Sonnet 5.5, effort high) rewrote `botox.md` and `botox.json` under the v7 blueprint and a 14-check Rewrite Brief (B1-B14). Most of the checks were bans: no repeated opener, service name at most once per sibling group, no mechanism, no mind-reading, no local color, and so on.
- **What happened:** `test-audit-deliverable` returned needs-revision (7 High, 3 Medium, 3 Low). All the banned phrasings counted zero. But to obey "no repeated opener" and "name the service at most once", the writer dropped the subject and went passive. Before: "Botox relaxes the muscles between your brows to soften the vertical lines that form there." After: "Vertical lines that form between the brows are softened." and "Platysma bands that stand out in the neck are softened in their vertical lines." Several sentences lost literal sense ("Rio Vista reaches A1A").
- **Why it matters:** this is the same failure as the original defect, in the opposite direction. Rigid rules make the model optimize for compliance instead of writing well. Stacking bans on top of a formulaic blueprint swaps one formula for another.
- **Framework bug seen:** the writer completed but wrote no execution log at the handoff's `outputs.log_path`, even though the batch-complete hook announced that path.

### R2. Loosened the sibling and mechanism rules (operator request: "loosen up even more")

- **Blueprint §4 and every copy of it:** `kit/quickref.md`, `kit/contracts.md`, `kit/templates.md`, `SKILL.md`, `units/service-page.md`, `buying-guide.md`, `product-page.md`, `solution-page.md`, `seo/blueprint-application.md`, `structure/paragraph-validation.md`, `humanizer-seo-reconciliation.md`, `test-audit-deliverable/libraries/rules/writing.md`, `seo-conversion-manual.md` and `r1-r7-execution-method.md`.
  - **Removed:** "no two siblings open with the same word or sentence frame" and "name the service at most once per sibling group".
  - **Now:** sibling blocks read as one section written by one good writer. Use active voice, with "we" as the practice. Repeating the service name is fine where it is the natural subject. Only one mechanical frame repeated block after block is wrong, and so is going passive to dodge a subject.
  - The Strong example now uses active sentences ("We soften the horizontal lines across the forehead and leave the brows free to lift.").
  - **Why:** the strict variety rule caused R1's passive copy.
- **Blueprint §2:** narrowed the mechanism rule to "say plainly what a treatment does, no physiology lectures". It was removed entirely in R4.
- **Project Rewrite Brief:** the 14 ban-style checks are replaced by 5 goals:
  - W1: sound like the owner-written homepage.
  - W2: active voice.
  - W3: true and clear.
  - W4: respect the reader's intelligence.
  - W5: fit the design.

  The audits now judge against the same goals. **Why:** a ban list invites literal compliance, while goals invite judgment.

### R3. Write from scratch, fitted to the design (operator request)

- Instead of editing old sentences, the second pilot writes the page from scratch.
- **Design fit:** a read-only pass mapped how each service section actually renders: fields, layout, measure and word budget per slot. Findings worth fixing upstream:
  - The service page template (`pages/services/<slug>.astro`) imports the text-only components (SectionNarrativeSplitText, SectionFocusAreas), not the `-Image` variants the JSON `component` field names. Every `images`/`image`/`flip` field in those sections is dead data.
  - `hero.body` and the hero block's eyebrow line never render, so the writer spends words on invisible text.
  - The extractor writes the same text twice in hero, process-steps, related-treatments, faq and cta-consultation (rendered field plus `blocks[0].content`). Only one copy renders, so an edit to the other silently does nothing.
  - No slot clamps text. Overlong copy stretches the layout instead of being caught.
  - **Why it matters for this issue:** `write-content` has no view of the rendered design. It writes to wireframe section names, not to the slots and budgets the components impose. That is another reason copy can be "correct" and still not fit the page.

### R4. Removed client-derived strictness from the framework (operator: "don't create the entire new blueprint around the client's comments… don't do artificial strictness again")

- **Removed from the blueprint, its mirrors and the audit rules:**
  - the physiology/mechanism ban (§2)
  - the mind-reading and invented-scene bans, with their quoted client lines (§1)
  - the "decorative local color" ban, its "on this coast" example and the climate/coast/season exclusion in `research/entity-extraction.md` (§3)
  - the "confessional invitations" ban and its quote (§7)
  - the audit rules "Explain-the-Science" and "Local References"
- **What stays general:**
  - §1: write for an intelligent reader without talking down, and speak to the reader's goals rather than presuming how they feel.
  - §2: no invented facts, and every sentence makes literal sense.
  - §3: use local references where relevant to the reader.
  - §7: no pressure or false urgency.
- **Client-specific limits now come only from the client's brand voice file.** In this project `voice.md` bans mechanism-heavy explanations, and the project brief (W3) defers to it.
- **Why:** framework rules should hold for every client. Encoding one client's complaints as universal bans recreates the original problem, a framework that hard-codes sentence-level formulas.

### Verification after R2 and R4

`validators:verify-fixtures`, `validators:rule-consistency`, `test:content-quality` and `hooks:verify-libraries` all exit 0. The second Botox pilot result is in R5.

### R5. Second Botox pilot: written from scratch to the W1-W5 brief and the Design Fit budgets

- **Setup:** the same model (`claude-sonnet-5-5`, effort high). The brief was W1-W5 plus per-slot word budgets from the rendered components. It was dispatched before R4, so its brief still carried the older W3/W4 wording ("no physiology lectures", "no local color"). The client's `voice.md` already bans mechanism-heavy copy, so the effect should be close to the same.
- **Result reported by the writer:**
  - Every slot is inside its Design Fit budget. Panels are 25-33 words against a 35-word cap, and the definition paragraph is 43 words.
  - Active voice throughout. "We" acts in about a quarter of sentences. The treatment, road, office or face act in the rest.
  - The 12 area cards open 12 different ways, and no two adjacent panels share a frame.
  - Only prose string values changed in `botox.json` (checked by script). `home.json` is untouched. The execution log was written this time, which fixes the R1 missing-log bug for this run.
  - The `botox.md`-only closing line "You can book a Botox consultation in Fort Lauderdale or visit our Galt Ocean Mile office" was removed. It repeated the CTA and never existed in the JSON.
- **Before (pilot 1) and after (pilot 2):**
  1. Frown Lines card. Before: "Vertical lines that form between the brows are softened." After: "Precise placement quiets the vertical lines that form between the brows."
  2. Provider trust. Before: "At Archival Aesthetics, each dose is chosen to suit the muscle being treated. The dose and the areas recommended are explained at the consultation." After: "We choose each dose to suit the area being treated, and explain both the dose and our recommended areas at the consultation."
  3. Rio Vista panel. Before: "Rio Vista reaches A1A by Las Olas Boulevard heading east, and the office lies north from there." After: "Las Olas Boulevard links Rio Vista to A1A, and the office lies north from there."
  4. Biostimulators row. Before: "Works with the skin's own collagen to firm gradually." After: "Biostimulators firm the skin gradually and combine with Botox in a single plan."
  5. FAQ 1. Before: "Only the muscles behind those lines are treated, which keeps expression natural." After: "Yes. We treat only the lines you choose to soften, and the rest of the face keeps moving naturally."
- **Still open:** nine Botox areas need client confirmation, the 3-4 month and 2 week ranges need clinical sign-off, and the panel directions need a local check.
- **Audit (`test-audit-deliverable`, W1-W5 + Design Fit + `voice.md`):** needs-revision, 0 Critical, 7 High, 8 Medium, 5 Low.
  - Every mechanical check passes: only prose changed, duplicated fields match, JSON and `.md` match, all 968867d3 SEO phrases and facts are present, every slot is in budget, and no client-rejected pattern returned.
  - **The High findings are all literal-sense failures,** a new failure class. Examples: "…at the sides of the nose, which appear when it scrunches", "The upper lip rises more gently in a smile", "We can plan a lighter Botox dose" (lighter than what), "chin dimpling shows a smoother, more even texture", and driving routes that are geographically wrong ("Federal Highway leads north … then east to A1A").
  - Medium: section leads repeat "upper face, lower face and neck" 4 times. "Calls for" appears 3 times. The copy names body parts with "the" 24 times and "your" only 5 times, so it reads like an anatomy chart. The Practitioners section restates the steps. "We recommend how often to return" names advice without giving it.
- **Takeaway for the framework:** removing the ban-style rules fixed the passive, flat register. The remaining weakness is sentence-level precision, which a forbidden-phrase list cannot catch. That needs a literal-sense read by an independent reviewer, which the audit rule pack now does. Panel driving directions written without a map source invent routes. Location panels should use only sourced routes, or say less.
- **Next:** operator review of the rendered page, then a targeted fix pass on F1-F15.

### R6. Framework gap: the upstream audit cannot catch these failures

- The F1-F7 literal-sense findings in R5 came from `test-audit-deliverable` (Opus 5.5, effort medium) using this site's modified rule pack, which has a **Literal Sense** rule ("Every sentence makes literal sense on its own, and every fact traces to an input") and a handoff telling it to read the whole page as a reader would.
- The upstream `Tamdoma/tamdoma-framework` `.claude/skills/test-audit-deliverable/libraries/rules/writing.md` (checked on `main` via the GitHub API) has no literal-sense, reader-register, tone or whole-page read check. Its rules are format checks: SEO Principles Applied table, vector density, geographical vectors, entity anchoring, citation nugget, vectorized CTAs, paragraph structure, placeholders, execution log and manifest.
- **Effect:** the upstream audit would likely pass this page, or flag only format issues. It would miss nonsense sentences ("which appear when it scrunches"), invented driving routes and an off-voice register. The client found these by reading.
- **Cost observed:** one audit of one page used about 133k tokens and 18 tool calls. Each run loads the skill's subroutine chain, the plan, the rule pack and both copies of the page (`.md` and JSON), and does mechanical checks (JSON diff, word counts, phrase counts) by hand that a script could do.

### R7. The "we" rule overreached the brand voice; Botox fix pass dispatched

- **Finding (operator question: "is it true that the copy should be using 'We' all the time?"):** No. `voice.md` says sentences describe the practice "in the third person or 'we', with 'your' used for the client's features, skin, and goals." The owner-written homepage mixes subjects: "Archival Aesthetics brings together…", "Every treatment begins with…", "Our practitioners approach…", "We curate…", "We consider…", and uses "your" constantly.
- **Cause:** blueprint v7 §4 said "where the practice acts, 'we' is the subject", `kit/quickref.md` said "Active voice, with 'we' as the practice", and the plan brief W2 repeated it. Pilot 2 used "we" 24 times, "your" for features only 5 times, and named body parts as "the forehead, the brows" 24 times, which reads like an anatomy chart.
- **Provider mentions:** the homepage presents the team as "practitioners who share a belief in thoughtful, highly individualized care… medical expertise with an aesthetic sensibility grounded in precision, restraint". Pilot 2's Practitioners section restated the process steps and said nothing about the practitioners (audit F9). `voice.md` forbids "physician-led".
- **Rule changes (site-only test):**
  - Blueprint §4: "Write in the active voice. Where the practice acts, name it as the brand voice does: 'we', the business name or its practitioners."
  - `kit/quickref.md`: "Active voice. The practice can act as 'we', by name or through its practitioners, as the brand voice sets."
  - Plan W2: vary the subject like `home.json`. "We" is one option, not the default. Use "your" often.
  - Plan Design Fit, Areas We Serve panels: one treatment sentence of 10-20 words. **No driving directions** unless the operator supplies verified routes, because pilot 2 invented wrong ones.
- **Botox fix pass (operator approved):** `write-content` targeted run `fix-botox-pilot-2` fixes F1-F20, removes every route sentence, varies the subject, uses "your", rewrites the Practitioners section about the practitioners, and removes the repeated "begins" in the CTA. Result to follow.

### R8. Proposed framework changes: make the quality audit cheaper and able to judge tone (operator agreed; needs to be addressed)

**Problem.** The upstream `test-audit-deliverable` cannot judge writing quality (R6). Adding judgment through the current skill is expensive: one page cost about 133k tokens and 18 tool calls on Opus 5.5. Each run loads the skill's subroutine chain, the plan, the rule pack and both copies of the page (`.md` and the built JSON hold the same text plus structure), and does mechanical checks by hand. A per-page audit also cannot see repetition across pages.

**Proposed changes:**

1. **Script the mechanical checks (no model).** Add a deterministic checker that compares non-prose JSON values against a git ref, checks that duplicated render fields match, counts words per slot against the design budgets, confirms required SEO phrases are present and counts banned phrases. It outputs a pass/fail table. The model never spends tokens on counting or diffing.
2. **Extract the visible copy into one plain-text file per page.** A script walks the built page data in render order, drops duplicate fields, image data and structure, and writes `section path :: sentence` lines. The reviewer reads this instead of both `.md` and JSON. It is a fraction of the size, and the paths let findings point back to the JSON.
3. **Give the expensive model a minimal judgment-only input.** Only the brand voice file, an owner-approved tone sample (here `home.json`), and a short rubric:
   - every sentence makes literal sense
   - every fact traces to an input
   - sounds like the tone sample
   - no talking down
   - no mechanical repetition
   - no vague claims that name advice without giving it
   - no off-voice terms

   No plan, no subroutine chain, no format rule pack. Format rules stay with the script.
4. **Batch all pages in one review call.** The voice file and rubric load once, and prompt caching makes them cheap to reuse. The reviewer sees every page together, so it can catch repetition and template reuse across pages, which per-page audits miss.
5. **Keep a single output contract.** The reviewer returns findings as `code, severity, path, quoted sentence, why`, so the writer's targeted fix route can consume it directly.

**Expected effect:** about 15-25k tokens per page instead of about 133k. This is an estimate, not yet measured. It also adds the tone and literal-sense judgment the upstream audit lacks. This will be tested on this site and the measured cost recorded here.

### R9. The copy stopped addressing the reader as "you" (operator: "why not talk to the audience directly?")

- **Observed:** the original Botox page used "you/your" about 185 times, counting the duplicated JSON fields. Pilot 2 used about 38, mostly "your" on body parts. The owner-written homepage talks to the reader directly: "curated for you", "results that evolve naturally with you", "Whether you are beginning with a single treatment…", "Your consultation provides the foundation…".
- **Cause, a chain of over-corrections:**
  1. The client rejected *specific* uses of "you": mind-reading ("If what worries you is…"), confessional lines ("the part you would rather not say out loud"), "your practitioner" (296 on site) and narrated directions ("you drive", 48).
  2. The plan's first brief turned those into bans (B4 "third person or 'we'", B10 mind-reading, D6 counts on "your practitioner" and "you drive"). Blueprint §1 added "speak to the reader's goals… rather than presuming how they feel".
  3. `voice.md` itself says "'your' used for the client's features, skin, and goals". That is narrower than the owner's actual homepage, and W2 copied it. The pilot 1 audit then flagged the owner's own pattern "Your Botox plan begins with a consultation" as a violation (F12), and pilot 2 changed it to "Every Botox plan…".
  4. The safest way for the writer to satisfy all of these was to stop addressing the reader at all.
- **Lesson for the framework:** a ban on a *misuse* of a form (mind-reading with "you") gets generalized by the model into avoiding the form itself. Rules should name the misuse and also state the allowed use, ideally with a quoted example from the owner's copy. When a voice file summary and the owner's own copy disagree, the owner's copy is the stronger evidence.
- **Fix:**
  - Plan W2 now says to address the reader as "you" where it reads naturally, as the homepage does, and to use "your" for features, skin, goals, plan and consultation. Mind-reading, confessional openers, "your practitioner" and narrated directions stay out.
  - The same instruction was sent to the running `fix-botox-pilot-2` writer.

### R10. Overcorrection review: 26 rules that banned a whole form instead of one misuse (needs to be addressed upstream)

The operator asked for a review of every remaining overcorrection. A second agent (codex) reviewed the working tree against `9f5d953a`. Each finding below is a rule that bans or limits a form broadly when the client rejected only one misuse of it, turns one client's feedback into a framework rule, sets a number with no evidence, or contradicts the owner-written homepage. Ranked most harmful first.

| Code | Rule | Overreach | Proposed change |
|---|---|---|---|
| X1 | `voice.md` summary ranked above the owner's own copy ("'your' used for the client's features, skin, and goals") | A summary of a few examples became the allowed grammar. The homepage says "curated for you", "evolve naturally with you". | The owner's approved copy is the primary voice evidence. Use the voice file only where it agrees. |
| X2 | "No reassurance lines", "Remove restatement, filler and reassurance first", "never says what the reader worries about" | Bans all warmth. `voice.md` itself says "Reassure on safety and subtlety". | Ban invented worries and confessions only. Allow evidence-backed reassurance and direct answers to stated concerns. |
| X3 | Design Fit budgets ("Lead 8-15 words", "2 paragraphs, 35-60 words", "Description 2 sentences") | Minimums force padding, exact counts force repeated frames. No slot truncates. | Layout guidance only. Shorter copy is fine. Change length when the render crowds. |
| X4 | Paragraph caps (max 3 sentences, ~45 words, one long sentence) | No evidence. The homepage CTA body is 37 words, over the plan's own cap. | Remove. |
| X5 | Location panels must carry a treatment sentence | Forces unrelated filler into every panel. | Panels carry only verified local facts. |
| X6 | D6 zero counts for "relax … muscle" and "stimulate … collagen" | Brings back the loosened mechanism ban. Biostimulators and microneedling are described by what they do. | Remove. |
| X7 | "Name the service at most once", forced opener variety | Produced passive, subject-dodging copy. | Remove. |
| X8 | Active voice made mandatory | A clarity preference became a rule. | Prefer clear actors. No mandate. |
| X9 | Broad preservation checks | Protect rejected wording and unsupported claims. | Freeze structure only. |
| X10 | Ban on repeating the CTA | Also bans useful descriptions of the consultation. | Ban repeated pressure only. |
| X11 | Factual-only headings | Contradicts the brand's named editorial sections. | Remove. |
| X12 | "Every sentence must make literal sense on its own" | Rejects "Yes." in an FAQ answer and the owner's own imagery ("provides the foundation"). | Judge sense in its section context. |
| X13 | "Assume an intelligent reader" used to suppress all explanation | No evidence of what the reader already knows. | Remove. |
| X14 | One 40-60 word definition paragraph after the first H2 | Unsupported format, count and placement. | Remove. |
| X15 | Promotional adjectives and abstract nouns banned as categories | The luxury voice uses them. | Remove. |
| X16 | "No hedges" | Suppresses necessary medical qualification. | Remove. |
| X17 | CTA bans that force service and place keywords | Produces keyword-stuffed buttons. | Remove. |
| X18 | Local-color limits in the shared manual and extraction examples | Client-specific rule made universal. | Remove. |
| X19 | Fragment and one-line-moral bans | Limit the form, not the empty content. | Remove. |
| X20 | Paragraph rules that split related claims and lists | Breaks natural grouping. | Remove. |
| X21 | All invented scenarios banned | Also bans clearly conditional examples. | Ban fabricated evidence only. |
| X22 | First-100-words anchoring counts in unit checklists | Old SEO folklore. | Remove. |
| X23 | Whole-page word and link quotas | No evidence. | Remove. |
| X24 | "One action" per page | Can erase useful secondary links. | Remove. |
| X25 | Humanizer gates calibrated on other reports outrank this client's approved copy | Wrong evidence order. | Remove from website writing. |
| X26 | Voice extraction budgets | Can discard the strongest evidence. | Remove. |

Checked and judged fine: no invented business facts, no mind-reading an individual visitor, no false urgency or guaranteed results, and the functional checks (JSON parses, build passes, duplicated render fields match, the homepage stays untouched).

**Pattern behind all 26:** a ban on a misuse gets generalized by the writer model into avoiding the whole form. Every rule added to fix one complaint created the next complaint.

### R11. Decision: remove every writing rule except audience, voice and structure (operator: "remove all the rules from writing, except for the bare necessities, who the audience is, and what the voice should be")

The operator also asked that the writer not draw conclusions outside the client's shared folder (subject knowledge from training is fine), and that the copy follow Joanna Wiebe's Copyhackers voice-of-customer method. Site-local test only. Nothing goes upstream yet.

**The whole writing brief is now `write-content/kit/quickref.md` v2.0.0:**

1. Audience: `/.spec/shared/business/goals/audience.md`. Voice: `/.spec/shared/business/brand/voice.md`. The owner's own copy is the strongest evidence of the voice.
2. Facts about the business come from `/.spec/shared/business/` and the page inputs. Accurate subject knowledge is allowed. No conclusions about the business, its customers or its results that the folder does not support. Missing facts go under Open.
3. Voice-of-customer copy, as Joanna Wiebe and Copyhackers teach it: build the message from the customer's own words, motivations, outcomes and objections in the shared folder, and persuade with what is true and specific. The brand voice sets the register and wins where the two pull apart.

**Kept as bare necessities** (downstream parsers need them, from the codex enforcement map): frontmatter `page_type`, `slug`, `route`, `title`; `<!-- section: {id} -->` markers in spec order; heading levels and structured shapes (numbered steps, H3 question + answer FAQ, tables or link lists, trailing CTA link); render-ready strings; real links; the `<!-- METADATA -->` delimiter with Handoff Notes; the manifest; prose-only edits to built JSON.

**Removed:**
- The `content-quality-check` blueprint phase (humanizer validation) from all three website blueprints, the orchestrator patterns, `gate-repairs.ts` and the phase tests.
- The paragraph-rhythm pre-write hook and its test.
- Deleted from write-content: `libraries/seo-conversion-blueprint.md`, `libraries/humanizer-seo-reconciliation.md`, `subroutines/seo/blueprint-application.md`, `subroutines/structure/paragraph-validation.md`, `subroutines/conversion/cta-vectorization.md`, `subroutines/research/competitor-analysis.md`, `subroutines/research/entity-extraction.md`, `subroutines/research/page-section-intelligence.md`.
- `SKILL.md`: required libraries, Step 0.7, the 8 principles and 11 humanizer rules, the SEO evidence table, the validation contract and the style quality criteria. The default route is now prep only.
- `write-batch`: the humanizer libraries.
- The 16 unit subroutines and `kit/templates.md` / `kit/contracts.md`: paragraph passes, evidence tables, blueprint annotations and per-section style rules. Section structure stays.
- `_principles/principles-write.md`: now only audience and voice plus proper nouns from business data.
- `test-audit-deliverable/libraries/rules/writing.md`: the write-content style checks are replaced with Audience and Voice, and Facts From the Shared Folder.
- Plan v2: W1-W5 replaced with the three-rule brief, D6 phrase counts removed, Design Fit budgets made layout guidance.

**Kept on purpose:**
- The shared `humanizer-contract` and `humanizer-validator` packages stay on disk because `cast-draft-changelog` and `test-audit-backlink-portfolio` use them. They are only unwired from website writing.
- The `test-verify` title-keyword check stays. It guards the SEO title from `seo-planning`, not how the copy reads.

**Open conflict to watch:** voice-of-customer copy names the customer's objections in their words. The client rejected mind-reading and confessional lines. The brief resolves it by letting the voice file set the register. The Botox rewrite will show whether that holds.

### R12. Result: verifiers pass and the Botox page was rewritten under the three-rule brief

**Verifiers (after the strip-down):**

| Check | Exit |
|---|---|
| `bun run hooks:typecheck` | 0 |
| `bun run hooks:selftest` | 0 (2,163 tests) |
| `bun run hooks:verify` | 0 |
| `bun run contracts:verify` | 0 |
| `bun run hooks:verify-libraries` | 0 |
| `bun run validators:rule-consistency` | 0 |
| `bun run validators:verify-fixtures` | 0 |
| `bun run test:content-quality` | 0 |

**Test changes the strip-down needed:**
- Removing the phase shifted every later phase down by one. `phase-actor`, `hook-state`, `classify-spec-bash-mutation` and `user-phase-gate` tests hardcoded phase indexes. Codex derived the new values from the blueprint YAML.
- The unit-execution catalog went from 88 to 82 entries after the 6 write-content subroutines were deleted.
- The `content-quality-check` mapping in `gate-repairs.ts` was removed, then restored, because `test-content-quality` still calls it for other users. A mapping with no phase is harmless. Removing it broke a skill outside website writing.
- A pattern worth fixing upstream: tests that hardcode phase indexes and catalog counts break on every blueprint edit.

**Botox rewrite (`rewrite-botox-voc`, write-content route targeted):**
- Every prose slot was rewritten. Keys, structure, headings, FAQ questions, step titles, meta, CTA labels and hrefs, alt text and image slots are unchanged. `home.json` is untouched. The page renders on the dev server.
- The copy uses "you/your" where it reads naturally and varies the subject, with no mechanism explanations, no invented routes and no mind-reading. Nothing told the writer to avoid any of these.
- **Main finding: the shared folder holds no real customer words.** `media/testimonials.md` says "None available" and `business/info.md` says there are no reviews yet. Voice-of-customer copy needs customer language. The writer used the audience, USP and service files instead ("refreshed, never frozen", "subtle, intentional, and never overdone", "an artist's eye for proportion and balance"). Those files are the owner's description of the customer, not the customer's own words. Real review or inquiry language should be added to the folder once it exists.
- Two facts were added from the folder: "Consultations are complimentary" and "no credit card is needed to book" (`business/info.md`, `goals/conversion.md`).
- Open for the client: the nine extra treatment areas, the "three to four months" and "about two weeks" timing, the follow-up visit (from the old page, not the folder), stating the complimentary consultation in body copy, and the practitioner names and credentials.

### R13. Areas We Serve panels became unrelated, and the facts rule was too strict (operator: "you're being overrestrictive… Of course you can [research]. Just don't make stuff up if your research really contradicts the stuff in the shared/business folder")

- **Observed:** after the R12 rewrite, every Areas We Serve panel paired a neighborhood with an unrelated treatment fact, e.g. "Coral Ridge | A subtle lip flip can be part of the Botox plan we curate with you."
- **Cause 1:** the plan's Design Fit row still said "One treatment sentence" per panel. It was written to replace the invented routes from pilot 2, and it replaced one forced content type with another. Codex had flagged this as X5.
- **Cause 2:** the R11 facts rule said business facts come only from the shared folder plus subject knowledge. The writer read that as "no research", so it had nothing true to say about each place. The operator's intent was the opposite: research is allowed and encouraged. Only made-up claims, and claims that contradict the folder, are out.
- **Fix:**
  - `quickref.md` §2: start from the shared folder, use knowledge and research (WebSearch) freely for the subject and for places, never make anything up, and the folder wins over contradicting research. Unverifiable claims go under Open.
  - The same wording was applied to the `SKILL.md` Step 2 line and checklist, the audit rule (now "True Claims"), and plan W2.
  - Design Fit row for areas-we-serve: "About the place and its relation to the office, from the shared folder plus research. Directions only where research verifies them."
  - A panel-only rewrite was dispatched (`rewrite-botox-areas`), researching each of the 13 areas, with a source per claim in the log.
- **Lesson, the same pattern again:** "don't invent facts" was written as "only use the folder", which banned research, the tool that prevents invented facts. A rule should name the failure (made-up claims) and leave the means open.

### R14. Result of the researched panel rewrite (`rewrite-botox-areas`)

- Only the 13 `areas-we-serve` panel bodies changed, in both files. `home.json` is untouched and the page renders.
- Each panel is now about its place, with a source per claim in the log (Wikipedia, fortlauderdale.gov, coralsprings.gov, galtmile.com, visitlauderdale.com, plus real-estate sites only for features that several sources repeat).
- Directions are limited to relations that two sources agree on, e.g. Lauderdale-by-the-Sea is north along A1A, and Las Olas meets A1A at the beach.
- **Folder vs research:** research puts Coral Springs and Boca Raton about 20 miles out, but `geo-areas.md` says the catchment is 5-10 miles. The folder won, so no panel states a distance. The folder figure looks wrong and should be corrected by the operator.
- **Remaining weakness:** several second sentences force a link between the place and the treatment ("Our Botox care shares that instinct", "We keep Botox as individual as the village", "Its eye for design is one we share"). They read as filler links that do not quite make sense, which matches the client's actual complaint ("Some of it does not even make sense"). Correction: earlier entries call one client example "forced local color". That label is the agent's interpretation, not the client's words. The client sent nine example sentences and said: "Almost everything that has been written is unusable. Some of it does not even make sense. The writing should assume the reader is intelligent and looking for an air of sophistication." The pattern names (mind-reading, confession, explain-the-science, local color, aphorism) were all inferred by the agent, and several rules were then built on those inferences.

### R15. Forced place-to-treatment links replaced (`fix-botox-area-links`)

- Six panel endings that compared the place to Botox ("Our Botox care shares that instinct", "We keep Botox as individual as the village") were replaced with plain statements of where the office lies from that area, e.g. "Botox is offered at our office on the Galt Ocean Mile, north of Las Olas along A1A."
- Only those six values changed. The markdown matches the JSON, `home.json` is untouched, and the page renders.
- Directions are compass-only, derived from sourced neighborhood boundaries, with no distances and no routes. They are listed under Open for a map check.
- **Trade-off:** the six new endings are true but read alike ("We offer Botox at our Galt Ocean Mile office, to the …"). Accuracy improved and variety dropped. There is little else true to say per area without client input, such as where clients actually come from.

### R16. R15 over-corrected again: "no comparisons" removed the creativity (operator: "You don't need the facts from the client. You need creativity on how to make them say things from different angles, while keeping the main intent: connect the service to the geo area and the main location, while making it interesting.")

- **Cause:** the R15 handoff said "No comparisons between the place and the treatment" and "one plain, true sentence". That banned the whole form, not the problem. The problem was links that did not make sense. The writer complied with flat, near-identical sentences.
- **Fix:** all 13 panels are being rewritten (`rewrite-botox-areas-angles`) against the intent itself. Each panel connects Botox to the area and the office from its own angle and must be interesting. Creative angles are welcome, as long as every sentence makes plain sense and every fact is true. The plan's Design Fit row for areas-we-serve now states this intent.
- **Lesson (sixth time this session):** state the intent and the failure to avoid ("must make sense, must be true"). Do not ban a form ("no comparisons") to stop one bad instance of it.

### R17. Angles rewrite result (`rewrite-botox-areas-angles`)

- All 13 panels rewritten, 2-3 sentences each, each from its own angle: Coral Ridge (home ground), Las Olas (dirt road to boulevard), Victoria Park (preservation), Rio Vista (light off the water, crow's feet), Harbor Beach (privacy, a quiet result), Lauderdale Beach (spring break history, A1A north), Lauderdale-by-the-Sea (easy pace, light first plan), Sea Ranch Lakes (individual scale), Downtown (book two weeks before an evening out), Flagler Village (eye for proportion), East Pompano (fish-name story, A1A south), Coral Springs (shared Coral Ridge Properties lineage), Boca Raton (Mizner's plan vs a long-term plan).
- Verified: only `areas-we-serve.blocks[*].content` changed, every panel matches the markdown, `home.json` untouched, page returns 200. The log cites a source per place fact and lists what was left out where sources conflicted.
- **Fact error caught in review:** "spring break fame dates to 1960" is false. Colgate's swim team started the trips in the mid-1930s, and the 1960 film sealed the reputation (encyclopedia.com, Florida Trend). Corrected to "was sealed in 1960" in both files. The writer cited only Wikipedia's Elbo Room page, which supports the film, not the start date. A research-based writer still needs a reviewer to check dated claims.
- **Weak spots left for the operator:** Coral Springs ends flat ("and offers Botox"). East Pompano and Boca Raton attach Botox in a closing clause rather than through the angle. Las Olas's "refining in measured steps" is the loosest comparison.
- **Result:** variety came back without the old nonsense links once the handoff stated the intent ("connect, make it interesting, must make sense, must be true") instead of banning a form.

### R18. Walk extended to every page except home and about (operator: "rewrite all pages except the homepage and the about page", "using those same rules that we've come to so far", "use the mini blueprint you've been setting up. Just update it")

- The v2 mini-blueprint was updated in place, not replaced. It now has 15 phases: `fix-botox-panels` (the four weak panels from R17), seven service pages in two parallel cohorts, then the services hub, contact, 404, privacy and terms as a third cohort, then `verify-structure-and-build` and `final-audit` (the only checkpoint).
- The baseline moved to `38dd815e`. H7 (missing wireframes and writing deliverables) is resolved, because both are now tracked.
- New checks: D7 now covers `about.json` too, and D8 checks that the md and JSON prose match.
- The Rewrite Brief carries the rules from this session and nothing else. W1-W3. The Areas We Serve intent (connect, from its own angle, interesting, makes sense, true, no Coral Springs or Boca distance), which now also applies to contact with the practice in place of a service. No panel may repeat another page's panel for the same area. Legal pages keep every legal meaning, obligation, right, date and contact detail. Dated or numeric research facts need a logged source (R17 lesson).
- The "client rejected" table is now labelled as the agent's reading, and the client's actual words are quoted above it (R14).

### R19. Token cost of per-page targeted runs, and the switch to the batch lane

- **Observed:** four service pages (Dermal Fillers, Biostimulators, Microneedling, Chemical Peels) used 26 to 68 web calls and 64K to 194K characters of Bash output each, through one targeted `write-content` run per page. Chemical Peels redid 5 panels after its facts clashed with Microneedling.
- **Cause:** the plan (R2) chose one targeted run per page because unit specs were not on disk and `write-batch` was suspected cause C10. A targeted run is unbounded: many turns, Bash, web search. The plan's "no panel repeats another page's fact" rule plus research for every panel made each later page more expensive.
- **Operator decisions:** use the framework's batch lane, and no web search for Areas We Serve panels (the writer's own knowledge only).
- **Change:** the plan replaces the eight remaining targeted phases with `rewrite-remaining-prep` (write-content default route: unit specs that embed the current page, the brief, the tone reference and the area facts already used), `rewrite-remaining` (`write-batch`, two batches of four, two turns each, Read and Write only), `rewrite-remaining-finalize` (`batch-lane.ts sync`) and `sync-remaining-json` (`dev-build-astro` `apply-change`). The `data-extraction-prep` route was rejected for the JSON step because it runs setup, Tailwind, fonts and content collections on the live site.
- **Framework gap found:** the prep handoff fails validation because `batch_assignments_path` (an `init-manifest` input) must exist on disk before `extract-unit-specs` creates it. `extract-unit-specs` declares no `outputs_written`, so the in-phase provenance check in `validate-handoff-schema.ts` cannot see that the file will be produced. Workaround: a placeholder file that prep overwrites.

### R20. Batch lane result: eight pages rewritten and synced

- **Prep** (`write-content` default route) wrote 8 unit specs (40-75KB each, embedding the current page, the brief, audience, voice, the Botox tone reference and the panel facts other pages already use) and two batches of four. No web search.
- **Writers:** two `write-batch` workers, Read and Write only, no web. Batch 1 (PRP, Laser Hair Removal, Medical Weight Loss, services hub) used about 192K tokens and 11 tool calls for four pages. A single targeted page earlier used 26-68 web calls and 64-194K characters of Bash output.
- **JSON sync:** `dev-build-astro` route `apply-change` copied the md prose into the 8 JSON files.
- **Verified:** no key, array or order changes; no href, label, heading, alt or meta changes; every changed JSON value appears in its md (one false positive: contact form field names); `home.json` and `about.json` untouched; all pages return 200 and the 404 route returns 404. `batch-lane.ts sync`: 15 complete, 1 pending (`book`, which has no page on the site). `npm run build` was not run: it fails under Node v26 with "require is not defined" in the Astro config, a pre-existing environment issue.
- **Framework gaps hit:** (1) `batch-lane.ts create` cannot dispatch a partial rewrite round: `validatePartition` requires every manifest unit in a batch, and existing output files are dropped as already written. The batch handoffs were written by hand. (2) The batch spec read cap truncated three specs, and the worker spent one extra read on the area list. (3) `write-batch` writes only the md, so a JSON-backed site needs a separate sync phase. (4) The `pretool-bash-astro-init.ts` hook blocks any Bash command that names a `.spec` path with a pipe or redirect, including read-only `grep` and `git diff`.
- **Quality notes:** panels are plainer than the researched ones. Medical Weight Loss panels mostly restate the program and barely use the place. Some panels add clinical numbers not checked against the shared folder (PRP "three sessions, four to six weeks apart", "change typically shows after your second session", laser "four to eight weeks apart").
- **Sync run report:** 176 values changed across 8 files, about 189K tokens and 47 tool calls. Two open points it raised: contact.md lists one "Name" field while the live form has First Name and Last Name (form left unchanged), and the services hub rows for Dermal Fillers, Biostimulators, Microneedling and Chemical Peels no longer match those pages' rewritten hero text. Cause of the second: the hub's unit spec embedded only the hub page itself, not the current hero text of the pages it summarizes, so the batch writer could not see their new wording.

### R21. Final audit (`test-audit-deliverable`, Opus 5.5): needs-revision

- **Run:** 13 JSON pages, about 105K tokens, 28 tool calls. 0 Critical, 6 High, 27 Medium, 9 Low. Pass: botox, dermal-fillers, chemical-peels, microneedling, 404, privacy, terms. Needs revision: biostimulators, prp, laser-hair-removal, medical-weight-loss, services, contact.
- **Main finding (F1-F4):** the batch-written Areas We Serve panels (PRP, laser, medical weight loss, contact) fail the brief. Most hold a compass sentence plus a generic service sentence, several are verbatim across pages ("Victoria Park is a residential neighborhood close to downtown.", "Our office is south of Sea Ranch Lakes on A1A."), and contact attaches generic brand lines. Cause: the no-web-search rule left the writer with few sure place facts. The specs listed facts other pages used but gave no new facts to use, and parallel batches could not see each other's panels.
- **F5:** four services hub rows do not match their page heroes, because the hub spec did not embed those pages' current hero text.
- **F6:** a research-written biostimulators panel calls land between Middle River and the Intracoastal "oceanfront". The writer added the word, and the logged source does not say it. Research pages also reuse angles (Victoria Park city survey on three pages, Coral Ridge Country Club on two).
- **Legal pages:** wording only. Every meaning, obligation and right is kept.
- **Clinical numbers:** 18 numeric claims (C-1 to C-18) have no source in `shared/business/services/`. All were carried from baseline and are hedged. They need clinical sign-off.
- **Lesson:** a no-research rule saves tokens but moves the cost to quality unless prep supplies the place facts. Prep should assign each page and area one distinct fact, so the cheap batch writers have something to work from and cannot collide.

### R22. Audit fixes dispatched on Opus 5.5 (operator: "o2, but tell opus 5.5 to make those fixes fast. In the future, one detailed research as a pool for everything ... In the prep phase.")

- **Decision for this site:** F1-F4 panels are rewritten with web search again (O2), on Opus 5.5, told to work fast. One `write-content` run covers all four pages (PRP, laser, medical weight loss, contact): one or two searches per area, four different facts per area, one per page, none reused from the other service pages. A second run fixed F5 (four hub rows set to each page's hero text) and F6 (dropped "oceanfront"). Both verified: no structure or locked-field changes, md and JSON match.
- **Framework gap:** a handoff cannot choose the model. The model comes only from the skill's frontmatter (`write-content` is `claude-sonnet-5-5`, effort `high`). To run on Opus 5.5 the frontmatter was switched to `claude-opus-5-5`, effort `medium`, for this run and restored afterwards. A per-handoff model and effort override would remove this edit.
- **Framework change requested (operator):** the prep phase should run one detailed research pass that builds a shared fact pool for the whole round: per area, several sourced facts and angles, each tagged with its source. Prep then assigns each page a distinct fact per area, and the batch writers draw only from their assigned entries, with no web access. This keeps the cheap batch lane, removes per-page research, and makes cross-page repeats impossible because no two pages are handed the same fact. It replaces both failure modes seen here: per-page research was expensive (R19), and no research produced repeated, generic panels (R21).

### R23. Panel fix result (`fix-audit-panels`, Opus 5.5, effort medium)

- **Run:** one `write-content` targeted run for four pages, about 69K tokens, 75 tool calls, about 14 minutes. 51 panels rewritten (PRP 13, laser 12, medical weight loss 13, contact 13). The earlier per-page Sonnet runs used 64-194K characters of Bash output per page.
- **Method:** research once for all four pages, four different facts per area, one per page, none reused from the other five service pages. Each fact is logged with a source URL.
- **Verified:** no structure or locked-field changes, every panel identical in md and JSON, home and about untouched, all four pages return 200. Spot-checked dated facts (Kinney Tunnel 1960, Lady Luck reef July 2016, FAU opened September 1964 with 867 students, Coral Springs growth per decade) are correct.
- **Weak spots the writer logged:** some fact-to-service ties are thin (laser Harbor Beach, Sea Ranch Lakes, Boca Raton, and several contact panels). Realtor-sourced facts need a recheck (Coral Ridge's 1,350 homes, the Victoria Park Road name origin). Recheck that FATVillage is still active and that Lauderdale-by-the-Sea's population is about 6,000.
- `write-content` frontmatter restored to `claude-sonnet-5-5`, effort `high`.
- **Supports R22:** one research pass shared across pages was cheaper than per-page research and produced no cross-page repeats. That is the fact pool proposed for the prep phase.

### R24. Re-audit of the six fixed pages (`final-audit-recheck`, Opus 5.5): needs-revision

- **Run:** about 148K tokens, 23 tool calls. 1 High, 11 Medium, 3 Low (new or unfixed). Pass: PRP, medical weight loss, biostimulators, services, contact. Needs revision: laser hair removal.
- **Fixed:** 11 of the 14 prior findings on these pages fully (F5, F6, F21-F25, F29-F31), F3 except one block. Every dated or numeric place fact matches the fix log's source table. All eight hub rows match their heroes.
- **Still failing:** laser panels where the area fact and the laser sentence are unrelated (F44, High). PRP has three weak ties (F43). Contact keeps "contemporary, design-forward med spa" in two panels (F46).
- **New repeats (F49-F54):** the single research run kept its four new facts per area distinct from each other, but several matched angles already used on the five researched pages, or overlapped by theme (Coral Ridge "office is close" on five pages, FATVillage on laser and contact, population growth on medical weight loss and contact).
- **Lesson:** a no-repeat rule across 10 pages x 13 areas keeps producing near-repeats by theme even with a research pass, because writers and auditors judge "same angle" differently. The R22 fact pool must assign facts and angles explicitly, and the audit should check against that assignment instead of judging theme overlap freely. Otherwise each fix-and-audit round finds new Medium repeats.

### R25. Model and effort, and how to stop the write-audit loop (operator: "Is there a way to make the fact checking while writing much smoother and more precise? So we don't have these endless loops of auditing ... Is it just the fact that Sonnet is not as good as a model as Opus 5.5? And maybe we just run Opus 5.5 by default as the writer on medium effort.")

- **Skill frontmatter is honored now.** This session's run transcripts (Claude Code 2.1.292) show each forked skill ran on its frontmatter `model` and `effort`, including when started from the Skill tool: Sonnet skills ran as `claude-sonnet-5-5` with effort `high`, and the switched `write-content` ran as `claude-opus-5-5` with effort `medium`. Earlier versions ignored these fields on the Skill tool path (anthropics/claude-code#98898, #79664, #81313). The R22 "handoff cannot choose the model" gap is lower priority: the skill file is a working control.
- **Decision on this site:** `write-content` now defaults to `claude-opus-5-5`, effort `medium` (was Sonnet 5.5, `high`).
- **Is the model the cause?** Partly. The Sonnet research runs made the one false fact (F6, "oceanfront") and cost the most. But the Opus run also produced weak ties (F44) and new theme repeats (F49-F54). The main cause is the task shape, not the model: one writer finds facts, invents ties and avoids repeats against pages it cannot see, then a second agent judges ties and "same angle" by its own reading. Two open judgments by two agents never converge.
- **Proposed framework change, fact checking during writing:**
  1. **Fact pool as data, in prep.** One research pass writes `area-fact-pool.yaml`, with one entry per page and area: fact, source URL, a verbatim source quote holding every date, number and name, a theme tag, and the tie to the service. Prep assigns entries and validates mechanically: no shared fact, source or theme per area, and the convenience idea at most once per area.
  2. **Writers only phrase.** The writer gets its assigned entries, writes from them, and self-checks before returning: every date, number and name in the panel appears in the entry's quote, and the panel states the entry's tie.
  3. **One rubric for both sides.** The writer's self-check and the audit use the same checklist file. The audit checks phrasing and plain sense plus the pool checks, and does not invent new standards such as free theme matching. Repeats and facts become script checks, not reading judgments.
- **Applied now as a test:** `fix-recheck-panels` builds the pool for all 13 areas x 9 pages first, then rewrites only the panels and sentences the audits named.

### R26. Fact-pool run stopped for cost; pool applied and checked by script (operator: "Why is it taking so long? This is not acceptable." / "Make it fast, optimal and efficient while still doing its job. Its job should be to audit the correctness of the information, but not to the point of wasting all the tokens.")

- **Cause of the slow run:** the `fix-recheck-panels` handoff asked for a pool of all 117 page-area entries, each with a verbatim source quote. Search snippets do not give quotes, so the run fetched pages and fanned out to 11 sub-agents. It was stopped after 31 minutes, right after it finished the pool and four change sets and before it applied them.
- **Salvaged:** the run's own `apply.py` applied the 63 prepared changes (panels plus the F9, F26, F36 sentences) to md and JSON. Its `verify.py` passed (63 checked, 0 problems). Pool saved to `context/writing/archival-aesthetics/area-fact-pool.yaml`.
- **Audit by script, not by LLM:** a 40-line script checked all 117 entries in under a second. Every date and number in each panel appears in its source quote, or is a site fact (office address, eight treatments, 2026 founding year from the intake form). No area shares a theme. Two areas reuse a Wikipedia page for different facts. Structure and sync checks pass on all 10 pages, home and about are untouched, and every page returns 200.
- **Hub and 404:** F27, F28, F32 and F42 fixed. F47's PRP and Biostimulators cards are now the hero's first paragraph (28 and 17 words), kept to match the pages.
- **Seeded** as Tamdoma/tamdoma-framework#189: fact checking runs as repeated LLM write and audit rounds. The proposed direction is a per-site fact pool built once in prep (reused by every page and later round), writers that only phrase assigned entries, and a script check for facts and repeats in place of an LLM audit for those.

### R27. Deploy path for the consumer site is undocumented and the build was broken (2026-10-07)
- Pushing to main does not deploy. `release-branch.yml` only publishes to the `release` branch. There is no `deploy.yaml` in `.spec`, so earlier deploys were manual `wrangler deploy` runs.
- `astro build` failed with "require is not defined" on Node 24 and 26. The cause is the framework's `astro.config.mjs` template: it imports `site-url.cjs` and `sitemap-finalizer.cjs` as ESM, and Astro 7.3.3 evaluates the config through Vite's module runner, which can't run CommonJS. Fixed on the site by loading both through `createRequire(import.meta.url)`. The build also needs `SITE` set, because `.env` only has `.env.development`.
- The local wrangler login was the tamdoma account. `mdconsultingny.com` is not a zone in that account, so `wrangler deploy` created a new `archival-aesthetics` worker there, which serves the new copy on `archival-aesthetics.withered-silence-050f.workers.dev`. It failed to attach the custom domain with error 10082. The staging domain still serves the old copy, from the account that owns the zone.
- Resolved: the zone lives in the `Authoritly@gmail.com's Account` (20e724f277bc392ecc7a4f23d4b40714), and the login can see 3 accounts. Deploying with `CLOUDFLARE_ACCOUNT_ID` set to that account published version e1fc82f3 to the custom domain, and the live service pages now show 0 "your practitioner". The site has no record of which account to use. That record belongs in a `deploy.yaml` or in `account_id` in `wrangler.jsonc`.

## Source: Tamdoma/tamdoma-framework#189
# write-content fact checking runs as repeated LLM write and audit rounds: Areas We Serve panels cost up to ~200K tokens per page, and each audit finds new repeats

Source: Tamdoma/tamdoma-framework#189
URL: https://github.com/Tamdoma/tamdoma-framework/issues/189

Unverified intake.

## Observation
On the Archival Aesthetics site (parent report #187), rewriting 10 pages' "Areas We Serve" panels (13 areas each) took five write runs and three Opus audit runs. Each audit found new problems in the previous fix:

- Per-page `write-content` targeted runs (Sonnet 5.5, web research) used 26-68 web calls and 64-194K characters of Bash output per page. One run added a false word ("oceanfront") that its own logged source did not support.
- The batch lane with no research (operator decision, to save tokens) was cheap, but the panels came back generic and partly verbatim across pages. The final audit (~105K tokens) rated this High on 4 pages.
- An Opus 5.5 research fix (~69K tokens, 75 tool calls) removed those repeats. The re-audit (~148K tokens) then found new repeats by theme and weak fact-to-service ties.
- A fix run told to first build a fact pool (13 areas x 9 pages, each entry with a verbatim source quote) ran 30+ minutes, started 11 sub-agents, made 16 WebFetch and 53 Bash calls, and was stopped before it applied anything. Its pool and change sets were complete and were applied by hand.
- A ~40-line Python script then checked the 117 pool entries against the live panels in under a second. Every date and number in each panel traced to its source quote, and no area reused a theme.

Operator: "We are dealing with a trivial thing here. This is not something that we should spend so many tokens on. It's probably a systemic thing. Make it fast, optimal and efficient while still doing its job. Its job should be to audit the correctness of the information, but not to the point of wasting all the tokens."

## Location
- `write-content` (targeted route and default prep route), `write-batch`, `test-audit-deliverable`.
- Plan: `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-10-06-service-copy-repair-v2.md`.
- Logs: `.spec/workspaces/website/logs/testing/test-audit-deliverable/2026-10-06-final-audit.md`, `2026-10-07-final-audit-recheck.md`, `.spec/workspaces/website/logs/writing/write-content/2026-10-06-fix-audit-panels.md`.
- Pool produced: `.spec/workspaces/website/context/writing/archival-aesthetics/area-fact-pool.yaml`.

## Reproduction
Ask `write-content` to rewrite location panels on several pages with "every panel true, connected to the service, and no fact or angle repeated across pages". Then audit with `test-audit-deliverable`, fix the findings, and audit again. Seen on every round in this walk (3 audit rounds).

## Expected behavior
Fact correctness and cross-page repeats are checked once, cheaply and deterministically, while writing. An LLM audit reads only for plain sense and voice, and a fix round does not create new findings of the same kind.

## Urgency
High for cost and operator time. Each round on one site cost about 70-200K tokens and 5-30 minutes, and the loop does not converge. Known workaround (this site): build the fact pool once, apply the panels from it, and verify facts and repeats with a script instead of an LLM audit.

## Suspected cause
Supported hypothesis (agent's view, operator agrees the cause is systemic):

- **Main condition:** facts and cross-page uniqueness are open-ended judgment, split across two agents. The writer finds facts, invents the fact-to-service tie and avoids repeats against pages it cannot see. The auditor then judges ties and "same angle" by its own reading. No shared, checkable record of which fact belongs to which page exists, so each round re-judges from scratch, and theme overlap is a matter of opinion that never reaches zero.
- **Contributing:**
  1. Research happens per page or per run, never once per site, so cost grows with pages x areas and nothing is reused.
  2. `write-batch` workers have no web access and get no facts in their unit spec, so a no-research batch can only produce generic panels.
  3. `test-audit-deliverable` has no script mode for fact or repeat checks. It reads everything at Opus cost, including things a script can check.
  4. Writer and auditor use different criteria. The audit added free "theme" matching that the writer's brief never defined.
- **Model:** not the main cause. Sonnet made the one false fact, but Opus also produced weak ties and new repeats. Skill frontmatter `model` and `effort` are honored on the Skill tool path in Claude Code 2.1.292 (confirmed from run transcripts), so the writer's model can be set per skill. This site now runs `write-content` on `claude-opus-5-5`, effort `medium`.
- **Files read:**
  - `.claude/skills/write-content/SKILL.md` (frontmatter)
  - `.claude/skills/test-audit-deliverable/SKILL.md` (frontmatter, inputs)
  - `.claude/skills/_shared/scripts/batch-lane.ts` (`sync`, `create`)
  - `.claude/hooks/validation/validate-handoff-schema.ts` (output and pin checks)
  - These are this site's local copies, which carry site-only test edits from #187. They are not the framework source.
- **Not inspected:** framework-side `write-batch` and `extract-unit-specs` source beyond this site's copies. What would disprove this: a fix round with a shared fact record that still produces new audit findings of the same kind.
- **Related reports:** Tamdoma/tamdoma-framework#187 (parent; R19-R26 log this sequence). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-05 (limit 20) and "fact pool audit" (limit 8). No other match.

## Source: operator 2026-10-07
Okay, look at the latest issues that were pulled, not the ones that are already in the process. This is the category of issues that has to do with content writing and the problem of over constraining the new modern models like Opus 5.5 and onnet 5.5. I want you to go through all these issues, analyze them, and then basically follow my intent, which is this: All of the constraints and for example the library and the blueprints or everything else around the writing aspect of the framework were written for older models. I realize that Im over constraining them now, which produces terrible results. I want to go through everything and remove all the constraints that are there. Basically, my thought is that the content should be written from the client's voice, which is in the shared business folder. Later on, I will add an actual framework on what sections actually need to be on the page from the SEO aspect, but I dont want to touch the mechanical parts of the sentences anymore as long as they are clear. So the voice will come from the client and the writing style we will use Joanna Wiebe's voice of customer type of writing based on her copyhackers teachings. For everything else, there will be no constraints like the SEO conversion blueprint or all these deterministic stops that make the model be expensive and slow And produce terrible slop that it does right now.I need you to create a detailed mapping of the territory because this is the very important change we are introducing. Create slot B and slot c consultants. Slot B will be codex  and slot C will be claude with Fable 5.1 on medium effort.

Mid-turn: Make sure to focus on what the issues are mentioning that needed to be fixed as well. Take all of it into context as a systems thinker would.

Map review: i agree, let's go.

## Agent findings
Merged territory map: [slots/map-merged.md](slots/map-merged.md), with blind maps map-A.md, map-B.md, map-C.md and rebuttals rebuttal-B.md, rebuttal-C.md.
