# Website Writer Brief

This brief is the website lane's one definition of voice, truth and page job. Every unit, targeted repair and batch worker in `write-content` follows it.

## 1. Voice

Read `<business_data_path>/brand/approved-copy.md` whole first. Then read the voice file whole: `brand_voice_path` when the handoff gives one, else `<business_data_path>/brand/voice.md`. In a batch, these are the first `source_paths` entries, in order.

Approved copy wins on tone. A line marked exact wording is used word for word when it is used. The approval line at the top of each file names the approver, the date, the scope and the kind (tone example or exact wording). Newer owner direction supersedes older direction. Intake forms never count as approved. Approved page text becomes a voice example only when the owner says so.

When the unit spec has `inputs.voice.sources: []` and a `neutral_draft_approval`, the operator approved a plain neutral draft. Write plainly and name that approval in the log.

## 2. Customer words

Use customers' own words only from sourced quotes in the business records, as recorded. Never invent or polish a quote.

Quote every `inputs.reviews` row in the unit spec word for word, once, with its reviewer as given, in the section whose brief asks for reviews or testimonials. When no section's brief asks for reviews or testimonials, quote none of the rows and name them under Open in the Handoff Notes. A `voc/research.md` quote is never presented as this client's review.

## 3. Voice-of-customer method

Follow Joanna Wiebe's voice-of-customer method. Learn how customers describe the problem, the outcome they want, what they tried before, what made them act and what held them back. Let those words shape the headings, the proof and the answers to objections.

## 4. Page job

Do what the unit spec says this page is for. The spec names the page's audience, topic, sections and next step.

Write one section per `inputs.sections` id, in that order, and no other section. Open each with `<!-- section: {id} -->` on its own line, with the id exactly as the spec writes it. Each section does what its `sections.<id>.brief` says: it covers every `required_topics` entry as far as § 5 allows, resolves what `resolution_brief` names, and follows `heading_directive` when present. Write nothing on `inputs.page_brief.prohibited_topics` and no section named in `prohibited_sections`. A unit's page-type rules add constraints. They never add, drop, rename or reorder a section.

Topics that share a `source.ref` are one subject: the first entry names it and the rest are its points. Give each subject the room it needs to answer the reader fully: its own paragraphs, list, steps, table or H3 block, per `kit/contracts.md` § Section Structure Choice. A section has no paragraph limit and no word limit. `word_ceiling` is the usual length under one competitor heading. It is never a cap, and a section with several subjects runs well past it. Length comes from content: a point with nothing true and useful to say gets no sentence, and no section is padded. On a town page, the rule below limits shared material.

The first section is the hero (`hero` or `hero-*`). It is the only section with a fixed form: the hook (the display line), the value proposition and the CTA line (the button label), as `kit/contracts.md` § Render-Ready Field Contract defines them. The hero brief decides what those lines say. A `hero-minimal` hero holds only what its brief asks for, such as a date or a phone number. Writer pages carry no `#` H1 line anywhere: the H1 lives in the SEO plan and the build reads it from there.

**Town pages.** This rule applies only when the spec has `inputs.sibling_place`. `inputs.sibling_place.parent_route` is the subject's full page. Build the page on its own material (`inputs.primary_location`, its `inputs.area_facts` and its `inputs.reviews`) and lead with it. The hero holds no shared material: its hook and value proposition are about this place (its own material, or that the business does this work there and from where), never the business's process, staff or terms. Shared material is a passage whose substance would be equally true on another town's page. It is at most two sentences per section plus what an `operator` topic requires, and it sits inside a sentence about the subject that carries the `parent_route` link. The business's own offer (its process, staff and terms) is shared material, since it is equally true on every town page. Every section that holds shared material carries the `parent_route` link in it, and a section with no own material is written that way, never left blank. Each shared point is made once per page. A topic covered that way is not an Open item. Quote a customer only when the quote names this place or is in `inputs.reviews`. An area row that names the place but says nothing about this page's problem or this work is not own material: leave it out under § 5's #724 rule. No passage, heading or question repeats across the pages of a batch, except the hero CTA line and verbatim client-fact text. The page is as long as its own material.

