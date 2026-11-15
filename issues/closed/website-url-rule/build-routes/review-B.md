# Review B: build-routes

Slot B, check.review, 2026-11-14. Base `7ec1d6f78d3effe0b6c4265bd46de0008059c4c4`, reviewed head `0c542f22e91c722e74d7af2186880db557153d1a` (worktree clean, matches the report's committed head).

## Verdict: nits

No Fix. Every done-criterion has a passing proof on the reviewed head, the one paid launch is within its bound, and every Test-Change trailer cites a real source.

## Criteria against evidence

- C1: page-assembly step 2 and the Gate row name `src/pages/[...<param>].astro`. The param rule matches LR-5 (lowercased family key, `[^A-Za-z0-9]` -> `_`, numeric suffix from 2 in sorted order). `getStaticPaths` emits writer-manifest routes without outer slashes. Step 8 records the route verbatim. The data-name line sits in step 3. whole-skill-default Membership branching points to step 2. Proven by `build-routes.test.ts` text cases plus a reading of the diff.
- C2: there is no `/services/${` and no collection-prefix route file in the owned folders. The Service Page Template's Related Services reads `service-family-routes.json` `href`/`label` (the shape in shared-data-prepass.md:164). Proven by the walk test plus a reading of the diff.
- C3: a real astro build over three families with mixed prefixes (`/bed-bugs`, `/bed-bugs/amherst-ny`, `/services/termites/amherst-ny`, `/products/skillet`). The page-map writer binds each route to its family file. `checkCompositionParity` passes with no multi-family WARN, and the swap case fails with `Order mismatch`. Deliberate breaks are logged: `check-c3-break-two-families-*`, `check-c3-break-slug-only-*`.
- C4: stage 10 was re-recorded through `capture.ts --stage 10` on `3e791d5796`. The recorded `[...service].astro` (lines 62-73) inlines the members with their writer-manifest routes under param `service`. The stage-11 build and stage 12 pass in `check-c4-spine-1794625424162-758736.log` (109 pass). The child transcript has 0 reads of `composition-spine.test.ts` or `build-routes.test.ts`.
- C5: `childFlags` checks tree mode once over all rows (`[│├└─]`, so the inventory `- ` bullet does not count), then compares the next row's prefix length. Without a tree it keeps URL descent. `classify` is unchanged. Proof: `check-c5-1794625423075-758404.log` (23 pass). Breaks: `check-c5-v1..v4-*` and `check-c5-break-landed-*`.
- C6: the Q4 regex is clean over 11 files. The hub stays `/services`. No URL rule prose was added.

## Verification evidence

I reran nothing. Head and inputs are unchanged since these runs:

- `akrogon verify` green on `0c542f22e9` (`check-cheap-1794625453828-759748.log`, `check-setup-1794625434783-759748.log`).
- `check c1-3-6: 0` (10 pass), `check c5: 0` (23 pass), `check c4-spine: 0` (109 pass), all on `0c542f22e9`.
- Proof freshness: each criterion test file was last changed in `671d97467a`, before the runs above. The stage-10 recording was committed in `05ae32f0da`/`0c542f22e9`, and the c4 run was on `0c542f22e9`. No change since planning skips or filters a planned test. The plan's proof commands match the report's.

## Paid count audit

Grant `grants[0]`, bound 2 `capture.ts --stage 10` invocations. Logs: one `check-stage10-capture-1-*.log`. `issues/timings.jsonl`: one start/end pair, run `f242c001-…`, exit 0. The report records 1 of 2 used. Count, logs and timings agree.

## Test-Change trailers (`7ec1d6f78d..HEAD`)

- `671d97467a` `map-unit-types.test.ts`: the trailer cites criterion 5. The change adds a describe only, and the inventory hub test is kept. Accepted.
- `671d97467a` `composition-spine.test.ts`: the trailer cites Q1. The design names both stage-10/11 reads as outdated expectations. Accepted.
- `29d7e51aad` `stage11-site/.page-bindings.json`: the trailer cites Q1. Only the file path changed and the routes are kept (plan N2). It is the same outdated expectation, and stage 12 reads these bindings. Accepted.
- `3e791d5796` `manifest.yaml`, `service-template.yaml`, `capture.ts`: the trailers cite D9/LR-9, which the design names as owned test input. Accepted.
- `05ae32f0da` and `0c542f22e9` recording files (14 trailers): each cites the real capture run on `3e791d5796`. They were re-recorded, never hand-patched. Accepted.

## Docs

The changed behavior is documented in `write-content/kit/contracts.md:240` and `units/custom-page.md:107`. Both say `has_child_pages` is "true when the IA places other pages under this route". Tree nesting now matches that text more closely, so no doc claim became wrong. The diff has no `AREA.md` files.

## Nits

- N1: The Service Page Template filters `service-family-routes.json` by `r.slug` against `service.relatedServices`.
  - Concern: if a navigation item's `slug` differs from the registry slug, or no composition makes the prepass emit the default projection, the related link disappears or the import fails at build.
  - Why deferred: this is a handcrafted reading of an example. No real build or recording shows a mismatched slug or a missing projection file.
  - What would promote it: a real dev-build-astro run where `relatedServices` slugs miss the projection's `slug` values, or where the projection file is absent.
- N2: The stage-10 fixture routes keep the `/services/` prefix, so the recording alone cannot tell a manifest route from prefix plus slug.
  - Why deferred: the plan and report already name this limit, and C3 covers the root and mixed-prefix shape.
  - What would promote it: a later recording consumer that relies on stage 10 for root-route proof.

Neither Nit names a reusable cross-leaf mechanism, so no lesson was written.

## Operator actions

None.
