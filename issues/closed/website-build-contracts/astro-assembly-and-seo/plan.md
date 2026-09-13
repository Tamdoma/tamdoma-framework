---
issue: astro-assembly-and-seo
phase: plan.synthesis
slot: B
---

# Execution Plan: astro-assembly-and-seo

Synthesized directly from brief.md + design.md (debate: no). Design mechanisms M1–M6 and operator choices "6a"/"7a" are locked; where the design conflicts with repo reality, the design wins and the conflict is flagged in §4 for review.

## 1. Decisions

- **D1 — "Phase YAML" = subroutine frontmatter, not blueprint item_fields.** Blueprint phase entries have no schema'd `outputs` field (`.claude/schemas/blueprint.schema.yaml` allows only name/skill/checkpoint/actor/scope/parallelizable/parallel-with/inputs/route; the validator ignores undeclared fields). The enforceable outputs surface is the `outputs:`/`outputs_written:` frontmatter of `finalize/page-assembly-finalize.md`, consumed by `subroutine-registry.ts`/`validate-handoff-schema.ts`. Criterion 3 is satisfied by editing that frontmatter and deleting the LBW:934–941 prose. Adding `outputs:` to the blueprint phase entry is optional documentation only.
- **D2 — spa_mode is derived in `analytics/apply-config`, not input in `analyze-requirements`.** `arch-create-analytics-config` (phase 4e) runs before the Astro project exists (phase 5), so M6's "derive from astro.config.mjs" cannot work as written. `apply-config` already runs inside the built project; it detects `ViewTransitions`/`ClientRouter` in the layout template and writes `tracking.page_views.spa_mode` into `analytics-config.yaml`. `analyze-requirements` stops accepting spa_mode as input; `apply-config` drops the hardcoded `spa_mode: true` (~L180).
- **D3 — deployment-intake writes a partial deploy.yaml.** `project-deploy.schema.json` requires `_schema_version 2.0.0`, account_label, repo, worker, builds, go_live, but worker/builds regions are owned by later phases and `readProjectDeployOwnedProjection` requires `builds` on existing configs. Intake writes `deploy-accounts.yaml` fully and seeds `deploy.yaml` with `_schema_version`, `account_label`, `repo`, `go_live`; `emit-deploy-config`/`run-prep.ts` must tolerate the missing worker/builds regions instead of failing validation.
- **D4 — CSP single copy point is `emit-deploy-config`.** `analytics-config.yaml` holds the one CSP decision (`security.csp_hints`); `emit-deploy-config` copies that header set verbatim into the deploy artifact (deploy.yaml/`_headers`/wrangler). The CSP code in `deploy-core.ts` is the Lens review-csp contract — a different concern, left untouched.
- **D5 — BaseLayout emits bare `noindex` and suppresses canonical/og:url under `noIndex`.** Current template emits `noindex, nofollow` and an unconditional canonical (~L108 `<ViewTransitions/>` region). Criterion 4 requires robots meta only in the layout; the layout keeps `.indexability-intent.json`/`verify-archetype-intent`/sitemap-robots-reader semantics intact by emitting `noindex` (not `noindex, nofollow`) and skipping canonical + og:url when `noIndex` is set.

## 2. Read-first list

- `.claude/skills/dev-assemble-batch/SKILL.md` and `subroutines/prep/compute-batch-assignments.md` — batch join + unmatched-key logging (criterion 1).
- Kit `typed-header-template.astro`, `typed-mobile-nav-template.astro`, `pattern-layout-template.astro` — typed-nav markers + noIndex block (criteria 2, 4).
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` and `nav-render-coverage.md` — reuse `data-nav-panel-type`/`data-nav-panel-label` grep pattern on built HTML (criterion 2).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — frontmatter `outputs:` (criterion 3).
- `.claude/workspaces/website/blueprints/local-business-website.md` — delete prose lines 934–941 (criterion 3).
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`, `analytics-config.yaml.j2`, `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — spa_mode + csp_hints (criterion 5).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `scripts/run-prep.ts`, `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `project-deploy.schema.json`, `PROJECT_DEPLOY_OWNED_REGIONS` — deploy-accounts.yaml + deploy.yaml seeding (criteria 5, 6).
- `verification-gates.json` — default-404, sitemap-shape, archetype-intent, nav-closure gates (criterion 7).

