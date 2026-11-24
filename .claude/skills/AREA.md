# .claude/skills area

## Commands

- `bun run skills:scan` validates every `SKILL.md` shape.
- `bun run sections:scan` checks section shape alignment.
- `bun run skills:typecheck` typechecks skill scripts.
- `bun run generate:deps` regenerates `.claude/workflow/skill-dependencies.yaml`.

## Key files

- `.claude/skills/_template/SKILL.md` is the starting point for a new skill.
- `.claude/skills/_principles/principles-dev.md` and its siblings hold per-prefix standards.
- `.claude/skills/_shared/subroutines/README.md` catalogs reusable subroutines.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` is the canonical path resolver used by hooks and scripts.
- `.claude/skills/_shared/libraries/wrangler-bin.ts` is the single wrangler resolution: `<root>/node_modules/.bin/wrangler` plus the `--version` probe, two lanes — pages callers pass `<repo root>/.claude/tools/pages-wrangler` (`TAMDOMA_WRANGLER_ROOT` overrides), workers callers keep passing `project_root` or a consumer dir; each caller supplies its own pin file.
- `.claude/skills/_shared/libraries/secret-env/` owns secret environment handling.
- `.claude/skills/_shared/libraries/artifact-contract.ts` holds `loadJsonArtifact` and `ArtifactLoadStop`; each owning skill's `*-contract.ts` loader (sitemap, persona, link plan, dilutors) wraps it and stops with `<X>_MISSING|UNREADABLE|INVALID`, file and field.
- `.claude/skills/_shared/libraries/site-design.ts` is the single whole-site design-package contract: manifest v2 parse, `validateSitePackage` rule violations, `checkPackageRender` render rules, palette key sets shared with `tokens-css.ts`, `sitePackageToTokensYaml` and `sitePackageHash`; `scripts/check-site-design.ts <site_root>` runs the validator against `03-ia/sitemap.json` kinds and exits 1 printing `rule: detail` per violation, checks header pinning (`SITE_PACKAGE_PINNING`) against the site spec at `00-network/homepage-design-specs/<site>.yaml` when one exists, and runs the build-resolved renderer's frozen `prepare` bundle on a byte copy of the site root — a bundle refusal or resolution failure prints a violation naming the version and its source. `dev-render-satellite/scripts/site-package-render.ts` renders the package end to end on renderer 1.14.x: chrome and per-kind template expansion (including the optional chrome-only `{{{nav_links}}}` bar beside `{{{nav}}}`, which groups selected parent-child routes into `details.site-nav-group` disclosures), renderer-owned head, package fonts/logo, sitemap and 404, gated by `PACKAGE_MIN_RENDERER` in `render-sites.ts` (package on an older resolved version halts `SITE_PACKAGE_VERSION_UNSUPPORTED`; a package-less site on 1.12.0+ halts `SITE_PACKAGE_MISSING`). `checkPackageRender` also requires `{{{nav}}}` inside `<header>`/`.site-header`/`.site-topbar` (`SITE_PACKAGE_HEADER`).
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` is the plain-JS fresh-root install helper for tests: copies a fixture into a per-run `os.tmpdir()` root, installs with `--backend=copyfile`, and disposes it after.
- `.claude/skills/_shared/scripts/inject-context.ts` runs from the `argument-kind: handoff` skill's ten ordered SKILL.md `!` page lines (`--page 1..10`) on bare `$ARGUMENTS` and prints the handoff first, then the dispatch context (principles, kit, route-mapped libraries, route subroutines, unit briefs) from the SKILL.md `routes:` and `batch.inject` maps; positional skills carry no `!` lines; `replay-injection.sh` reproduces a past handoff's injected prompt.
- `.claude/skills/_shared/scripts/batch-lane.ts` is the batch-dispatch helper: `fit` checks candidate batches against the 10-page slot and refuses oversize ones (`context-over-limit`, `line-over-page`, `unit-over-limit`, `handoff-over-limit`), `create` and `repair` emit slim `work.items` handoffs and refuse oversize batches before publishing, `sync` derives unit status from `unit-outcomes.json` beside the manifest, never from disk presence. `unit-outcomes.ts` is the shared per-unit evaluator (disposition pending/failed/complete/unresolved bound to request id + artifact/input revision) read by create's emit filter, prep status and sync. `check-batch-reads.ts` is its shared preflight validator: it fails generation when a `batch.reads`-declared item field is missing or names a path absent on disk.
- `.claude/workflow/skill-shape-contract.md` is the durable contract for `SKILL.md`.
- `.claude/skills/arch-discover-providers/` builds the frozen provider dossier plus frozen pools and citations (`providers.json`, `provider-observations.json`, `pools/`, `citations.json`, `pool-observations.json`) under a network's `00-network/` root.
- `.claude/skills/write-research-voc/` saves verbatim customer quotes to `<business_data_path>/voc/research.md`; `scripts/check-voc-research.ts` checks that file and prints `usable` or `empty`. Route `local` also saves place facts to `<business_data_path>/facts/local.md`, checked by `scripts/check-local-facts.ts`.
- `.claude/skills/admin-add-business-records/` writes business records. `scripts/build-gbp-profiles.ts` prints `facts/gbp-profiles.yaml` from the offices input and the `business-info` reads, `scripts/build-office-coordinates.ts` prints `facts/office-coordinates.yaml` from the same inputs, `scripts/build-trust-facts.ts` prints `facts/trust.yaml` from the operator's trust confirmation, and `scripts/check-business-facts.ts` checks the `facts/` records and prints `ok` or a `MISSING_BUSINESS_DATA` or refusal line.

## Non-obvious patterns

- Skill names are `<prefix>-<name>` with prefixes admin, arch, cast, design, dev, meta, test, write.
- Skill scripts are TypeScript run by bun with no build step.
- Fixture tests live beside the skill in `test/run-fixtures.ts` or `scripts/verify-*-fixtures.ts` and are wired into `framework:verify:core` in `package.json`.
- `_shared/subroutines/validation/fixtures/formspark/` ships a self-contained Playwright suite (stubbed Botpoison SDK, intercepted network) run ad-hoc via `bunx playwright test --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts --project=chromium` from the repo root; `@playwright/test` stays a consumer dev dependency, so it is not wired into `framework:verify:core`.
- `bun run skills:scan` and `bun run sections:scan` run inside `framework:verify:cheap`; `bun run generate:deps` regenerates `.claude/workflow/skill-dependencies.yaml`, and `contracts:verify` inside `framework:verify:cheap` checks that it is current.

## See also

- `.claude/guides/creating-skills.md`
- `.claude/hooks/AREA.md`
- `.claude/workflow/AREA.md`
