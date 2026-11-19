# Seed decision: Tamdoma/tamdoma-framework#722

## Question

Heading line: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; no body edits; permission admin; pull time 2026-11-19T01:35:44Z.
- Door's reading (A's under autopilot): decision 2 settles the `word_ceiling` clause of #721's D1 and decision 3's T2 settles the § 5 claim rule, which the writer-spec-lock-findings fork had left to #712.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

1. Sections have no paragraph limit ("There should be no limits on paragraphs").
2. `word_ceiling` is not a cap on writing. The writer-brief § 4 text in T1 below is approved as written ("t1-t3 yes").
3. Loosen the truth rule so page writing is not suffocated, while nothing is made up ("We need to loosen up those rules, so the page writing doesn't get suffocated"). The approved first step is T2 below. A section brief is never a record. General trade knowledge needs no record.
4. A confirmed service area is the record that the business does the work there. No specific local record is needed for that ("the client actually confirmed geo areas, that means they're actually doing the work there, so there needs to be no specific local record for that and nothing is made up").
5. Town pages are whatever they need to be, as long as each one is unique and distinguished from its siblings ("town pages should be whatever they need to be as long as they're unique and distinguished").
6. Pages already written under the old rules are rewritten, not patched (Q3: "I agree").

T1 (writer-brief § 4, approved text): "Topics that share a `source.ref` are one subject: the first entry names it and the rest are its points. Give each subject the room it needs to answer the reader fully: its own paragraphs, list, steps, table or H3 block, per `kit/contracts.md` § Section Structure Choice. A section has no paragraph limit and no word limit. `word_ceiling` is the usual length under one competitor heading. It is never a cap, and a section with several subjects runs well past it. Length comes from content: a point with nothing true and useful to say gets no sentence, and no section is padded." The section rule's clause "and stays within `word_ceiling` words when that is a number" (#721's locked text) becomes "it covers every `required_topics` entry as far as § 5 allows".

T2 (writer-brief § 5, approved first step): a claim is a statement about this business or a named place and needs a record. A section brief is not a record, except a `source.kind: operator` topic. General knowledge of the subject is not a claim (no statistics, studies, product or chemical names, or safety assurances, and kept about the subject, never about the business). A topic that needs a missing fact gets its general part and is named under Open.

T3: `write-content/kit/contracts.md:95`, the comment on `target_word_count` no longer says length comes from `word_ceiling`.

Done when: a write-batch worker for a service page with 16-18 sections writes each subject with the room it needs. No section is cut to `word_ceiling`. Pest biology, signs and how buildings let pests in are written without a business record. A business claim without a record is still left out and listed under Open. Each town page is clearly its own page next to its siblings.

seed decision from Tamdoma/tamdoma-framework#722, taken at import on 2026-11-19, not asked, decided by ivanjuras
