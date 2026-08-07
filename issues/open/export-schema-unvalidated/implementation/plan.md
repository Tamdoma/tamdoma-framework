# Implementation Brief - export-schema-unvalidated

## Inherited Intent Snapshot

- **Requested change:** Implement planning decisions D1-D18 so the declined, credential-free GTM branch produces a declared import artifact only when it can be generated deterministically and checked before delivery.
- **Execution outcome sought:** A declined GTM run either emits no import because the branch is not applicable, HALTs before writing an import when a required public value is missing, or writes `gtm-container-import.json` and passes a separate blocking structural-and-fidelity gate.
- **Why this implementation matters now:** The operator received an improvised GTM export that the live importer rejected twice for defects that local, credential-free checks could have found in seconds.
- **Constraints and exclusions:** Keep the change local to `.claude/skills/arch-create-analytics-config/` plus its existing hook test, package-script registration, and reference-index rows. Runtime checks require no credentials or network access. Do not redesign `analytics-apply-output`, alter the credentialed apply sequence, import sibling issues, add a framework-wide consumer-validation abstraction, or repair the delivered client file.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse the skill's existing conditional-output table, single writer, gate registry, CommonJS fixture convention, and hook-test registration instead of adding parallel mechanisms.
- **Execution trigger:** Planning is approved and implementation synthesis is complete. Execution becomes eligible only after slot A records a fresh faithful implementation-plan audit.

## Execution Posture

The executable lane is fixed to `api-template-evidence-unavailable` because neither D4 evidence artifact is present in the repository: there is no sanitized copy of the successfully imported export and no API-fetched copy of the same Clarity tag. Implementation must not wait for credentials or operator-owned Google artifacts.

- Keep `kit/gtm-templates/clarity-tag.json` unchanged.
- Keep the GTM API consent representation explicitly unresolved.
- Emit the known corrected import representation through the serializer only.
- Ship a synthetic structural-pass fixture and the reproduced rejection fixtures, but do not label the synthetic fixture consumer-accepted.
- Bound the conformance claim to the checked-in supported export-format version, the checked structural invariants, and fidelity to `gtm-desired-state.json`.
- Defer the sanitized accepted-export fixture and any API-template edit until both D4 evidence artifacts are supplied. D4 already authorizes that later evidence lane; it is not part of this executable pass.

## Scope And Non-Goals

### In Scope

1. Add the missing Clarity project-ID input carrier and declined-branch fidelity metadata.
2. Add one skill-local CommonJS rules module and one deterministic serializer.
3. Declare `gtm-container-import.json` in the existing prose output contracts and write it through the existing single-writer subroutine.
4. Add a separate blocking gate with applicable, inapplicable, positive, and negative fixtures.
5. Replace the literal-pinning Clarity assertion with a representation-neutral requirement assertion.
6. Reconcile the two operator guidance paths, register both gate self-tests, and close the reference-index gap.

### Out Of Scope

