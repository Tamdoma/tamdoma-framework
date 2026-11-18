# Map D: built-output-gates

Slot D, Claude Fable 5.2. Read at framework head `def6a2465a` on 2026-11-18. Paths are relative to `.claude/skills/` unless they start with another root. No other seat's map was read.

## 1. Seeds at head

| Seed | Status | Evidence |
|---|---|---|
| #646 | Reproduces | `dev-build-astro/scripts/verify-nav-closure.js:121-124` returns 0 before reading dist when the spec is absent. Self-test `spec-absent` pins the pass (`:246`). Gate text accepts it (`dev-build-astro/verification-gates.json`, `nav-closure`), and so does `subroutines/phases/post-build-gate.md:290`. |
| #662 | Reproduces | `verify-nav-closure.js:152-156` accepts a route only from the nav spec or the intent file. The gate never reads an `<a href>`. |
| #647 | Partly fixed, three parts left | Fixed: Checks 10, 12, 13 are gone and Check 8 allows `mdInline` (`verify-astro-architecture.js:11,86`, `aef9445676`). Fixed for the pre-page run: Checks 16 to 18 skip with no maps path, and `2eece96b47` (2026-10-29) dropped that flag from `pre-page-gate.md:86`. Left (a): Check 19 reproduces in a scratch fixture. `app.css` holds `@import "./variant.css" layer(components);`, `variant.css` holds `.variant-card{}`, and the check fails on `variant.css:1`. `lib/architecture/css-checks.js:54` reads each file alone. The script's own self-test builds that same layout (`verify-astro-architecture.js:399-402`). Left (b): the documented pre-page command (`pre-page-gate.md:80-84`) passes no `--dist-root`, so the script exits `DIST_ROOT_MISSING` before any check (`verify-astro-architecture.js:1047-1051`, run in scratch). Left (c): supplying a dist needs a build, and the build throws `PAGE_MAP_BINDINGS_INVALID` because `.page-bindings.json` is written at finalize (`kit/pattern-page-map-writer.cjs:59-65`). The pre-page gate cannot run on evidence the site has at that step. |
| #651 | Reproduces | `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:64-65` moves the root to `_approved/`. The sink skip compares against `src/data/analytics.public.json` (`:49,88`). No `ui/` skip exists. `route-pairing.ts:20` halts. `dev-build-astro/scripts/approved-page-data.js:34` mirrors those files. |
| #654 | Reproduces | Scratch run: a page with `'---'` in frontmatter crashes `verify-href-gate.js:253` with Babel `Unterminated string constant`. Second instance of the same defect: `lib/architecture/composition-checks.js:205` uses `split('---')` for Check 16 render order. Three other readers anchor the fence to a line: `lib/architecture/scan-helpers.js:22`, `verify-emdash-queries.ts:52-59`, `_shared/libraries/motion-vocabulary/index.js:95`. |
| #655 | Reproduces | `verify-schema-conformance.js:268` (`plan.routes[record.route]`) and `:312` compare exactly. `record.route` is `fileRoute` (`_shared/libraries/file-route/index.js:29-34`), which gives `/x.html`. Plan keys are `/x/` (`_shared/libraries/schema-plan/index.js:134`). |
| #660 | Reproduces | `verify-schema-conformance.js:57-62` resolves from route tokens only. `schema-plan/index.js:151` has no plan-wide values. All three producers carry the same rule (`test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:281`, `national-schema-recommendation.md:262`, `schema-recommendation.md:431`), so local and national plans can fail the same way. |
| #657 | Reproduces | `kit/pattern-layout-template.astro` lifecycle block, `kit/emdash/pattern-emdash-layout.astro:163,168`, `kit/typed-header-template.astro:360`, `scripts/lib/architecture/motion-check.js:49,56`, `scripts/migrate-to-baseline.js:694,700,702`, `scripts/verify-mockup-prefix.js:229`, self-test literal `verify-astro-architecture.js:424-425`, guides `libraries/motion-mount-guide.md:31,36`, `astro-syntax-quickref.md:337,342`, `prohibitions.md:75,97`. The same skill uses `window` where it works: `subroutines/analytics/gtm.md:202`, `test/mpa-navigation/e2e/mpa.spec.ts:22`. |
| #683 | Reproduces | `test-audit-technical-seo/scripts/map-sitemap-membership.ts:217` tests `Inlinks === 0`. The test pins that rule (`test/sitemap-membership.test.ts:147`). |

