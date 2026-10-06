# Adjudication — test-verify-contradictions (second agent)

Rows: R1, R2, R3 in-skill true rows. S1–S5 are seed candidates — recorded only, no acceptance (they change no file in .claude/skills/test-verify/).

## R1
- same case: yes — both sides govern the same key `previous_phase_handoff_path` in the same manifest slot (SKILL.md `inputs.optional` vs six subroutine `inputs.required`).
- evidence check: re-read all six subroutine frontmatter blocks — meta-content-coverage:9, content-writing-coverage:9, css-output-coverage:9, nav-render-coverage:9, proper-noun-consistency:9, report-coverage:9 all list the key under `required:`; sibling image-coverage lists it under `optional:` and the pin test records it optional (asymmetric, so required-ness is not uniform copy-paste). Re-read validate-handoff-schema.ts:754-765 (`manifestInputsToValidate` = required + active variants + provided typed optionals; missing untyped optionals are never checked), :876-889 (absent required → 'Missing required input'), :1197-1210 (subroutine manifests replace/union the skill manifest per route), :1380-1405 (route entries resolve per route, so required is enforced per dispatch). Re-read test pins: :4521-4532 (LEAF_DECLARED_INPUTS — all six required rows), :4600-4606 ('writing route union' expects required union). Extra pin found: test :1583-1675 KNOWN_REQUIRED_OPTIONAL_CONFLICTS catalogs 'test-verify/verify/{content-writing,css-output,meta-content,nav-render}-coverage', 'proper-noun-consistency', 'report-coverage' + ':previous_phase_handoff_path' with comment "Pre-existing subroutine-required keys the owning skill declares only in inputs.optional (D4)", guarded by the test 'subroutine-required keys the owning skill marks optional are rejected' — the suite names the skill-side `optional` the defect. A first-phase route (e.g. `default`, which dispatches meta-content-coverage + nav-render-coverage) cannot satisfy the required key; enforcement is real — a route-dispatched handoff without it errors 'Missing required input'.
- judge pick: A; evidence side: B; agreement: no
- accepted side: B — basis: evidence — the validator enforces subroutine manifests (skill manifest is replaced per route entry, not merged over) and three test surfaces pin required: the leaf-declared table, the route-union test, and the defect catalogue that names the skill-level `optional` as the conflict debt. Accepting the pick would leave SKILL.md contradicting enforced behavior. Rejection: `breaks a named reader`.
- judge blind score contribution: disagree

## R2
- same case: yes — same file (invariant-adherence.md), same trigger (unsupported `verify_recipe.kind`), opposing outcomes at :43 (HALT) vs :49 (FAIL).
- evidence check: re-read the fixture corpus: kit/fixtures/invariant-adherence/unsupported-recipe/case.json expects "FAIL" with expect_code INV_UNSUPPORTED_RECIPE_KIND, and the fixture protocol has no halt verdict — verdicts are PASS/FAIL only, so the corpus cannot express a halt and structurally presumes FAIL. Re-ran `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` → 7 passed including 'unsupported recipe kind fails'. Re-read the runner: verify-invariant-adherence-fixtures.ts:97 returns verdict 'FAIL' with a HALT-prefixed citation — the runner already runs the FAIL side. Epilogue consequence re-read: a halt verdict writes neither findings.json nor repairs.json (SKILL.md:233) while fail writes both, so the verdict word is material.
- judge pick: A; evidence side: B; agreement: no
- accepted side: B — basis: evidence — the corpus pins the FAIL verdict and the runner produces it green today; the spec line that fails is the lone HALT clause at :43, which also self-contradicts the same file's FAIL threshold at :49. Rejection: `breaks a named reader`.
- judge blind score contribution: disagree

## R3
- same case: yes — both SKILL.md lines describe the epilogue outcome of the same event (resolver exit 2 SANCTIONS_REGISTER_INVALID).
- evidence check: re-read gate-repairs.ts end to end: emit resolves verdict via checkDoc; 'halt' prints HALT_NOOP and returns before any write; 'fail' maps findings into a repairs envelope and writes repairs.json (mapFindings also hard-refuses a halt verdict). No findings.json → emit fails to parse → repairs untouched. Confirmed the two cites: SKILL.md:189 Step 3 "fail the verification and record the stderr detail" vs SKILL.md:233 halt bullet explicitly enumerating SANCTIONS_REGISTER_INVALID. Checked sanctions-register/index.js:128 (exit-2 semantics) and schema doc .claude/skills/_shared/schemas/sanctions.md:61 ("consumers throw SANCTIONS_REGISTER_INVALID ... hard error", fail-closed) — no test pins which SKILL.md line wins; pinned: no stands.
- judge pick: B; evidence side: B; agreement: yes
- accepted side: B — basis: policy — the epilogue is the operative contract that names SANCTIONS_REGISTER_INVALID a halt trigger and halt means "write neither file"; with the register untrusted a FAIL's findings/repairs would classify findings on broken data. Step 3's "fail the verification" reads as generic stop-language for the halt path, not the verdict keyword; Step 3 is the line that must change.
- judge blind score contribution: agree

## Seed candidates (record only — no acceptance)

- S1: content-extraction-coverage:61 unconditional manifest.yaml-in-output_path vs compute-content-batch-assignments:73-75 conditional on offer_slug.
- S2: substrate-coverage:14-16 declares a repairs output; r0-substrate-verify is not in ROUTE_KINDS (gate-repairs.ts:13-21) and the blueprint carries no repairs_with — emit never runs.
- S3: report-coverage.md covers only WHO/social-layer parity; blueprint journey-strategy-audit.md:247 claims §9/§10 fcb_*/diffusion_* checks absent from the spec.
- S4: mockup-content-coverage says paragraph; _shared/libraries/mockup-paragraph-coverage/INDEX.md says sentence (runner splits on sentences).
- S5: common-boilerplate.md "no route: → default route" vs skill-shape-contract.md:88 + context-build.ts:143-144 + validate-handoff-schema.ts:1392-1393 refusing the missing route.

## Tally

Judge blind score on evidenced rows: **1/3 agree** (R1 disagree, R2 disagree, R3 agree). Rejected picks: R1 (`breaks a named reader`), R2 (`breaks a named reader`); accepted: R3.

Surprise: R1's defect is already catalogued — validate-handoff-schema.test.ts KNOWN_REQUIRED_OPTIONAL_CONFLICTS (D4) names all six test-verify subroutines with `previous_phase_handoff_path` as "subroutine-required keys the owning skill declares only in inputs.optional", and the lint test treats the skill-side `optional` as the debt. Also, the judge's smallest-change reasoning is directionally inverted twice: on R1 Side B would require rewriting manifests that are the pinned contract, and on R2 the FAIL behavior already exists in the running code.