- Editing SKILL.md frontmatter `produces:` or `.claude/workflow/skill-dependencies.yaml`.
- Repairing the pre-existing three-way output-list disagreement involving `inputs-derived.json`, `api-log.md`, and `notes.md`.
- Editing `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, or downstream analytics-config fixtures to carry the Clarity project ID.
- Editing `kit/templates/gtm-desired-state.json.j2`; it is a reference template, while the live writer persists the builder's returned object.
- Editing `consent-mode-tag.json`, `ga4-config-tag.json`, the credentialed apply/API subroutines, `verify-analytics-apply.js`, or its five fixtures.
- Claiming timeless GTM compatibility or consumer acceptance without the deferred golden evidence.

## Inputs Reviewed

- `../planning/plan.md` and active decisions D1-D18.
- `a.md` and `b.md`, including both rebuttal rounds.
- The imported seed's two GTM rejection messages and successful-third-attempt statement.
- The active skill flow, requirements contract, desired-state builder, writer, Clarity guidance, API executor, existing gate, fixture runner, gate registry, hook test, package script graph, and reference-index audit CLI.
- `advisory-quality-standards.md` for executable JavaScript/TypeScript and Agent Markdown constraints.

## Judge Synthesis

Both consultants converged after round 2. No operator choice remains.

### Fork F1 - Where the expected Clarity project ID lives

**Disposition: Choice 2.** Add optional `analytics_requirements.clarity.project_id`, normalize it through `prep/analyze-requirements.md`, and place the declined-GTM fidelity value under `desired_state._metadata.import_requirements`.

The live writer writes the object returned by `planning/generate-desired-state.md`; that object already ships `_metadata` with `clarity_enabled`. The alternate `gtm-desired-state.json.j2` is a reference template and is not the write path. The desired state also already carries the GA4 measurement ID and all resource intent used by the fidelity join. Keeping the Clarity value there avoids making `analytics-config-v1` the first analytics-config artifact to carry a public identifier, and avoids widening downstream build-config fixtures.

Load-bearing constraints: the input carrier remains explicit; missing values HALT before any import write; `_metadata` is recursively stripped from the external envelope; the reference-template divergence is recorded rather than repaired; and `analytics-config.yaml` remains a read-only applicability input to the gate.

### Fork F2 - Whether the rules module carries an unverified API representation

**Disposition: Choice 2.** `gtm-import-rules.js` carries the representation-neutral Clarity consent requirement, the supported import representation, the supported export-format version, and shared required-value predicates. It carries no `api` entry until D4 evidence exists.

An `api` entry that merely mirrored `clarity-tag.json` would look authoritative while proving only file equality. It would also re-pin the importer-rejected literal that D14 exists to unpin. The hook test instead parses the template and asks whether it satisfies the representation-neutral requirement. Serializer/gate parity means both import the same rules module; the host precedent's source-parity check is citation-based, not payload deep equality.

### Other Settled Execution Choices

- Follow `analytics-apply-branch.json` as the closest conditional-output precedent: declare the new artifact in SKILL.md `## Output`, `kit/contracts.md` `### Conditional Files`, and `write-deliverables.md`, but not in `produces:`.
- Use `scripts/serialize-gtm-import.js` as the single transformation boundary and invoke it through an explicit Bash command in the writer. The model must not hand-author the export.
- Use CommonJS `.js` for the rules, serializer, and gate, matching the skill-local runtime convention under both Node self-tests and Bun gate execution.
- Read `integrations.ga4_measurement_id` from `api/check-credentials` for the declined branch; a missing value is a D8 HALT, not a fallback.
- Reject duplicate resource names before deterministic ID assignment.
- Register a second gate; leave `analytics-apply-output` unchanged.
- Include inapplicable fixtures that intentionally omit the import file.
- Use `bun issues/.scripts/audit-reference-index-drift.ts --worktree export-schema-unvalidated`; `bun run docs:audit-drift` is only the audit implementation's self-test.
- Require `js-yaml` directly in the gate, matching `verify-analytics-id.js`; add no dependency and no fallback loader.

## Decision-To-Execution Join

| Planning decision | Implementation work and proof |
|---|---|
| D1 | `serialize-gtm-import.js` is the only internal-to-import representation boundary; fixtures prove no internal metadata or unresolved references escape. |
| D2 | `kit/contracts.md` remains the semantic source; `gtm-import-rules.js` exposes the requirement predicate; the hook test asserts satisfaction rather than encoding equality. |
| D3 | `consent-mode-tag.json` and `ga4-config-tag.json` stay unchanged. |
| D4 | Current lane is non-mutation; `clarity-tag.json` and apply/API subroutines stay unchanged; residual API-shape risk is explicit. |
| D5 | One CommonJS rules module is imported by the serializer and gate, with source-use checks. |
| D6 | The import is added to the two prose output contracts and existing single writer, not `produces:`. |
| D7 | Writer and gate implement the five-row branch matrix exactly. |
| D8 | The explicit Clarity input plus existing declined-branch GA4 value are validated before the serializer writes; missing fields produce a named HALT. |
| D9 | One deterministic serializer resolves IDs/references, strips internal fields, emits the populated Constant, and writes once. |
| D10 | A separate blocking gate is registered; the existing apply gate and fixtures remain byte-unchanged. |
| D11 | Gate compares tag, trigger, and variable name sets plus measurement and Clarity values against desired-state intent. |
| D12 | Version is centralized; current docs and fixtures claim structural conformance only; accepted-export proof is deferred honestly. |
| D13 | Fixture corpus includes the two reproduced failures, structural/version/reference/fidelity failures, Clarity-disabled success, and inapplicable branch success. |
| D14 | Existing hook test parses the template and asserts the semantic requirement through the rules module. |
| D15 | Duplicate consent JSON is removed from `clarity-config.md`. |
| D16 | Public guidance distinguishes pre-generation import inputs from post-deployment API/manual setup. |
| D17 | New gate and existing apply-gate self-tests are registered and executed by `framework:verify:core`. |
| D18 | Reference-index rows are added and checked with the live worktree-diff command. |

