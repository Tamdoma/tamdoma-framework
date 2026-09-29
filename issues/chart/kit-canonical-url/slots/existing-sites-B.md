# Existing sites — slot B

Keep client repairs, rebuilds and deployment as an operator step after the framework fix ships. Updating the framework supplies the corrected kit and gates. It does not automatically replace a site's existing layout. On its next framework build, stale output must fail the new gates until the site's source is repaired.

## Q1. Who updates already-built sites, and what happens on their next build?

The layout is materialized into `src/layouts/`, then customized. Existing projects can resume after layout creation. There is no current canonical migration that makes updating the kit sufficient. The leaf boundary also forbids changing client repositories directly. That leaves a real operator rollout step, even if a leaf adds migration machinery.

### Research

All sources read 2026-09-29. Tier: primary repository source. Paths below are repository-relative. `BUILD` means `.claude/skills/dev-build-astro`.

- **F1 — Creation, not continuous synchronization.** `BUILD/kit/README.md:86–93` tells the builder to adapt the template and write `src/layouts/[LayoutName].astro`. `BUILD/subroutines/phases/whole-skill-default.md:1035–1039` loads the template during layout creation and adds project-specific font wiring. This is generated project source, not a runtime import of the kit layout.
- **F2 — Rebuilds need not recreate layouts.** `BUILD/subroutines/phases/environment-check.md:114–123` runs the existing-project migration, then allows a project with pages to start at `optimize`. There is no unconditional layout re-copy on each build.
- **F3 — Framework update has a different job.** `.claude/skills/admin-factory-update/SKILL.md:15–23` describes replacing framework-owned files from a release snapshot. The actual owned-path calculation is in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:266–283`. It selects paths from installed/incoming framework trees, not generated consumer layouts merely because they originated from a template. A consumer-path collision is refused at `:324–326`. Thus the update brings the kit and verifier changes, not a transformation of each generated layout. A merge alone also does not update every consumer's installed release.
- **F4 — Existing migration does not fix this defect.** `BUILD/scripts/migrate-to-baseline.js:1080–1089` enumerates scripts, sitemap finalizer, site URL, router, Zod, CSP and dependency migration steps. There is no canonical-tag step. The layout operation at `:621–629` removes router markers. Existing-project migration can halt before the normal build, independently of this fix (`BUILD/subroutines/phases/version-migration.md:53–65`).
- **F5 — Old output can fail even with a canonical workaround.** `BUILD/kit/pattern-layout-template.astro:32` defaults to `Astro.url.href`. Lines `78–92` emit canonical and `og:url`, but no `twitter:url`. A site that already fixed only canonical still needs all three tags to satisfy the carried gate decision.
- **F6 — Compilation and workflow acceptance are separate.** `BUILD/subroutines/phases/verification-gates.md:267–293` runs `npm run build` before the sitemap verifier. `BUILD/verification-gates.json:6–11` and `:69–75` declare the 404 and sitemap gates blocking. Their new tag requirements are the binding locks in `issues/chart/kit-canonical-url/slots/existing-sites-prompt.md:10–12`, not behavior already implemented by today's verifiers.

### 1a (recommended) — Framework fix now, operator rollout after merge

The leaves deliver the shared helper, corrected emitters and locked gate changes. They do not repair or rebuild consumer repositories. The operator then updates affected consumers to a release containing the fix and runs their build workflows. Repair each site's existing URL emitters with the shared helper, preserving its fonts, analytics, navigation and other layout code. Rebuild and pass the gates before deployment.

**Reason:** This respects the branch boundary and avoids replacing customized layouts. The new gates provide the acceptance test for each actual site without requiring a new automatic migration system.

The next workflow build proceeds as follows:

1. **A1 — Use the updated framework.** Without installing the release, the consumer still has its old kit and gates. Updating the framework alone leaves its generated layout in place (F3).
2. **A2 — Run the existing-project checks and build.** Existing migration failures may stop it first. If those pass, the build compiles the site's current source. Resuming after layout creation does not acquire the new helper or Twitter tag automatically (F2–F4).
3. **A3 — Check built output.** Under the locked changes, every indexable page needs all three tags equal to its clean sitemap URL. Every noindex page needs none, and 404 also needs noindex. Stale output blocks workflow completion. Already-compliant output passes these checks. Compilation may succeed before a gate fails (F5–F6).
4. **A4 — Repair, rebuild, verify, deploy.** The operator or the agent running the authorized consumer repair changes source, including any page-level duplicate emitters or conflicting overrides. A gate detects the defect but does not perform that repair. Deployment remains a separate rollout action. The already-deployed site does not change just because the framework merged.

### 1b — Add an existing-site migration to the framework leaves

Add a narrowly recognized transformation to `BUILD/scripts/migrate-to-baseline.js`, connect it to the existing transaction and document it in `BUILD/subroutines/phases/version-migration.md`. It would materialize the helper, update recognized URL emitters and noindex suppression, preserve unrelated layout code, and halt on unsupported shapes. Add migration fixtures and verify the resulting HTML with the locked gates. Consumer updates and deployment still happen after merge.

**Reason to choose it:** Repeated repairs across many known, similar layouts could justify automation. **Why not recommend it now:** No consumer inventory or common layout shapes were established in this round. This adds recognition and migration work beyond the template fix. It cannot promise repair of arbitrary authored layouts. Direct consumer edits would remain outside the leaves under either option.

### Pitfalls

- **R1 — “Rebuild” is not “regenerate.”** Recompiling unchanged source reproduces its tag logic. Do not promise automatic repair from a template update.
- **R2 — Whole-layout replacement loses client work.** Transfer the shared URL mechanism and tag rules into the existing layout. Do not re-copy the entire template as a repair shortcut.
- **R3 — A successful bare build is insufficient.** The lock covers framework post-build checks. An old consumer or a deployment path that only runs `npm run build` does not gain that enforcement automatically.
- **R4 — Repair all emitters.** A fixed canonical alone, or a fixed main layout with conflicting page-head tags, can still fail. Preserve the locked indexable override rule and noindex suppression.

### Challenge check

Could “framework code only” still allow a migration? Yes, option 1b does exactly that. The boundary forbids directly editing consumers, not code that later migrates them. But current code provides neither automatic canonical migration nor universal layout regeneration. Option 1a makes that limitation explicit and relies on the already-decided gates to prevent acceptance of stale output.

### Other material forks or fog

**Q2 — Rollout timing:** Repair all affected live sites promptly, or wait for each site's next planned build? Recommend a prompt operator rollout because waiting leaves already-published tags unchanged. The affected-site list, consumer release versions and deployment entrypoints were not inspected here. They are rollout inputs, not reasons to broaden the framework leaves or reopen the locked URL rules.
