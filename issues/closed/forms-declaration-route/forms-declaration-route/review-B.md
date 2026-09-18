# Review B: forms-declaration-route

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` · Reviewed head: `233aa74ee`

## Findings

None blocking.

## Verification evidence

- Diff inspected end-to-end against plan D1–D8, design interfaces/exclusions, and done-criteria 1–6.
- `finalize/forms-declaration.md`: frontmatter carries `workspace` + `form_entries_log` required inputs, `outputs_written` = `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, `outputs` = `log_path`; merge semantics match `forms-config.md:79-82` (keyed by `action`/`source`, replace-on-match, never drop outside entries, no file on empty input).
- `page-assembly-finalize.md`: `forms.yaml` removed from Step 9, Step 11 return block, Output section, and checklist; `form_entries` added to `outputs:`; `outputs_written` untouched (parity preserved — the root-cause fix).
- `SKILL.md`: `routes: finalize/forms-declaration` resolves via `resolveRouteEntries` and satisfies `blueprint-phase-split` (c); `context_loading` entry present; catalog row added.
- All five blueprints: step inserted between `development-page-assembly-finalize` and `development-render-verify` with `scope: forms-declaration`, `route: finalize/forms-declaration`; `*-page-render-handoff` retargeted to the new adjacent boundary; new `*-assembly-forms-handoff` rows classify the new phase `blocking` (PCC-LBW-030, NBW-041, ECOM-041, LAND-030); artifact-endpoint rows (`image-slot-coverage`, `consent-lifecycle-closure`, etc.) correctly left on their original endpoints.
- `formatBlockMessage`: lists live window `handoff_path`s via `listDeclaredOutputWindowHandoffPaths` (sorted, expired pruned — same discipline as `matchDeclaredOutputWindow`) and asserts `owning_route=none`; meta key change `declared_output_window` → `declared_output_windows` has no other readers (grep-verified).
- Test updates are functional, not wording-only: verbatim message assertion updated, new windows-listing case added, phase counts/indices bumped +1 for the inserted phase (LBW 45→46, LAND 32→33, `url-indexing` 44→45, effective 46→47, LAND `deployment-prep` 27→28).
- `checksums.json` regenerated last; `scan-skill-shape` T-LIVE green after the `context_loading` entry was compressed to one line (501→500).
- Worker 1's `validateHandoffSchema` exercise: `valid: true`, no `output-parity-mismatch`, no `phase-route-unknown` — parity and route resolution proven in-repo.
- Checks rerun by me post-commit: `bun run hooks:selftest` 1442 pass / 0 fail; `bun run hooks:parity` 13/0; `bun run contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warnings only); `bun run hooks:typecheck` clean.
- No `AREA.md` files in the diff; no doc surfaces reference `page-assembly-finalize` as the `forms.yaml` writer outside the edited files (grep-verified).

## Notes (non-blocking)

- The batch→finalize `form_entries` collection channel remains pre-existing/unspecified — recorded as the plan's open limitation, not introduced by this diff.
- `windows=` list is comma-joined; cosmetic only.
- Consumer-run evidence for criterion 5 (form-bearing blueprint producing `forms.yaml`, empty-run no-write, merge replace/retain) is declared unverified in the report and belongs to consumer validation, matching the design's verification interpretation.

## Verdict

`ready`
