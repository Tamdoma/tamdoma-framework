# Implementation report: forms-declaration-route

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` · Head: `233aa74ee` on `forms-declaration-route`

## Changed files and reasons

| File | Change | Decision |
|------|--------|----------|
| `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` (new) | Single-writer `forms.yaml` subroutine: inputs `workspace` + `form_entries_log`, `outputs_written` = `forms.yaml`, merge keyed by (`action`, `source`), no write on empty entries | D1 |
| `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` | Step 9 collects entries and emits fenced `form_entries:` YAML block in the log; `forms.yaml` dropped from return block, Output, checklist; `outputs` += `form_entries` | D2, N2, N6 |
| `.claude/skills/dev-build-astro/SKILL.md` | `routes` += `finalize/forms-declaration`, `context_loading` entry (`libraries: []`, single-line to stay under the 500-line scan threshold), catalog row | D3 |
| `.claude/skills/_shared/schemas/forms-config.md` | Single-Writer Rule names `finalize/forms-declaration` | D6 |
| `.claude/workspaces/website/blueprints/local-business-website.md` | `development-forms-declaration` step, index row, `page-render-handoff` retargeted, `assembly-forms-handoff` PCC-LBW-030 | D4 |
| `.claude/workspaces/website/blueprints/national-brand-website.md` | Same; PCC-NBW-041 | D4 |
| `.claude/workspaces/website/blueprints/ecommerce-website.md` | Same; PCC-ECOM-041, index uses file's `5c-forms` sub-number style | D4 |
| `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | Same; PCC-LAND-030 | D4 |
| `.claude/workspaces/global/blueprints/_template.md` | Step in example `phases:` block (`checkpoint: false` per N3) | D4 |
| `.claude/hooks/infrastructure/hook-state-tracking.ts` | `listDeclaredOutputWindowHandoffPaths(now?)`: sorted live `handoff_path`s, expired pruned | D5, N4 |
| `.claude/hooks/infrastructure/hook-state.ts` | Re-export | D5 |
| `.claude/hooks/validation/validate-orchestrator-work.ts` | `formatBlockMessage` emits `declared_output_windows[]` + `owning_route: 'none'` meta and appends `windows=<list|none> owning_route=none` | D5, N1 |
| `.claude/hooks/tests/declared-output-window.test.ts` | Verbatim assertion updated; new `block message lists active windows` case | D5 |
| `.claude/hooks/tests/phase-actor.test.ts` | Phase counts 45→46 (LBW), 32→33 (LAND) for the inserted phase | repair |
| `.claude/hooks/tests/hook-state.test.ts` | `url-indexing` indices 44→45 and 46→47 (effective) for the inserted phase | repair |
| `.claude/hooks/tests/user-phase-gate.test.ts` | `deployment-prep` index 27→28 (LAND) for the inserted phase | repair |
| `.claude/hooks/checksums.json` | Regenerated last | D7 |

## Commands run and results

- Worker 1 `bun -e` `validateHandoffSchema` exercise on a direct-mode `finalize/forms-declaration` handoff: `valid: true`, `errors: []`; `output-parity-mismatch` and `phase-route-unknown` both absent. Warnings only (nonexistent output parents, missing optional `business_data_path`).
- `bun run hooks:parity` — 13 pass, 0 fail (run by each worker and B).
- `bun run contracts:verify` — `contracts: ok`; 24 pre-existing `test-audit-backlink-portfolio` `outputs_written` warnings, unrelated.
- `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — 25 pass, 0 fail.
- `bun run hooks:selftest` — first run 7 fail (phase-count/index assertions + SKILL.md 501-line scan); after repairs: **1442 pass, 0 fail**.
- `bun run hooks:typecheck` — clean.
- `bun .claude/hooks/scripts/scan-skill-shape.ts` — `compliant=79 failures=0` after compressing the `context_loading` entry to one line.
- `bun .claude/hooks/scripts/generate-checksums.ts` — 212 checksums written, last hook-tree write.

## Repairs during B's full-suite run

- `scan-skill-shape` T-LIVE: `dev-build-astro/SKILL.md` hit 501 lines (threshold 500) → `finalize/forms-declaration` context entry compressed to `{ libraries: [] }`.
- `phase-actor`, `hook-state`, `user-phase-gate`: hardcoded phase counts/indices bumped +1 for the inserted `development-forms-declaration` phase.

## Known limitations

- The batch→finalize `form_entries` collection channel is pre-existing and unspecified (plan's open limitation): `dev-assemble-batch`'s fixed log format has no `form_entries` field. This leaf moves the write; finalize keeps collecting as before and now logs the result.
- `forms-declaration` merge semantics are doc-level (subroutine markdown); no executable merge test exists in-repo — the merge runs inside a consumer skill dispatch.

## Repairs

- **Review F1 (fix round 1):** committed `checksums.json` was stale for the three test files repaired after the first regeneration (`hook-state.test.ts`, `phase-actor.test.ts`, `user-phase-gate.test.ts`). Regenerated via `bun .claude/hooks/scripts/generate-checksums.ts`; `sha256sum` of each file now matches the registry. Before: `233aa74ee`; after: `593b01222`. Post-repair: `hooks:parity` 13/0, `contracts:verify` ok, `hooks:selftest` 1442/0.

## Unverified criteria

- Criterion 5's consumer-run half: a form-bearing blueprint producing `forms.yaml` through the new route with handoff validation passing, plus the empty-run/merge behaviors, is verified on a consumer checkout (same evidence class as the intake fix on d-r-maintenance-office-cleaning). In-repo evidence: the `validateHandoffSchema` exercise shows parity and route resolution pass, and `buildDeclaredOutputAuthority` yields `directory_roots` covering `forms.yaml`.
