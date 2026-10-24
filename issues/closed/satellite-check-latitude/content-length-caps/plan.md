# Plan: content-length-caps

Debate is off (`debate: "no"`); this plan is written directly from the brief and design.

## Decisions

- D1: Drop the 180-character `meta_description` cap in both checkers and both schemas. Keep `typeof string && length > 0`; a missing or empty description still produces `meta_description_missing_or_invalid` at `assemble-page.ts:399` and `verify-network.ts:526`.
- D2: Drop the disclaimer count cap (C11, count only): delete the `disclaimer_sentence_count` finding block in `assemble-page.ts` (~lines 419–423, including its stale "at most one marked sentence" comment) and `disclaimer_sentences.maxItems` in `data/page-evidence.schema.json`. Keep verbatim body presence (`disclaimer_sentence_absent`) and `disclaimer_body_sha256` (`disclaimer_body_sha256_mismatch`, plus `dependentRequired`).
- D3: Remove the limits from instruction prose so it matches the checkers: `subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md` (`1-180 chars` → non-empty), `subroutines/shared/disclaimer-instruction.md` ("at most one" sentences in both places), and `write-satellite-content/SKILL.md` line 106's "at most one marked disclaimer sentence" cell. Page-kind files only point at `shared/disclaimer-instruction.md` and carry no restatement.
- D4 (open questions resolved): `test-audit-technical-seo`'s meta-description triage flags >160 chars as a `warning`/`review-needed` ingest fact, never a halt (`subroutines/validation/spider-findings-triage.md:93`); `dev-render-satellite` prints the description with no length check. This is reported only, not changed. `markedDisclaimers`/`repeatFindings` iterate sentence arrays, so >1 marked sentence is handled (cross-site repeat still fires on identical sentences across sites, which is intended). No recorded spine replays these repair files: no recordings exist under `write-satellite-content`/`write-satellite-batch`, and the recorded chain steps (plan, design, design repair, display-copy) do not load `repair-*.md` or `disclaimer-instruction.md`.

## Read first

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (lines 389–433)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (line 526, `markedDisclaimers` ~1129–1148)
- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` (line 50)
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` (lines 32, 70–77)
- `.claude/skills/write-satellite-content/subroutines/shared/disclaimer-instruction.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md`
- `.claude/skills/write-satellite-content/SKILL.md` (line 106)

## Needed interfaces

None. No signature, schema-shape or finding-kind changes; `meta_description_missing_or_invalid`, `disclaimer_sentence_absent` and `disclaimer_body_sha256_mismatch` stay and keep their repair kinds (`review`, `paragraphs`).

## Waves

### Wave 1 — one unit, serial-solo

All owned paths touch a single coherent change; a second unit would re-touch the same test and instruction surfaces.

- Owns: `scripts/assemble-page.ts`, `scripts/verify-network.ts`, `data/page-frontmatter.schema.json`, `data/page-evidence.schema.json`, `subroutines/shared/disclaimer-instruction.md`, `subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md`, `SKILL.md`.
- Shared test resource: none beyond the leaf tests already committed (`ebfcefe1b`).
- Depends on: the committed test pin (`ebfcefe1b`).

Steps:
1. `assemble-page.ts`: drop `|| draft.meta_description.length > 180` at line 399 and the `disclaimerSentences.length > 1` block (~421–423); fix the "at most one marked sentence" comment.
2. `verify-network.ts`: drop `|| evidence.meta_description.length > 180` at line 526.
3. `data/page-frontmatter.schema.json` and `data/page-evidence.schema.json`: delete `maxLength: 180` on `meta_description`; delete `maxItems: 1` on `disclaimer_sentences`.
4. `subroutines/shared/disclaimer-instruction.md`: restate the rule as verbatim presence plus matching hash, no count cap.
5. `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`: `meta_description` instruction becomes "non-empty" (drop `1-180 chars`).
6. `SKILL.md` line 106: drop "at most one marked disclaimer sentence" from the outputs cell.

Doc checklist: `subroutines/shared/disclaimer-instruction.md`, `subroutines/targeted/repair-links.md`, `subroutines/targeted/repair-paragraphs.md`, `subroutines/targeted/repair-review.md`, `write-satellite-content/SKILL.md` — one edit each per step 4–6. No agent files affected.

## Criterion evidence

Criterion 1 — long non-empty `meta_description` assembles and verifies; empty/missing still flagged:
- Proof: `akrogon run-check --name 'caps-assemble' -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — tests "a meta_description over 180 characters assembles clean" and "a empty/missing meta_description refuses with meta_description_missing_or_invalid". Boundary: `assemble-page.ts` evidence-draft check plus both compiled schemas. Size: seconds. Rerun trigger: any edit to the named files.
- Proof: `akrogon run-check --name 'caps-verify' -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — test "a long evidence meta_description verifies clean; an empty one flags meta_description_missing_or_invalid". Boundary: `verify-network.ts:526`. Size: seconds.
- Schema boundary: `akrogon run-check --name 'caps-schemas' -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — "page-evidence schema accepts a meta_description over 180 characters".
- Intended-red on base (commit ebfcefe1b): assemble fails with `meta_description_missing_or_invalid: meta_description` for the >180 case; verify flags page-01 the same; schemas fail `maxLength: 180`/`maxItems: 1` (log `check-caps-assemble-1792836661900`, `check-caps-verify-1792836667449`, `check-caps-schemas-1792836666747`).

Criterion 2 — two verbatim marked disclaimer sentences with matching hash assemble; absent sentence and stale hash still refuse:
- Proof: same `caps-assemble` command — "two marked disclaimer sentences verbatim in the body assemble" (was the refusal pin, now expects `ASSEMBLY_OK` path, `disclaimer_sentences: [one, two]` in evidence and schema validation true) alongside kept "absent from the session body refuses" (`disclaimer_sentence_absent`) and "hash not matching refuses" (`disclaimer_body_sha256_mismatch`). Intended-red on base: `disclaimer_sentence_count: 2`.
- Schema boundary: same `caps-schemas` command — "page-evidence schema gates disclaimer_sentences on disclaimer_body_sha256" now asserts two sentences validate and the missing-hash case still fails.

Criterion 3 — no instruction states either limit:
- Proof: `akrogon run-check --name 'caps-docs' -- bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` — new test scans `SCANNED_PROSE` (SKILL.md, quickref, phases, shared instructions, every targeted subroutine, write-satellite-batch/SKILL.md) for `\b180\b` and "at most one … disclaimer" phrasing. Intended-red on base: flags `write-satellite-content/SKILL.md` (log `check-caps-docs-1792836675116`).

Open limitation: `test-audit-technical-seo` still reports a >160-character meta description as an informational review-needed finding in its own audits — a separate skill's audit fact, not this leaf's check; left unchanged per design.
