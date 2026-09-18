# Report 2: migration engine + subroutine + environment-check + gates

Changed files and reasons:
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (new, ~1000 lines, node stdlib only): the version-migration transaction engine. Preflight (read-only: node >= 22.12, astro spec/resolved, scripts/sitemap/site/layout/z-import/csp shape recognition, halt naming the file on unrecognized shape, halt naming package.json when scripts.build is unusable), temp-copy baseline capture (install, build unchanged, routes + sitemap URLs + forms + Playwright analytics observation or skipped), idempotent migrate steps (script merge, sitemap-finalizer + site-URL per 3B/3C recognition, router removal to DOMContentLoaded/pageshow/pagehide, z split to astro/zod, experimental.csp to security.csp, dep bump to ASTRO_BASELINE + engines.node, never-downgrade), candidate build + compare (routes, sitemap URL pathname set, form structure, analytics), report + unified patch + lockfile emit, --apply after full pass only. Sitemap compare is pathname-normalized because the site host intentionally changes placeholder to resolved.
- `.claude/skills/dev-build-astro/subroutines/phases/version-migration.md` (new): registered subroutine doc (frontmatter name phases/version-migration, input output_path required, output migration_report), documents the five transaction steps, halt codes (MIGRATION_ORIGIN_UNBUILDABLE, PREFLIGHT_UNRECOGNIZED_SHAPE, PREFLIGHT_NO_BUILD_SCRIPT, MIGRATION_CANDIDATE_UNBUILDABLE, MIGRATION_COMPARISON_MISMATCH), and the reviewed-patch apply.
- `.claude/skills/dev-build-astro/SKILL.md`: subroutine table row (inputs output_path, outputs migration_report) + context_loading.targets.subroutines entry (csp-security-guide, content-collections-guide). Not added to routes:.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md`: existing-project branch enters phases/version-migration before 2B/3B/3C; those steps are marked moved inside the transaction and no longer run in place on existing projects. 2B keeps its fresh-project clause; Step 4 table unchanged.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`: Gate 3 commands block gains (cd <project-path> && npx astro check) with zero-errors/zero-unclosed-tag expectation before (cd <project-path> && npm run build).

Tests run:
- Engine smoke (unit 4 had not landed, so per brief: minimal scratch project on astro 5.x with router-bearing layout, legacy single-sitemap-output hook, already-migrated site pair, experimental.csp, scripts missing preview, one form, no analytics markers): full pass, result applied (dry-run), 4 changed files, comparison pass on routes/sitemap/forms/analytics-skipped. Origin checksums verified byte-unchanged after dry-run. Report pasted below (criterion 7).
- --apply run on a scratch copy: patch + lockfile written to the project (finalizer added, router gone, astro 7.3.3); applied project builds with SITE set.
- Focused assert checks (ponytail runnable check): site-url placeholder-to-resolveSiteUrl rewrite incl. byte-equal helper + idempotence, z-import split, csp object-value move, router transform incl. nested transition:animate + pagehide teardown wiring, all shape classifiers: ALL PASS.
- Negative path observed: placeholder-site scratch fails baseline build with MIGRATION_ORIGIN_UNBUILDABLE naming site: Invalid url (astro core rejects the placeholder).
- AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity: 17 pass, 0 fail. bun run contracts:verify: exit 0, contracts ok (24 warnings, all pre-existing test-audit-backlink-portfolio, none in dev-build-astro).

