# Report 3: remaining blueprints

## Result

All six non-website blueprints plus `_template.md` converted to the route model. Zero phase-level `subroutines:` keys remain in `.claude/workspaces/*/blueprints/*.md`. Every `route:` value resolves in the named skill's `routes:` map (verified by script; only `_template.md`'s placeholder `prefix-skill-name` is unresolvable, as intended).

## Changed files and reasons

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — criterion 1 + 10. Split `development-data-extraction` and `development-page-assembly` into prep/exec/finalize triples (exec skills `dev-extract-batch`/`dev-assemble-batch`, `parallelizable: true`, component-build kept `parallelizable: true` + `parallel-with: development-data-extraction` adjacent to exec, mirroring local-business ordering). All `subroutines:` keys converted to `route:` or dropped per the criterion table; `analytics-apply-execute` gained `route: execute`; `composition-maps-impeccable-audit` dropped the key and gained `repairs_with: design-compose-batch` (plan D6); `development-foundation-verify`/`development-render-verify` gained `repairs_with: dev-extract-batch`/`dev-assemble-batch` with routes `foundation`/`render-minimal`. `pre-deploy-validation` (`skill: internal`) dropped `subroutines:`; its five-item checklist stays in the body under a renamed `**Checks:**` heading. Phase index renumbered (17–31), phase sections updated to the triple YAML/Skills/Scope style, skill-assignment rows 4a/4c name the batch skills, contract rows repointed to prep/finalize members (consumers → finalize, producers-into-exec → prep), and a `development-page-assembly` row added to the no-blocking-contract table. Metadata count updated 25 → 29 executable phases.
- `.claude/workspaces/seo/blueprints/satellite-network.md` — criterion 2. `per-site-design-system` gained `route: satellite` placed after `checkpoint:` (key order `name, skill, checkpoint, route`); both impeccable-audit phases dropped `subroutines:`. No splits.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — criterion 3. `seo-spider-preflight` → `route: setup`; `seo-analysis` → `route: analysis`.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — criterion 4. `apply-approved-fixes` → `route: apply-change`; `verify-applied-fixes` → `route: remediation`.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — criterion 5. `report-build` → `route: report`; `promote` → `route: promote`.
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — criterion 6. Seven `dev-create-pitch` phases converted to `route:` (`setup`, `outline`, `narration-synthesis`, `composition`, `render`, `assemble`, `publish`).
- `.claude/workspaces/global/blueprints/fixture-extension-proof.md` — criterion 7. `fixture-final-check` → `route: fixture-final`.
- `.claude/workspaces/global/blueprints/_template.md` — criterion 8. `hard-pinned-phase` uses `route: <route-name>`; grouped-execution example converted to `route:` keys showing the data-extraction prep/execution/finalize triple; both Dispatch prose lines rewritten to teach `route:` selection.

## Tests run

- `grep -rn "subroutines:" .claude/workspaces/*/blueprints/*.md` — zero phase-level hits; remaining matches are prose references to the live handoff `subroutines` field (lens checkpoint contracts, backlink constraint note, template "Typical subroutines" list).
- Route-resolution script (bun + js-yaml over all blueprint frontmatter vs skill `routes:` maps) — all resolve except the intentional `_template.md` placeholder.
- `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf bun run hooks:parity` — exit 0 (35 pass, 0 fail).
- `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf bun run contracts:verify` — exit 0, `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutine frontmatter, untouched by this brief).
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — exit 0, all PASS. The expected-entry `route` field is brief-4's update; the current comparison passes as-is.

## Known limitations

- `development-component-build` (advertising) stays unsplit with `parallelizable: true` — no batch skill exists for that lane (plan D2/L1).
- `_template.md` `route: <route-name>` is a placeholder against placeholder skill `prefix-skill-name`; it cannot resolve by design.

## Unverified criteria

None.
