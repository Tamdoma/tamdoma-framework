# Review A: local-capture-inputs-stamped

Base `c3a9d037044af255f02cc7c906550208203c0798`. Reviewed head `04540baacc85c79c985fe69a48752df4f65462ba` (commits `4d5bb126ca`, `04540baacc`).

Verdict: `nits`.

## Evidence

- Criteria 1 to 3: `check c1c2-c3file: 0`, 7 pass 0 fail, and `check c3-diff: 0`. Both ran on this head and are listed in `implementation/report.md`. `akrogon verify` is green on this head.
- Step 2.6, which the design names as a consumer: `read-wireframes.ts --wireframes local/inputs/wireframes --route <r>` exits 0 for all six page-plan routes. `check a-review-read-wireframes: 0 .../implementation/check-a-review-read-wireframes-1795177778375-1945327.log`. `/services/pelvic-floor/` carries `local-context`.
- Scope: the diff touches only `local/inputs/wireframes/**`, `local/README.md`, the two `export` keywords in `capture-local.ts` and the new test case. Nothing under `website/`, `local/recording/` or `local/sab-inputs/` changes. No `.ts` file other than `capture-local.ts` and the test names `local/inputs` (grep on this head).
- Tests: the new case asserts the per-page `local-context` and `areas-served` sections the criteria name. It runs the real scripts, with no mocks. It was shown red three ways at planning (`plan.md`).
- Docs: `local/README.md` matches the committed set. The header comment in `capture-local.ts:15` ("S4 ... with local/inputs/wireframes") is still true. No AREA.md is in the diff.

## Criterion 2, model-choice reading

The question is whether each brief asks for local area content from the page's assigned area facts. Prep Step 5b item 1 (`extract-unit-specs.md:768`) counts nearby towns as local area content.

- `local-context`, the same text in each of `briefs/service/services/{sports-injury,pelvic-floor,post-surgical-rehab}.yaml`: "Tie the service to a nearby town in one short paragraph, from the page's assigned area facts." Yes. It names a nearby town as the content and the assigned area facts as the source.
- `areas-served` in `briefs/location.yaml`: "Name the nearby towns patients come from, using the page's assigned area facts." Yes, for the same reason.
- No home or contact brief asks for towns, neighbourhoods, landmarks, community, local history or local market. So the area-using units are exactly the service and location pages, as README S4 states.

## Nits

- N1. The D6 `areas-served` wording change. Under Step 5b the rewrite wording ("Name the nearby towns patients come from.") already counts as local area content. So the design's condition ("only if the reviewing seat's reading needs it") was not strictly met. The new text is what the brief's What asks for, and it changes no script result. Deferred because it causes no wrong behavior. It would become a Fix if a recorded S4 Step 5b run treated the location page differently because of this text.
- N2. The test repeats `.temp/local-inputs` instead of importing `LOCAL_INPUTS_REL`, because the design limits the exports to the two builders. If the constant drifts, the test fails loudly at the mount lookup, so no silent wrong pass is possible. Deferred: there is no consequence today.

No Fix. No operator action.
