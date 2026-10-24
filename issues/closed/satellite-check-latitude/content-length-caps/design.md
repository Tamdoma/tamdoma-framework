# Design: content-length-caps

## Binding decisions, verbatim

Source: `issues/chart/satellite-check-latitude/forks/content-caps.md`, Taken, A's pick under autopilot, 2026-10-24: change C10, C11 (count only) and C12; keep C8, C9, C13, C14, C15, C17. Reason: the three changed checks cost repair rounds for no visitor defect and touch no recorded stage; the kept ones guard a real defect (C8, C13, C14, C17), or their change forces a paid re-record (C9, C17's S1 caller) with no recorded failure. Rejected: B's wider removals (price, and C14/C17 guard real identity defects). Standing dissent: B on C8, C9, C14, C15 dilutor duplicates, C17.

Correction, A under autopilot, 2026-10-24T09:40Z (binding for C12 only): keep C12. `dev-render-satellite/header-measurements.json` holds sticky header heights measured from the chrome harness, whose fixture labels are sized to `MAX_LABEL_LENGTH` (`test/fixture-ctx.ts`). A longer label can wrap the nav and push the header past the measured offset, hiding content under it. The changed set is C10 and C11 (count only). Standing dissent: B and C proposed removing C12 before this evidence.

Source: `forks/test-pinning.md`, Taken: each leaf re-pins only its own checks' tests to function, keeps exact literals where exact propagation is the contract, and keeps every failing case for real breakage. Rejected: a general test sweep.

Excluded here: all contrast and renderer checks (owned by `declared-pair-parse`, `renderer-pair-release`, `homepage-chain-recording`); C8 body h1, C9 display lines, C12 nav labels, C13 body-link sentinel, C14 design uniqueness, C15 dilutor and passage literals, C17 `unknownProperNoun` stay unchanged.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: no model or outside stage and no live run. Proof is `write-satellite-content`'s own tests at the `assemble-page.ts` and `verify-network.ts` boundaries. Criteria 1 and 2 are behavior changes with a red-on-base test each, plus the kept failures. Writer and checker share one rule, so criterion 3 changes the instruction text to match the checkers. The instructions changed here are loaded by content repair phases, not by any recorded chain stage (A grep of `record-homepage-chain.ts` 2026-10-24: recorded steps are plan, design, design repair and display-copy), so no recording is invalidated. Open for the plan: confirm no other recorded spine replays these repair instructions.

## Leaf architecture

Owned surfaces:
- `write-satellite-content/scripts/assemble-page.ts`: the `meta_description` length test and the `disclaimer_sentence_count` finding.
- `write-satellite-content/scripts/verify-network.ts`: the second `meta_description` length test.
- `write-satellite-content/data/page-frontmatter.schema.json` (`meta_description.maxLength`) and `data/page-evidence.schema.json` (`meta_description.maxLength`, `disclaimer_sentences.maxItems`), which `assemble-page.ts` compiles and enforces on the final frontmatter and evidence (`FRONTMATTER_SCHEMA_INVALID`, `EVIDENCE_SCHEMA_INVALID`); keep required fields, types, minimum lengths and the disclaimer hash dependency (B,C).
- Instruction text stating either limit under `write-satellite-content/subroutines/` (and `write-satellite-content/SKILL.md` or `kit/` if they state it).
- Tests in `write-satellite-content/test/` that pin the removed limits.

Changed state: drafts with long descriptions or several disclaimers pass. Consumers:
- The renderer prints `meta_description` into the page head. Open for the plan: confirm no renderer or audit check (for example `dev-render-satellite` meta handling or `test-audit-technical-seo` rules used by the satellite audit) halts on description length; if one does, it is reported, not changed here.
- Disclaimer consumers: `verify-network.ts` `markedDisclaimers` and `sentenceRepeatPass` (B). Open for the plan: confirm both handle more than one marked sentence.
- Repair routing: the finding kinds stay; only their trigger narrows.

Kept: non-empty `meta_description`, verbatim disclaimer presence, `disclaimer_body_sha256`.
