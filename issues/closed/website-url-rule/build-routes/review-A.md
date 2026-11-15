# Review A: build-routes

Slot A, check.review, 2026-11-14. Base `7ec1d6f78d`, reviewed head `0c542f22e9`. A also implemented this leaf, so this review reads the diff against brief, design and plan rather than re-running proofs. No code changed since the recorded proofs, so no check was rerun.

## Verification evidence

- `akrogon verify` on `0c542f22e9`: green (receipt from implement, logs `implementation/check-setup-1794625434783-759748.log`, `implementation/check-cheap-1794625453828-759748.log`).
- Criterion proofs on `0c542f22e9`: c1-3-6 10 pass, c5 23 pass, c4-spine 109 pass (logs listed in `implementation/report.md`). Deliberate break of landed `map-unit-types.ts` (URL descent for a tree IA) turned 3 cases red.
- Paid count: 1 of 2 under `grants[0]`. Matches the one `check-stage10-capture-1-*.log` and the `check_start`/`check_end` pair for run `f242c001-e1bb-4e89-8934-c883edeed874` in `issues/timings.jsonl` (exit 0, 60262 ms). No other paid activity.

## Criteria against the diff

1. `page-assembly.md` step 2 and the Page File Strategy Gate row name `src/pages/[...<param>].astro`, param from the lowercased family key with `[^A-Za-z0-9]` -> `_`, numeric suffix from 2 in sorted key order, members inlined as `{unit_id, route}` from the writer manifest, param value = route without outer slashes. Step 8 records the writer route verbatim. Step 3 carries the data-name line. `whole-skill-default.md` Membership branching points to step 2. Holds.
2. Owned surfaces build no href from prefix plus slug. The Service Page Template links read `service-family-routes.json` entries (`href`, `label`, filtered by `slug`). That projection is a registered production projection (`.claude/docs/canonical-data-sources.md:40`, entry shape includes `slug` and `href`), so the import resolves on a real build. Holds.
3. Real astro build over service, service-location and product root rest files, page-map binding and `checkCompositionParity` with a swap case: `build-routes.test.ts`, green. Holds.
4. Stage 10 re-recorded through `capture.ts` on the leaf head. Output is `src/pages/[...service].astro` emitting the writer-manifest routes. Stage 11 builds from it. Holds.
5. `childFlags` switches to tree nesting when any row carries a tree mark, compares prefix lengths of adjacent rows, keeps URL descent for tree-less input, leaves `classify` untouched. Matches BR-1/LR-2. Holds.
6. Q4 files show root slugs and the hub at `/services`. The remaining `[slug].astro` mentions in owned files are the CUSTOM-page violation notes (Check 18), not family routes. `kit/README.md:416` is the EmDash entry-route note excluded to emdash-routes. No URL rule prose added. Holds.

## Docs

The changed behaviors are `has_child_pages` and the family route file. `write-content/kit/contracts.md:240` and `units/custom-page.md:107` already say "true when the IA places other pages under this route", which now matches the tree reading. The page-assembly and whole-skill-default pages are the changed docs themselves. No `AREA.md` is in the diff. No other documented behavior changed.

## Fixes

None.

## Nits

- N1. Two member-list styles for one family file: page-assembly step 2 inlines `{unit_id, route}` in `getStaticPaths`, while whole-skill-default's Service Page Template reads `{slug, route}` from the registry `MEMBERS`. Both take routes from the writer manifest, so neither yields a wrong route today. Deferred because it is a consistency concern with no observed wrong build. Promote to a Fix with a recorded dev-assemble-batch run that mixes the two and emits a route outside the writer manifest.
- N2. The stage-10 fixture routes keep the `/services/` prefix, so the recording alone cannot tell a manifest-derived route from prefix plus slug. Criterion 3's root-route families cover that distinction, so nothing is unproven. Promote only if criterion 3's test is removed or weakened.

## Verdict

ready
