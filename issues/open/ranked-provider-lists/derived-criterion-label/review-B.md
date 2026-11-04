# Review B: derived-criterion-label

Date: 2026-11-04. Phase: check.review. Verdict: **ready**.

Base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Reviewed head: `8ab7ee804085b2530fa00ffa85e6434aec6d95fd`.

Reviewed the complete seven-file diff against brief criteria 1–4, design 1a/2b and exclusions, plan D1–D8, and the implementation report. Initial review was blind. No peer review was read, no covered live operation was launched, and no code was changed or committed.

## Findings

No Fixes or Nits. No operator actions.

The single derivation function implements the planned identifier-head rule. Both dossier validation and parsing use it. Different explicit labels remain trimmed and unchanged, Google labels retain their existing names, missing/byte-equal custom labels derive, and headless criteria still halt. `buildProviders` and its explicit-label requirement are untouched.

The actual assembly path parses stored `provider_context` through the proper-noun allowlist and methodology checks. The verify path loads the same dossier and replaces repair-brief context with the loaded geography. The criterion-4 fixture exercises the real verify and assembly entry functions, with generation evidence, workflow entry and a bound copy verdict. It observes a review repair, the derived label in its brief, successful corrected assembly, clean re-verification, and no provider-review repair. It performs no dossier rewrite after seeding. No assembly prose transform was introduced.

The accepted design limitation remains: a body containing both the readable label and raw criterion passes. Design 3b belongs to the other leaf and was not implemented here.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the unchanged top-N writer contract, quickref, satellite runbook and the changed review lane. The new lane instruction names the real `content-review` entry and existing `content-verify` repairs. The runbook already documents that entry for copy defects. No stale behavior claim affecting these criteria was found. No `AREA.md`, index, schema, client dossier, dependency, runner or test-filter configuration changed.

The lane assertion checks the literal phase reference `content-review`, rather than requiring the surrounding prose to match.

## Verification evidence

- E1. Read back `check tests-all-r2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-tests-all-r2-1793800576976-2794500.log` with `akrogon log`: **382 pass, 0 fail**, seven test files. This includes every planned criterion command's file, with `bun test --isolate` and no test-name filter: ranking labels, assembly, verify, direction instructions and provider building, plus contract regressions. The grouped invocation preserves the planned runner semantics and cases. No proof-command correction is needed.
- E2. Confirmed the committed-head verify receipt in `issues/verify-runs.jsonl`, run `65a5947f-1620-4326-9956-1e9602e45747`, SHA `8ab7ee804085b2530fa00ffa85e6434aec6d95fd`, setup 0 and configured cheap exit 0. Read back `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-cheap-1793800664475-2811431.log`. Required checks passed. No full-suite rerun was needed.
- E3. The only change after E1's tested head `c8d14b16852c074698948911670dbfc64742dc43` is `prepare-briefs.test.ts`. Cheap does not run that file, so B filled that evidence gap after the configured locked setup: `check review-b-prepare-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-review-b-prepare-current-1793800759555-2837290.log`, **44 pass, 0 fail** on the reviewed head. E1's tests, their helpers, fixtures, product inputs and runner configuration are unchanged since that green run.
- E4. Read the recorded pre-fix failures using `akrogon log`: `check ranking-label: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-ranking-label-1793799468826-2463449.log` shows the missing-label halt and byte-equal label failures. `check assemble: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-assemble-1793799474783-2464822.log` shows the two added loader/assembly cases failing. `check verify-network: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/derived-criterion-label/implementation/check-verify-network-1793799478397-2465614.log` shows the new real repair-flow case failing. The plan also records deliberate violations of identifier extraction, headless refusal and provider-review exclusion.

E1 observes C1's reported dossier loading and assembly, C2's byte-equal pass/refusal pair, C3's label preservation/refusal and operator-building regressions, and C4's complete repair flow and literal lane phase. No criterion depends only on an unexecuted test or a mocked unit under test.

The report's repair-draft correction uses the existing client-link sentinel and hashes the injected final body, matching the real repair-brief contract. The final tests were run after that correction. The other fixture corrections follow the brief's changed behavior, as assessed below.

## Test-Change audit

Applied the changed-file rule from `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All five changed existing test files match. Every commit changing one has its required trailer. These are all trailers in base..HEAD:

### T1 — `a3a89e2e5f8f401e900ed58b9bebb04cfa14f96b`

> Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts adds parse/load/methodology cases for the derived identifier label and byte-equal stored labels; moves the two legacy label-less refusal cases to the no-identifier-head criterion '42 treatment categories' per brief criteria 1 and 3 (custom criteria no longer require a label); header comment restates the new rule

Accepted. Brief criteria 1 and 3 directly contradict the former refusal of identifier-headed custom criteria. Headless refusal remains asserted, including both geography positions and diagnostics.

### T2 — `5c55ba4a7ed9136725eda25d5f1fa9731c335953`

> Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds the load-through-loader derived-label assembly case and the byte-equal stored label pass/refuse pair; no existing expectation changed

Accepted. Adds the real-boundary observations for criteria 1 and 2, with no removed assertion.

### T3 — `f83a8948ac9372811bb6360f7016145ff6a7e654`

> Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds one criterion-4 case: raw-criterion topn emits the review repair with the derived label in its repair brief, corrected draft re-verifies clean, provider_review stays exempt; no existing expectation changed

Accepted. Implements criterion 4 through the existing real-entry harness.

### T4 — `1d65f22632c13f64797e1b83ada8c14c728c6620`

> Test-Change: .claude/skills/write-satellite-content/test/direction-instructions.test.ts adds one lane assertion naming content-review as the raw-criterion network re-entry; no existing expectation changed

Accepted. Checks criterion 4's required executable phase reference.

### T5 — `2856542c091c2e57063824f638d45231ed6212bd`

> Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts criterion-4 repair-draft leg writes [[BODY_LINK_HOST]] and hashes the injected body, the repair-brief client_link contract (injectClientLink refusal no_natural_host observed on the literal-link form); no expectation changed

> Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts pre-fix brief fixture names criterion response_time_score distinct from its Response Time Score label; byte-equal labels now derive under the leaf's criterion 2 so the old coincidental equality no longer stands in for 'stored label'

Accepted. The sentinel correction matches the existing assembly contract without weakening the outcome. Brief criterion 2 changes the meaning of the old byte-equal fixture. Making its criterion distinct preserves the existing stored-explicit-label and sourced-person assertions.

### T6 — `8ab7ee804085b2530fa00ffa85e6434aec6d95fd`

> Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts ranking-label criterion-1 prep-halt case moves to criterion '42 response categories'; the leaf derives labels for identifiable label-less criteria so response_time_minutes no longer halts (cited leaf criteria 1 and 3), same assertions and comment updated

Accepted. Brief criteria 1 and 3 supersede the old `response_time_minutes` refusal. The same prep-boundary no-write and diagnostic assertions remain, now on a headless criterion. E3 proves the final edited file.

## Disposition

Ready for merge from B. No reusable Nit remains to record. No live/paid proof or grant use was required by this leaf, and none is claimed. Worktree was clean at the reviewed head. Review evidence and this artifact are stored under the authoritative leaf.
