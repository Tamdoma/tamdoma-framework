---
name: "finalize/distill-business-strategy"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Distill the completed Journey Strategy audit run into the nine business-strategy consumables (eight purpose-named files plus SOURCE.md) under the workspace distilled folder for downstream website-buildout consumption.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the completed audit run."
  optional:
    - key: "run_path"
      type: "path"
      description: "Completed Journey Strategy audit run directory. Defaults to .spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/ when omitted."
    - key: "strategy_output_path"
      type: "path"
      description: "Target folder for the consumables. Defaults to .spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/ built from the active workspace plus client_slug when omitted. HALTs MISSING_INPUT when client_slug is missing."
outputs_written:
  - path: "[strategy_output_path]/"
    description: "Nine distilled business-strategy consumables (eight purpose-named files plus SOURCE.md provenance) for downstream architecture, writing, SEO, and design phases."
outputs:
  - key: "strategy_path"
    type: "path"
    description: "Resolved folder containing the written consumables."
---

# Subroutine: finalize/distill-business-strategy

## Method Libraries

- `libraries/run-spine.md`

## Non-Goals

- Transform only: this leaf reformats conclusions the completed run already reached. It never re-runs analysis, invents missing conclusions, or adds strategy deliverables.
- No writes into the strategy run directory; `run_path` is read-only here.
- No promotion behavior; `finalize/promote-deliverable` owns shared-deliverable promotion.

## Procedure

1. Validate `client_slug`; resolve `run_path` from the handoff or the default run-path rule (`.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/`); resolve `strategy_output_path` from the handoff or default it to `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/` built from the active workspace plus `client_slug`. HALT `MISSING_INPUT` on any miss.
2. Verify every source artifact in the extraction table exists under `run_path`. HALT `MISSING_INPUT` naming the missing artifact; never distill from a partial run.
3. Extract each consumable from its source artifacts per the extraction table, carrying the run's conclusions verbatim in condensed, purpose-named form:

   | Consumable | Source artifacts (under `run_path`) | Extracted content |
   |---|---|---|
   | `positioning.md` | `relevance.md` | Positioning, Message Map |
   | `audience-substrate.md` | `substrate.md` | VOC, OCEAN profiles, valence, awareness stage |
   | `voice-and-narrative.md` | `relatability.md`, `identity.md` | Narrative, Tone of Voice, worldview and verbal identity |
   | `content-pillars.md` | `relatability.md` | Content Pillars |
   | `journey-prescriptions.md` | `substrate.md` | The 7R × prescription × channel table (§7) |
   | `keywords-and-reach.md` | `reach.md` | Keyword Universe, Segments, Channel Map |
   | `conversion-and-nurture.md` | `nurture.md`, `crm.md` | Nurture flows, CRM model |
   | `proof-and-trust.md` | `reliance.md`, `reality-pr.md` | Reliance system, reality plan proof framing |

4. Write the eight consumables plus `SOURCE.md` under the resolved `strategy_output_path`. `SOURCE.md` records the concrete resolved `run_path` (never a glob guess), `client_slug`, the per-file source artifacts from the table, and the distillation date.
5. Log the resolved paths, the files written, and any HALT.

## Verification

- [ ] All eight consumables plus `SOURCE.md` exist under the resolved `strategy_output_path`.
- [ ] `SOURCE.md` names the concrete run path and every per-file source artifact.
- [ ] No content appears in a consumable that is absent from its source artifacts.
- [ ] The strategy run directory is unmodified.
