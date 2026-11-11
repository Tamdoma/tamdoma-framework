# water-heater-installers re-record, 2026-11-04

The previously committed `dist/water-heater-installers/index.html` was not a
faithful frozen-renderer output: it showed `## ranked-list` moved after
`Verdict` and split the ranked items across two `<ol>`s (`<ol start="2">`
items 2-8 early, a later `<ol>` carrying only the linked client item). No
renderer release produces that output; the bytes contradicted the committed
source md `04-content/pages/water-heater-installers.md`.

## Re-record method

- Source revision: `5b7203a5b` working tree (`ranked-list-window` leaf).
- Inputs: per-site tree assembled at `/tmp/site-2` — `01-persona`, `02-schema`,
  `05-design-system`, `06-images` copied from
  `homepage-chain/seed/sites/site-2`; `04-content` copied from the committed
  `sites/site-2/04-content`; `03-ia/chrome-plan.json` reconstructed
  byte-exact against `input_hashes.chrome_plan`; `04-content/chrome.json`
  reconstructed to the recorded dist's own chrome strings (nav labels
  suffixed ` site-2`, `Menu site-2`, `Footer line for site-2.`, not_found
  strings from `404.html`); `07-build/variant-assignment.json` copied from
  the committed record.
- Persona staged to the frozen bundle's schema by
  `stagePersonasFor` (`_shared/libraries/frozen-bundle-inputs.ts`) via the
  production `runFrozenBundle` path.
- Command (helper): `bun /tmp/frozen.ts`, which calls
  `runFrozenBundle('1.11.3', '/tmp/site-2', 'https://tucsonplumbingscout.example')`
  — the same function `render-sites.ts:324` uses for recorded builds.

## Verification

The re-rendered `dist/water-heater-installers/index.html` is byte-identical
to the previously committed recording except that the `ranked-list` section
(one `<ol>`, all 8 items in ranking order, client item first) now sits where
the frozen renderer places it — after `Methodology note`, before
`Entry blurbs` — matching the committed source md's `ol: 8` structure. All
other bytes (head, chrome, all other sections, footer) compare equal to the
prior recording. Only this one page was re-recorded; the rest of `dist/`
keeps its committed bytes.

`dist_tree_hash` in `build-record.json` was recomputed over the corrected
tree (`tree-hash.ts`); `input_hashes` describe the original recording inputs
and are left unchanged.

Affected consumers rerun after the re-record: full
`run-fixture-network.ts` (per-site audit replays `execAudit` + `copyRecorded`
over this `07-build`), `run-fixtures.ts`, `one-client-link-e2e.test.ts`,
`ranked-list.test.ts`, `assemble-page.test.ts` — all green under
`implementation/check-recheck-b-*.log` evidence.

2026-11-11 (satellite-writer-contract): the planned `run-sites.ts` refresh
route halted `NETWORK_BUILD_FAILED … audit: exiftool` — `exiftool` is not
installed on this host, and renderer resolution also needs the design
package absent from staging. The substitute proof is `runFrozenBundle`
(1.11.3) over a staged tree carrying the committed inputs plus the
`coverSiteLinkGraph` append, then `currentBuildInputHashes` equality and a
committed-dist byte diff; `build-record.json` was rewritten by
`writeBuildRecord` with frozen `built_at`.
