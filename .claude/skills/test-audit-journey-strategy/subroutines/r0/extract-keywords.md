---
name: "r0/extract-keywords"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Extract keyword and demand-signal opportunities from the R0 evidence set.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing sweep.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/keywords.md"
    description: "R0 keyword and demand-signal opportunity map for the client audit run."
outputs:
  - key: "keywords_path"
    type: "path"
    description: "Written R0 keyword opportunity map."
---

# Subroutine: r0/extract-keywords

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/keyword-opportunity.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `sweep.md`.
2. Read `libraries/run-spine.md` and `keyword-opportunity.md`.
3. Read `<run_path>/source-choice.json`; HALT `SOURCE_CHOICE_MISSING` when it is absent — never guess a source.
4. In Ahrefs mode (`selected_source: ahrefs`): run `bun scripts/run-ahrefs-pull.ts keyword-surfaces --run-path <run_path> --keywords <comma-separated-seeds>` (the `r0/pull-ahrefs-data` leaf) with seeds drawn from harvest/VOC vocabulary, and consume `<run_path>/ahrefs/keyword-surfaces.json` as direct demand data. In web-search mode: infer demand per the labelled-estimate doctrine; do not run the pull leaf.
5. Extract demand signals, search intents classified against the live SERP rather than phrasing alone (Broder, 2002; Moz, Search Intent Guide), `social brain / Personal Trust / WHO` navigational demand where people/accountability/reputation queries appear, opportunity notes reading KD as link-competition intensity paired with the brand's own authority (Ahrefs, Keyword Difficulty documentation) and quick wins by volume-versus-difficulty with brand-fit as tiebreaker (Moz, Keyword Research Guide), and fork seeds.
6. Write `keywords.md` under `run_path`, opening with the `## Capabilities` line from `capabilities_line` and stamping every indicator row with `kind`, `source`, and `date`.
7. Log keyword evidence and handoff readiness for `substrate`.

## Verification

- [ ] `keywords.md` exists under the client run path.
- [ ] `source-choice.json` was read and the recorded source governed the extraction mode.
- [ ] The `## Capabilities` line is present and every indicator row carries `kind`, `source`, and `date`.
- [ ] Intent and opportunity are separated.
- [ ] Navigational WHO/reputation demand is tagged as `social brain / Personal Trust / WHO` when present.
- [ ] Fork seeds are traceable to upstream R0 evidence.
