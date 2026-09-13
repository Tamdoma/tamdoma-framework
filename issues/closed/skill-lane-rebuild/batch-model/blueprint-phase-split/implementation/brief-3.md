# Brief 3: remaining blueprints

## 1. Goal

Convert the six non-website blueprint files plus `_template.md` to the route model (plan D1–D3, D8–D10).

## 2. Acceptance criteria

1. **advertising-landing-page.md**: `development-data-extraction` and `development-page-assembly` split into triples exactly as in the website files (brief-2 criteria 3–4; `development-page-assembly` exec gains `parallelizable: true`). `development-component-build` keeps `parallelizable: true` and `parallel-with: development-data-extraction` (plan D2). Route conversions: `copy-prep`→`prep`, `copy-execution`→`execution`, `copy-verify`→`writing`, `mockups`→`landing-variants`, `mockups-content-verify`→`mockup-content`, `mockups-refine`→`mockup-refine`, `design-components`→`prep`, `composition-maps`→`prep` (stays single phase — not parallelizable), `analytics-config`→`plan`, `development-foundation-verify`→`foundation` + `repairs_with: dev-extract-batch`, `development-render-verify`→`render-minimal` + `repairs_with: dev-assemble-batch`, `deployment-prep`→`prep`, `deployment-bringup`→`bring-up`, `analytics-apply-preflight`→`preflight`, `analytics-apply-execute`→`execute`, `deployment-go-live`→`go-live`; impeccable audits and `lens-client-review` drop the key. `pre-deploy-validation` (`skill: internal`) drops `subroutines:`; move its five-item checklist into the phase's body prose section.
2. **satellite-network.md**: `per-site-design-system` gets `route: satellite`; `per-site-design-system-impeccable-audit` and `per-site-image-bootstrap-impeccable-audit` drop `subroutines:` (default route covers them). No phase splits — no batch skills exist for satellite lanes (plan D2). IMPORTANT: `test-satellite-network-blueprint.ts` compares raw phase objects via JSON.stringify with exact field order — place `route:` after `skill:`/`checkpoint:` in the same position the test's expected entry will carry it (brief-4 updates that file; keep YAML key order `name, skill, checkpoint, route` for that phase).
3. **technical-seo-audit.md**: `seo-spider-preflight`→`route: setup`, `seo-analysis`→`route: analysis`.
4. **technical-seo-fix.md**: `apply-approved-fixes`→`route: apply-change`, `verify-applied-fixes`→`route: remediation`.
5. **journey-strategy-audit.md**: `report-build`→`route: report`, `promote`→`route: promote`.
6. **client-pitch-presentation.md**: `setup`→`route: setup`, `outline`→`outline`, `narration-synthesis`→`narration-synthesis`, `composition`→`composition`, `render`→`render`, `assemble`→`assemble`, `publish`→`publish`.
7. **fixture-extension-proof.md**: `fixture-final-check`→`route: fixture-final`.
8. **_template.md**: `hard-pinned-phase`'s `subroutines: [partition/name]` becomes `route: <route-name>`; the grouped-execution YAML example converts to `route:` keys and shows one prep/execution/finalize triple; prose lines teaching "non-empty `subroutines:`" are rewritten to teach `route:` selection (Phase 2 Dispatch line, and any similar line).
9. Zero `subroutines:` keys remain in all eight files; every `route:` value exists in the named skill's `routes:` map (verify against `.claude/skills/<skill>/SKILL.md` frontmatter).
10. Body references to renamed phases updated (advertising contract table, phase tables, checkpoint lists).

## 3. Read-first list

- `../plan.md` — D1–D10, steps 11–18
- `brief-2.md` criterion tables — the website pattern to mirror
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `pre-deploy-validation` phase ~line 140, contract table ~line 1220
- `.claude/workspaces/global/blueprints/_template.md` — full rewrite of the two `subroutines:` teaching spots
- `.claude/skills/test-verify/SKILL.md` routes — `render-minimal`, `fixture-final`, `remediation` exist
- `.claude/skills/dev-create-pitch/SKILL.md` and `test-audit-journey-strategy/SKILL.md` routes — all named routes already exist

## 4. Change list

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- `.claude/workspaces/global/blueprints/fixture-extension-proof.md`
- `.claude/workspaces/global/blueprints/_template.md`

## 5. Do-not

- Do not split any satellite-network phase (plan D2/L1).
- Do not add `repairs_with` to `copy-verify`, `per-site-audit`, or any audit without a repair lane.
- Do not touch `.claude/extensions/*/extension.yaml` — `subroutines:` there is a live schema field.
- Do not change `skill: internal` to something else; only the `subroutines:` key moves to prose.
- Mismatch rule: if a phase's `subroutines:` entries match no existing route and no listed new route covers them, return a mismatch naming the phase and entries.

Reasons: minimal diff, honest routes only; exception is a revised brief from B.

## 6. Ordered steps

1. advertising-landing-page frontmatter + body (criteria 1, 10).
2. satellite-network (criterion 2).
3. technical-seo-audit, technical-seo-fix, journey-strategy-audit, client-pitch-presentation, fixture-extension-proof (criteria 3–7).
4. _template.md (criterion 8).
5. `grep -rn "subroutines:" .claude/workspaces/*/blueprints/*.md` — expect zero phase-level hits.
6. Run section 7 commands.

Advisory size: 8 files, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf`

## 8. Done-when, evidence and report

Criteria 1–10 hold; commands exit 0 or failures confined to test files owned by brief-4 (report verbatim).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
