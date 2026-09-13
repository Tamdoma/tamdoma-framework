# Brief 3: compute-content-batch-assignments rewrite

## 1. Goal

Rewrite `subroutines/prep/compute-content-batch-assignments.md` so it consumes prepass outputs instead of gating on them, and partitions work into script families vs agent units. Plan D4. Leaf criteria 1 (HALT removal), 2 (assignment split), 5 (fixture-visible outcome).

## 2. Acceptance criteria

1. The `navigation.json` HALT phase gate is removed; the doc instead declares `src/data/shared/navigation.json` and `src/data/shared/site-chrome.json` as consumed inputs produced by `prep/shared-data-prepass` (a missing input is an ordinary absent-input condition, not a phase gate).
2. Step 1 classifies pages into `custom` (agent extraction), `family` (script extraction, grouped by template type from `composition_maps_path/templates/`), and `secondary`.
3. `_content-batch-assignments.yaml` gains a `script_families` section mapping each family name to its page slugs — the work list `extract-template-family.ts` consumes. Agent `batches` contain only CUSTOM pages plus one `review` unit per family (unit_type distinguishes `page` vs `review`).
4. `manifest.yaml` `units:` covers agent units only (CUSTOM pages + review units); script-extracted pages are not manifest units.
5. The doc's example shows the three-family + one-CUSTOM case yielding one agent extraction unit and one review unit per family.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — the file being rewritten
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — sibling shape
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — the `unit_ids` join contract that must keep working
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`: frontmatter description updated (consumes prepass outputs, splits script vs agent work); Phase Gate section replaced by an Inputs-consumed note; Step 1 gains the three-way classification; Step 3 partitions only agent units; Step 4 YAML gains `script_families`; Step 4.5 manifest covers agent units only; validation checklist updated.

## 5. Do-not

- Do not change the `_content-batch-assignments.yaml` output path — only `_batch-assignments.yaml` moves lanes (brief 4).
- Do not remove `unit_ids`/`page_ids` keys or the `make-batch-handoffs.sh` join contract.
- Do not edit `content-extraction.md`, the script, SKILL.md, or blueprints — other units own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read the current doc and `make-batch-handoffs.sh`.
2. Rewrite the doc per criteria 1–5.
3. Run the changed-test command.

Advisory size: 1 file, under 12 turns.

## 7. Commands

`: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria verified; changed-test output pasted.

Changed files and reasons: `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — rewritten per criteria 1–5: Phase Gate replaced by an Inputs-consumed note declaring `src/data/shared/navigation.json` and `src/data/shared/site-chrome.json` as `prep/shared-data-prepass` outputs (absent input, no HALT); Step 1 classifies `custom`/`family`/`secondary`; Step 3 partitions agent units only (CUSTOM + SECONDARY `page` units plus one `review-<family>` unit per family); Step 4 YAML gains `script_families` (family → page slugs, the `extract-template-family.ts` work list); Step 4.5 manifest covers agent units only with `unit_type` `page`/`review`; example shows three families + one CUSTOM page yielding one extraction unit and three review units; validation checklist updated. `unit_ids`/`page_ids` and the `make-batch-handoffs.sh` join contract unchanged; output path unchanged.

Tests run: `: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` — hooks:parity 36 pass / 0 fail; contracts:verify `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio subroutine frontmatter only, unrelated to this change).

Known limitations: `dev-extract-batch` SKILL.md `batch.units` currently maps only `page`; `review` units have no injected subroutine until another unit adds the mapping (SKILL.md is out of scope here). The review-unit `path` convention (`reviews/<family>-review.md`) is defined by this doc for the first time.

Unverified criteria: none