## Ordered Execution Steps

1. Lock the non-mutation baseline and preservation surfaces.
2. Add the Clarity input carrier and declined-branch desired-state fidelity metadata.
3. Add the rules module, then the deterministic serializer.
4. Declare and wire the conditional output through the existing writer.
5. Add the independent gate, full fixture matrix, and gate registry entry.
6. Rewrite the semantic contract test, reconcile guidance, register self-tests, and add index rows.
7. Run targeted regression checks, advisory quality measurements, and the full framework suite.

## Target Surfaces

### New

- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`
- `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js`
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/<case>/`

### Modified

- `.claude/skills/arch-create-analytics-config/SKILL.md` body only
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md`
- `.claude/skills/arch-create-analytics-config/verification-gates.json`
- `.claude/hooks/tests/test-analytics-config-contracts.ts`
- `.claude/docs/analytics-tracking.md`
- `.claude/skills/arch-create-analytics-config/kit/quickref.md`
- `.claude/docs/reference-index.md`
- `package.json`

### Preservation-Only

- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/{clarity-tag.json,consent-mode-tag.json,ga4-config-tag.json}`
- `.claude/skills/arch-create-analytics-config/kit/{config-schema.yaml,templates/analytics-config.yaml.j2,templates/gtm-desired-state.json.j2}`
- `.claude/skills/arch-create-analytics-config/subroutines/{api/,apply/}`
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/`
- `.claude/workflow/skill-dependencies.yaml`

## Detailed Execution Checklist

### Stage 0 - Evidence Posture And Baseline

- [ ] Record `api-template-evidence-unavailable` in the implementation execution log and keep the conformance claim structural, version-bounded, and fidelity-bounded. **Basis: D4, D12. Verify:** the log names the absent accepted-export and API-tag artifacts, and no changed documentation uses `consumer-accepted`, `proven importable`, or an equivalent timeless claim.
- [ ] Capture preservation diffs before editing. **Basis: D3, D4, D10. Verify:** `git --no-pager diff -- .claude/skills/arch-create-analytics-config/kit/gtm-templates/ .claude/skills/arch-create-analytics-config/subroutines/api/ .claude/skills/arch-create-analytics-config/subroutines/apply/ .claude/workflow/skill-dependencies.yaml` is empty at baseline.

### Stage 1 - Input And Intent Wiring

- [ ] Extend `kit/contracts.md` `## Analytics Requirements Contract` with optional `analytics_requirements.clarity.project_id`, explicitly non-secret and required only when Clarity is enabled on the declined GTM import branch. **Basis: D8. Verify:** inspect the contract and confirm the field, branch condition, and named missing-field HALT are stated together.
- [ ] Normalize the field in `prep/analyze-requirements.md` as `clarity.project_id` without changing the existing `providers.clarity` decision. **Basis: D8. Verify:** `grep -n 'project_id' .claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` shows the input extraction, normalized output, and no empty default.
- [ ] Update the SKILL.md body flow so Phase 3 carries `integrations.ga4_measurement_id`, Phase 4 passes the declined-branch value and normalized Clarity input into desired-state generation, and Phase 6 exposes `decision` to the writer. Do not edit frontmatter `produces:`. **Basis: D7, D8. Verify:** inspect the three phase blocks; `git --no-pager diff -- .claude/skills/arch-create-analytics-config/SKILL.md` shows body-only changes.
- [ ] Extend `planning/generate-desired-state.md` input/output prose and Step 5 so declined GTM runs place `{ applicable, clarity_enabled, clarity_project_id }` under `_metadata.import_requirements`, while retaining the existing top-level `measurement_id`. **Basis: D8, D11. Verify:** the Step 5 object contains the metadata only for the declined GTM branch, and `kit/templates/gtm-desired-state.json.j2` remains unchanged.
- [ ] Require a non-empty `measurement_id` and, when Clarity is enabled, a non-empty `clarity_project_id` before any import write. Aggregate missing field names into one `MISSING_IMPORT_INPUT`/`INVALID_CONFIG`-style diagnostic. **Basis: D8. Verify:** missing-ID serializer fixtures exit non-zero, name every missing field, and leave no `gtm-container-import.json`.

