# Phase owner for the data-led PR campaign

## Question

Decision record under Full autopilot (A answers). Three questions, presented together.

### Q1 · What owns the eight work phases?

- 1a: One new registered skill `dev-create-pr-campaign` with one named route per work phase (8 routes). Each route is a thin receiving procedure that drives ChatGPT through `connectors/browser-automation` and reuses `.claude/workspaces/seo/data-led-pr-campaign/` scripts, templates and schemas. The blueprint names it with `route:` on each phase. Reason: fewest new parts, fits the earlier operator correction (framework coordinates, extracts, renders; writes no copy). Cost: eight route contracts in one skill; must stay one outcome (a finished campaign), not a multi-mode skill.
- 1b: Split owners where authority differs (for example research build vs copy phases). Reason: skill admission separates operations. Cost: more skill folders and manifests, drift.
- 1c: One skill per phase. Reason: strict one-outcome rule. Cost: eight folders.
- 1d: Retire the blueprint. Reason: removes the problem class. Cost: drops a shipped product; not A's to pick.

### Q2 · Where does the angle-approval refusal bind?

- 2a: Keep the existing check in `validate-handoff-schema.ts` and key it on blueprint identity (`sameBlueprintIdentity`) plus the owner skill's resolved research route, not on the literal `blepsis` or the file path. Keep the four required inputs. Reason: protects the operation under any phase name or route override, and fixes the bare-name miss B proved. Cost: one edit to one function.
- 2b: Move the four inputs into the research route's receiving manifest. Reason: one place for inputs. Cost: must still refuse when a route override or missing phase context occurs.

### Q3 · What proves it and what stays?

- 3a: Recorded runs only (not kept): one walk through the real chain offline, one refusal run. Update the existing approval cases in `validate-handoff-schema.test.ts` to the new identity. Add `seo/data-led-pr-campaign` to `ENUMERATED_BLUEPRINTS` in `blueprint-phase-split.test.ts` so test (c) catches an unresolved phase skill or route. Reason: the defect escaped for six months with no check; one entry is the smallest kept step. Cost: one line.
- 3b: Same, without the list entry. Reason: no new kept step. Cost: the same defect can come back silently.
- 3c: Restore a full-chain walk row in `test:blueprint-walk`. Reason: strongest ongoing coverage. Cost: lane time and fixture upkeep; the operator removed the partial row on 2026-12-08.

### Carries

