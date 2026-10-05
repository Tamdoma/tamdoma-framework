# Brief 2 — route-required U2+U3: blueprint/extension route content + docs + callers

## 1. Goal

Give every routed-skill blueprint/extension phase its explicit `route:` (plan D8), fix `_template.md` teaching, rewrite the doc set to one rule, and update the non-test callers (plan D9, D10). Done-criteria served: 5 (rows resolve, W6 composition-slots + log fixes) and 6 (docs one rule, M6 callers set route).

## 2. Acceptance criteria

AC1: Every phase whose skill is non-batch and has a non-empty `routes:` map carries `route:` naming a real key, in every `.claude/workspaces/*/blueprints/*.md` (including `_template.md`) and `.claude/extensions/*/extension.yaml`. Verify with the per-row table below.
AC2: `test-audit-design-impeccable` gains `composition-slots: [phases/composition-slot-audit]` in its `routes:` map; `SKILL.md` ~:87 drops the "default route branches to composition-slot-audit" sentence (route is now named directly); `subroutines/phases/whole-skill-default.md` "Phase Branch" block (~:48-50) removed; `subroutines/phases/composition-slot-audit.md` ~:126 log line `Route: default (composition-maps-impeccable-audit: composition-slot-audit)` becomes `Route: composition-slots`.
AC3: `development-component-build` in all 4 blueprints carries `route: default` (component-build-split not landed — explicit default per plan D8).
AC4: Docs state one rule: no `blueprint` + non-batch skill with `routes:` + no `route` → refused; blueprint phase must name `route:`; explicit `route: default` allowed; unknown route errors. Files: `.claude/workflow/orchestrator/invoke-contract.md` (:50, :148), `handoff-schema.md` (:72 override wording fine, :100 resolution chain, :162 fallback paragraph, :310), `.claude/workflow/skill-shape-contract.md` (:88-115 dispatch table + Direct Mode Preservation — rewrite: direct resolves `handoff.route` or is refused; `default` no longer implied), `delegation.md` (:31, :40 add `route: targeted` guidance for the dev-build-astro example), `mini-blueprint-plan.md` (:21 field card comment, :100 Route Resolution section — route required for routed skills), `.claude/schemas/blueprint.schema.yaml` route description (:62-65 "Absent means 'default'" — now wrong), `.claude/schemas/extension.schema.yaml` same field.
AC5: `_template.md` blueprint: `route:` shown on every non-manual example phase (:10-20 area) and :151 dispatch bullet rewritten (delegated-by-omission is gone; delegating = `default: []` or explicit empty route, and the skill catalog covers it — check what `_template` actually teaches and state the new rule).
AC6: `.claude/workflow/scripts/run-effort-guard-live.ts` `handoffJson` (:109-124) adds `route: 'live-smoke'` — tolerated no-op scalar on the batch fixture worker (batch skips route resolution), satisfies "M6 callers set route".
AC7: Sweep: `grep -rn "resolves the .default. route\|fall back to .default\|fallback.*default.*route\|Absent means 'default'" .claude/docs/ .claude/workflow/ .claude/schemas/ .claude/workspaces/` — fix any other stale claim you find in owned-file scope; report hits outside scope.

## Row table (verify each lands)

| File | Phase | route |
|---|---|---|
| seo/blueprints/technical-seo-audit.md | seo-spider-crawl | crawl |
| website local-business + ecommerce + national-brand | design-components | default |
| 4 blueprints (advertising, ecommerce, national-brand, local-business) | design-system-impeccable-audit | default |
| same 4 | mockups-impeccable-audit | rendered-variants |
| same 4 | design-components-impeccable-audit | default |
| same 4 | composition-maps-impeccable-audit | composition-slots |
| strategy/journey-strategy-audit.md | report-verify | report-coverage |
| same file | every unrouted test-audit-journey-strategy phase | existing same-scope route names: intake, harvest, recon, sweep, keywords, substrate, diffusion-curve, reach, relevance, relatability, manifesto, identity, nurture, crm, reliance, reality-pr, reality-audit, report, promote — map by phase name (r0-intake-brief→intake, r2-relevance-ia→relevance, r4-resonance-manifesto→manifesto, r4-resonance-identity→identity, r5-relationship-nurture→nurture, r5-relationship-crm→crm, r7-reality-pr→reality-pr, r7-reality-audit→reality-audit, report-build→report, promote→promote, etc.) |
| extensions/journey-strategy-buildout/extension.yaml | journey-strategy-distill | distill |
| website blueprints | wireframing, information-architecture (local only — ecommerce/national already routed), design-system | default / default / default |
| website + landing blueprints | lens-client-review | site-review |
| seo/satellite-network-v2.md | network-research | default; network-build → default; network-deploy → default; per-site-domain-purchase → per-site |
| pitch/client-pitch-presentation.md | deploy | per-pitch |

