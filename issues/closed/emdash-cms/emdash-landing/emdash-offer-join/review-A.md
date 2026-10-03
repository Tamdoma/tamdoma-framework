# Review A: emdash-offer-join (check.review)

- Base: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`
- Reviewed head: `cec45302738dcabef27ac9e1c9c169b2e5d1a767`
- Verdict: **fix**

## Verification evidence

Read: `plan.md` (with I1-I10), `design.md`, `implementation/report.md`, the diff of `emdash-api.ts`, `add-offer.ts`, `end-offer.ts`, `offer-registry.ts`, `offer-routes.ts`, `site-capture.ts`, the extension files, SKILL.md, quickref and the blueprint diff, and the five subroutine docs. No code changed since the implement pass, so I reran nothing. I rely on the implement-pass results recorded in `implementation/evidence/`: `hooks:typecheck`, `contracts:verify`, `hooks:parity`, `hooks:verify` and `hooks:selftest` exit 0 on this head, `test:emdash-conversion` exit 0 (453 tests), `test:emdash-offer-join` and `test:emdash-launch` exit 0 on `7fc625b27`.

AREA.md: no `AREA.md` file is in the diff, so there is no path listing to check.
Docs: the opened pages (`add-offer-check.md`, `add-offer-publish.md`, `end-offer.md`, `extension.md`, SKILL.md route and subroutine tables, the blueprint extension-point prose) match the script CLIs and refusal codes. The one wrong claim is under F1.

## Fixes

### F1 `add-offer-check` reads `hub-check.json` from a folder no real build writes it to

- Realistic source: a real blueprint walk of a later offer. `deployment-prep` in join mode writes `hub-check.json` and `workers-prep.json` into `dirname(handoff.outputs.log_path)` (`dev-cf-workers-deploy/scripts/deploy-core.ts:1560`, `:1592`, `:1652`). The orchestrator assigns `log_path` under `/.spec/workspaces/<workspace>/logs/development/<skill>/` (`.claude/workflow/orchestrator/handoff-schema.md:34`, `:359`).
- Defect: `runAddOfferCheck` (`add-offer.ts:132-142`) looks for both files in `<evidence-dir>` = `.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/`, and `add-offer-check.md` names no copy step. The only producer of the files in that folder is the test harness (`test/helpers/offer-hub.ts:96-125`, written by hand), so the tests establish nothing about a real build.
- Consequence today: in a real walk phase 1 throws `HUB_CHECK_NOT_PASSED` ("hub-check.json is missing"), so the extension never reaches the schema phase.
- Hits: done-criterion 2 (three named refusals work on the real inputs) and criterion 10 (real hub add-offer).
- Repair direction (A decides): read the files from where deploy writes them, or have the check phase take that directory as an input, with a test whose fixture mirrors the deploy layout rather than the evidence dir.

### F2 Criteria 10 and 12 (real parts) have no proof

- Criterion 10 (real hub add-offer, cleanup) and the real half of criterion 12 (ended checks on the real hub) are in the plan's done-criteria table with proof "U7 steps, evidence in `implementation/hub-run/`". U7 was not run (`report.md` Unverified criteria), and `implementation/hub-run/` does not exist.
- Hits: done-criteria 10 and 12 directly. Unproven deployed behavior includes the join gate on an EmDash build (N5/R2), the signed preview on the Worker, the live cache after publish, `end-offer` `gone` after the purge, and F1.
- Needed: run U7 per the plan (check the hub hostname variable by name, launch, add-offer phases 1 to 6, `end-offer` with `gone`, cleanup with listing proof, final proof). A human-only blocker follows the plan's stop path.

## Nits

- N1 `test/unit/offer-registry.test.ts` is not listed in `test:emdash-offer-join` (`package.json`). The registry is still covered by the real-server render test in `add-offer-publish.test.ts`. Deferred because no behavior is unproven. It becomes a Fix if a registry change lands without the unit file running in any `checks` command.
- N2 `writeItems`, `isRecorded` and the variant loaders (`loadVariantNames` in `add-offer.ts`, `loadOfferVariants` in `end-offer.ts`, one sorts and one does not) are near-duplicate copies. No consequence today. It becomes a Fix if the two copies diverge on a real variant list.
- N3 The `off_site` end target pushes the production branch inside `joinDeploy` (`end-offer.ts:509-516`) with no separate push checkpoint, which `design.md` call order step 3 lists. Only a double exercises it (report limitation 5). It becomes a Fix if the real off-site run shows the push or the join gate misbehaving, or if the operator wants the checkpoint.
- N4 The preview trace holds the full `_preview` token (report limitation 7). The token expires after 1 h and shows only a draft. It becomes a Fix if the evidence folder is shared outside the agency.
- N5 Crash windows at `createEntry` and publish are not covered by the receipt (report limitations 1, 2, 3, 4, 8). They match the plan's recorded limits. They become Fixes if a real run stops in one of those windows.
- N6 `served-page-proof` can fail under full-suite load. It is not in the leaf diff and passes alone and on base.
