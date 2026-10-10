# Review A: agent-content-extraction

Base: `1d0f1c422d82de316c2ecaaf64b7ed20d33ce416`.
Reviewed head: `5bfa51b87`.
Blind review; no peer review read. No AREA.md in the diff.

## Verification evidence

- Reran at final head: `hooks:selftest` 2605 pass / 0 fail / 180 files;
  `hooks:typecheck` + `skills:typecheck` clean; `test:check-extracted-entries`
  18/18, `test:approved-page-data` 3/3, `test:extract-template-family` PASS,
  render `verify-fixtures` 12/12.
- Independently verified the stage-6 recording: 1 dev-extract-batch dispatch,
  argv carries sonnet-5-5/medium/Skill with no skip-permissions flag,
  consumer-u4 cwd, 15 sonnet-5-5/high child entries, meta with date/revision/
  prompt, log DONE/complete with both units.
- Traced `check-extracted-entries.js` end to end (synthesis, grouping rules,
  collapse, audit, gates); traced `approved-page-data.js`; hand-traced the
  detached-price, overlap, and cta-body cases against encoded expectations.
- Sweeps: no `review_only`/`review_for`/`script_families`,
  `SECTION_SHAPE_MISMATCH`, or census remnants in the extraction flow; no
  `extract-template-family` in the spine test, stages.json, README, or
  capture.ts.

## Fixes

### F1 — dispatch example contradicts the all-agent rule

`compute-content-batch-assignments.md` Step 4: the candidate YAML lists 4
unit_ids (`page_count: 4`) while the prose directly below it describes the
same site as yielding five agent units (services with two members). A prep
agent copying the worked example emits an incomplete batch missing a family
member.
Realistic source: a real dev-build-astro prep run executing this subroutine.
Consequence today: a dispatched batch missing a page unit.
Hits: brief criterion 1 (every page unit dispatched).
Repair: add the second services member to the example `unit_ids`/`page_ids`
and set `page_count: 5`.

### F2 — approval saves before media/team mutate page data

`content-extraction.md` Step 4 saves the approved mirror, but Step 5
(media-asset-integration) writes `galleryImages` into service/location page
data and Step 6 (team-data-integration) writes providers into location page
data — both after approval. Assembly reads the stale mirror, so gallery
images and provider data never reach pages, and render coverage compares
stale data against HTML so the loss is invisible to checks.
Realistic source: any real media-manifest/team-data build (standard
local-business blueprint).
Consequence today: silent loss of media and team content from rendered pages.
Hits: brief criterion 7 + data-loss bar.
Repair (docs only): Step 4 becomes the post-extraction check gate;
finalize/coverage Step 4 (which already runs last, after team integration)
re-runs the check over final files and then saves the mirror.

## Nits

### N1 — typed census double-collects archetype prose scalars

Archetype `eyebrow`/`title`/`lead`/`heading`/`body` values are collected by
both the prose path and `collectTypedValues`, so one dropped value reports
`missing_count: 2`. Deferred: verdicts are identical either way. Promote if
a real triage is misled by an inflated count.

### N2 — kit/contracts.md §B predates the structured vocabulary

The component-to-parser registry has no rows/images entries and keeps the
parser-name fiction with "first match wins" ordering. Deferred: it halts
nothing, the Extensibility clause covers novel shapes by matching Props,
and the recorded worker produced structured entries (criterion 2 green).
Promote if a real worker flattens structured content via priority 7.

### N3 — unreachable script-producer branch in coverage doc

`content-extraction-coverage.md` still documents `script:<family>` units for
script-generated pages with no batch unit, which the retired dispatch can
no longer produce. Deferred: zero behavioral effect. Promote if script
dispatch is ever reintroduced.

### N4 — check CLI does not verify the log's skill

`check-extracted-entries.js` reads `--log` facts without checking
`skill: dev-extract-batch`. Deferred: single caller, fixed worker-log path,
no realistic misroute. Promote if a real wrong-skill log passes the gate.

## Verdict

`fix` — F1 and F2 are doc-only repairs for the repair seat.
