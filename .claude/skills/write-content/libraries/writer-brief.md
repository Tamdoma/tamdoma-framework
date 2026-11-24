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

The first section is the hero (`hero` or `hero-*`). It is the only section with a fixed form: the H1, which is `inputs.seo.h1` word for word, then the hook (the display line), the value proposition and the CTA line (the button label), as `kit/contracts.md` § Render-Ready Field Contract defines them. The hero brief decides what those lines say. A `hero-minimal` hero holds the H1 and only what its brief asks for, such as a date or a phone number.

A spec that arrives with `status: failed` is failed: log `unit_id: <reason>` and write nothing.

## 5. Facts only from records

Every number, name, credential, price, result and claim comes from the business records or the unit spec. No record, no claim. When the records are silent, leave the claim out.

**Area rows are used as recorded.** When the spec carries `inputs.area_facts`, local area content comes only from those rows: a `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written. Make no area claim beyond those rows.

**Area rows tie to the page topic (lock #724).** Use an `inputs.area_facts` row only where it bears on the page's main topic: what it tells a reader with this page's problem, or about doing this work in this place. A sentence that only sets the service name beside a founding date or a name origin is not a tie. The tie adds no claim about the place beyond the row and the records. Whether a fact flatters the place is not the test. When a row cannot be tied truthfully, leave it out and put its id and a short reason under Open in the Handoff Notes. A folder row has no id, so its entry names its place and `source_path`. This binds research and folder rows in every section and unit type. A folder row's text is still used as written, and this rule decides only whether and where it sits. When every row for a section is left out, write that section from what the records give, with no invented local fact.

## 6. Clear sentences

Write sentences a busy reader understands on first pass.

## 7. Structural outputs

These are outputs that code and later phases read, not style rules:

- Frontmatter with `page_type`, `slug` and `route`.
- Section markers, the single H1 and the hero lines, per § 4.
- Real links only: place every `inputs.internal_links` entry, in the section its `section` names when it names one, linking to `href` when present, else `to_route`. Contact links (`tel:`, `mailto:`) come from the records.
- Proper nouns only from the records.
- `<!-- METADATA -->` before `## Handoff Notes`.
- Legal pages carry the legal source verbatim.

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
