# Brief U1 — dispatch + worker docs + halt removal

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u1` (all paths below are relative to it).

## 1. Goal

Retire the script/review dispatch lane and the shape-gate halts so every page unit is agent-extracted (plan D1, D2, D5, D6 wording). Proves brief criteria 1 and 5 (doc half).

## 2. Numbered acceptance criteria

- AC1: `compute-content-batch-assignments.md` partitions every resolved member (custom + all family members + secondary) into agent `page` units; no `script_families`, `review_for`, `review_only`, or script-before-agents ordering remains.
- AC2: `dev-extract-batch/SKILL.md` has no `review` reads lane and no `review_only` Turn 2 branch; Turn 2 extracts every unit and states the D6 rules (H2 kept, anchor comments excluded, hero by declared role, H1 never subheadline).
- AC3: `content-extraction.md` Mode A has no `SECTION_SHAPE_MISMATCH` HALT (step 3 + step 8); the block-gap WARN text stays as finding wording. Steps 2–4 dispatch wording matches all-agent dispatch.
- AC4: `extract-template-family.ts` has no `SECTION_SHAPE_MISMATCH` halt; mismatch no longer exits nonzero. `fail-shape-mismatch` fixture dir deleted.
- AC5: `finalize/coverage.md` Step 4 census (90%/50%) replaced by a pointer to the post-extraction check (`check-extracted-entries.js`) plus the approved mirror.
- AC6: `bun run test:extract-template-family`, `bun run skills:scan`, and the section-7 command all pass.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Steps 3–4.6, checklist)
- `.claude/skills/dev-extract-batch/SKILL.md` (whole file; frontmatter `reads`, Turn 1/2)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Steps 2–4, Mode A)
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (Step 4/4.1)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (around the halt near line 677; `detectShapeKind` stays for block `shape` labels)
- Copy this pattern: `candidate-binding-check` plan D8 doc-retarget style — one-line rule replacement, keep surrounding structure.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: nothing. Owned paths: the five files above plus deletion of `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/`. Shared test resource: none.
Binding facts: `batch-lane.ts` has no review/script special-casing (verified — no edit there). `component_map` input already exists on the prep subroutine; U1 text must say `context_paths` gains unit component `.astro` files resolved via `component_map` `astroComponent` joins, existing files only (plan Implementation notes 2026-10-08). U5 later edits `content-extraction.md` Step 4 region — U1 rewrites Steps 2–4 dispatch wording now; U5 builds on it.

## 5. Do-not, reasons and exceptions

- Do not touch `candidate-binding.js`, `log-facts.ts`, render-paragraph-coverage, write-content kit, spine tests, or `package.json` — sibling units own them; crossing causes cherry-pick conflicts. Exception: none.
- Do not delete `extract-template-family.ts` or its verifier — legacy Mode B and other suites still consume them (D5). Exception: none.
- Do not weaken the `check-batch-reads` keys (`spec_path`, `context_paths` on every unit) — batch preflight depends on them. Exception: none.
- Do not invent a new `unit_type` — review units are gone, everything is `page`. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: each exclusion above exists to avoid conflicts with sibling units (U2–U6 own those surfaces), to keep legacy consumers green, and to keep batch preflight intact; the only exception path is a revised brief from A.

## 6. Ordered steps

1. `compute-content-batch-assignments.md` (AC1): rewrite Step 3 (all-member agent units), Step 4 (drop `script_families`), Step 4.5 (manifest covers every member; `context_paths` gains component `.astro` rule), Step 4.6/5 counts, checklist. Grep `review_only|review_for|script_families` in the file → empty.
2. `dev-extract-batch/SKILL.md` (AC2): drop `review` from `reads`; rewrite Turn 2 (extract every unit; D6 rules; log facts); delete review outcome paragraph.
3. `content-extraction.md` (AC3): Mode A step 3 + step 8 (delete halts, keep WARN wording as finding text); Steps 2–4 dispatch wording (all-agent).
4. `extract-template-family.ts` + fixture (AC4): delete the halt block; delete `fail-shape-mismatch/` dir. Run `bun run test:extract-template-family` → green with fewer cases.
5. `finalize/coverage.md` (AC5): Step 4 census → check + mirror pointer (one short paragraph).
6. Run section-7 commands (AC6). Deliberate-break check: re-add a `review_only` line to the prep doc, confirm the AC1 grep goes non-empty, revert.
- Advisory size: 5 files + 1 deletion, under 24 turns.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun run test:extract-template-family` and `bun run skills:scan`
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold with pasted command results. A commit changing an existing test file matched by `src/test-files.ts` ends its message with a `Test-Change: <exact path> <source and reason>` trailer per changed old test file. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
