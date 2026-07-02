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
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/keywords.md"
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
3. Extract demand signals, search intents classified against the live SERP rather than phrasing alone (Broder, 2002; Moz, Search Intent Guide), opportunity notes reading KD as link-competition intensity paired with the brand's own authority (Ahrefs, Keyword Difficulty documentation) and quick wins by volume-versus-difficulty with brand-fit as tiebreaker (Moz, Keyword Research Guide), and fork seeds.
4. Write `keywords.md` under `run_path`.
5. Log keyword evidence and handoff readiness for `substrate`.

## Verification

- [ ] `keywords.md` exists under the client run path.
- [ ] Intent and opportunity are separated.
- [ ] Fork seeds are traceable to upstream R0 evidence.