## 3. Changes per criterion

1. **Batch join + unmatched-key logging** — `compute-batch-assignments` joins batch handoffs on the declared key and logs every unmatched key with structured fields; `dev-assemble-batch` SKILL.md documents the join contract. Negative test: a handoff with an unknown key is logged, not silently dropped.
2. **Typed nav templates + coverage grep** — add `data-nav-panel-type`/`data-nav-panel-label` markers to `typed-header-template.astro` and `typed-mobile-nav-template.astro`; extend `component-coverage` to grep built HTML for those markers (same pattern as `nav-render-coverage`).
3. **Finalize outputs declared** — add `json_ld`, `robots_txt`, `404_noindex` to `outputs:` in `page-assembly-finalize.md` frontmatter; delete LBW blueprint prose at lines 934–941.
4. **noIndex suppression** — `pattern-layout-template.astro`: under `noIndex`, emit `<meta name="robots" content="noindex">`, omit canonical link and og:url.
5. **Single CSP + derived spa_mode** — `analyze-requirements` emits `security.csp_hints` as the only CSP decision and no longer takes `spa_mode` as input; `apply-config` derives `spa_mode` from the layout template's ClientRouter/ViewTransitions import and copies `csp_hints` through; `emit-deploy-config` copies the header set into the deploy artifact.
6. **deployment-intake pre-build writes** — intake writes `deploy-accounts.yaml` and seeds `deploy.yaml` (partial per D3) before the build phase; `emit-deploy-config` merges later-owned regions without requiring them at intake.
7. **Checks green** — `bun run hooks:verify` and the dev-build-astro fixture tests pass; verification commands leave artifacts.

## 4. Design conflicts flagged for review

- **F1 (M6)** — Design says derive `spa_mode` from `astro.config.mjs` in `analyze-requirements`; that phase predates the Astro project and ClientRouter lives in the layout template, not astro.config. Resolved per D2; flag if review disagrees.
- **F2 (criterion 4)** — Current layout emits `noindex, nofollow`; criterion wants robots meta owned by the layout. Plan emits bare `noindex` to preserve the indexability contract; flag if `nofollow` was intentional.
- **F3 (criterion 6)** — Intake cannot write a fully schema-valid `deploy.yaml` (worker/builds owned downstream). Plan uses partial-write + emit-deploy-config tolerance per D3; flag if schema should instead relax `builds` for seed files.
- **F4 (criterion 5)** — Design never pinned where "re-derived at deploy" happens. Plan names `emit-deploy-config` as the copy point per D4; flag if it belongs in deploy-core instead.

## 5. Verification checklist

- [ ] C1: run dev-assemble-batch on a fixture with an unmatched key; log shows the key, join output complete.
- [ ] C2: build fixture; `grep -r "data-nav-panel-type" dist/` matches typed header + mobile nav; component-coverage gate passes.
- [ ] C3: `page-assembly-finalize.md` frontmatter lists the three outputs; LBW:934–941 prose gone; `validate-handoff-schema` passes.
- [ ] C4: render a noIndex page; HTML has `noindex`, no canonical, no og:url; `verify-archetype-intent` gate passes.
- [ ] C5: `analytics-config.yaml` shows one `csp_hints` block and derived `spa_mode`; deploy artifact carries the same header set.
- [ ] C6: fresh intake produces `deploy-accounts.yaml` + seeded `deploy.yaml`; `emit-deploy-config` succeeds on the partial file.
- [ ] C7: `bun run hooks:verify` + dev-build-astro fixture tests pass, artifacts left on disk.

## 6. Lessons applied

- Routed-subroutine manifest replacement: declare input/output changes on the subroutine manifest (`page-assembly-finalize.md` frontmatter), not only SKILL.md.
- Done-criteria require verbatim named items in logs — the unmatched-key log line names the key literally.
- Regenerate generated files after rebase; verification commands leave artifacts.
