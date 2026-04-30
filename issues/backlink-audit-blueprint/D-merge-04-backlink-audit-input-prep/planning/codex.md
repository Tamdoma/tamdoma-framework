# Position

Codex supports the planning direction: make input-source choice an explicit preflight decision, persist that choice in `manifest.json`, and split validation into source-specific doctors instead of letting downstream backlink routines guess whether they are reading Ahrefs API output or user CSV exports.

The plan should advance, but only after correcting two implementation-contract details that would otherwise make the issue harder to execute cleanly:

1. The issue is now five-subroutine scope, not four-subroutine scope. `justification-gate` is part of this issue after the [16] back-edit, so every checklist, registration item, and acceptance criterion should consistently say five.
2. The target subroutine paths should follow the live dispatcher contract: flat two-segment files such as `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/input-source-select.md`, not folder-style `subroutines/prep/input-source-select/SUBROUTINE.md`. The current `meta-update-skill-subroutines` contract requires exactly `<partition>/<name>` IDs and writes `subroutines/[partition]/[name].md`.

Behaviorally, `input_source` should be the single canonical mode switch. A string enum with `ahrefs-api` and `user-csv` is the right shape because it keeps downstream dispatch readable and avoids a boolean that would become misleading when another source is added later. API must remain the default selection; CSV must be an explicit user choice.

The source-specific doctors should not be merged. `ahrefs-credentials-doctor` validates external access and quota; `csv-ingest-doctor` validates local artifact presence and headers. These are different boundary checks with different failure evidence, and separating them keeps the downstream [05] data-pull issue from inheriting mixed API/CSV assumptions.

`target-resolution` belongs in this prep issue because every later issue needs a normalized target and site vocabulary. The [16] back-edit makes `target_site_tokens` a real precondition for toxicity tiering, so it should be collected here rather than discovered late inside the classifier. The plan should be explicit that an empty `target_site_tokens` block is invalid, not a best-effort warning.

`justification-gate` also belongs here, but it should stay non-blocking exactly as written. The gate is an analyst accountability record, not a permission check. It should record whether disavow analysis is justified and let downstream report/disavow outputs surface caveats when the analyst proceeds under `unjustified-with-override`.

# Recommended Direction

Proceed with the five-subroutine preflight design, with these planning edits before synthesis or I-draft:

- Change all deliverable paths to the flat dispatcher-compatible form:
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/input-source-select.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/justification-gate.md`
- Keep the registered subroutine IDs as:
  - `prep/input-source-select`
  - `prep/ahrefs-credentials-doctor`
  - `prep/csv-ingest-doctor`
  - `prep/target-resolution`
  - `prep/justification-gate`
- Require complete `meta-update-skill-subroutines` specs for each subroutine. Do not hand-create undocumented procedure files and then patch the skill table manually.
- Make `manifest.json` the single handoff surface for:
  - `input_source`
  - normalized target identity
  - `preflight_doctor_status`
  - `target_site_tokens`
  - `toxicity_window_days`
  - `disavow_justification`
- Keep CSV preflight limited to target exports: `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`. Competitor CSV verification should remain in [07].
- Resolve the Ahrefs quota minimum before implementation. The current phrase "sensible default" is too loose for a blocking external doctor. The implementation plan should either name the default threshold directly or require an explicit configured value and halt when it is missing.
- Update the stale technical SEO reference. This worktree does not contain `.claude/skills/test-audit-technical-seo/subroutines/seo-spider-preflight/SUBROUTINE.md`; the closest live setup precedent is `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, plus the flat subroutine files under `subroutines/<partition>/<name>.md`.

Suggested preflight order:

1. `prep/input-source-select` records `input_source`.
2. `prep/target-resolution` normalizes the target, site slug, and per-target vocabulary.
3. Source-specific doctor runs:
   - `prep/ahrefs-credentials-doctor` for `ahrefs-api`
   - `prep/csv-ingest-doctor` for `user-csv`
4. `prep/justification-gate` records the disavow-analysis justification state.

This order keeps the source choice first, ensures all later logs and blockers can name the normalized target, and still keeps API credential/quota validation early enough to prevent a doomed live pull.

# Risks

High: The path model in the planning brief is currently wrong for the live registration system. If implementation follows `SUBROUTINE.md` folder paths, the new procedures will not match the dispatcher-compatible flat structure used by `meta-update-skill-subroutines` and `test-audit-technical-seo`.

High: The quota threshold is underspecified. A doctor that "reads from constraints or uses a sensible default" can produce inconsistent pass/fail behavior. Because quota is a blocking condition, the threshold must be explicit in the implementation contract.

Medium: `target_site_tokens` could become a vague catch-all if the subroutine does not say which fields are analyst-authored versus mechanically derived. The safest contract is to require the block, require non-empty values where downstream [16] needs them, and halt when the analyst has not supplied enough target vocabulary.

Medium: The plan currently says the API dry run runs "immediately" after source choice, but CSV folder validation and later logs benefit from already-normalized target identity. Running target resolution before the source-specific doctor is a small sequencing change that improves traceability without changing the user-facing first question.

