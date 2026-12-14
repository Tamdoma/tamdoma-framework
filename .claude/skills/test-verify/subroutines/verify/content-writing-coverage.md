---
name: content-writing-coverage
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff; required because the upstream-comparison read condition is content-dependent.
  optional:
  - key: existing_url_inventory_path
    type: path
    description: Canonical crawled-200 URL inventory.
  - key: approved_redirect_map_path
    type: path
    description: Frozen approved redirect map.
  - key: public_redirects_path
    type: path
    description: Source public/_redirects file.
  - key: dist_root
    type: path
    description: Freshly rebuilt Astro dist directory.
  - key: redirect_coverage_report_path
    type: path
    description: Destination for coverage-report.json.
  - key: wrangler_config_path
    type: path
    description: Optional Wrangler static-assets config when deployment prep already exists.
outputs:
  - key: repairs
    type: path
    description: Repairs envelope at the directory of outputs.log_path, written by the test-verify SKILL Step 4 repairs epilogue.
---

# Content Writing Coverage

Render-layer slice: body

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path`
- the IA or wireframe artifact that defines required sections
- the written content deliverable from the current phase

Run:

```bash
bun .claude/skills/test-verify/scripts/check-writing-pages.ts "$ARGUMENTS"
```

Route selection: when the write handoff's `skill` is `write-draft-landing-copy`, the same script reads the landing deliverable directory (`outputs.deliverable_dir`) through the landing census: required files `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md`; a missing file is a `section-missing` finding naming it.

The script prints `{"findings":[...]}`. Manifest findings name `page`, `unit_id`, `check` (`authoring-label-leak`, `structure`, `section-missing`, `proper-noun-source` or `services-links`), `kind` and `detail`; a `services-links` finding means the page's `services-grid` section does not list its spec's `services-grid` rows with the same hrefs in the same order, or a featured row has no `: one short line` after its link, or a plain row has one (anchor wording is never compared); landing findings carry `page`, `section` and `producer` in place of `unit_id`, with the same `check`, `kind` and `detail`. Exit 0 means no findings, exit 1 means findings, exit 2 is a usage error or unreadable input named on stderr and is a `HALT:` outcome.

Cross-page repeats (write-content route only): resolve the manifest from the verified write handoff as below. Run from the repository root, passing a `/.spec/...` manifest path as `.spec/...` whether it was declared or derived:

```bash
bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml>
```

The script prints `{"candidates":[...]}`: each candidate names a `passage`, the `keep` page (`page`, `unit_id`) and the `change` pages (`page`, `unit_id`, `text`) that repeat it. Candidates are evidence, never findings, and exit 0 says nothing about repeats; exit 2 is a `HALT:` outcome. Decide each candidate yourself: a passage a reader meets again on another page with nothing new is a defect. These are not defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line and the spec's internal link. Record every candidate under a `## Cross-page repeats` log section, one row each: passage, keep page, change pages, choice (`defect` or `not a defect`) and reason. With no candidates, the section says so.

Cross-reference:
- For each required IA or wireframe section, verify the written output contains a corresponding section with real copy.

PASS threshold:
- PASS only if every required section is present and not placeholder content.
- A section of one or two sentences is real copy; length is never a finding.

FAIL threshold:
- FAIL if any required section is missing, empty, or placeholder text.
- FAIL for each `check-writing-pages.ts` finding.
- FAIL for each cross-page repeat candidate judged a defect.

coverage_basis: scope=census; surface=every required IA/wireframe section plus every manifest page checked by check-writing-pages.ts; renditions=written content deliverable

Repairs mapping (route `content-writing-verify`):

| finding | kind | items content |
|---|---|---|
| required section missing, empty, or placeholder | `missing_sections` | the missing or placeholder section ids, one entry each |
| `check-writing-pages.ts` finding with `kind: missing_sections` | `missing_sections` | `check:detail`, one entry per finding |
| `check-writing-pages.ts` finding with `kind: violations` | `violations` | `check:detail`, one entry per finding |
| cross-page repeat candidate judged a defect | `violations` | one entry per `change` page, on that entry's `unit_id`: `cross-page-repeat:` the passage, then "cut it or fold its fact into a sentence only this page carries; never reword it; <keep page> keeps it" |

Resolve each failing page to its write-content batch unit through the verified phase handoff's manifest/assignments refs: read `inputs.manifest_path` when declared, else derive `<inputs.output_path>/manifest.yaml` per the write-content `manifest_path_pattern` (the live handoff shape carries no manifest ref on the non-batch path, so this derivation is explicit). Read `inputs.batch_assignments_path` when declared, else `_batch-assignments.yaml` in the directory the unit `spec_path`s share. Match the flagged page on the manifest unit's `path` or `route`; the unit supplies `unit_id`, `path`, and `spec_path`.

A FAIL finding that names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written.

Landing findings (`producer: write-draft-landing-copy`) name the producer and skip unit resolution: `copy-verify` is not in `ROUTE_KINDS`, so no findings.json or repairs.json is written for them.
