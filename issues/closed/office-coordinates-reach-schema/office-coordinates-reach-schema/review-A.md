# Review A: office-coordinates-reach-schema (check.review)

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Reviewed head `42446eb8e892d3de7889eb6bf940dd73d1bbbf1d`. Reviewed blind, without reading B's review.

## Verification evidence

- Criterion suites on the reviewed head: `check occ-final-replays: 0 implementation/check-occ-final-replays-1795540497038-2606785.log`, 313 pass, 0 fail (ia-spine, schema-spine, business-facts-check, business-record-lane, trust-facts). The planned tests are unchanged since `49a2113267`, so this run is after the last change to every planned test, helper and fixture.
- `akrogon verify` on the reviewed head: `verify leaf 42446eb8e8...: green` (`implementation/check-cheap-1795540523471-2619887.log`).
- Paid sessions: three captures, one per grant operation, each through run-check with exit 0 (report table). No other paid launch. The drivers take no budget parameter and the report says so. The kept evidence matches the record.
- Recorded plans, read from the machine plan blocks:
  - Buffalo (`schema-recommendation@1.0.4`): `HOME /`, `LOCATION /locations/buffalo-ny`, `SERVICE` and `SERVICE-LOCATION` stamp `lat 42.8754464`, `long -78.8559144`. All 16 `SERVICE-AREA` routes stamp none, and that template has no `geo`.
  - producer-local: every route binds a `-NO-GEO` variant (`HOME-NO-GEO`, `SERVICE-NO-GEO`, `SECONDARY-CONTACT-NO-GEO`, `SECONDARY-NO-GEO`), and `lat`/`long` are absent from `tokens`. This matches D9 for an SAB-only business.
- `.claude/skills/AREA.md` path listing (one shell command over its backticked paths): the only new path, `scripts/build-office-coordinates.ts`, exists. `facts/office-coordinates.yaml` is a consumer record path like the existing `facts/gbp-profiles.yaml`. The file has 40 lines and the four required sections.
- Docs opened for the changed behavior: `halt.md` facts cases, the `local-business-website.md` records step 4 and record shapes, `admin-add-business-records/SKILL.md` render route and shapes, `schema-graph-rendering.md` token table, the kit Machine Plan and note 6, the subroutine Input Resolution, compact table, Machine Plan bullets and Validation. Each describes the shipped behavior.

## Against the plan and design

- D1 to D6 (records): the shape, writer, row rule, parser and check wiring match. `buildCheckedProfiles` runs the shared list check for both CLIs (design 3). Builder stdout is byte-identical (C1 case). Coordinates are checked last, so the earlier refusal cases are unchanged.
- D7, D8 (fixtures): `buffalo/business/` and the `gbp-profiles.yaml` fixtures are byte-identical (no diff under those paths). The record is staged by `capture-seo-planning.ts` and by the family `business/`.
- D9 to D11 (planner, kit, rendering doc): match. Kit headings are kept, and the C3 case parses the kit blocks.
- D13 to D15 (re-records): three real runs. The revisions in `meta.json` (`a3798bccbe`, `17a17cbb5c`, `3916f0ab4c`) are all on the branch. National and ecommerce recordings are unchanged, as D15 states.
- Design exclusions: `gbp-profiles.yaml` shape unchanged, ia-spine stage 1 to 6 recordings unchanged, Sanborn `info.md` untouched.

## Findings

No Fix.

### Nits

- N1. `ia-spine/README.md` §Stage 1 indexes each committed stage 1 fixture but does not list `buffalo/office-coordinates.yaml`, or why it sits outside `buffalo/business/` (recorded IA sessions list `business/facts`). The reason is in the `SAVED_COORDINATES` comment in `ia-spine.test.ts`, and nothing in the README is false. Deferred because no current reader acts on the gap. It becomes a Fix with a change that moves the file into `business/facts/` and breaks the stage 2 to 6 replays.
- N2. `ia-spine/stages.json` stage 1 `provenance` names `build-gbp-profiles.ts` and `check-business-facts.ts` but not `build-office-coordinates.ts`. Free text, read by no check. It becomes a Fix with a consumer that reads provenance to regenerate stage 1.
- N3. A local project created before this leaf and already past `info-gathering` has no `facts/office-coordinates.yaml`. The facts check refuses it loudly (design 5) only where it runs: the blueprint records step and the business-record lane. A seo-planning rerun on such a project does not run that check, and the subroutine does not say what to do when the file is absent. The planner is a model, so the outcome (no-geo variants, or unbound `[LAT]` that the build verifier refuses as residual) is unproven. Deferred because no recorded run or real project shows a wrong plan. It becomes a Fix with a recorded seo-planning run on a business folder without the record that publishes a wrong or placeholder `geo`.
- N4. `local-business-website.md` step 4.6 says to run the new script "with the same arguments and `--confirm` as the successful build". When the build passed without a confirmation file, "and `--confirm`" can be read as requiring one. Wording only, and the script accepts no `--confirm`. It becomes a Fix with a recorded records-step run that stops for a missing confirmation file.
- N5. Recovering an old project under `halt.md` reruns record steps 1 to 5, including the `business-info` reads and the operator confirmation, even when only the coordinates record is missing. Design 3 asks only that the rerun text name both records, and design 7a accepts a loud refusal on the old shape. It becomes a Fix with a recorded recovery whose extra paid read or confirmation the saved responses could have avoided.

## Verdict

`nits`
