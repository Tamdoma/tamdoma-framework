# Brief 4: writer docs, anatomies fixture, two-geography providers fixture

## 1. Goal

Require `providers_path` across writer docs, write the dossier-driven review prose rules, and ship fixtures the tests weave from. Plan decisions D6 (docs half), D8.

## 2. Numbered acceptance criteria

1. SKILL.md required inputs gain `providers_path` ("Path to `00-network/providers.json`."); the subroutine catalog key-inputs for the three review kinds mention provider context. `preflight.md`, `per-site.md`, `post-weave.md`, and `dry-run-feasibility.md` frontmatter required inputs gain the same key.
2. `preflight.md` procedure parses and validates the dossier: absent path halts `MISSING_INPUT`, malformed shape halts `PROVIDERS_SCHEMA_INVALID`.
3. `per-site.md` derives per-page provider context from the site's geography (sitemap `provider_name` record for `provider_review`; `ranking.order`, from sitemap `providers` when present else the dossier, for `topn_list`/`comparison`) and derives `proper_noun_allowlist[]` for review kinds as geography provider names plus persona credentials/affiliations, dossier cities, and `Google`.
4. `post-weave.md` runs `UNSOURCED_NUMBER`, `UNKNOWN_PROPER_NOUN`, `METHODOLOGY_NOTE_MISSING` on the written page bytes for review kinds before the run completes.
5. `page-kind-provider_review.md` splices the geography record (`facts[]`, `google_rating`, `google_review_count` with `source_url`/`observed_at`); prose rule literal: a number, date, or named credential about a provider appears only with its `source_url` in the same sentence or a footnote line `Source: <url>, <observed_at>`; client `verdict` states `ranking.criterion`, direction, and the client's evidence value; null values are described as unavailable, never printed. `page-kind-topn_list.md` and `page-kind-comparison.md` splice all ordered providers the same way with `methodology-note` a required section naming `ranking.criterion`, the client's evidence value, and its source; competitors get no claim beyond sourced facts.
6. `test/fixtures/page-kind-anatomies.example.json` moves `methodology-note` from optional to required for `topn_list` and adds it to required for `comparison`; the fixture still validates against the anatomy schema.
7. New `test/fixtures/providers.json` holds two geographies (distinct `target_city` values, disjoint provider names and disjoint numeric values/sources), each satisfying every D5 invariant with the client strictly best; `loadProvidersDossier` from brief-3 loads it clean.

## 3. Read-first list

- `.claude/skills/write-satellite-content/SKILL.md` (inputs, catalog table)
- `.claude/skills/write-satellite-content/subroutines/validation/preflight.md`
- `.claude/skills/write-satellite-content/subroutines/phases/per-site.md`
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md` (template to extend to the other two)
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` (topn_list, comparison entries)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`loadProvidersDossier` from brief-3, for criterion 7 verification only)
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- Doc edits per criteria 1-5; keep `layout_plan_path` lines byte-identical (parallel leaf owns them).
- Anatomies fixture edit per criterion 6 (two arrays only).
- New `test/fixtures/providers.json` per criterion 7. Suggested cities: `Phoenix` (client best on `google_rating` desc) and `Tucson` (distinct names/numbers); use `.example` URLs and `2026-09-01` observed dates.
- No code changes, no test-file changes.

## 5. Do-not, reasons and exceptions

- Do not edit `page-kind-anatomies.schema.json` (workspace schemas); reason: shape-generic, D8 keeps it unchanged; exception: none.
- Do not touch scripts, tests, map, or resolver (briefs 3, 5, 6 own them); reason: split ownership; exception: none.
- Do not drop or reword `layout_plan_path` anywhere; reason: parallel layout-plan-retirement leaf; exception: none.
- Do not change scope on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: schema file stays, code/tests/map/resolver stay with other briefs, layout lines stay, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Edit SKILL.md + the four subroutine manifests (criterion 1); mirror the exact `providers_path` key/description in all five.
2. Edit preflight, per-site, post-weave procedures (criteria 2-4).
3. Edit the three page-kind docs (criterion 5).
4. Edit the anatomies fixture; validate it against the schema with a throwaway ajv run and paste the result (criterion 6).
5. Write the two-geography providers fixture; verify with `bun -e` importing `loadProvidersDossier` and paste the clean load (criterion 7).
6. Run section 7 command.

Advisory size: about 10 files and under 36 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted ajv output, pasted loader output, and pasted section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
