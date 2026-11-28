# Review A: mockup-content-syncs-every-string

check.review, 2026-11-24. Base 6efc2e8d47 (AKROGON_BASE). Reviewed head cb5bd8c84c. A reviewed blind (no peer review read).

## Verdict: fix

## Fixes

### F1. `design-create-mockup/SKILL.md:211` still tells refine to write one shared replacement string

- Defect: the skill's contract table row "Refine shared-string parity" says "Refine writes one shared replacement string into the HTML and records it in the round block. The writer applies that string…". The diff moved the subroutine (`whole-skill-mockup-refine.md` Step 7 and the line 63 bullet) to one replacement pair per changed string, but left this row unchanged. The plan's doc checklist missed it.
- Realistic source: every real refine run loads SKILL.md through the Skill tool. The leaf's own re-recorded refine session carries the stale row twice (`grep -c "Refine writes one shared replacement string" .claude/hooks/tests/fixtures/client-voice-spine/website/refine/01-refine/transcript-child.jsonl` gives 2).
- Consequence today: the refine model gets two contradicting instructions, one string per annotation (SKILL.md) and one pair per changed string (subroutine). Following the SKILL.md row brings back the #708 defect this leaf fixes: one recorded string, one synced string, one checked literal.
- Hits: implement's rule that implementation updates "any doc the diff makes stale before review", and D5 (refine prose records every replacement). The row is a model input of the client-voice-spine refine recording, so the repair seat judges the fresh-run trigger for that wording change.

## Nits

- N1. A mockup `applied_content` entry carrying both `replacements` and a stray `applied_text` parses, and the stray key is silently dropped (`parseEntry` builds the entry from the claim only). The source is handcrafted only: refine's Step 8 JSON no longer shows the key. Deferred because no real producer writes both keys. Evidence that would make it a Fix: a recorded refine round carrying both keys.
- N2. `"approved": true` stays per entry, so an annotation mixing approved and derived pairs has no per-pair approval (report Known limitations). hb-a3 is all approved. Deferred because no input mixes them. Evidence that would make it a Fix: a real annotation whose pairs mix approved literals and derived edits.

## Checked, no finding

- Parser (`integrations/lens/closure-proof.ts`). D1 is met: `touchedFiles.some(RENDERED_SURFACE_PATTERN)` decides mockup vs built-site, the mockup claim requires `replacements`, and the built-site claim keeps the required `applied_text`. D2 is met: each `applied_text` must be in `present`, and each `replaced_text` must be a substring of some `absent` literal, with indexed details. D3 is met: `Replacement` is exported, `ContentClaim` is a union, and `REQUIRED_FIELD_BY_DISPOSITION` keeps only `needs_operator`. An applied entry with no `edit_evidence` still stops at resolve with `LENS_CLOSURE_EVIDENCE_MISSING` (unchanged path).
- `verify-refine-fixtures.ts` (D4): the old keys fail the guard, a non-empty list with non-blank strings is required, each pair is checked against present/absent, and parity runs per `applied_text`.
- Prose (D5, D6): the refine Step 7 and Step 8 changes, both Refine sync sections (per-pair loop, marker per `applied_text`, not-on-page note, Edit/Write-only line) and the four Writer sync lines. `apply-site-annotations.md` is untouched (design exclusion).
- Recorded model choices read: hb-a3 lists the four quoted pairs as approved. The writer page wraps each heading text inline (`### <!-- approved: client, hb-a3, 2026-10-09 -->Rehab after surgery<!-- /approved -->`). That follows writer-brief §8's "part of a block" form, and both marker readers strip inline markers (`writer-extractor.ts:212`, `extract-template-family.ts:86`). Refine coverage passed (matched=29 missing=0).
- Recording provenance: refine `meta.json` has `source_revision` a849d15af1 (head at launch 2), repair has cbed1338d4 (the committed refine), and write-content `leaf_revision` is 31875c9291. All match the report's run-check lines.
- Paid activity: 4 launches recorded with session ids, costs and the grant reference. Neither driver takes a budget parameter (reason recorded). Launch 2's live-only-diagnostic justification names an observation no earlier run produced. No paid activity is left unexplained.
- Proof-command correction (criterion 2, `--isolate`): the old command is red on the base for the same 8 cases, the same 259 tests run, and the break at 0a80daf92a turns the 6 planned cases red. The correction meets the equivalence guard.
- Criterion 1: `check criterion-1: 0` on cb5bd8c84c, the condition cases and red logs are in plan.md, and the 11-string describe runs in it.
- `akrogon verify` is green on cb5bd8c84c (report). No `AREA.md` is in the diff. `integrations/lens/README.md` and `verify-closures.md` make no single-string claim, so no documented Lens behavior changed beyond F1.
