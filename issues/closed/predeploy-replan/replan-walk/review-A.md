# check.review — replan-walk, slot A (initial)

Base `9844951c892c14fa96bb97c34b779f97b15747b6`; reviewed head `901630eb83` (amend of `8249e15a`, same tree).

## Judgment

Diff read whole against `plan.md` D1–D12, `brief.md` done-criteria and `design.md` exclusions. Shape: docs (blueprint `entry_phases` + `## Entry`, runbook `## Rework` route), shared record/compare in `site-design.ts`, record write in `check-site-design.ts` (per-site + `--network`), admission arm in `design-prep.ts`, computed `homepage design redo:` lines in `network-plan.ts`, plus criterion tests and three `Test-Change`-trailered fixture corrections.

Confirmed against intent:

- Admission arm fires only on `not-repair` + package + `planInputsDiffer`, which is correct: any armed repair/rebind/create emits a unit and the save check restamps the record, so the arm only needs to block the untouched-admission path.
- `--network` mode records only parseable, non-refused sites; uncomputable inputs write no record (absent = differ, reported as a limitation).
- `chosen_ds` exclusion of `plan-inputs.json` is sound: the renderer reads manifest-declared package files only; `sitePackageHashSync`/`build-record.ts` already ignore the sidecar.
- c2's refusal evidence is a full byte compare of config+ledger+artifact tree, not a message match.
- F5 regex update follows the D9 computed lines; `repair-regressions` `writePackage` stamps via the real `designPlanInputs` helper; `NETWORK_ID` rename satisfies the config schema the plan validates before `networkLiveStatus`.
- Report's proof claims verified: every `check-*` log cited exists and shows exit 0 on the recorded head; `akrogon verify --known-red` green at `8249e15a` (identical tree to reviewed head). Base red `satellite-review-records.test.ts` (outside `checks`, identical 23 failures at base) filed as https://github.com/Tamdoma/tamdoma-framework/issues/611.
- `grants[]` empty; no covered launches. No `issues/` files on the branch; worktree clean.

## Nits

- N1 — `network-plan.ts` `planPreviewReport`: the `operator request` reason reads `operator_named_sites` from `00-network/homepage-design-request.json` without design-prep's `isConsumed` check (`design_revisions[siteId] >= revision`), so a preview prints `homepage design redo: <site> (operator request)` after the request was already consumed and design-prep will emit nothing for that site. Realistic source: operator names a site, the walk completes a design revision ≥ the request's, a later replan previews. Consequence: a redo line naming work that will not run; the admission arm itself decides correctly. Evidence to promote: a committed test binding preview output to the request-consumption state — none exists; the gap is cosmetic (a preview label), and fixing it means duplicating or exporting the consumption read the brief did not ask the preview to mirror.

## Verdict

`nits` — no Fix; every done-criterion proof green on the reviewed head, all reds accounted for.
