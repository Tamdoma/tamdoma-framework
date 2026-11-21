# Review A: audit-blueprint

Base: `485fb20875ad76bb35002d299238322c1b251d73`
Reviewed head: `111157ac632c172624db4c2b91923d1454dd83ed`
Diff: 2 commits, 9 files, +1293 lines (all leaf-owned surfaces).

## Verdict: nits

## Verification evidence

Re-read on this head; all green runs are on `111157ac63`:

- `check checkpoint-attempt1: 0` — criterion 1: `resolveBlueprint('seo/live-site-audit')` resolves, preflight `approval_required` parsed, SKIP refused unrun and armed-gate, APPROVE advances to `live-audit-pull`.
- `check skill-tests-green: 0` — 74 pass across the skill's test dir on the final head (covers criteria 2, 3, 4, 6 e2e).
- `check instructions-attempt1: 0` — criterion 5 tokens.
- `check skill-scan: 0` — compliant=100, `test-audit-live-site` newly compliant; `check sections-scan: 0`.
- `check skills-typecheck: 0`.
- `akrogon verify` green on `111157ac63`, receipt `bf3ef80a-…-…` (leaf-scope `framework:verify:cheap`).
- Handoff drafts validated with the real `validate-handoff.ts` (my own check, run this review): setup handoff with `deliverable_dir` = `<audit-root>/<site-slug>` → VALID; pull and analysis handoffs with `inputs.run_dir` = `outputs.deliverable_dir` = the timestamped run folder → VALID; a `seo/...` (non-`.spec`) `deliverable_dir` correctly refused (run folder lives under `.spec/workspaces/seo/deliverables/`).
- Recorded reds cover the reachable condition violations: `red-approval`, `red-artifact`, `red-outdir`, `red-placeid`, `red-reuse`, `red-itemname`, `red-refusals`, `red-zeroitems`, `red-headerlines`, `red-headerlit`, `red-halttext`.

## What I checked

- Blueprint frontmatter against `blueprint-resolution.ts`/`phase-actor.ts`: `workspace_package: seo` + `workspace_scope: named` + `artifact_root: seo/` satisfies `validatePlacement`; `bindings:` resolves through `blueprint_binding` into manifest `required` keys; `approval_required` only on preflight; `actor: user` + `checkpoint` on the manual review.
- `variants.when` resolution: `activeRequiredEntries` reads `inputs[key] ?? draft[key]`; `draft.route` is set before manifest resolution, and `resolveReceivingManifest` reads the route's first subroutine entry — my subroutines declare their own `required` (`run_dir` for pull/analysis, five paths for setup), so routed dispatches get the right requirements. `outputs_written` `[run_dir]` placeholders resolve from `handoff.inputs`.
- `finalize-fix-list.ts` against criterion 3/4: refusals name the item id; zero items render; `header()` reads `inputs.json`/`plan.json`/`tasks/serp.json`/`chargesRows` — no literals; float noise rounded to 6 decimals (found during `red-headerlines`).
- Test-file trailer rule: `live-site-audit-e2e.test.ts` matches `test-files.ts`; the product commit carries `Test-Change:`.
- Docs/index: no `AREA.md` touched; no existing doc enumerates skills — nothing stale. Documented behavior change is additive only.
- Model-choice line: `plan.md ## Implementation notes` records criterion 5's reading; tests assert function checks only (id resolution, group enum, non-blank reason, valid sources), never the choice.

## Findings

### Nits

- **N1**: `checkItems` falls back to `item <index>` for an item with a missing or blank `id` instead of refusing. Consequence today: a model-written item without `id` renders as `**item 0**` and later refusals name the positional label — harmless today because the analysis instructions produce `id` on every item. Deferred because criterion 3 names exactly four refusals and the record check is contract-minimal. Promote evidence: a real `fix-list.json` carrying an id-less item where the positional naming confuses repair.
- **N2**: `## Handoffs` in `live-site-audit.md` binds `inputs.run_dir` and `inventory:` but does not name setup's `outputs.deliverable_dir` binding (`<audit-root>/<site-slug>` vs the audit root). Consequence today: none — `output-parity` exempts `.spec` paths and `outputs_written` anchors write authority under either binding; both validate. Deferred because the orchestrator's choice is harmless either way. Promote evidence: a dispatch that binds `deliverable_dir` outside both candidates.

### Fixes

None.

## Notes for B

- The `run_dir` handoff is contract text (blueprint `## Handoffs` + setup log line), same precedent as backlink's `resolve-run-identity` binding instructions; report records it as unexercised by a live dispatch.
- `report.md` claims no `produces:` needed; `generate-skill-deps` untouched — consistent with the literal-only `resolveDependencyEntry` reasoning in plan D3.