Known limitations:
- MISMATCH RETURNED (no scope changed): no origin carrying the exact placeholder site: literal can build standalone, so the placeholder-to-resolveSiteUrl step cannot run end-to-end in a buildable fixture. Evidence: astro 5.15 and astro 6.4.7 both exit 1 with a site URL validation error on the placeholder. Unit 3 origin fixtures that must build standalone therefore cannot carry legacy site shape; they should carry the already-migrated site pair (as my smoke did) or halt by design. The step itself is implemented per 3C and transform-tested (byte-equal helper, idempotent).
- Sitemap URL sets compare by pathname (host intentionally changes placeholder to resolved); full URLs are kept in the report.
- Analytics observation runs only when dist carries markers; scratch had none, so the Playwright path ran as skipped on both sides (comparison still meaningful: skipped-vs-skipped must agree).
- pagehide teardown is wired only when the layout already defines a teardown/cleanup/destroy function; otherwise DOMContentLoaded + pageshow are emitted and the step notes the skip (a mechanical tool cannot invent teardown logic).
- Observation (kit-level, out of scope): building a resolveSiteUrl project without SITE fails with a confusing vite module-runner 'module is not defined' instead of SITE_URL_MISSING. Deterministic (fails without SITE, passes with SITE). The engine always supplies a SITE default, so engine builds are unaffected.

Unverified criteria: none. Criteria 1-6 verified as above; criterion 7 report follows.

## Smoke migration_report (criterion 7)

```json
{
  "engine": "migrate-to-baseline.js",
  "mode": "dry-run",
  "projectPath": "<worktree>/smoke-origin",
  "preflight": {
    "node": "26.8.1",
    "astroSpec": "^5.15.0",
    "astroResolved": null,
    "atOrAboveBaseline": false,
    "shapes": {
      "scripts": { "state": "legacy", "missing": ["preview"] },
      "sitemap": { "state": "legacy" },
      "site": { "state": "migrated" },
      "csp": { "state": "legacy" },
      "layouts": { "state": "legacy", "files": { "src/layouts/Base.astro": { "routerImport": true, "routerEmit": true, "directives": true, "pageLoad": true } } },
      "contentConfig": { "state": "absent" }
    }
  },
  "baseline": {
    "routes": ["/", "/about"],
    "sitemapUrls": ["http://localhost/", "http://localhost/about/"],
    "forms": { "/about": [{ "action": "/contact", "method": "post", "fields": ["email", "message"] }] },
    "analytics": { "skipped": true, "reason": "no analytics markers in dist output" }
  },
  "steps": {
    "scripts": { "applied": true, "note": "merged: preview" },
    "sitemapFinalizer": { "applied": true, "note": "single-sitemap-output replaced with finalizer hook" },
    "siteUrl": { "applied": false, "note": "already migrated" },
    "router": { "applied": true, "note": "router removed in 1 file(s)", "perFile": { "src/layouts/Base.astro": ["router import removed", "router emission removed", "transition directive removed", "page-load bridge rewritten"] } },
    "zImport": { "applied": false, "note": "no content config" },
    "csp": { "applied": true, "note": "experimental.csp moved to security.csp" },
    "dependencies": { "applied": true, "perPackage": { "astro": { "from": "^5.15.0", "to": "7.3.3", "action": "bumped" }, "@astrojs/sitemap": { "from": "^3.5.1", "to": "3.7.4", "action": "bumped" }, "engines.node": { "from": null, "to": ">=22.12.0", "action": "set" } } }
  },
  "comparison": {
    "pass": true,
    "diffs": [],
    "candidate": {
      "routes": ["/", "/about"],
      "sitemapUrls": ["http://localhost/", "http://localhost/about/"],
      "forms": { "/about": [{ "action": "/contact", "method": "post", "fields": ["email", "message"] }] },
      "analytics": { "skipped": true, "reason": "no analytics markers in dist output" }
    }
  },
  "result": "applied",
  "routingNote": "routing changed to multi-page",
  "halt": null,
  "appliedToProject": false,
  "changedFiles": [
    { "file": "astro.config.mjs", "change": "modified" },
    { "file": "package.json", "change": "modified" },
    { "file": "sitemap-finalizer.cjs", "change": "added" },
    { "file": "src/layouts/Base.astro", "change": "modified" }
  ],
  "lockfile": "package-lock.json"
}
```
