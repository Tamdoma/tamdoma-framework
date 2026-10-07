---
slot: C
fork: voice-voc
round: blind-notes
date: 2026-10-07
---

# Voice and VOC fork notes (slot C)

Frame: S2 client knowledge is the stock. Today it has one inflow (intake forms) and no customer-words producer (`skill-dependencies.yaml:43-55`, both business paths `producer_skill: null`). The three lanes read S2 through three different doors, so the fix is one producer, one path, one declared winner, one approval marker.

## Q1 Customer words when the folder has none

- **Q1-P pick: one review-mining pass per client into one sourced file.** Add a prep step (website prep, landing prep, pitch prep share it) that mines client reviews when they exist and competitor or market reviews when they do not, writes `customers/testimonials.md` with every line tagged `verbatim-customer`, `owner-copy`, or `hypothesis`, and names the source URL per line. This is the missing S2 producer and the first sensor for L5 (does copy match a sourced line). Cost: one research unit per client, run once, reused by all lanes.
- **Q1-R1 rejected: write without and say so.** This is current landing behaviour (`voc-research-synthesis.md:25` "continue with inferred patterns only", `write-draft-landing-copy/SKILL.md:322` "or infer from context") and it produced the mind-reading the operator is removing (P6). A flag on the output is a sensor nobody reads.
- **Q1-R2 rejected: halt when no customer words.** Most new clients have none (consumer `media/testimonials.md` "None available", `info.md:6`). A halt re-creates L3 gate-repair cost for a normal state.
- **Q1-E evidence.** T2 Copyhackers review mining, read 2026-10-07, https://copyhackers.com/write-copy-amazon-review-mining/: service businesses with no reviews mine adjacent books and products ("all you're really doing is listening in on conversations"); 15-20 snippets tagged problem, agitation, solution. T2 https://copyhackers.com/2022/06/copywriting-research/ (same date): sources are surveys, interviews, tests, message mining. T2 https://designacademy.io/customer-research-with-no-customers/ (same date): target customers' words from where they already talk. T3 inspected: `business-data-discovery.md:26`, `voc-research-synthesis.md:16-17`, consumer `media/testimonials.md` are three different testimonials paths.
- **Q1-X pitfalls.** Mined phrases later quoted as the client's customers: removed by the per-line tag and the landing rule at `voc-research-synthesis.md:45` (no names, no invented quotes) kept as one sentence. Path drift: removed by making `customers/testimonials.md` the only path and deleting the `voc/` paths at `voc-research-synthesis.md:16-17`.
- **Q1-Q peer question.** Who pays for the mining pass on a pitch lane that runs before the client signs? I would run it in intake prep so it exists before any lane, not per lane.

## Q2 How voice reaches the writer

- **Q2-P pick: pass owner-approved copy first, then `brand/voice.md`, whole, into the spec.** Delete the 5-phrase and 10-word caps and the "professional neutral tone" fallback at `extract-unit-specs.md:240-267,322`. Workers read only `spec_path` (`write-batch/SKILL.md:38-41`), so the spec is the only channel and truncating it is where voice gets lost. Missing voice file: warn in Handoff Notes and write from owner copy plus audience. Halt only when voice, owner copy, and audience are all absent, because then S2 is empty and nothing can be written truthfully. Cost: larger specs. I found no byte cap in `batch-size-fit.ts`, so size is a count limit, not a per-spec limit.
- **Q2-R1 rejected: keep caps but raise them.** Any cap is an L1 rule that re-ratchets the next time a spec looks long.
- **Q2-R2 rejected: silent neutral-tone fallback.** It writes generic copy with no sensor firing. The consumer's complaint was exactly this output.
- **Q2-E evidence.** T2 Copyhackers brand voice, read 2026-10-07, https://copyhackers.com/how-to-find-clients-voice/: "get three to five pieces of copy that's been written by your client", test is "Would my client actually say this?" Whole samples, not phrase lists. T3 inspected: `write-content/SKILL.md:44` embeds voice; landing and pitch take voice as free strings (`write-draft-landing-copy/SKILL.md:78-83`, `write-draft-pitch-copy/SKILL.md:27-29`), so they already pass it uncapped.
- **Q2-X pitfalls.** Owner copy and voice summary disagree: removed by Q3 order. Spec bloat from pasting whole pages: removed by passing only the declared approved sections, not every deliverable.
- **Q2-Q peer question.** Does landing keep `voc_data` as a free string, or read the same file? I say same file, so the three lanes stop drifting.

## Q3 Which owner copy counts as approved

- **Q3-P pick: `brand/voice.md` declares it.** A section at the top names each approved file by path inside the shared business folder and says it wins over the summary. The consumer already does this (`brand/voice.md:3-7` "where anything below conflicts, this section wins") but points at `workspaces/website/user/content-inputs-2026-09-16-homepage-client-copy.md`, which does not exist. Its real tone reference is `website/src/data/pages/home.json` (`unit-specs/privacy.yaml:245`, "owner-written, read-only"), outside the business folder. Rule: approved copy must live under `business_data_path` or the declaration is invalid and discovery warns. Cost: one copy of the file into the shared folder per client.
- **Q3-R1 rejected: a separate approved-copy manifest.** Second file to drift from voice.md, no new information.
- **Q3-R2 rejected: infer approved from intake forms.** Forms give three words and a mission line (`_source-intake-forms.md:60,76,79`). That is positioning, not voice samples.
- **Q3-E evidence.** T3 inspected: `business-data-discovery.md:11,13` already says explicit paths override discovery and strategy overrides raw on tone, so one more precedence line fits the existing order. Consumer `privacy.yaml:121` "The client wrote the homepage copy herself and confirmed it is the exact tone for the whole site" shows the approval exists only as prose in a spec today, not in S2.
- **Q3-X pitfalls.** Stale declaration after the client edits a page: removed by Q4 write-back landing in the declared file. Approved copy in a build artifact path: removed by the business-folder rule above.
- **Q3-Q peer question.** Does "approved" mean client-written or client-accepted agent copy? I treat both as approved once declared, since L4 only needs the client's verdict.

## Q4 Mockup-refine write-back and later repairs

- **Q4-P pick: write-back bypasses the brief but must leave a marker.** `whole-skill-mockup-refine.md` Step 7 writes the accepted string into the HTML and the writer deliverable in one step with no approval field. Add a per-unit `approved_copy: true` (or a Handoff Notes "Approved" line) written in the same step, and make batch repair and fact-pool rewrite skip marked units unless the brief names them. This is the L4 approved-copy loop closing on a sensor. Cost: one field plus one skip rule.
- **Q4-R1 rejected: route write-back through the brief.** The client verdict is the highest-tier input (T1); re-briefing it adds a round and L3 cost for nothing.
- **Q4-R2 rejected: no marker, rely on prohibition text.** Step 7 already prohibits rewriting without re-sync and a repair still can, because the repair reads only `spec_path` and the deliverable, neither of which says approved.
- **Q4-E evidence.** T3 inspected: Step 7 "derive ONE accepted replacement string", Step 8 appends to `_applied-annotations.json` only, which no writer skill reads. Consumer log `logs/administration/admin-design-mini-blueprint/2026-10-06-service-copy-repair-v2.md` is a repair round on pages after refine, the exact revert path.
- **Q4-X pitfalls.** Marker set on the HTML but not the writer file: removed by writing it in the same dual write-back step. Fact-pool rewrite changing an approved fact: removed by the rewrite emitting a conflict note instead of editing a marked unit.
- **Q4-Q peer question.** Should approved units also be appended to the Q3 declaration so the next project starts with them? I say yes, that is how S2 grows.
