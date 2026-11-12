# Final check C: client-offboarding corrections

None. Accept.

Accounting for my leaf-review findings (all evidence primary, HEAD 49522eb576, re-checked 2026-11-12):

- D1 addressed. Design "Interfaces reused" now names the direct-import `checkBuilt` assembly (`readHeaderPolicies` joined per route with meta policies) and why the CLI cannot be reused; brief criterion 3 compares cleaned findings against the original build's and adds the wrong-origin variant, so the check is seen to bite and cannot pass vacuously.
- D2 addressed. Q7 corrected seeds media from `src/data/**` URL strings as well as built HTML/CSS, lists runtime-joined prefixes for the agent to expand before download, and makes the old origin a scan term after copy; criteria 1 and 4 fixture both shapes.
- D3 addressed. Criterion 8 names the Stopsol scratch clone at c9e1e3417 with project path `website`, and readiness.yaml carries the clone-and-archive proof for that exact material.
- D4 addressed. Package layout fixed in the correction and criterion 2: `source.zip` holds allowlisted paths after edits plus downloaded media, `DEPLOY.md`, `INVENTORY.md`; `dist.zip` and `export-report.md` sit beside it.
- D5 addressed. Design "Owned surfaces" names the registration set. I verified each exists at HEAD: `SCRIPT_LANE_SKILLS` in `.claude/workflow/scripts/contracts-verify.ts:327` (with `admin-factory-update` in it, and that skill carries `lane: script`, `user-invocable: true`, `argument-kind: positional`), the unpinned list at `.claude/hooks/tests/skill-effort-pins.test.ts:129`, and the context-loading coverage scan.
- D6 addressed. Criterion 6 now requires every placeholder with its file before the first deploy step.
- Task 1 note addressed. Q4 corrected drops the provider-error-page claim.
- Q5 corrected (no automatic refusal, operator go after final review, refusal recorded as N4 late item) conflicts with no lock: signposts 4a keeps changes to what blocks with the operator, and the correction defers exactly that decision to the needs sheet. Criterion 5 ("no zip exists before the write call") is meetable under the three-call run model.
- New mechanisms checked at HEAD and real: kit `pattern-page-map-writer.cjs` `readBindings` (line 36) backs the helper drop; system `zip` and HEAD content-length are proven in readiness.yaml. No other added mechanism or changed contract fails. No done-criterion is beyond the implementer's ownership.
