# Voice and VOC merged notes (A,B,C) 2026-10-07

System frame: S2 client knowledge is the stock. Today it has one inflow (intake forms), no customer-words producer (`skill-dependencies.yaml:43-55` producer_skill null), three testimonial paths (`business-data-discovery.md:26` customers/, `voc-research-synthesis.md:16-17` voc/, consumer media/), and a leak where prep caps voice (`extract-unit-specs.md:240-267`). (A,B,C)

Practitioner evidence (read 2026-10-07):
- Wiebe review mining, copyhackers.com/2014/10/amazon-review-mining: businesses with no customers mine reviews of related products, "listening in on conversations". (A,B,C)
- Moors, "How to Find Your Client's Brand Voice", Copyhackers 2021-04-27: "get three to five pieces of copy that's been written by your client". Voice is how the brand speaks, messaging is what it says. (A,C)
- Wiebe, how-to-build-a-big-brand-voice: customer-informed messages expressed in a client-chosen voice. (B)
- Copyhackers 2022 copywriting-research: surveys, interviews, tests, message mining. (C)

## Q1 customer words
- Pick: one research pass per client, run once and reused by website, landing and pitch, mining the client's reviews when they exist and market or competitor reviews when not. (A,B,C) Run it in intake prep before any lane (C).
- File layout: the client's real testimonials in `customers/testimonials.md`, market quotes in a separate sourced `voc/research.md`, never shown as client proof (A,B). One file with per-line tags verbatim-customer, owner-copy, hypothesis (C).
- Each quote keeps source URL, exact words, context, date (A,B,C).
- Nothing useful found: write without customer words and record it, no invented quotes (A,B,C). B wants that as an explicit operator choice.
- Rejected: write without as the normal path (A,B,C), halt (A,B,C), research per page or per run (A,B).
- Today landing infers pain points when VOC is absent (`write-draft-landing-copy/SKILL.md:207-209`, `voc-research-synthesis.md:25`). That inference is removed. (B,C)

## Q2 voice delivery
- Pick: owner-approved copy first, `brand/voice.md` second, no 5-phrase or 10-word caps, no neutral fallback, the spec carries the relevant complete passages (A,B,C). Landing and pitch read the same files instead of free-text strings (C; B agrees on same authority).
- Fix `business-data-discovery.md:13`, where strategy outputs override the raw folder on tone. (B)
- Missing voice: voice.md absent but approved copy exists, use the copy and note it (A,B,C). Both absent: pause for an owner voice source unless the owner approves a neutral draft (A,B). Write from audience notes, halt only when all are absent (C).
- No per-spec byte cap exists in `batch-size-fit.ts` (C). Select relevant passages, do not copy the whole folder (B).

## Q3 approved copy
- Pick: `brand/voice.md` declares approved files at the top, with path, date, who approved, and scope. It wins over the summary. (A,B,C)
- Approved files live inside the business folder, otherwise discovery warns (C). The consumer's declared source does not exist, its real tone source is `website/src/data/pages/home.json`. (B,C)
- Mark each as tone example or exact wording, so a tone example never freezes a page. (B)
- Client-written and client-accepted copy both count once declared. A rough note or agent rewrite never counts by itself. (B,C)

## Q4 write-back and repairs
- Client-approved replacement text is applied word for word to the mockup and the writer file in the existing dual write-back (`whole-skill-mockup-refine.md:173-178`), with no paraphrase. (A,B,C)
- The write-back leaves an approved mark on the unit (C, A). Annotation record stays as evidence (B).
- Model-generated replacements go through the brief. (B, A)
- Later repairs: skip approved text and raise a conflict note to the operator (C, A). Allow a scoped fix for a factual, legal or rendering defect, reported against the approval (B).
- Promote approved page text into the voice declaration only when the owner says so (B), always (C).

## Differences to put to the operator
1. One testimonials file with tags (C) vs separate client and market files (A,B).
2. No voice source: pause (A,B) vs write from audience (C).
3. Repairs on approved text: conflict note only (A,C) vs scoped reported fix (B).
4. Promote approved page text to voice examples: on owner say-so (B) vs always (C).

## Rebuttals applied
- home.json as the real tone source is C only. B: the declared source is unresolved, rendered copy is not approval evidence (B R1).
- B rejects automatic drafting without VOC: that path needs an operator decision (B R2).
- Research is reused but refreshed when the audience or offer changes or on request (B R3).
- A newer owner direction supersedes approved copy, owner-approved conflicts go to the owner, tone approval is not fact approval (B R4).
- intake forms are not the only possible inflow, `skill-dependencies.yaml:43-55` covers two registered entries (B R5).
- A no-results record goes to Handoff Notes the operator reads, not an output flag (C R1).
- Delete `voc/` paths at `voc-research-synthesis.md:16-17` and "or infer from context" at `write-draft-landing-copy/SKILL.md:322` too (C R2).
- Separate files are fine only if each quote's tag reaches the spec (C R3). C now accepts separate files with tags.
- `business-data-discovery.md:13` stays, add a precedence line above it: approved copy, then voice.md, then strategy (C R4).
- Pass the files the declaration names whole, not agent-selected passages (C R5).
- Intake forms never count as approved copy (C R6).
- The approved marker is needed under both repair options, only the skip rule is open (C R7). Consumer repair round after refine: `logs/administration/admin-design-mini-blueprint/2026-10-06-service-copy-repair-v2.md` (C R8).
- C's missing-voice position: write from approved copy plus audience, halt only when voice, approved copy and audience are all absent (C R9).
- Review-mining citation: copyhackers.com/write-copy-amazon-review-mining (C R10).