Low: `justification-gate` could be mistaken for a compliance blocker. Its status enum and downstream caveat-banner contract should be repeated in the implementation plan so implementers do not convert it into a hard stop.

# Simpler Alternative

The minimal viable version would create only three subroutines:

- `prep/input-source-select`
- `prep/source-doctor`
- `prep/target-resolution`

`source-doctor` would branch internally between API and CSV checks.

I do not recommend that path. It saves two files but creates a multi-mode doctor with mixed failure semantics, exactly where the blueprint needs a clean boundary. The five-subroutine version is slightly more verbose but simpler to test and easier for downstream issues to dispatch against.

# Checklist

- [x] Read `planning/plan.md` without reading `planning/claude.md`.
- [x] Verify the live target skill currently has no backlink prep subroutines.
- [x] Verify `meta-update-skill-subroutines` requires two-segment subroutine IDs and flat `subroutines/[partition]/[name].md` paths.
- [x] Verify the technical SEO reference in the brief is stale in this worktree.
- [x] Evaluate the mode flag shape.
- [x] Evaluate API and CSV doctor separation.
- [x] Evaluate `target_site_tokens` and `toxicity_window_days` placement.
- [x] Evaluate the non-blocking `justification-gate` contract.
- [x] Await Claude's independent planning position.
- [x] Write Codex rebuttal after Claude's independent position exists.

## Rebuttal Addendum

Claude and Codex are aligned on the important product contract: `input_source` should be a string enum, API should be the default, CSV preflight should verify only target CSVs, the source-specific doctors should stay separate, `target_site_tokens` must not be empty, and `justification-gate` should warn and record rather than block. That means synthesis should not reopen the core shape of the feature.

The main correction I still want carried into synthesis is the live subroutine path contract. Claude's independent position describes each artifact as a `SUBROUTINE.md` file and includes examples headed "each `SUBROUTINE.md`." That is consistent with the current planning brief, but it is not consistent with the live `meta-update-skill-subroutines` contract in this worktree. The registration skill requires two-segment IDs and writes flat files at `subroutines/[partition]/[name].md`. If implementation follows Claude's path examples literally, the files may be well-written but not dispatcher-compatible. The synthesized plan should replace the folder-style deliverables with flat paths and keep the IDs as `prep/input-source-select`, `prep/ahrefs-credentials-doctor`, `prep/csv-ingest-doctor`, `prep/target-resolution`, and `prep/justification-gate`.

I agree with Claude that `target-resolution` is not trivial, especially because empty `target_site_tokens` would poison [16]. I do not think the plan should say "mirror `seo-spider-preflight` exactly" without qualification, because that referenced file does not exist in this worktree. The safer synthesis wording is: reuse any existing target-normalization logic if a live helper exists; otherwise document the normalization rules directly in `prep/target-resolution` and verify they match the current technical SEO setup behavior where applicable. The stale reference should become a planning risk, not an implementation instruction.

Claude's re-entrant preflight point is worth adopting, with a narrow scope. `input-source-select` should be idempotent when `manifest.json` already contains a valid `input_source`, but it should not silently switch sources based on stale raw files or a half-populated manifest. Reuse should be explicit: read the existing value, confirm or require an explicit reset, then proceed. This preserves the user's audit trail without re-prompt churn.

On dispatch order, Claude follows the brief's "doctor immediately after source choice" shape. That is right for API mode, because the credential/quota doctor does not need target normalization. CSV mode is less clear: the CSV path in the brief includes `seo/<site-slug>/backlink-pulls/<timestamp>/raw/...`, and `site_slug` is normally produced by `target-resolution`. Synthesis should resolve this instead of leaving it implicit. Either CSV doctor receives `site_slug` and pull root as required handoff inputs, or `target-resolution` runs before `csv-ingest-doctor` in CSV mode. I still prefer resolving the target before CSV validation unless the implementation plan names an existing pre-resolved `site_slug` input.

On quota threshold, Claude favors configuration and warns against hardcoding. I agree that the threshold should be changeable, but the implementation contract still needs a deterministic source of truth. A blocking doctor cannot depend on a vague "skill config or constraints block" if neither exists yet. The synthesized plan should require either a named default in the skill contract or a required configured value that halts when missing. "Configurable" is good; "unspecified" is not.

Claude's CSV header validation risk is also useful. Synthesis should say required-column presence, not exact full-header equality or column order. That keeps the doctor strict enough to protect [05] while avoiding false blocks when Ahrefs adds columns.

Net: Claude's position strengthens the plan around user prompts, idempotence, and downstream caveats. Codex's path-contract objection remains the largest execution blocker. Synthesis should merge Claude's behavioral detail with Codex's dispatcher-compatible file layout and an explicit decision on quota source and CSV-mode ordering.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-04-30: Codex independent planning position written from `planning/plan.md` and live repo context only. Key amendment: keep the five-subroutine behavior, but correct the deliverable path model to flat dispatcher-compatible `subroutines/prep/*.md` files before implementation planning.
- 2026-04-30: Codex rebuttal addendum written after reading Claude's independent planning position only. Codex agrees with Claude's behavioral contract but asks synthesis to fix the flat subroutine path model, stale target-resolution reference, quota source, and CSV-mode ordering ambiguity.