- Signposts (A's picks): fix causes with what exists; no new test where a current check catches the defect; no new guard code; refuse before side effects.
- Earlier operator correction (`issues/pr-blueprint-phasing/01-blueprint-contract/D-merge-03p-pr-skill-contracts/planning/plan.md`, removed in 1b19a769bc): the framework authors no PR copy; ChatGPT does.
- Operator 2026-12-12: "I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."
- Map: `slots/merged/map.md` (destination, cause, rebuttal outcomes).

## Findings

Merged notes and rebuttal: `slots/merged/phase-owner-notes-1.md` (batch phase-owner-notes-1, rebuttal phase-owner-rebuttal-1, skipped batches, seats A and B). Map: `slots/merged/map.md`.

- Cause: phases name a CLI (`blepsis`, earlier `browser-core`), never a framework skill; production allows the call without enforcement (`pretool-skill.ts:566-582`), the handoff-schema and phase-sequence rules return early for non-framework skills, so the approval check `validate-handoff-schema.ts:1002-1033` never runs live (A, B).
- The approval check today fires only for the file-path blueprint form; `seo/data-led-pr-campaign` and `data-led-pr-campaign` give zero errors (A and B probes).
- A routed skill must declare `default` with the whole-skill outcome (`workflow/skill-shape-contract.md:157-161`), so a route-name key would miss research run under `default` (B).
- `handoff.route` overrides the phase route with no phase match (`validate-handoff-schema.ts:1341-1355`) (B).
- `pr` is not an allowed abbreviation (`docs/naming-convention.md:65-69`); discriminating tokens are preferred (`:167`) (B).
- Without active blueprint context the route resolves null (`validate-handoff-schema.ts:199-202,1349-1351`); the refusal is claimed only with active context (B, stated limit).
- The four approval inputs are checked for presence and path security only, not existence (`validate-handoff-schema.ts:1019-1031`) (A).
- Test (c) of `blueprint-phase-split.test.ts:130-146` checks zero routes of this blueprint today; the list entry does not catch a reversion removing both owner and routes (B, stated limit).

Standing dissent: B (rebuttal of map Q1 and notes Q1) holds that a split at the research authority boundary is needed if dispatch must make a cross-checkpoint operation impossible even with all four paths supplied. Not carried; ground under `## Taken`.

## Charting proofs

- 2026-12-13, head c8c7639cab, identity: local operator shell, no credential. `akrogon run-check --holder <chart>/direct --name approval-identity-probe -- sh -c '... bun .claude/hooks/scripts/validate-handoff.ts blepsis <handoff> ...'` over three handoffs (`mode: blueprint`, `phase: pr-research-build`, `skill: blepsis`, empty inputs) differing only in `blueprint`. Result: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` four `Missing required PCC-DLPR-003 input` lines; `seo/data-led-pr-campaign` and `data-led-pr-campaign` none. Log: `direct/check-approval-identity-probe-1797149837326-727117.log`. Cleanup: scratch handoffs only, outside the repo. Limits: no active workspace; proves the identity miss, not live dispatch.
- 2026-12-13, `akrogon run-check --holder <chart>/direct --name blepsis-ops -- sh -c 'blepsis --version; blepsis --help'`. Result: blepsis 0.1.0 lists `wait_for_selector`, `snapshot`, `html`, `eval`, `stop`, the operations the blueprint's no-interrupt rule names (`data-led-pr-campaign.md:136`). Cleanup: none needed. Limits: proves the commands exist on this machine, not a ChatGPT drive; the leaf runs no live ChatGPT session.
- 2026-12-13, head c8c7639cab, local shell. `akrogon run-check --holder <chart>/direct --name phase-split -- bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts`: 9 pass, 0 fail (`direct/check-phase-split-1797150185196-935888.log`). Limits: this blueprint is not enumerated yet.
- Same head. `--name pcc-cases -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'PCC-DLPR-003|data-led'`: 3 pass (`direct/check-pcc-cases-1797150185505-936001.log`). Limits: skill `blepsis` and file-path blueprint; root workspace SEO without an active blueprint, so phase context is unavailable (phase-name validation only); validator only, not the Skill pre-hook (corrected after leaf review 1, F3).
- Same head. `--name walk-tsa -- bun test ./.claude/hooks/tests/blueprint-walk/technical-seo-audit.spec.ts`: 1 pass, 33 expect() calls (`direct/check-walk-tsa-1797150188805-936452.log`). Limits: another blueprint; proves the walk driver offline.

## Taken

A's picks under Full autopilot, 2026-12-13, not operator words: 1a, 2a (as corrected), 3a.

- Q1 · 1a: one new registered skill `dev-create-public-relations-campaign` owns the eight work phases, one explicit route per work phase plus the required `default`. Each route's procedure drives ChatGPT through `connectors/browser-automation` and reuses `.claude/workspaces/seo/data-led-pr-campaign/` scripts, templates and schemas; it extracts, saves and renders, and drafts no copy. The blueprint names the skill and a `route:` on each work phase; the two manual phases stay. Decided by signposts 2a and 3a (fix the cause with what exists, no new guard code) and the earlier operator correction (framework writes no copy). Rejected: 1b split owners (adds skills for a cross-checkpoint guarantee the framework gives no other blueprint; consent stays owned by the checkpoint gate and the readers, B's own map point; standing value removing over adding), 1c one skill per phase (eight envelopes, operator's "bloated" words), 1d retire the blueprint (drops shipped scope; not A's).
- Q2 · 2a corrected: the existing PCC-DLPR-003 check stays the one check, keyed on `sameBlueprintIdentity` with this blueprint and the owner skill, and fires when the phase is `pr-research-build` or when the resolved route's subroutine entries include the research-build procedure (covers `default` and overrides into research). Four required inputs and the presence-plus-path-security contract unchanged. Claimed only with active blueprint context. Decided by evidence (probes, `skill-shape-contract.md:157-161`, `validate-handoff-schema.ts:1341-1355`). Rejected: 2b manifest-only (misses null route and other procedures, replaces the diagnostic); key on route name (misses `default`); key on phase only (misses research under intake); existence checks on the four paths (new guard, signpost 2a).
- Q3 · 3a: add `seo/data-led-pr-campaign` to `ENUMERATED_BLUEPRINTS` in `blueprint-phase-split.test.ts` (keep reason: a later rename of the skill or a route passes green today and the phases silently bypass enforcement again, as they did since 2026-06; no kept test reaches this blueprint). Recorded runs, not kept: one offline walk from preflight to terminal approval through all seven stops with eight completions; refusal runs before effects. Existing approval cases in `validate-handoff-schema.test.ts` move to the new identity, and the omission run covers all four keys. Decided by signpost 3a and the standing-design keep rule. Rejected: 3b (defect can return silently), 3c full-chain row (lane time and fixture upkeep; operator removed the partial row 2026-12-08).

Traps the signpost route avoids here: new guard code (2a), test count growing back (3a). No pick brings back a trap the signposts avoided.
