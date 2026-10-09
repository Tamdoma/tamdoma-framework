# Journey Strategy Buildout

Operator-selectable extension for clients who paid for strategy: it runs the
full gated Journey Strategy audit inside the website walk and distills the
completed run into `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`, where downstream
architecture, writing, SEO, and design phases consume it as the positioning
source of truth beside the raw business facts. The workspace and `client_slug` bind to concrete values before dispatch, with no literal placeholder reaching a handoff.

It attaches to all three website blueprints (`local-business-website`,
`national-brand-website`, `ecommerce-website`) after the `info-gathering-research`
phase. The five contribution target phases are identically named across the
three blueprints, so this one manifest serves all attach targets.

## Phase Shape

`journey-strategy-audit-call` is a manual-shaped excursion phase
(`invokes_blueprint: strategy/journey-strategy-audit`) driven per
`.claude/workflow/orchestrator/blueprint-call.md` — the same shape the
website blueprints already use for `seo-audit-call`. The callee runs its full
22-phase walk including all six operator gates (R0 substrate, diffusion
curve, R1, R4, R7, and the commercial-close report review) and its ordinary
shared promotion; nothing in the strategy workspace behavior changes.

`journey-strategy-distill` runs the strategy skill with `scope: distill`,
dispatching `finalize/distill-business-strategy` to transform the completed
run's artifacts into eight purpose-named consumables plus `SOURCE.md` under
`strategy_output_path`. Transform only — it never re-analyzes or invents
conclusions, and it HALTs on any missing source artifact.

**Run-path resolution.** The blueprint-call runbook returns an excursion
summary to the caller checkpoint; it defines no manifest-templating construct
for binding the callee run directory into a following phase. The manifest
therefore declares no `run_path` input: the distill leaf resolves it from
`client_slug` through the skill's existing default-run-path rule
(`.spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/`),
and `SOURCE.md` records the concrete resolved path — never a glob guess.

**Operator pause note.** Selecting this extension makes website phase 1r→2 a
multi-gate, potentially multi-day pause: the full strategy audit with its
six operator gates runs between `info-gathering-research` and
`information-architecture`. Surface this when offering the extension at
blueprint selection.

**Intake-source resolution.** During this extension's
`journey-strategy-audit-call` excursion, the caller supplies
`client_brief_path: .spec/shared/business/` to the callee's
`r0-intake-brief` handoff. That directory is the concrete business source
populated by the website blueprint's `info-gathering` phase. The consuming
contract is `r0/record-intake`: a directory-valued `client_brief_path` means
derive the brief from the populated business folders, while a file-valued
`client_brief_path` remains the standalone strategy-audit brief lane.

## Consumption

Two lanes, both declarative:

- `contributions[]` merge `strategy_path: .spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`
  into the handoffs of `information-architecture`, `wireframing`,
  `seo-planning`, `content-writing-prep`, and `design-system`.
- Per-file discovery rows plus the four-dimension precedence paragraph in
  `.claude/skills/_shared/business-data-discovery.md` expose the consumables
  to every `business_data_path` consumer: strategy wins on positioning,
  messaging, audience definition, and tone of voice; hard facts stay with the
  raw business folders; staleness is surfaced via `SOURCE.md` provenance.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| journey-strategy-audit-call | journey-strategy-distill |

The call phase produces the completed strategy run (via the excursion); the
distill phase consumes it. The distill-to-downstream boundary is carried by
the `strategy_path` contributions and the discovery rows above: the distill
phase produces `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`, and the five contribution
target phases consume it through their merged handoff input.