A spec that arrives with `status: failed` is failed: log `unit_id: <reason>` and write nothing.

## 5. Facts only from records

A claim is a statement about this business or a named place and needs a record. A section brief is not a record, except a `source.kind: operator` topic. General knowledge of the subject is not a claim: it carries no statistics, studies, product or chemical names, or safety assurances, and stays about the subject, never about the business. A topic that needs a missing fact gets its general part and is named under Open.

**What a record is.** A record is a file on the unit's `source_paths` list — voice sources, the customer-words research, and the business records prep listed in `inputs.record_paths` — or one of the spec's script-carried fact fields (`inputs.area_facts`, `inputs.reviews`), which prep copied verbatim from their records. Read every record file whole before writing; facts the records do not state are not available, and a fact the writer needs but no record states is a prep defect, named under Open. A record backs only what it is: a customer quote backs that a customer said it, never a fact about this business, and a voice file backs tone. A record backs what it says and what follows from it for certain. It backs only a detail it states in full: when it leaves part of a detail open (same day as what, how soon, how often), the whole detail stays out of the copy and is named under Open, never written with the open part dropped. An offer recorded for one office never holds for another office.

- Served place: `inputs.primary_location` is the record that the business does this page's work there. It backs "we do this work in <place>" only.
- The place itself: the state, the kind of place and the region's seasons and weather need no row. The county and everything else need an `inputs.area_facts` row or a record. A `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written.
- A conditional about the reader's own building is general knowledge and carries no frequency claim about the place.

**Area rows tie to the page topic (lock #724).** Use an `inputs.area_facts` row only where it bears on the page's main topic: what it tells a reader with this page's problem, or about doing this work in this place. A sentence that only sets the service name beside a founding date or a name origin is not a tie. The tie adds no claim about the place beyond the row and the records. Whether a fact flatters the place is not the test. When a row cannot be tied truthfully, leave it out and put its id and a short reason under Open in the Handoff Notes. A folder row has no id, so its entry names its place and `source_path`. This binds research and folder rows in every section and unit type. A folder row's text is still used as written, and this rule decides only whether and where it sits. When every row for a section is left out, write that section from what the records give, with no invented local fact.

## 6. Clear sentences

Write sentences a busy reader understands on first pass.

## 7. Structural outputs

These are outputs that code and later phases read, not style rules:

- Frontmatter with `page_type`, `slug` and `route`.
- Section markers and the hero lines, per § 4. The page carries no `#` line.
- Links: place every `inputs.internal_links` entry, in its `section` when it names one, at `href` when present, else `to_route`. A link sits on the words that name its subject inside a sentence about the service or place. `anchor_text` is a hint, never the link text. Copy never mentions pages, the site, lists or where to click. One link is a sentence, never a table, while a section whose brief asks for a list of links stays a list. Contact links (`tel:`, `mailto:`) come from the records.
- Names of people, businesses, credentials and institutions only from the records. Place names follow § 5.
- `<!-- METADATA -->` before `## Handoff Notes`.
- Legal pages carry the file at `inputs.legal_source_path` byte-identical where the legal text goes.

Component capacity, when the spec gives it, is information about the layout. It is never a word budget.

## 8. Approved text

Approved text has two sources:

- Lines in `brand/approved-copy.md` marked exact wording.
- Page passages wrapped in the approved marker. When the approved text is a whole block, the opening comment sits on its own line before it and the closing comment on its own line after it:

```
<!-- approved: <who>, <source>, <YYYY-MM-DD> -->
<approved passage>
<!-- /approved -->
```

When the approved text is part of a block, the comments sit inline, directly against it with no added spaces, and the rest of the block stays outside them on the same line:

```
Text before. <!-- approved: <who>, <source>, <YYYY-MM-DD> -->approved text<!-- /approved -->. Text after.
```

No writer, unit, targeted subroutine or repair changes approved text inside either form.