### Stage 2 - Rules Module And Serializer

- [ ] Add `scripts/gtm-import-rules.js` as CommonJS top-level literals/pure predicates plus one `module.exports`. Export the supported export-format version, the representation-neutral Clarity requirement predicate, the typed import consent parameter, and the non-empty required-value predicate; export no `api` representation. **Basis: D2, D5. Verify:** `node -e "const r=require('./.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js'); console.log(Object.keys(r).sort().join(','))"` prints only the named rule families.
- [ ] Add `scripts/serialize-gtm-import.js` with a pure transformation core and thin CLI `--desired-state <path> --output <path>`. Parse the boundary file once, trust the parsed internal shape, build a fresh object, and write only after all validation and transformation succeeds. **Basis: D1, D9. Verify:** two runs over the same fixture produce byte-identical output under `cmp`.
- [ ] Reject duplicate tag, trigger, or variable names before assigning deterministic import-local IDs from stable sorted names. **Basis: D9, D11. Verify:** `duplicate-resource-name-fail` exits non-zero with the duplicate kind and name; the structural-pass output is byte-stable after input array reordering.
- [ ] Resolve every `__TRIGGER_REF__*__` to an import-local trigger ID and validate every retained `{{Variable Name}}` reference against an emitted variable. **Basis: D9, D13. Verify:** the structural-pass output contains no `__TRIGGER_REF__`; unresolved-trigger and unresolved-variable cases fail with the owning resource named.
- [ ] Recursively strip `$`-prefixed keys, `_metadata`, `_notes`, and `_trigger_ref` from the external envelope. **Basis: D1, D9. Verify:** a recursive fixture assertion finds none of those keys at any depth.
- [ ] Convert Clarity consent through the rules module's typed import parameter and inline no `analytics_storage` literal in the serializer or gate. **Basis: D2, D5, D9. Verify:** `grep -n 'analytics_storage' .claude/skills/arch-create-analytics-config/scripts/{serialize-gtm-import.js,verify-gtm-import.js}` returns no matches.
- [ ] Emit the `Clarity Project ID` Constant only when Clarity is enabled and the desired-state metadata carries a non-empty value; omit both Constant and Clarity tag when disabled. **Basis: D8, D9. Verify:** enabled structural-pass contains the exact value, empty-value fails, and `clarity-disabled-pass` contains neither resource.

### Stage 3 - Output Declaration And Writer Wiring

- [ ] Add `gtm-container-import.json` to SKILL.md `## Output` and `kit/contracts.md` `### Conditional Files`, with the exact declined-GTM/all-required-values condition. Leave frontmatter `produces:` and `skill-dependencies.yaml` unchanged. **Basis: D6, D7. Verify:** both prose surfaces match; `git --no-pager diff -- .claude/workflow/skill-dependencies.yaml` is empty; `bun run contracts:verify` passes.
- [ ] Add the D7 five-row branch matrix and missing-input HALT contract beside the existing apply decision matrix in `kit/contracts.md`. **Basis: D7, D8. Verify:** each planning branch appears once and names output, absence, or HALT.
- [ ] Insert an explicit Bash invocation of `serialize-gtm-import.js` in `output/write-deliverables.md` after `gtm-desired-state.json` is written. The invocation runs only for `mode=apply`, `decision=declined`, and `container.type=gtm`; every other branch logs a skip and writes no import. **Basis: D6, D7, D9. Verify:** the subroutine names the exact command and arguments; fixture execution proves applicable write and inapplicable absence.
- [ ] Update the writer's input table, deliverables summary, output table, error table, and validation list for the conditional file without reconciling unrelated historical output lists. **Basis: D6. Verify:** all writer-owned enumerations agree on the new condition and do not add `inputs-derived.json` work.

