# Design: convert-fit-parity

## Binding decisions, verbatim

### Convert (issues/chart/emdash-convert-parity/forks/convert.md, `## Taken`; A's autopilot pick, not operator words)

**Q1 1a, kit stays the convert contract.** Binding: (i) write-profile captures every static route's `application/ld+json` blocks from the built static output and pastes them inline into the kit EmDash layout as one route-to-blocks map; the layout emits the blocks for the current route and no other JSON-LD; `findJsonLdGraph` and the single `SITE_GRAPH` / `[JSON_LD_GRAPH]` paste are deleted; common-script extraction never copies `ld+json`; a route absent from the map emits no JSON-LD; the map lives in the layout file so the export inventory and launch commit carry it unchanged. (ii) `REPLACED_FILE_EXTRA` fix text never advises deleting the import; an `astro:transitions` import names `dev-build-astro` version-migration router removal as the route that clears it. (iii) The replaced-file `src/data` exemption covers only `.json` files. Reason: removes the one defect that breaks every conversion (kit sites included) with no new subsystem; other losses are already refused by the fit check or crawl-compare; operator values favor removing over adding. Rejected: 1b preserve the project's layout and routes with per-site data wiring (new integration step per conversion and new proof surface); kit extension per behavior; waiving findings. Costs stated: the client site still migrates its router and fits heroes and sections to kit roles; a route's JSON-LD does not follow CMS edits; a CMS-created route has no JSON-LD. Standing dissent B: prefers 1b; says a captured graph is disconnected from editable data and that removing a live site's router is a behavior change.

**Q5 5a.** Two parallel leaves, `convert-fit-parity` (Q1) and `setup-doctor-truth` (Q2-Q4), no blocked-by.

Final-check corrections carried (B, adopted): the map is inline in the layout because `export.ts` `computeWrittenPaths` lists files explicitly and `launch-core.ts` `runLaunch` commits only receipt `written_paths`, so a separate map file would not deploy. Section-prop loss is not established as only a project-map gap (kit home/entry routes pass only hero and blocks); this leaf does not claim to catch or carry section props. crawl-compare does not prove navigation analytics execution; the router route relies on version-migration's own per-navigation analytics baseline.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q2-Q4 (owned by setup-doctor-truth). Off route (CHART.md): kit hero variants or extra hero fields, ClientRouter preservation, project section props.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 6 and 7 are proven at `collectConvertFitFindings` in `dev-build-emdash/test/convert-fit.test.ts`, red first. Criteria 2, 3 and 5 are proven at the write-profile boundary (`test/write-profile.test.ts`) against a static output fixture. Criterion 1 is cross-component wiring (write-profile output, served layout, crawl-compare); it uses the existing local conversion machinery (`test/e2e.spec.ts`, `test/helpers/content-fixture.ts`, `scripts/lib/compare.ts`) when no smaller check can show the served route's blocks, and fails before the change. Prove the absent-route criterion 4 through the existing local EmDash runtime using a page added after the static route map was captured (`test/helpers/content-fixture.ts` `setupContentFixture` patches the seed after write-profile), and show a deliberate map-miss fallback to another route's graph makes the proof fail. (A,B) No new machinery, no live outside call, no model stage. Criterion 8 is contract text checked by reading. Tests read the static fixture output, never a hand-copied route list.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`: delete `findJsonLdGraph`; build the route map from the static output directory `staticDistDir` already resolves (each built `.html` page's `application/ld+json` elements, in document order, keyed by the page's route); `extractLayoutMarkup` skips `application/ld+json` script elements so they never enter `[ANALYTICS_HEAD]`/`[ANALYTICS_BODY]`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro`: replace `SITE_GRAPH` with an inline route map placeholder and emit the current route's blocks; update the header comment.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` `replacedFileFindings`: fix text per decision (ii); the `isUnderDir(..., dataDir)` exemption applies only when the resolved file ends in `.json`.
- `.claude/skills/dev-build-astro/kit/quickref.md` line for `pattern-emdash-layout.astro`.

Consumers of the changed state:
- `scripts/lib/compare.ts` `comparePages` / `jsonLdBlocks` compares raw `innerHTML` per route; the emitted blocks must survive that comparison after `lib/normalize.ts` `normalizeJsonLd`. Open for the plan: whether emitting the captured block text verbatim or re-serializing parsed JSON keeps equality.
- `export.ts` `computeWrittenPaths` and `launch-core.ts` `runLaunch`: unchanged, they already carry `src/layouts/BaseLayout.astro`.
- `launch-core.ts` also calls `collectConvertFitFindings` in launch preflight; finding codes are unchanged, only fix text and the exemption scope change.
- Open for the plan: the route key format must match the served path the layout sees (`Astro.url.pathname`, entry routes use `trailingSlash: "never"`) and the static page paths (`index.html`, `about/index.html`, `about.html`), including the 404 page.
- Open for the plan: `dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro` keeps a `SITE_GRAPH` copy; find what reads it and update it to the route-map form if a test compares it with the pattern.
- Open for the plan: the stored `write-profile` hash ledger or receipt fields that record the layout content keep working with the larger layout.

Exclusions: setup doctor work (setup-doctor-truth); hero, router preservation and section props (Off route).
