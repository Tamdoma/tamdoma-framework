U3 report — the --page-plan flag chain
commit: f0c354d1095a565e1f2e449fcc2653ee8b035813
worktree: /home/ivan/.akrogon/worktrees/framework/canonical-list-binding-u3

Test runs:
  akrogon run-check --name u3-extraction -- bun test ./.claude/hooks/tests/projection-builder.test.ts ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000
  -> check u3-extraction: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framing-plus-items/canonical-list-binding/implementation/check-u3-extraction-1795620813781-3405098.log
  17 pass, 0 fail, 1.81s

  akrogon run-check --name u3-build-entry -- bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --timeout 280000 -t "criterion 4"
  -> check u3-build-entry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/framing-plus-items/canonical-list-binding/implementation/check-u3-build-entry-1795620820403-3408970.log
  1 pass, 17 filtered out, 0 fail — test 1395.55ms, total wall time 1.55s

  bun run hooks:typecheck -> exit 0, no errors (no baseline noise observed)

Changed files and reasons:
  extract-template-family.ts — accepts --page-plan; validates and parses it (exists, YAML, routes array; INVALID_INPUT naming the input); passes check/pagePlan/pageRoute into every DeriveContext; local normalizeRoute deleted, imported from lib/page-data/projections.ts; propBinding cast gained the projection shape; usage block gained the flag line.
  derive-page-data.ts — accepts --page-plan, forwards it on every extract-template-family spawn when bound.
  build-entry.ts — accepts --page-plan, forwards it to the website-lane derivation when bound.

Full diff:
diff --git a/.claude/skills/dev-build-astro/scripts/build-entry.ts b/.claude/skills/dev-build-astro/scripts/build-entry.ts
index d0215b131a..93462ca57a 100644
--- a/.claude/skills/dev-build-astro/scripts/build-entry.ts
+++ b/.claude/skills/dev-build-astro/scripts/build-entry.ts
@@ -9,6 +9,7 @@
  *     [--writer-content <writer-deliverables-dir>
  *     --compositions <composition-maps-dir>]
  *     [--spec-root <repo-root>] [--component-map <path>] [--meta-lookup <path>]
+ *     [--page-plan <path>]
  *     [--bundle-root <dir>] [--map-path <file>]
  *     [--analytics <path>] [--forms <path>] [--embed <note.json>]...
  *     [--design-system <dir-or-design-system.md>] [--offer-slug <slug>]