### Stage 4 - Independent Gate And Fixtures

- [ ] Add `scripts/verify-gtm-import.js` in CommonJS, mirroring `verify-analytics-apply.js` for argument parsing, `CODE: path: reason` diagnostics, exit codes, fixture dispatch, and `--self-test`. Read each boundary artifact exactly once. **Basis: D10. Verify:** `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0.
- [ ] Gate applicability in order: read `analytics-apply-branch.json`; pass `apply-elected`; for `declined`, read `analytics-config.yaml` with direct `js-yaml`; pass `ga4-direct`; require desired state and import only for declined GTM. Add no dependency and no YAML fallback. **Basis: D7, D10. Verify:** `apply-elected-gtm-pass` and `declined-ga4-direct-pass` omit the import file and still pass; a declined GTM fixture missing the file fails.
- [ ] Validate supported envelope/version, typed Clarity consent, non-empty required values, unique resource names/IDs, local reference integrity, and absence of stripped/internal fields. **Basis: D5, D12, D13. Verify:** each named negative fixture exits 1 with the smallest failing path/resource.
- [ ] Validate bidirectional fidelity against `gtm-desired-state.json`: equal tag/trigger/variable name sets, equal measurement ID, and exact Clarity Constant presence/value according to `_metadata.import_requirements`. **Basis: D11. Verify:** dropped, added, or value-mismatched resource fixtures fail with a fidelity diagnostic.
- [ ] Build the fixture corpus with `structural-pass`, `bare-array-consent-fail`, `empty-clarity-constant-fail`, `missing-import-input-fail`, `unresolved-trigger-fail`, `unresolved-variable-fail`, `unsupported-version-fail`, `dropped-resource-fail`, `duplicate-resource-name-fail`, `clarity-disabled-pass`, `declined-ga4-direct-pass`, and `apply-elected-gtm-pass`. Applicable cases carry branch/config/desired/import boundary files; inapplicable cases intentionally omit the import. **Basis: D7, D12, D13. Verify:** the self-test table enumerates every directory and expected exit code; no fixture is labeled accepted-export.
- [ ] Register `gtm-container-import` as a second blocking script gate on `analytics-apply-execute`, preserving the existing gate element byte-for-byte. **Basis: D10. Verify:** `git --no-pager diff -- .claude/skills/arch-create-analytics-config/verification-gates.json` shows one added array element; `bun .claude/hooks/tests/test-verification-gates.ts` passes.

### Stage 5 - Contract Test, Guidance, Registration, And Index

- [ ] Rewrite the Clarity assertion in `test-analytics-config-contracts.ts` to parse `clarity-tag.json`, import the requirement predicate from `gtm-import-rules.js`, and assert semantic satisfaction rather than equality to an API/import encoding. **Basis: D2, D14. Verify:** `bun run hooks:analytics-contracts` passes; changing consent status or removing `analytics_storage` fails; changing only representation shape does not fail when the requirement remains satisfied.
- [ ] Remove duplicated `consentSettings` JSON blocks from `subroutines/output/clarity-config.md` and reference the canonical template plus representation-neutral contract. **Basis: D15. Verify:** `grep -c 'consentType' .claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` returns 0.
- [ ] Reconcile `clarity-config.md`, `.claude/docs/analytics-tracking.md`, and `kit/quickref.md`: declined import requires public IDs before generation; credentialed API/manual setup keeps the existing post-deployment Constant step; no route emits an empty Constant. **Basis: D8, D16. Verify:** all three surfaces describe the same two paths and timing.
- [ ] Register `test:gtm-import-gate` and `test:analytics-apply-gate` adjacent to `test:analytics-id-gate`, then insert both into `framework:verify:core`. Add no package dependency. **Basis: D17. Verify:** `bun run framework:verify:core` output shows both scripts and both exit 0.
- [ ] Add reference-index rows for `kit/gtm-templates/`, `gtm-import-rules.js`, `serialize-gtm-import.js`, `verify-gtm-import.js`, and `fixtures/gtm-import/`, following the existing analytics row format. **Basis: D18. Verify:** `bun issues/.scripts/audit-reference-index-drift.ts --worktree export-schema-unvalidated` reports no unindexed changed surface; `bun run docs:audit-drift` still passes as the classifier self-test only.

### Stage 6 - Preservation, Advisory Quality, And Full Verification

- [ ] Prove preservation boundaries. **Basis: D3, D4, D10. Verify:** `git --no-pager diff -- .claude/skills/arch-create-analytics-config/kit/gtm-templates/ .claude/skills/arch-create-analytics-config/kit/config-schema.yaml .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2 .claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2 .claude/skills/arch-create-analytics-config/subroutines/api/ .claude/skills/arch-create-analytics-config/subroutines/apply/ .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js .claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/ .claude/workflow/skill-dependencies.yaml` is empty.
- [ ] Run the existing apply-gate self-test independently. **Basis: D10, D17. Verify:** `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` exits 0.
- [ ] Measure changed/new JavaScript and TypeScript functions against the advisory bands: cyclomatic complexity at most 10, cognitive complexity at most 15 when an installed compatible analyzer exists, nesting at most 4, function body at most 50 physical lines, and at most 3 declared parameters unless justified. Split helpers by one responsibility rather than adding mode flags. **Basis: D5, D9, D10; Advisory Quality Standards. Verify:** implementation Quality Self-Check records per-function counts; unavailable cognitive/MI measures are labeled `not measured` without installing dependencies.
- [ ] Measure DRY/dead-code/elegance constraints: changed-line duplicate density below 3%, no clone family of at least 100 tokens and 10 lines, no re-inlined rules literal, no unused export/file/dependency, no single-use abstraction without a named second consumer, and no information-free comments. **Basis: D5, D9, D10; Advisory Quality Standards. Verify:** Quality Self-Check inventories every new export and its consumers, records clone search evidence, and confirms package changes are scripts only.
- [ ] Apply Agent Markdown constraints to every changed `.md`: one H1, no skipped heading levels, no bold-as-heading, no contradiction with the governing contract, and machine-parsed identifiers/paths/phase names preserved unless explicitly changed above. **Basis: D6, D7, D15, D16; Advisory Quality Standards. Verify:** `bun run skills:scan`, `git diff --check`, and manual cross-file comparison pass.
- [ ] Measure execution speed under the registered 15-second gate budget and scan for unbounded nested-loop recomputation. **Basis: D9, D10; Advisory Quality Standards. Verify:** time the full `verify-gtm-import.js --self-test` corpus, record wall time below 15 seconds, and document the hot-loop scan result.
- [ ] Run targeted and full suites. **Basis: D1-D18. Verify:** `bun run hooks:analytics-contracts`, `bun .claude/hooks/tests/test-verification-gates.ts`, `bun run contracts:verify`, `bun run skills:scan`, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` all exit 0.

