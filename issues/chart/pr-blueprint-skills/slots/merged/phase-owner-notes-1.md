# Merged notes: phase-owner-notes-1

Skipped batch (one consultant return, no relabelling). B: address t672, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-pr-blueprint-skills--/2026-12-13T08-09-34-586Z_ccfdcbee-4e31-4df7-8b0a-11a3e9a2623a.jsonl, collected 2026-12-13T08:20:26Z. A's note: slots/phase-owner-notes-1-A.md. B's: slots/phase-owner-notes-1-B.md.

## Q1 owner

- 1a one registered skill, one explicit route per work phase, procedures reuse the existing scripts and templates, ChatGPT authors copy (A, B). Cost: eight procedures; routes are selectable across phases.
- A skill with a `subroutines/` folder must also declare `default`, carrying the whole-skill outcome (`workflow/skill-shape-contract.md:157-161`) (B). So "eight phase routes" means eight routes plus `default`.
- Name: `pr` is not in the allowed abbreviation list (`docs/naming-convention.md:65-69`); `dev-create-pr-campaign` fails (B). B proposes `dev-create-public-relations-campaign` (4 tokens). A proposes `dev-create-press-campaign` (3 tokens, no abbreviation, no collision in `.claude/skills/`).
- 1b split at authority boundaries (B, conditional): only if dispatch must make a cross-checkpoint operation impossible even with all four paths supplied.
- 1c, 1d rejected (A, B).

## Q2 approval binding

- 2a: one PCC-DLPR-003 check keyed on `sameBlueprintIdentity` and the owner (A, B). B corrects A: fire on the resolved research route OR the named phase `pr-research-build`; route alone misses a null route or an override away from research; phase alone misses research invoked under intake.
- A's extension after B's default point: fire when the resolved route's ordered subroutine entries include the research-build procedure (covers `default` and any override into research), or when the phase is `pr-research-build`. Uses `resolveRouteEntries` (`hooks/infrastructure/subroutine-registry.ts:156-168`), already called in the same validator.
- 2b manifest-only rejected (A, B): misses null-route and other-procedure cases and replaces the PCC diagnostic.
- Fact (A): the check tests presence and path security only, not existence (`validate-handoff-schema.ts:1019-1031`).

## Q3 proof

- 3a (A, B): add `seo/data-led-pr-campaign` to `ENUMERATED_BLUEPRINTS`; recorded offline run preflight to terminal approval with all seven stops and eight completions; refusal runs before effects; update the existing approval examples, including `angle_options_path` in the omission run (B: the current loop covers three of four keys, `validate-handoff-schema.test.ts:6527-6537`).
- Limit (B): the list entry does not catch a reversion that removes both the owner and the routes. Test (c) checks zero routes today (B probe).
- 3b, 3c rejected (A, B).

## Evidence

- Charting probe (A, B separately): file-path blueprint gives four PCC-DLPR-003 errors; `seo/data-led-pr-campaign` and `data-led-pr-campaign` give zero. A's run kept at `direct/check-approval-identity-probe-1797149837326-727117.log`, head c8c7639cab.
- Route override validated on a real `foundation-init` handoff; unknown route fails (B).
- `blepsis` 0.1.0 exposes `wait_for_selector`, `snapshot`, `html`, `eval`, `stop` (A, `direct/` blepsis-ops capture).

## Pitfalls and removal

- A valid route is not permission to work ahead (B): each receiving procedure establishes its phase and prior approval before any browser submission or write; `default` never runs through the stops.
- Approval keyed on a route name misses `default` (B question, A): key on the research procedure's presence in the resolved entries.
- Walk synthesizes outputs (A, B): use admission for before-effect evidence; no live ChatGPT run is a done-criterion.

## A's current leaning

1a with name `dev-create-press-campaign` and `default` declared; 2a keyed on identity plus (research procedure in resolved entries OR phase `pr-research-build`), presence contract unchanged; 3a with the four-key omission run.

## Not carried

- 1b split (B, conditional): the existing contract is presence plus path security; consent is owned by the checkpoint gate and the readers (B's own map point Q2, `merged/map.md`); the route override is designed framework power (`skill-shape-contract.md:140`). A split adds skills for a guarantee the framework does not give any other blueprint (standing value: removing over adding).
- Upgrading the four inputs from presence to existence (no seat proposed it; named so it is decided): a new guard beyond the report (signpost 2a).
- `dev-create-pr-campaign` (A): fails the abbreviation rule (B).

## Open questions

- Name: `dev-create-press-campaign` vs `dev-create-public-relations-campaign`.

## Where positions differ

- Name (above). Q2 key: B's route-or-phase vs A's research-procedure-or-phase.

## Rebuttal phase-owner-rebuttal-1 (2026-12-13T08:21:07Z)

Skipped rebuttal batch: B, address t672, same session, collected 2026-12-13T08:21:07Z. Return: slots/phase-owner-rebuttal-1-B.md.

- B on Q1 name (defends `dev-create-public-relations-campaign`). Fact checked: the checklist asks to preserve discriminating tokens for routing accuracy (`docs/naming-convention.md:167`); "press" also names the press-release step (`data-led-pr-campaign.md:74-87`). Outcome: carried; A's `dev-create-press-campaign` dropped.
- B on Q2 (narrows "any override into research"). Fact checked: with effective phases `unavailable` (no active blueprint), `resolveHandoffPhaseContext` returns no phases (`validate-handoff-schema.ts:199-202`) and the route resolves null (`:1349-1351`). Outcome: carried as a stated limit: the refusal is claimed and proven only with active blueprint context; no second resolver.