Exempt (no edit): `manual`, `internal`, batch skills (`dev-extract-batch`, `dev-assemble-batch`, `write-batch`, `write-satellite-batch`, `design-variant-batch`, `design-compose-batch`, `test-rendered-satellite-batch`), and skills with no `routes:` map (`blepsis`, `write-draft-pitch-copy`, `admin-project-status`).

## 3. Read-first list

- Leaf plan D8 table + notes: `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/route-required/plan.md`
- Blueprint phase blocks: read the `phases:` frontmatter of each file in the row table
- `.claude/skills/test-audit-design-impeccable/SKILL.md` (:42-50 routes map, :80-95 Execution section), `subroutines/phases/{whole-skill-default,composition-slot-audit}.md`
- Docs listed in AC4 — read each before editing
- `run-effort-guard-live.ts` :60-125
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Pattern to copy: sibling `route:` keys already on neighboring phases (e.g., `advertising-landing-page.md` is fully routed — match its indentation).

## 4. Change list and interfaces

Owned paths:
- `.claude/workspaces/{website/blueprints/{local-business-website,ecommerce-website,national-brand-website,technical-seo-fix},landing-pages/blueprints/advertising-landing-page,pitch/blueprints/client-pitch-presentation,seo/blueprints/{technical-seo-audit,satellite-network-v2},strategy/blueprints/journey-strategy-audit,global/blueprints/_template}.md`
- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/skills/test-audit-design-impeccable/{SKILL.md,subroutines/phases/whole-skill-default.md,subroutines/phases/composition-slot-audit.md}`
- `.claude/workflow/orchestrator/{invoke-contract,handoff-schema,delegation,mini-blueprint-plan}.md`, `.claude/workflow/skill-shape-contract.md`
- `.claude/schemas/{blueprint.schema,extension.schema}.yaml`
- `.claude/workflow/scripts/run-effort-guard-live.ts`

Land-first: none (wave 1). Shared test resource: none.
Exclusion note: do NOT touch `hooks/tests/inject-context.test.ts` (worker 1 owns the test-side caller updates) and do NOT touch `package.json` or `contracts-verify.ts` (wave 2).

## 5. Do-not

- Do NOT add routes to `manual`, `internal`, batch, or no-routes-map skills/phases.
- Do NOT change route semantics — docs describe the new rule only.
- Do NOT edit `.claude/workspaces/**/test/` fixture blueprints.
- Do NOT rewrite `invoke-contract.md` beyond the route-resolution sentences; surrounding contract wording stays.
- Return a mismatch if a doc claim about route behavior contradicts these rules in a file you own — quote it and propose the fix, or fix it if the file is owned.
- Restating: scope is content+docs; runtime code, tests, package.json, and contracts-verify belong to other units.

## 6. Ordered steps

Advisory: ~20 files, ~80 turns.

1. `test-audit-design-impeccable`: add `composition-slots` route, fix SKILL.md Execution paragraph, remove Phase Branch block, fix log line (AC2).
2. Blueprint `route:` inserts per row table (AC1, AC3). Keep each phase's existing field order (insert `route:` where sibling blueprints put it — after `inputs:`/before closing, matching `advertising-landing-page.md` style).
3. `journey-strategy-buildout/extension.yaml` `distill` route.
4. `_template.md`: phase examples + dispatch prose (AC5).
5. `run-effort-guard-live.ts` `route: 'live-smoke'` (AC6).
6. Doc files per AC4, then the AC7 grep sweep.
7. Verify: `grep -c "route:"` per blueprint vs routed-phase count; `bun .claude/skills/_shared/scripts/inject-context.ts test-audit-design-impeccable <any-handoff-with-phase>` is optional — a `grep -n "composition-slots" .claude/skills/test-audit-design-impeccable/SKILL.md` plus YAML sanity check suffices.

## 7. Commands

`export AKROGON_BASE=11b0b9270bc47c82587ebdf49b9751a5c4e276e7 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Note: `contracts:verify` will still be RED on missing routes until your blueprint edits land — that is your signal it works; a green run at the end is evidence. Run `bun install` first — the worktree has no node_modules.

## 8. Done-when, evidence and report

Done when AC1–AC7 hold with pasted greps. Commit on this worktree's HEAD, e.g. `feat(blueprints): name explicit routes on every routed phase` — split into two commits (content vs docs) if cleaner, both on the same HEAD line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