## Regression Sub-Checklists

### Branch Behavior

- [ ] Plan mode writes no import. Basis: D7. Verify: branch fixture/output absence.
- [ ] Apply-elected mode writes no import and retains API behavior. Basis: D4, D7. Verify: inapplicable fixture passes and apply/API diffs are empty.
- [ ] Declined `ga4-direct` writes no import. Basis: D7. Verify: inapplicable fixture passes without import.
- [ ] Declined GTM with all public values writes and validates the import. Basis: D7-D11. Verify: structural-pass succeeds.
- [ ] Declined GTM with any missing public value HALTs and leaves no import. Basis: D8. Verify: missing-input fixture.

### Representation And Fidelity

- [ ] Internal desired state and external import remain separate representations. Basis: D1. Verify: import contains no internal keys or framework references.
- [ ] Consent semantics remain `required` for `analytics_storage` while import encoding uses the typed parameter. Basis: D2, D5. Verify: semantic hook assertion and bare-array negative fixture.
- [ ] Export resource inventory exactly matches desired-state intent. Basis: D11. Verify: add/drop/value mismatch cases fail.
- [ ] The Clarity Constant is populated before import or absent only when Clarity is disabled. Basis: D8, D9. Verify: enabled/disabled/empty fixtures.

### Declaration And Verification

- [ ] New artifact is declared on both prose surfaces and nowhere in the dependency registry. Basis: D6. Verify: contract inspection and `contracts:verify`.
- [ ] Existing apply gate remains unchanged and its self-test is newly reachable from the framework suite. Basis: D10, D17. Verify: empty diff plus package command output.
- [ ] Reference-index coverage is checked against the real issue diff. Basis: D18. Verify: worktree audit command.