## 2. Root mechanisms

- M1, proxy evidence for a link property (#646, #662, #683). "Reachable" is read from a declaration (nav spec, intent file) or a tool's summary count (`Inlinks`), never from the link rows. One proxy passes real orphans and fails linked pages.
- M2, one route with many key forms (#655, #660). I counted about 25 route normalizers under `.claude/skills` (`routeKey`, `normalizeRoute`, `normalizePathname`, `normalizeRouteHref`, `fileRoute`, `routeFromFile`). The build record `dist/.build-origin.json` already owns site, base, format and trailing slash, and `fileUrl` reads it. Schema conformance ignores it. The plan re-declares values the record owns (`site-url`, `current-url`) once per route, 194 times on Korvat. `learnings/LESSONS.md:121` records the same class from 2026-09-29.
- M3, gate placed before its evidence exists (#647 b and c). A dist-reading script is called at a step with no pages and no bindings.
- M4, directory walk with a deny-list where a manifest names the members (#651). `.page-map.json` `data_file` already lists page data. The walk plus skips (`shared`, `_*`, `.ts`, analytics sink) grows one skip per new non-page file. #458 added one and #651 asks for two more.
- M5, source-shape check of a runtime or cascade property (#657, #647 a, #654). Check 23 regexes a listener string, Check 19 scans a file without its import, and the href gate cuts `.astro` text by substring. Each reads source text narrower than the language. In #657 the check locks a browser bug in, and four more copies repeat it.

Point defects inside these: the `composition-checks.js:205` split (M5), the `emdash` fence reader's `\n---` prefix match (not charted, no report).

## 3. Systems pass

Stocks: 18 gate bindings, all blocking, in `dev-build-astro/verification-gates.json`. 35 `verify-*` scripts in `dev-build-astro/scripts`. About 22 numbered checks left in the architecture script. 17 nav-closure fixture cases, 6 of them about spec action links and not closure. About 25 route normalizers. 5 frontmatter fence readers. About 30 files with a `pageshow` or `pagehide` copy. Each gate description in `verification-gates.json` is a second prose copy of the script's rule, and `post-build-gate.md:117,289-291` is a third.

Flows: a check enters with a fix. A check leaves only by a dedicated deletion leaf (`aef9445676`, and `d9cd08aa7c` which moved the dead-link check from nav-closure to href-gate). Consumer sites enter the gates with shapes the fixtures never had: ecommerce listings, an `_approved` mirror, `format: file`, a `'---'` literal.

Reinforcing loops:
- R1, fixture mirrors the kit. Gate fixtures are written by the gate's author in the kit's shape, so the gate passes its self-test and fails the first new site type. Each report adds a skip or a fixture, never a different evidence source (#458 then #651).
- R2, check and kit copy each other. Check 23 enforces the kit text, the kit text satisfies Check 23, and the migration script writes it into old sites. A wrong pattern becomes more entrenched with each copy (#657).
- R3, declarations as workaround. A gate that cannot read the build asks for a hand-kept file (intent file, per-route tokens). The file goes stale, so a staleness check is added (`NAV_CLOSURE_INTENT_STALE`). Korvat now generates the intent file per build, which makes the gate check its own input.
- R4, fail-open pinned by test (`spec-absent`, `Inlinks 0`). Fixing the gate first means deleting its test.

Balancing loops that under-correct:
- B1, residue acceptance clears the run, not the gate. A halt (#651) has no acceptance path at all.
- B2, the post-launch audit catches orphans (#646), but its own rule has the same proxy defect (#683).
- B3, seeds. They arrive per symptom, so fixes arrive per symptom.

What to remove so the class stops:
- S1: delete nav residency as the closure model. Read closure from built anchors.
- S2: delete the pre-page run of the architecture script.
- S3: delete Check 23's listener-shape regexes and the kit lifecycle block. The observer module owns its lifecycle.
- S4: delete the directory walk in render coverage. Start from the page map.
- S5: delete per-route copies of build-record values in schema plans. The verifier reads the record.
- S6: one frontmatter splitter for `.astro` readers.

## 4. Forks, next first

### K1. What evidence decides that a built page is reachable? (#646, #662)

- Pick O1: an indexable built route passes when it is reachable from `/` through built `<a href>` links, or is listed in the intent file. Nav residency stops deciding closure. The spec-absent pass goes away because the rule needs no spec. Reason: it is the property the reporters and the audit mean, it has one right answer from dist, and it needs no artifact an older site lacks (5a). Cost: a rewrite of `verifyProject`, about 10 fixture cases rewritten, and gate prose in two files.
- Rejected O2, fail closed when the spec is absent: dead-ends every pre-July site and leaves #662.
- Rejected O3, at least one inbound link from another page: two orphans that link each other pass.
- Rejected O4, keep residency and add link reading as a second accept path: keeps two models and the stale-intent machinery.
- Evidence: `verify-href-gate.js:334-340,413-418` already resolves every anchor under the URL policy (practitioner, read 2026-11-18). `d9cd08aa7c` is precedent for moving a link property to the dist reader (practitioner). Seed #662 counts 148 product links on `/trgovina/` (operator-side report, unverified here). Reachability as the orphan definition is model-knowledge.
- Pitfalls: links rendered only by client JS are not in dist HTML (removed by a done-criterion naming static anchors as the evidence, with the intent file as the recovery). SSR routes have no dist file (removed by reusing href-gate's `unproven` pattern, never failing). Pagination with `rel=next` only (charting probe on the Korvat listing shape, read-only). A second anchor walker drifting from href-gate (removed by exporting one walk from one module).
- Unasked question: should a `nofollow` link count as reaching a page? My pick: yes for the build gate, since the property is "a visitor can get there".

### K2. Where does the nav spec validation go, and does the intent file stay?

- Pick: keep the file `verify-nav-closure.js` and the gate id. Spec validation runs only when a spec exists. The intent file stays for deliberate unlinked pages (campaign pages). `INTENT_STALE:nav-resident` is deleted, and a new stale reason covers a listed route that is in fact reachable. Reason: smallest change that leaves one gate per property. Cost: small.
- Rejected, fold closure into href-gate: one script would own two properties and its 24 exact-output cases would all change.
- Rejected, delete the intent file: campaign pages would need a fake link.
- Evidence: self-test case list `verify-nav-closure.js:236-253` (practitioner, 2026-11-18).
- Pitfall: Korvat's generated intent file becomes all-stale on the first run (removed by a named recovery line in the finding: delete the rows).
- Unasked: who owns nav spec shape checks long term. They are a writer contract of `design-create-compositions`, not a built-output property.

### K3. What is the audit orphan rule? (#683)

- Pick O1: a sitemap member is an orphan when no `Hyperlink` row in the link export has it as `Destination` with a different `Source`. Reason: the script already loads that export, and the rule matches K1's intent on crawl evidence. Cost: add `Source` to the required link columns, rewrite one test.
- Rejected O2, empty `Crawl Depth`: closer to K1's reachability and present in exports (`kit/fixtures/modernmedicalfl-g2b-full/raw/internal_all.csv` column 41), but its meaning for sitemap-discovered URLs is model-knowledge only. Worth a charting probe. If the probe confirms it, O2 is the better rule.
- Rejected O3, `Unique Inlinks`: still counts the self-link.
- Evidence: export headers hold `Type`, `Source`, `Destination` (practitioner, same fixture folder, 2026-11-18). Seed #683 records Inlinks 1 with empty depth on 7 pages (reporter, unverified).
- Pitfalls: canonical and sitemap rows counted as links (removed by filtering `Type`). URL form differences between source and destination (done-criterion with a self-link case and a slash-variant case).
- Unasked: should build side and audit side share one written rule sentence? Yes, one sentence in the audit doc that the gate description points to. No shared code, since the evidence differs.

### K4. How do schema plan routes and tokens meet the build? (#655, #660)

- Pick: the verifier keys built pages and plan routes with the shared `routeKey` after `fileUrl`, and it resolves `site-url`, `home-url` and `current-url` from `dist/.build-origin.json`. Route tokens override. The three producer docs stop asking for those values per route. Reason: the build record is the one owner, and `schema-graph-rendering.md:40` already tells the renderer to take `[site-url]` from the Astro `site`. Cost: one verifier, three doc lines, two fixture cases.
- Rejected, add a plan-wide `tokens_values` field: a second owner of the site URL that can disagree with the build.
- Rejected, a plan-time check that every id token is bound: adds a check (3a) for a value the plan should not hold.
- Rejected, normalize only (#655 alone): unhides 193 #660 failures.
- Evidence: `file-route/index.js:57-79`, `schema-plan/index.js:151`, `compute-batch-assignments.md:98` (practitioner, 2026-11-18).
- Pitfalls: plan `site-url` in Token Sources differs from the build `site` (the finding names both values. It is a real defect). Other unbound tokens such as `business-name` stay unresolved (done-criterion: an unresolved declared token reports once per plan, not once per route).
- Unasked: should the roughly 25 route normalizers be cut to one here? No. That belongs to single-source-contracts. This leaf only stops adding one.

### K5. What runs at the pre-page gate? (#647 b, c)

- Pick: delete the automated architecture command from `pre-page-gate.md`. Keep the manual checklist. Reason: nothing the script checks is made stale by page assembly. Layout, CSS, config and component findings cost the same to fix after assembly, and the post-build gate runs the script one route later. Cost: a doc edit.
- Rejected, a source-only mode flag: a multi-mode script, and the split must be kept current by hand.
- Rejected, a probe build with stub bindings: builds evidence in order to check it.
- Evidence: scratch run and `SKILL.md:322-335` (practitioner, 2026-11-18).
- Pitfall: a component-level defect (Check 8, 9) found after 194 pages are assembled. Cost is one component fix and a rebuild, with no re-assembly. The leaf states this.
- Unasked: are manual rows 3 and 4 (`ls | wc -l` counts) proxies too? Likely. Out of the seeds' scope, so flag it to test-proof-integrity.

### K6. Checks 19 and 23 (#647 a, #657)

- Pick for 23: `pattern-motion-observer.js` exports one mount function that binds `DOMContentLoaded` on `document` and `pageshow`/`pagehide` on `window`. Kit layouts call it. Check 23 keeps only "layout imports the observer and calls mount" and the CSS import checks. All listener-shape regexes are deleted. The `motion-coverage` gate still catches hidden elements with no driver. Proof: one Playwright back-navigation case in the existing `test/mpa-navigation/e2e/mpa.spec.ts`. Cost: three kit files, the check, the migration script, guides.
- Pick for 19: resolve `@import "<file>" layer(...)` from the Tailwind entry and treat the imported file as layered. Reason: it is the only owner of a real property (Tailwind v4 drops precedence for unlayered rules) and it can read the import.
- Rejected, swap `document` for `window` in every copy: keeps about 30 copies and the regex.
- Rejected, delete Check 19: nothing else catches unlayered first-party CSS.
- Evidence: HTML spec dispatches page transition events at `Window` (model-knowledge, no browser run. The Playwright case converts it to practitioner). `gtm.md:202` and `mpa.spec.ts:22` use `window` (practitioner, 2026-11-18).
- Pitfalls: built sites carry the `document` form (`migrate-to-baseline.js` rewrites to the mount call. The old form is a named finding with that command as recovery). The `typed-header-template.astro:360` listener is not motion (same target fix, separate done-criterion).
- Unasked: do variant scripts (`motion-mount-guide.md:50`) share the lifecycle? They should use the same mount.

### K7. Render coverage file census (#651)

- Pick: build the data file list from `.page-map.json` `data_file` values. Delete the walk and its skips. A map entry whose file is missing halts as today. Reason: the page-map gate already proves every dist route has an entry. Cost: one function and its tests.
- Rejected, add `ui/` and mirror-path skips: the next non-page file repeats #651.
- Rejected, stop mirroring non-page files in `approved-page-data.js`: fixes only the mirror root.
- Evidence: `route-pairing.ts:5-13`, `verification-gates.json` `page-map` (practitioner, 2026-11-18).
- Pitfall: a page data file bound to no route is no longer reported. The `composition-coverage` gate owns data with no page. A done-criterion names that.
- Unasked: do entries with `data_file: null` hide pages from coverage? Count them on a real map as a probe.

### K8. Frontmatter fence (#654)

- Pick: `verify-href-gate.js` and `composition-checks.js:205` use `splitFrontmatter` from `scan-helpers.js:22`. No fork needed unless the door wants the Astro compiler. Rejected, `@astrojs/compiler`: correct but async, and a new dependency for one boolean.

## 5. Leaf split

| Leaf | Mechanism, seeds | Owned files | Deletes | Blocked-by |
|---|---|---|---|---|
| built-link-closure | M1, #646 #662 | `verify-nav-closure.js`, its fixtures, the shared anchor walk exported from `verify-href-gate.js`, gate description, `post-build-gate.md:117,290` | residency rule, `spec-absent` pass, `INTENT_STALE:nav-resident` | none |
| audit-orphan-links | M1, #683 | `map-sitemap-membership.ts`, `test/sitemap-membership.test.ts` | `Inlinks === 0` rule and its pin | none |
| schema-build-record | M2, #655 #660 | `verify-schema-conformance.js`, fixtures, three producer docs | per-route `site-url`/`current-url` instruction | none |
| pre-page-evidence | M3, #647 b c | `pre-page-gate.md` | automated architecture command | none |
| motion-and-layer-source | M5, #657 #647 a | observer kit, three kit layouts, `motion-check.js`, `css-checks.js`, `migrate-to-baseline.js`, `verify-mockup-prefix.js:229`, guides | listener regexes, lifecycle copies | none |
| coverage-page-map-census | M4, #651 | `data-extractor.ts`, its tests | walk, four skip rules, `ANALYTICS_SINK_PATH` | none |
| astro-fence | M5 point defect, #654 | `verify-href-gate.js:251-254`, `composition-checks.js:205` | substring fence | none |

built-link-closure and astro-fence both touch `verify-href-gate.js`. That is file overlap, not a dependency. architecture-source-checks (framework-proxy-gates chart) already owns part of the architecture script, so the door should check its state before opening motion-and-layer-source.

## 6. Outside operations and pre-existing things

Outside operations: none. No paid call, no client write, no deploy.

Done-criteria rest on these. The door should probe each one:
- `node verify-nav-closure.js --self-test`, `verify-href-gate.js --self-test`, `verify-schema-conformance.js --self-test`, and the architecture script's self-tests, all run by `bun run hooks:verify`.
- Fixtures `scripts/fixtures/nav-closure/`, `href-gate/`, `schema-conformance/` (already `format: file`, `trailing_slash: never`).
- `test/mpa-navigation/` Playwright suite: confirm it runs headless in verify and can do a bfcache back navigation. Chromium often disables bfcache under automation. If it does, the criterion dispatches a `pageshow` with `persisted: true` on `window`.
- `test-audit-technical-seo/test/sitemap-membership.test.ts` and `kit/fixtures/modernmedicalfl-g2b-full/raw/` (`Source`, `Crawl Depth` columns present).
- `_shared/libraries/file-route` `fileUrl` and `readUrlPolicy`, `_shared/scripts/route-key.ts`, `_shared/libraries/page-map` `readPageMap`.
- Render coverage tests under `_shared/libraries/render-paragraph-coverage/`: confirm a fixture with an `_approved` root exists. If none does, the leaf adds one synthetic fixture.