@@ -65,6 +66,7 @@ interface CliArgs {
   specRoot?: string;
   componentMap?: string;
   metaLookup?: string;
+  pagePlan?: string;
   bundleRoot?: string;
   mapPath?: string;
   analytics?: string;
@@ -99,6 +101,7 @@ function parseArgs(argv: string[]): CliArgs {
     specRoot: singles['spec-root'],
     componentMap: singles['component-map'],
     metaLookup: singles['meta-lookup'],
+    pagePlan: singles['page-plan'],
     bundleRoot: singles['bundle-root'],
     mapPath: singles['map-path'],
     analytics: singles.analytics,
@@ -196,6 +199,7 @@ function main(): void {
     if (args.componentMap !== undefined) deriveArgs.push('--component-map', args.componentMap);
     if (args.metaLookup !== undefined) deriveArgs.push('--meta-lookup', args.metaLookup);
     if (args.mapPath !== undefined) deriveArgs.push('--site-media-map', args.mapPath);
+    if (args.pagePlan !== undefined) deriveArgs.push('--page-plan', args.pagePlan);
     runStep({ name: 'page-data-derivation', args: deriveArgs, cwd: args.project });
   } else if (!offerLane) {
     console.log('BUILD_ENTRY_STEP_SKIP page-data-derivation (legacy lane: no writer/composition inputs)');
diff --git a/.claude/skills/dev-build-astro/scripts/derive-page-data.ts b/.claude/skills/dev-build-astro/scripts/derive-page-data.ts
index 638a77419a..34dbf3c329 100644
--- a/.claude/skills/dev-build-astro/scripts/derive-page-data.ts
+++ b/.claude/skills/dev-build-astro/scripts/derive-page-data.ts
@@ -17,6 +17,7 @@
  *     --compositions <composition-maps-dir>
  *     [--component-map <path>]
  *     [--meta-lookup <path>]
+ *     [--page-plan <path>]
  *     [--site-media-map <path>]
  *
  * Defaults: --meta-lookup resolves to <project>/src/data/shared/meta-lookup.json when
@@ -56,6 +57,7 @@ interface CliArgs {
   componentMap?: string;
   metaLookup?: string;
   siteMediaMap?: string;
+  pagePlan?: string;
 }
 
 function parseArgs(argv: string[]): CliArgs {
@@ -80,6 +82,7 @@ function parseArgs(argv: string[]): CliArgs {
     componentMap: args['component-map'],
     metaLookup: args['meta-lookup'],
     siteMediaMap: args['site-media-map'],
+    pagePlan: args['page-plan'],
   };
 }
 
@@ -106,6 +109,7 @@ function runExtract(invocation: Invocation, membersFile: string, shared: {
   componentMap?: string;
   assignmentManifest?: string;
   metaLookup?: string;
+  pagePlan?: string;
 }): { ok: boolean; output: string } {
   const args: string[] = [
     EXTRACT,
@@ -125,6 +129,7 @@ function runExtract(invocation: Invocation, membersFile: string, shared: {
     args.push('--assignment-manifest', shared.assignmentManifest);
   }
   if (shared.metaLookup !== undefined) args.push('--meta-lookup', shared.metaLookup);
+  if (shared.pagePlan !== undefined) args.push('--page-plan', shared.pagePlan);
   const proc = spawnSync('bun', args, { encoding: 'utf8', timeout: 120000 });
   const output: string = (proc.stdout ?? '') + (proc.stderr ?? '');
   return { ok: proc.status === 0, output };
@@ -237,6 +242,7 @@ function main(): void {
     componentMap,
     assignmentManifest: existsSync(assignmentManifest) ? assignmentManifest : undefined,
     metaLookup,
+    pagePlan: args.pagePlan,
   };
 
   try {
diff --git a/.claude/skills/dev-build-astro/scripts/extract-template-family.ts b/.claude/skills/dev-build-astro/scripts/extract-template-family.ts
index 939bce789d..dcb2efdded 100644
--- a/.claude/skills/dev-build-astro/scripts/extract-template-family.ts
+++ b/.claude/skills/dev-build-astro/scripts/extract-template-family.ts
@@ -5,7 +5,7 @@
  * Usage:
  *   bun extract-template-family.ts --family <slug> --composition <templates/[type].json>
  *       --members <json> --writer-manifest <manifest.yaml> --writer <deliverables-dir>
- *       [--meta-lookup <path>]
+ *       [--meta-lookup <path>] [--page-plan <path>]
  *       ( --out <project-root> --site-media-map <json> --component-map <json>
  *         [--assignment-manifest <json>] | --check )
  *
@@ -14,7 +14,8 @@
  * unit inventory (plan D2-D11). --check runs the same derivation with no
  * writes and no fold reads. Copy/binding defects collect as misfits
  * (PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>) and
- * exit non-zero; a member carrying any misfit writes no file.
+ * exit non-zero; a member carrying any misfit writes no file. --page-plan
+ * binds the stamped page plan projection-bound props build items from.
  *
  * Non-template kinds:
  *   --composition <custom/*.json> with $schema "composition-v1" derives a
@@ -39,11 +40,12 @@ import { parseWriterSections, type WriterSection, type WriterUnit } from './lib/
 import { deriveBoundEntry, shownErrors, valueBlank, type Misfit } from './lib/page-data/derive.ts';
 import { foldSectionImages, type FoldReport } from './lib/page-data/images.ts';
 import { deriveSecondaryPage, deriveStatusPage } from './lib/page-data/status.ts';
+import { normalizeRoute, type PlanRouteEntry } from './lib/page-data/projections.ts';
 
 const { valueBlank: isBlank, parseRef, propBinding } = bindingResolution as {
   valueBlank: (value: unknown) => boolean;
   parseRef: (ref: string) => { source: string; frag: string | null; headingOnly?: boolean };
-  propBinding: (value: unknown) => { kind: 'ref'; refs: string[] } | { kind: 'literal'; value: unknown };
+  propBinding: (value: unknown) => { kind: 'ref'; refs: string[] } | { kind: 'literal'; value: unknown } | { kind: 'projection'; projection: string };
 };
 
 type ContentAuthority =
@@ -77,6 +79,7 @@ interface CliArgs {
   out?: string;
   metaLookup?: string;
   check: boolean;
+  pagePlan?: string;
   siteMediaMap?: string;
   componentMap?: string;
   assignmentManifest?: string;
@@ -178,6 +181,7 @@ function parseArgs(argv: string[]): CliArgs {
     out: args.out,
     metaLookup: args['meta-lookup'],
     check,
+    pagePlan: args['page-plan'],
     siteMediaMap: args['site-media-map'],
     componentMap: args['component-map'],
     assignmentManifest: args['assignment-manifest'],
@@ -213,13 +217,6 @@ function truncateAtMetadataBoundary(body: string): string {
   return fallbackIndex === -1 ? body : lines.slice(0, fallbackIndex).join('\n');
 }
 
-function normalizeRoute(route: string): string {
-  let normalized = route.toLowerCase().split('#')[0];
-  if (!normalized.startsWith('/')) normalized = '/' + normalized;
-  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
-  return normalized.length === 0 ? '/' : normalized;
-}
-
 const isRecord = (value: unknown): value is Record<string, unknown> =>
   typeof value === 'object' && value !== null && !Array.isArray(value);
 
@@ -468,7 +465,8 @@ function derivePage(
   sections: CompositionSection[],
   fold: FoldInputs,
   check: boolean,
-  pageKind: 'template' | 'custom'
+  pageKind: 'template' | 'custom',
+  pagePlan: PlanRouteEntry[] | undefined
 ): PageResult {
   const { sections: writerSections } = parseWriterSections(page.body, page.bodyOffset);
   const sectionById = new Map<string, WriterSection>(writerSections.map((s) => [s.id, s]));
@@ -633,6 +631,9 @@ function derivePage(
         sectionById,
         misfits: [] as Misfit[],
         reported: new Set<string>(),
+        check,
+        pagePlan,
+        pageRoute: page.route !== undefined ? normalizeRoute(page.route) : undefined,
       };
       const { values, claims } = deriveBoundEntry(sectionEffective, role, cid, present, deriveCtx);
       misfits.push(...deriveCtx.misfits);
@@ -780,6 +781,20 @@ function discoverPages(args: CliArgs): WriterPage[] {
 
 function main(): void {
   const args = parseArgs(process.argv.slice(2));
+  let pagePlan: PlanRouteEntry[] | undefined;
+  if (args.pagePlan !== undefined) {
+    if (!existsSync(args.pagePlan)) halt('INVALID_INPUT', '--page-plan file not found: ' + args.pagePlan);
+    let parsedPlan: unknown;
+    try {
+      parsedPlan = yaml.load(readFileSync(args.pagePlan, 'utf8'));
+    } catch (e) {
+      halt('INVALID_INPUT', args.pagePlan + ': page plan failed to parse: ' + (e instanceof Error ? e.message : String(e)));
+    }
+    if (!isRecord(parsedPlan) || !Array.isArray(parsedPlan.routes)) {
+      halt('INVALID_INPUT', args.pagePlan + ': page plan must be a YAML object with a routes array');
+    }
+    pagePlan = parsedPlan.routes as PlanRouteEntry[];
+  }
   let sections: CompositionSection[] = [];
   let pageKind: 'template' | 'custom' = 'template';
   if (args.composition !== undefined) {
@@ -830,7 +845,7 @@ function main(): void {
       ? { ...deriveSecondaryPage(page, metaLookup), fieldErrors: [] as Array<{ cid: string; error: FieldError }> }
       : args.kind === 'status'
         ? { ...deriveStatusPage(page, metaLookup!), fieldErrors: [] as Array<{ cid: string; error: FieldError }> }
-        : derivePage(page, sections, fold, args.check, pageKind);
+        : derivePage(page, sections, fold, args.check, pageKind, pagePlan);
     emitMisfits(page.slug, result.misfits, result.fieldErrors);
     if (result.data === null) {
       failures += 1;
