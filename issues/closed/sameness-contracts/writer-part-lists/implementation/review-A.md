# Review — writer-part-lists (slot A, check.review)

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66`
Head: `e46bec218d`
Verdict: **ready** — no concrete defects.

## What the diff does

Test-first ordering held: `abf91c1a6e` plus citation commit `2535529727` land red ahead of every product commit (`f73d56c567`, `3bf10a5c52`, `e46bec218d`). 33 files, +314/-602.

- All 15 `page-kind-*.md` templates: `required_sections` / `optional_sections` / `body_link_host` lines and "Cover these parts" lists removed; duties restated as duties; never-host kinds keep the refusal; `topn_list` keeps the locked ranked-list heading duty; the emit rule now reads "where the planned anchor fits the page and the writing brief's client-link rule allows".
- `scripts/page-kind-parts.ts` deleted (-77); `assemble-page.ts` drops `partLabelsFor`, `normalizeLabel`, and the `part_label_heading` loop (-29); `verify-network.ts` `ITEM_KIND` entry removed; `page-kind-anatomies.schema.json` drops the three fields and `.example.json` drops them from all kinds; `repair-paragraphs.md` drops the `part_label_heading` repair line.
- `lanes/satellite.md` flags a missing duty against `direction.section_intents` instead of restoring a part; `quickref.md` `## Writing brief` gains the client-link placement rule stated once; `write-satellite-batch/SKILL.md` places the sentinel by that rule and drops the dead `per-site.md` pointer; `prep.md` states `required_facts` are facts, never stock wording.
- Tests rewritten to the new outcome: `direction-instructions.test.ts` carries mandate-absence asserts, per-kind duty patterns, a repo-wide mirror-name scan, and the lane/quickref/batch/prep rules; `assemble-page.test.ts` replaces the three refusal cases with the clean `## Who writes it` assembly case; `client-voice-spine.test.ts` and `content-weaver-contract.test.ts` assert the new behavior; fixture READMEs/meta.json consumer text updated without touching recorded bytes.

## Sweep evidence

`git grep` over HEAD for `part_label|PART_LABELS|page-kind-parts|required_sections|optional_sections|body_link_host|Cover these parts|host spot` outside `*.test.ts` and recorded fixture bytes: only the unrelated `multiple_body_link_hosts` finding string remains. Recorded transcript bytes legitimately retain old template text as captured output.

## Proofs

- `check review-direction: 0` (24 tests, mandate-absence + duties + mirror scan + lane/quickref/batch/prep)
- `check review-assemble: 0` (138 tests, assemble-page + content-weaver-contract)
- `check review-spine: 0` (186 tests, spine replay incl. untouched-capture clean assembly)
- `akrogon verify`: green, receipt `ec9ffdcc-ae81-4a87-84a6-710c246e71e2`

## Notes (non-findings)

- Plan notes naming `claim_code`/`ctaCopy`/`getTheme`/`prepare.ts` reference identifiers that exist in neither base nor head on this branch; the sole `page_kind` mirror was `page-kind-parts.ts`, deleted. Nothing to fix.
- Criteria 3–5 remain instruction-text proofs by design (Q3·3a, Q4·4a); no new detector added, per the binding decisions.
