# Position

This is a real, framework-owned blind spot and the seed's two-touchpoint framing is correct: the pipeline is style-complete but depth-blind. I support shipping both halves as one cohesive issue, because they share one concept ("which fields carry depth") and the acceptance criteria are coupled — splitting them would leave the operator's "passes the gate = good content" model still broken at one end.

The fix should be **additive and degrade-gracefully**, never a new blocking surface. Two facts from the live surfaces shape my position:

1. The logging contract already exists but is inert. `prep/extract-unit-specs` states the CRITICAL contract "Every `inputs.*` field must be populated from source data. If data is missing: Log which field is missing, Set field to `null` with a note" (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, lines 564–567), but nothing verifies the log fired and the template literally shows `category_description_points: ["[p1]"]`, so an empty array passes as populated. We are enforcing an existing promise, not inventing a new one.
2. The gate is strictly binary. `run-content-quality.md` defines only PASS (exit 0) / FAIL (exit 1, blocking) / HALT (exit 2) (`.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`). There is no advisory tier, and the gate ingests only `deliverable_dir` markdown — it never sees specs or the manifest. So the operator's chosen Hybrid floor necessarily adds a new gate input plus a deliverable→spec mapping, and the advisory must ride on PASS so it cannot block downstream phases.

# Recommended Direction

**A. Prep-side depth-gap logging (`extract-unit-specs`).** Add one additive scan step before the Step 7 return. For each unit, walk the incident-set fields for its `unit_type` (`category_description_points`; `product_features`/`product_specifications`; `comparison_criteria`; `solution_fit`; `industry_challenges`; `content_research`) and classify each: `null` → info ("no data source"); `[]`/empty → warning ("source consulted, returned nothing"). Append a structured **DATA GAPS** block to the existing Step 7 summary (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`). No new artifact — the return summary is the visible "prep execution log," and it already runs before `init-manifest` and batch dispatch (`.claude/skills/write-content/subroutines/prep/init-manifest.md`). Document the `null`-vs-`[]` distinction inline in all three spec-template comment blocks. No writer-subroutine edits; no value mutation.

**B. Gate-side advisory depth check (`test-content-quality`).** Add a deterministic per-file word-count check to the existing runner path (`.claude/skills/test-content-quality/SKILL.md` Step 2). Compute the effective floor as `target_word_count` when the matching spec supplies it, else the page-type constant. Emit a new non-blocking `advisory` severity into `report.json`/`report.md`; exit code stays 0 and FAIL is never triggered by depth alone, preserving the gate's binary blocking contract for genuine violations (`.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`).

**C. Resolving the open knobs (my recommendations):**

- **Floor table home (knob 1):** put the page-type constant floors in a skill-local `test-content-quality` kit constant. Only the gate reads them; promoting to `.claude/skills/_shared/constants/` is premature until a second consumer exists (YAGNI). Mirror the existing skill-local constant shape rather than inventing a new format.
- **Spec ingestion (knob 2):** add one **optional** `unit_specs_path` to the content-quality handoff. Map each deliverable `*.md` to its spec by `output_relpath`/`unit_id`. When `unit_specs_path` is absent, the spec is missing, or `target_word_count` is `null`, fall back to the page-type constant. Optional + graceful fallback keeps every existing handoff valid and every existing fixture passing.
- **Below-target threshold (knob 3):** flag when actual `< round(0.6 × target_word_count)` for the calibrated path, and `< page_type_constant` for the fallback path. A fraction (not the raw target) avoids flagging pages that land just under a competitor-derived target; 0.6 is a documented, single-point tunable.
- **Advisory shape (knob 4):** one `advisory` severity, reported per-file with line/excerpt like other findings, aggregated separately from blocking violations in the report summary.

# Risks

- **False positives on legitimately thin page types** (e.g., `commerce-functional`, legal). Mitigated by scoping the prep warning to incident-set fields and by making the gate check advisory-only; also by giving such page types a low or absent constant floor.
- **Gate↔prep coupling.** Feeding specs into a finished-markdown validator erodes a clean boundary. Mitigated by making the input optional with constant fallback, so the gate still runs standalone.
- **Deliverable→spec mapping drift.** If `output_relpath` and the on-disk path diverge, the calibrated path silently falls back to the constant. Acceptable (advisory), but the report should note when it fell back so a missing mapping is visible rather than hidden.
- **Fixture maintenance.** New advisory fixtures must assert exit code 0, or a regression could turn depth into a blocker. Call this out explicitly in the implementation checklist.
- **Threshold bikeshedding.** 0.6 is a guess; keep it a single named constant so synthesis/implementation can tune it without code churn.

# Simpler Alternative

**Prep-only (Workstream A) shipped first, gate floor deferred.** The logging warning is the cheapest, lowest-risk half: no new gate input, no spec mapping, no advisory-severity concept, and it catches the gap *before* expensive batch writing — exactly where the four category pages went wrong. If scope or time pressure appears, ship A alone and treat B as a fast follow. The operator chose Hybrid for B, which is the most capable but also the most plumbing; A delivers most of the early-warning value at a fraction of the cost. I do **not** recommend the constants-only variant of B (operator already rejected it in favor of Hybrid), but constants-only would be the fallback if the spec-ingestion plumbing proves heavier than expected during implementation.

# Checklist

- [ ] `extract-unit-specs`: add incident-set depth-gap scan keyed by `unit_type`; classify `null` (info) vs `[]`/empty (warning).
- [ ] `extract-unit-specs`: append DATA GAPS block to Step 7 return summary; no halt, no new artifact, no value mutation.
- [ ] `extract-unit-specs`: document `null`-vs-`[]` distinction in all three spec-template comment blocks.
- [ ] `test-content-quality`: define page-type constant floor table (skill-local kit constant).
- [ ] `test-content-quality`: add optional `unit_specs_path` handoff input + deliverable→spec mapping by `output_relpath`/`unit_id`.
- [ ] `test-content-quality`: compute effective floor (0.6 × `target_word_count` when present, else constant) and emit non-blocking `advisory` findings; exit code unchanged.
- [ ] Fixtures: below-constant advisory, below-target-fraction advisory, above-floor pass, missing-spec graceful fallback (with report note), intentionally-thin page-type non-flag.
- [ ] Regression: all existing `test-content-quality` fixtures pass unchanged; advisory fixtures assert exit 0.
- [ ] `bun run hooks:typecheck` and relevant `framework:verify` lanes pass.
- [ ] `.claude/docs/reference-index.md` rows added/updated for new/changed files.

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent planning position.

## Addendum Log

- 2026-05-28 — Independent planning position written after the operator grill pass (Hybrid floor, incident-set warn scope). Did not read `codex.md` (scaffold).