## Verification Steps

Run in this order from the issue worktree:

1. `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test`
2. `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`
3. `bun run hooks:analytics-contracts`
4. `bun .claude/hooks/tests/test-verification-gates.ts`
5. `bun run contracts:verify`
6. `bun issues/.scripts/audit-reference-index-drift.ts --worktree export-schema-unvalidated`
7. `bun run skills:scan`
8. `bun run hooks:typecheck`
9. `bun run hooks:verify`
10. `bun run framework:verify`

## Rollout And Residual Risk

- No migration is required; the artifact is new and conditional.
- No network or credentials are used by serializer, gate, or fixtures.
- The current pass does not prove GTM API acceptance of `clarity-tag.json` and does not claim it.
- The current pass does not include the sanitized successful export, so the positive fixture proves only the checked structural contract. The operator-proven golden fixture remains deferred until supplied.
- If both D4 evidence artifacts later arrive, compare the import and API tag shapes, sanitize the accepted export, add the golden-pass fixture, and edit `clarity-tag.json` only when the evidence authorizes it with a paired apply-path regression check.

## Acceptance Criteria

- The declined GTM branch has a declared `gtm-container-import.json` output and a deterministic script is the only producer.
- A missing GA4 measurement ID or enabled-Clarity project ID yields a named HALT before any import file is written.
- The external file contains the supported envelope/version, typed consent parameter, populated required values, valid local references, and no internal metadata/placeholders.
- The independent gate proves branch applicability and exact fidelity to desired-state tag, trigger, variable, measurement-ID, and Clarity intent.
- The two reproduced failures remain permanent negative fixtures.
- Plan, apply-elected, and `ga4-direct` branches remain legal without an import file.
- `clarity-tag.json`, the credentialed apply path, the existing apply gate/fixtures, analytics-config schema/template, desired-state reference template, `produces:`, and `skill-dependencies.yaml` remain unchanged.
- The semantic Clarity hook assertion no longer pins one representation.
- Both analytics gate self-tests run in `framework:verify:core`.
- The real worktree index audit and the full framework suite pass.
- Advisory quality evidence is recorded without installing optional analyzers or promoting advisory findings to blocking requirements.

## Done Means

A credential-free declined GTM run can no longer hand the operator an improvised, empty, structurally rejected export. It either has no applicable import route, stops with the exact missing public fields, or emits one deterministic import file that a separate blocking gate has proven structurally conformant to the supported checked-in format and faithful to the declared desired state. The remaining API-shape and golden-consumer-proof gaps are explicit rather than disguised as success.

## Grounding Anchors

- `.claude/docs/reference-index.md` - issue-first lookup map; analytics rows located the existing gate, fixture corpus, registry, and CommonJS rules precedent.
- `.claude/docs/llm-context.md` - canonical vocabulary for skills, subroutines, deliverables, and config-grounded issue verification.
- `.claude/docs/framework-overview.md` - framework execution and deliverable vocabulary.
- `.claude/skills/arch-create-analytics-config/SKILL.md` - live `inputs`, `produces:`, `## Output`, and six-phase execution flow.
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` - analytics requirements, output artifacts, apply branch, Clarity requirement, and public-ID placement contracts.
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` - declined decision, branch artifact, and `integrations.ga4_measurement_id` source.
- `.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` - disabled-API skip and credentialed target resolution boundary.
- `.claude/skills/arch-create-analytics-config/subroutines/prep/{load-handoff.md,analyze-requirements.md}` - current generic requirements input and missing Clarity-ID normalization.
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` - live desired-state builder and existing `_metadata` object.
- `.claude/skills/arch-create-analytics-config/kit/templates/{README.md,gtm-desired-state.json.j2,analytics-config.yaml.j2}` - reference-template status and preserved alternate shapes.
- `.claude/skills/arch-create-analytics-config/subroutines/output/{write-deliverables.md,clarity-config.md}` - single writer and duplicated consent/operator guidance surfaces.
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` - resource-array consumption and metadata stripping on the preserved API path.
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/clarity-tag.json` - current API-facing template and representation-neutral consent intent.
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` - existing gate and fixture-runner convention.
- `.claude/skills/arch-create-analytics-config/verification-gates.json` - native multiple-gate registry extension point.
- `.claude/skills/dev-build-astro/scripts/{analytics-id-rules.js,verify-analytics-id.js}` - CommonJS rules and citation-based source-parity precedent, including direct `js-yaml` loading.
- `.claude/hooks/tests/test-analytics-config-contracts.ts` - current literal-pinning Clarity assertion.
- `.claude/docs/analytics-tracking.md` and `.claude/skills/arch-create-analytics-config/kit/quickref.md` - current post-deployment-only Clarity instructions.
- `package.json` - hook registration, gate self-test placement, full verification graph, and `docs:audit-drift` self-test binding.
- `issues/.scripts/audit-reference-index-drift.ts` - live `--worktree <slug>` diff-audit command.

## Doc/Code Tensions

1. **Desired-state builder versus reference template.** The builder emits `_metadata`; `gtm-desired-state.json.j2` does not. The writer persists the builder object and the templates README labels the `.j2` files as references. This issue extends the live builder only and preserves the reference-template divergence rather than broadening scope.
2. **Planning D18 verification wording versus live CLI behavior.** `bun run docs:audit-drift` executes only `--self-test`; it cannot inspect issue changes. The implementation uses `--worktree export-schema-unvalidated` for D18 evidence and still lets the full suite run the classifier self-test.
3. **Desired-state measurement source versus phase order.** `generate-desired-state.md` says `measurement_id` may come from apply-mode API output, but SKILL.md runs desired-state generation before Phase 5 target resolution. This issue resolves only the declined branch by carrying `integrations.ga4_measurement_id` from Phase 3; it does not reorder or redesign the credentialed apply path.
4. **Planning golden-fixture target versus available evidence.** The seed records a successful third import, but the corrected export is not stored in the repository. D12's fallback is active: ship structural/fidelity proof with an explicit bounded claim and defer the accepted-export fixture.
5. **Three output lists disagree before this issue.** SKILL.md `produces:`, SKILL.md `## Output`, and `kit/contracts.md` enumerate different historical artifacts. D6 adds the new conditional output only to the two prose contract surfaces, following `analytics-apply-branch.json`, and preserves the generated dependency registry.
6. **Reference-index coverage gap.** Existing analytics rows cover the apply gate and registry but not `kit/gtm-templates/` or the new import surfaces. D18 adds those rows and verifies them against the worktree diff.

## Addendum Log

- 2026-08-07 - Implementation synthesis, slot B. Replaced the placeholder with the execution contract for D1-D18. Adopted the shared non-mutation lane, explicit Clarity input, declined-branch GA4 source, deterministic CommonJS serializer invoked by Bash, separate gate, applicable/inapplicable fixtures, prose-only output declaration, correct `--worktree` index audit, and advisory quality constraints. Current evidence disposition is `api-template-evidence-unavailable`, so the accepted-export fixture and any API-template edit are deferred under D4/D12 rather than blocking execution.
- 2026-08-07 - Frozen fork `implementation-contract-boundaries/F1`. Quoted claims: slot A, "The better carrier is ... extend `analytics-config.yaml`'s existing `clarity:` block with `project_id`." Slot B, "record the applicable import requirements in the desired-state metadata before serialization so the validator can compare Clarity enablement and the exact project ID." Consequence: choose between widening the downstream build config or extending the live internal intent metadata. Disposition: both round-2 responses selected Choice 2; use `_metadata.import_requirements`, preserve analytics-config and the reference template, require input/HALT/strip constraints.
- 2026-08-07 - Frozen fork `implementation-contract-boundaries/F2`. Quoted claims: slot A, add "an `api` entry whose value is the shipped template's current shape ... until D4 evidence says otherwise." Slot B, "do not promote its representation to `rules.api`" and make parity mean that "the serializer and gate consume the same import rule." Consequence: executable-looking API authority without evidence versus import-only parity plus semantic template testing. Disposition: both round-2 responses selected Choice 2; no `api` entry, and the hook test asserts the representation-neutral requirement through the rules module.
- 2026-08-07 - Automatic round-2 classification froze the two implementation contract forks above.
- 2026-08-07 - Seeded during portable seed import; planning synthesis and approval are complete.
