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

- [x] Extend `kit/contracts.md` `## Analytics Requirements Contract` with optional `analytics_requirements.clarity.project_id`, explicitly non-secret and required only when Clarity is enabled on the declined GTM import branch. **Basis: D8. Verify:** inspect the contract and confirm the field, branch condition, and named missing-field HALT are stated together.
- [x] Normalize the field in `prep/analyze-requirements.md` as `clarity.project_id` without changing the existing `providers.clarity` decision. **Basis: D8. Verify:** `grep -n 'project_id' .claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` shows the input extraction, normalized output, and no empty default.
- [x] Update the SKILL.md body flow so Phase 3 carries `integrations.ga4_measurement_id`, Phase 4 passes the declined-branch value and normalized Clarity input into desired-state generation, and Phase 6 exposes `decision` to the writer. Do not edit frontmatter `produces:`. **Basis: D7, D8. Verify:** inspect the three phase blocks; `git --no-pager diff -- .claude/skills/arch-create-analytics-config/SKILL.md` shows body-only changes.
- [x] Extend `planning/generate-desired-state.md` input/output prose and Step 5 so declined GTM runs place `{ applicable, clarity_enabled, clarity_project_id }` under `_metadata.import_requirements`, while retaining the existing top-level `measurement_id`. **Basis: D8, D11. Verify:** the Step 5 object contains the metadata only for the declined GTM branch, and `kit/templates/gtm-desired-state.json.j2` remains unchanged.
- [x] Require a non-empty `measurement_id` and, when Clarity is enabled, a non-empty `clarity_project_id` before any import write. Aggregate missing field names into one `MISSING_IMPORT_INPUT`/`INVALID_CONFIG`-style diagnostic. **Basis: D8. Verify:** missing-ID serializer fixtures exit non-zero, name every missing field, and leave no `gtm-container-import.json`.

### Stage 2 - Rules Module And Serializer

- [x] Add `scripts/gtm-import-rules.js` as CommonJS top-level literals/pure predicates plus one `module.exports`. Export the supported export-format version, the representation-neutral Clarity requirement predicate, the typed import consent parameter, and the non-empty required-value predicate; export no `api` representation. **Basis: D2, D5. Verify:** `node -e "const r=require('./.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js'); console.log(Object.keys(r).sort().join(','))"` prints only the named rule families.
- [x] Add `scripts/serialize-gtm-import.js` with a pure transformation core and thin CLI `--desired-state <path> --output <path>`. Parse the boundary file once, trust the parsed internal shape, build a fresh object, and write only after all validation and transformation succeeds. **Basis: D1, D9. Verify:** two runs over the same fixture produce byte-identical output under `cmp`.
- [x] Reject duplicate tag, trigger, or variable names before assigning deterministic import-local IDs from stable sorted names. **Basis: D9, D11. Verify:** `duplicate-resource-name-fail` exits non-zero with the duplicate kind and name; the structural-pass output is byte-stable after input array reordering.
- [x] Resolve every `__TRIGGER_REF__*__` to an import-local trigger ID and validate every retained `{{Variable Name}}` reference against an emitted variable. **Basis: D9, D13. Verify:** the structural-pass output contains no `__TRIGGER_REF__`; unresolved-trigger and unresolved-variable cases fail with the owning resource named.
- [x] Recursively strip `$`-prefixed keys, `_metadata`, `_notes`, and `_trigger_ref` from the external envelope. **Basis: D1, D9. Verify:** a recursive fixture assertion finds none of those keys at any depth.
- [x] Convert Clarity consent through the rules module's typed import parameter and inline no `analytics_storage` literal in the serializer or gate. **Basis: D2, D5, D9. Verify:** `grep -n 'analytics_storage' .claude/skills/arch-create-analytics-config/scripts/{serialize-gtm-import.js,verify-gtm-import.js}` returns no matches.
- [x] Emit the `Clarity Project ID` Constant only when Clarity is enabled and the desired-state metadata carries a non-empty value; omit both Constant and Clarity tag when disabled. **Basis: D8, D9. Verify:** enabled structural-pass contains the exact value, empty-value fails, and `clarity-disabled-pass` contains neither resource.

### Stage 3 - Output Declaration And Writer Wiring

- [x] Add `gtm-container-import.json` to SKILL.md `## Output` and `kit/contracts.md` `### Conditional Files`, with the exact declined-GTM/all-required-values condition. Leave frontmatter `produces:` and `skill-dependencies.yaml` unchanged. **Basis: D6, D7. Verify:** both prose surfaces match; `git --no-pager diff -- .claude/workflow/skill-dependencies.yaml` is empty; `bun run contracts:verify` passes.
- [x] Add the D7 five-row branch matrix and missing-input HALT contract beside the existing apply decision matrix in `kit/contracts.md`. **Basis: D7, D8. Verify:** each planning branch appears once and names output, absence, or HALT.
- [x] Insert an explicit Bash invocation of `serialize-gtm-import.js` in `output/write-deliverables.md` after `gtm-desired-state.json` is written. The invocation runs only for `mode=apply`, `decision=declined`, and `container.type=gtm`; every other branch logs a skip and writes no import. **Basis: D6, D7, D9. Verify:** the subroutine names the exact command and arguments; fixture execution proves applicable write and inapplicable absence.
- [x] Update the writer's input table, deliverables summary, output table, error table, and validation list for the conditional file without reconciling unrelated historical output lists. **Basis: D6. Verify:** all writer-owned enumerations agree on the new condition and do not add `inputs-derived.json` work.

### Stage 4 - Independent Gate And Fixtures

- [x] Add `scripts/verify-gtm-import.js` in CommonJS, mirroring `verify-analytics-apply.js` for argument parsing, `CODE: path: reason` diagnostics, exit codes, fixture dispatch, and `--self-test`. Read each boundary artifact exactly once. **Basis: D10. Verify:** `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0.
- [x] Gate applicability in order: read `analytics-apply-branch.json`; pass `apply-elected`; for `declined`, read `analytics-config.yaml` with direct `js-yaml`; pass `ga4-direct`; require desired state and import only for declined GTM. Add no dependency and no YAML fallback. **Basis: D7, D10. Verify:** `apply-elected-gtm-pass` and `declined-ga4-direct-pass` omit the import file and still pass; a declined GTM fixture missing the file fails.
- [x] Validate supported envelope/version, typed Clarity consent, non-empty required values, unique resource names/IDs, local reference integrity, and absence of stripped/internal fields. **Basis: D5, D12, D13. Verify:** each named negative fixture exits 1 with the smallest failing path/resource.
- [x] Validate bidirectional fidelity against `gtm-desired-state.json`: equal tag/trigger/variable name sets, equal measurement ID, and exact Clarity Constant presence/value according to `_metadata.import_requirements`. **Basis: D11. Verify:** dropped, added, or value-mismatched resource fixtures fail with a fidelity diagnostic.
- [x] Build the fixture corpus with `structural-pass`, `bare-array-consent-fail`, `empty-clarity-constant-fail`, `missing-import-input-fail`, `unresolved-trigger-fail`, `unresolved-variable-fail`, `unsupported-version-fail`, `dropped-resource-fail`, `duplicate-resource-name-fail`, `clarity-disabled-pass`, `declined-ga4-direct-pass`, and `apply-elected-gtm-pass`. Applicable cases carry branch/config/desired/import boundary files; inapplicable cases intentionally omit the import. **Basis: D7, D12, D13. Verify:** the self-test table enumerates every directory and expected exit code; no fixture is labeled accepted-export.
- [x] Register `gtm-container-import` as a second blocking script gate on `analytics-apply-execute`, preserving the existing gate element byte-for-byte. **Basis: D10. Verify:** `git --no-pager diff -- .claude/skills/arch-create-analytics-config/verification-gates.json` shows one added array element; `bun .claude/hooks/tests/test-verification-gates.ts` passes.

### Stage 5 - Contract Test, Guidance, Registration, And Index

- [x] Rewrite the Clarity assertion in `test-analytics-config-contracts.ts` to parse `clarity-tag.json`, import the requirement predicate from `gtm-import-rules.js`, and assert semantic satisfaction rather than equality to an API/import encoding. **Basis: D2, D14. Verify:** `bun run hooks:analytics-contracts` passes; changing consent status or removing `analytics_storage` fails; changing only representation shape does not fail when the requirement remains satisfied.
- [x] Remove duplicated `consentSettings` JSON blocks from `subroutines/output/clarity-config.md` and reference the canonical template plus representation-neutral contract. **Basis: D15. Verify:** `grep -c 'consentType' .claude/skills/arch-create-analytics-config/subroutines/output/clarity-config.md` returns 0.
- [x] Reconcile `clarity-config.md`, `.claude/docs/analytics-tracking.md`, and `kit/quickref.md`: declined import requires public IDs before generation; credentialed API/manual setup keeps the existing post-deployment Constant step; no route emits an empty Constant. **Basis: D8, D16. Verify:** all three surfaces describe the same two paths and timing.
- [ ] Register `test:gtm-import-gate` and `test:analytics-apply-gate` adjacent to `test:analytics-id-gate`, then insert both into `framework:verify:core`. Add no package dependency. **Basis: D17. Verify:** `bun run framework:verify:core` output shows both scripts and both exit 0.
- [x] Add reference-index rows for `kit/gtm-templates/`, `gtm-import-rules.js`, `serialize-gtm-import.js`, `verify-gtm-import.js`, and `fixtures/gtm-import/`, following the existing analytics row format. **Basis: D18. Verify:** `bun issues/.scripts/audit-reference-index-drift.ts --worktree export-schema-unvalidated` reports no unindexed changed surface; `bun run docs:audit-drift` still passes as the classifier self-test only.

### Stage 6 - Preservation, Advisory Quality, And Full Verification

- [x] Prove preservation boundaries. **Basis: D3, D4, D10. Verify:** `git --no-pager diff -- .claude/skills/arch-create-analytics-config/kit/gtm-templates/ .claude/skills/arch-create-analytics-config/kit/config-schema.yaml .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2 .claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2 .claude/skills/arch-create-analytics-config/subroutines/api/ .claude/skills/arch-create-analytics-config/subroutines/apply/ .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js .claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/ .claude/workflow/skill-dependencies.yaml` is empty.
- [x] Run the existing apply-gate self-test independently. **Basis: D10, D17. Verify:** `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` exits 0.
- [x] Measure changed/new JavaScript and TypeScript functions against the advisory bands: cyclomatic complexity at most 10, cognitive complexity at most 15 when an installed compatible analyzer exists, nesting at most 4, function body at most 50 physical lines, and at most 3 declared parameters unless justified. Split helpers by one responsibility rather than adding mode flags. **Basis: D5, D9, D10; Advisory Quality Standards. Verify:** implementation Quality Self-Check records per-function counts; unavailable cognitive/MI measures are labeled `not measured` without installing dependencies.
- [ ] Measure DRY/dead-code/elegance constraints: changed-line duplicate density below 3%, no clone family of at least 100 tokens and 10 lines, no re-inlined rules literal, no unused export/file/dependency, no single-use abstraction without a named second consumer, and no information-free comments. **Basis: D5, D9, D10; Advisory Quality Standards. Verify:** Quality Self-Check inventories every new export and its consumers, records clone search evidence, and confirms package changes are scripts only.
- [x] Apply Agent Markdown constraints to every changed `.md`: one H1, no skipped heading levels, no bold-as-heading, no contradiction with the governing contract, and machine-parsed identifiers/paths/phase names preserved unless explicitly changed above. **Basis: D6, D7, D15, D16; Advisory Quality Standards. Verify:** `bun run skills:scan`, `git diff --check`, and manual cross-file comparison pass.
- [x] Measure execution speed under the registered 15-second gate budget and scan for unbounded nested-loop recomputation. **Basis: D9, D10; Advisory Quality Standards. Verify:** time the full `verify-gtm-import.js --self-test` corpus, record wall time below 15 seconds, and document the hot-loop scan result.
- [ ] Run targeted and full suites. **Basis: D1-D18. Verify:** `bun run hooks:analytics-contracts`, `bun .claude/hooks/tests/test-verification-gates.ts`, `bun run contracts:verify`, `bun run skills:scan`, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` all exit 0.

## Regression Sub-Checklists

### Branch Behavior

- [ ] Plan mode writes no import. Basis: D7. Verify: branch fixture/output absence.
- [x] Apply-elected mode writes no import and retains API behavior. Basis: D4, D7. Verify: inapplicable fixture passes and apply/API diffs are empty.
- [x] Declined `ga4-direct` writes no import. Basis: D7. Verify: inapplicable fixture passes without import.
- [x] Declined GTM with all public values writes and validates the import. Basis: D7-D11. Verify: structural-pass succeeds.
- [x] Declined GTM with any missing public value HALTs and leaves no import. Basis: D8. Verify: missing-input fixture.

### Representation And Fidelity

- [x] Internal desired state and external import remain separate representations. Basis: D1. Verify: import contains no internal keys or framework references.
- [x] Consent semantics remain `required` for `analytics_storage` while import encoding uses the typed parameter. Basis: D2, D5. Verify: semantic hook assertion and bare-array negative fixture.
- [x] Export resource inventory exactly matches desired-state intent. Basis: D11. Verify: add/drop/value mismatch cases fail.
- [x] The Clarity Constant is populated before import or absent only when Clarity is disabled. Basis: D8, D9. Verify: enabled/disabled/empty fixtures.

### Declaration And Verification

- [x] New artifact is declared on both prose surfaces and nowhere in the dependency registry. Basis: D6. Verify: contract inspection and `contracts:verify`.
- [x] Existing apply gate remains unchanged and its self-test is newly reachable from the framework suite. Basis: D10, D17. Verify: empty diff plus package command output.
- [x] Reference-index coverage is checked against the real issue diff. Basis: D18. Verify: worktree audit command.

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

### Quality Self-Check

The active implementation-worktree inventory is 77 paths: 13 tracked modifications, three new CommonJS scripts, and 61 JSON/YAML fixture files in 17 directories. The JavaScript band covers `.claude/skills/arch-create-analytics-config/scripts/{gtm-import-rules.js,serialize-gtm-import.js,verify-gtm-import.js}`; the TypeScript band covers `.claude/hooks/tests/test-analytics-config-contracts.ts`; and the Agent Markdown band covers `.claude/docs/{analytics-tracking.md,reference-index.md}`, `.claude/skills/arch-create-analytics-config/{SKILL.md,kit/contracts.md,kit/quickref.md,subroutines/output/clarity-config.md,subroutines/output/write-deliverables.md,subroutines/planning/generate-desired-state.md,subroutines/prep/analyze-requirements.md}`, and the inert worktree implementation-plan snapshot. Tier-1 contract/dependency checks cover `.claude/skills/arch-create-analytics-config/verification-gates.json`, `package.json`, and the fixture files. The inert worktree plan was inspected but not edited during this repair, as directed; this active control-root plan is the only issue artifact updated.

The complete fixture inventory below `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/` is 44 JSON and 17 YAML files. `apply-elected-gtm-pass` and `declined-ga4-direct-pass` each carry `{analytics-apply-branch.json,analytics-config.yaml}`; `duplicate-resource-name-fail`, `missing-import-file-fail`, and `missing-import-input-fail` each additionally carry `gtm-desired-state.json`; and `bare-array-consent-fail`, `clarity-disabled-pass`, `dropped-resource-fail`, `duplicate-import-id-fail`, `empty-clarity-constant-fail`, `internal-field-fail`, `missing-consent-key-fail`, `missing-import-intent-fail`, `structural-pass`, `unresolved-trigger-fail`, `unresolved-variable-fail`, and `unsupported-version-fail` each carry the complete four-file boundary set including `gtm-container-import.json`.

Measurement used a reproducible ephemeral TypeScript-compiler AST script over all 122 function-like nodes in the four changed JS/TS files, applying the advisory decision-point, lexical-nesting, physical-body-line, and declared-parameter rules. New JavaScript maxima are `gtm-import-rules.js` 7/1/9/1, `serialize-gtm-import.js` 6/3/26/3, and `verify-gtm-import.js` 10/4/34/3 for cyclomatic complexity/nesting/body lines/parameters. The modified pre-existing TypeScript `run` remains 10/2/117/0 versus 122 body lines at the implementation base, so the repair did not worsen its existing size debt.

- AQ-COMPLEXITY-01 — no exceedance — Complexity, nesting, size, and signatures — every new JavaScript function is within the 10/4/50/3 advisory bands by the AST measurement above (McCabe/NIST, ESLint/Clean Code); Review A's 12-complexity `verifySerializerFixtures` was split into focused helpers and the repaired verifier maximum is 10/4/34/3.
- AQ-SIZE-01 — low — Function size context — modified pre-existing `run` remains 117 physical body lines versus 50, down from 122 at the implementation base; the smallest remedy is a separate test-orchestration split, which is not promoted by this issue and would broaden the semantic-assertion repair.
- AQ-COGNITIVE-01 — not measured — Readability — no compatible Sonar cognitive-complexity analyzer is installed (`eslint-plugin-sonarjs` is absent), and cyclomatic complexity was not substituted; that plugin is the smallest optional analyzer and was not installed solely for this pass.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — installed tooling did not produce Halstead Volume, so the Visual Studio rebased Maintainability Index was not fabricated; a compatible JS Halstead/MI reporter is the smallest optional analyzer.
- AQ-DRY-01 — high — DRY and clones — exact SHA-256 grouping measured an 11-member 67-line desired-state full-file clone family, plus 16-member six-line branch and two-line config groups; changed-line duplicate density was not measured because `jscpd` is not installed, and that analyzer remains the smallest optional measurement. The 67-line family is retained because Review A and Stage 4 require complete independently inspectable negative fixture directories with their applicable branch, config, desired-state, and import boundaries, so runtime materialization would conflict with the active plan contract.
- AQ-DEAD-CODE-01 — no exceedance — Dead code and dependencies — all eleven shared-rules exports have named consumers in the serializer, gate, or hook test; every new script is registered, indexed, or invoked, and `package.json` adds scripts only with no dependency or lockfile change.
- AQ-CHURN-01 — no exceedance — Churn, abstractions, comments, and elegance — Review A's duplicated resource literals and `referencedVariableNames` helper now live in the shared rules module, the consent-status literal is shared, the forwarding-only error constructor is removed, and all temporary self-test roots are removed in `finally`. No information-free comment, fallback path, mode flag, dead representable state, or re-inlined rules literal remains; the serializer and gate stay separate producer/checker surfaces required by D1 and D10.
- AQ-SPEED-01 — no exceedance — Execution speed — `time -p node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exercised 17 gate cases plus serializer determinism, reordering, stale-output, inapplicable-output, and fidelity mutation checks in 0.64 seconds against the registered 15-second budget; loop inspection found bounded resource/fixture traversals and no unbounded nested recomputation or repeated boundary-file read.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown structure — `bun run skills:scan` reported 68 compliant skills with zero failures, `git diff --check` passed, manual comparison found one H1 and unskipped changed headings, and the three operator-guidance surfaces now agree on the integrations-YAML `ga4.measurement_id` input, pre-generation Clarity ID, and post-deployment API/manual path.
- AQ-AGENT-MARKDOWN-02 — low — Reference navigation — the pre-existing 998-line analytics guide, 460-line contracts reference, and 192-line quick reference have no short contents list, while the 734-line reference index does; the local edits did not worsen that navigation debt, and the smallest remedy is a separately scoped whole-document contents pass.
- AQ-SURFACE-01 — not applicable to this diff — Tier-2 surfaces — Python, CSS, HTML/accessibility, web-performance, and browser-rendered behavior did not change, so their bands were not measured.

Verification evidence: all 17 gate cases returned their expected exit codes and structured diagnostics. Direct missing and non-object import-intent runs in both gate and serializer emitted one `CODE: path: reason` line with no stack trace; failed missing-intent, non-object-intent, and malformed-JSON serializer runs removed a seeded stale output. The exact typed consent object includes `key: "consentType"`, all nine checked applicable imports other than the two consent-shape negatives carry it, and `missing-consent-key-fail` is rejected. Retained imports on apply-elected and declined `ga4-direct` branches are rejected, while the hook contract proves writer cleanup appears before all branch evaluation, including plan. Internal-field and duplicate-import-ID fixtures fail independently, and source-copy mutations removing either check make the self-test fail. Determinism/reordering, Clarity-disabled output, unresolved references, and add/drop/measurement/Clarity fidelity mutations remain covered. GTM and apply self-tests, `hooks:analytics-contracts`, the 31-case verification-gates test, `contracts:verify`, `docs:audit-drift`, the live worktree index audit, `skills:scan` with 68 compliant skills, `skills:typecheck`, and `git diff --check` pass. `hooks:typecheck`, `hooks:verify`, and `framework:verify` still stop only on the same four unchanged `issues/.scripts/lifecycle/` TypeScript diagnostics. No issue-owned failure remains in the reached checks.

## Review Addendum

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (session-reported model)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Re-check of the C-fix repair. Both required fixes are verified: missing or non-object `_metadata.import_requirements` now yields one `GTM_IMPORT_INTENT_INVALID`/`MISSING_IMPORT_INPUT` line with no stack trace and no output file, and `internal-field-fail`/`duplicate-import-id-fail` independently reach the two previously unexercised gate checks. The 17-case self-test, apply-gate self-test, analytics contracts, verification-gates, contracts verification, skills scan, preservation diffs, and the live worktree index audit all pass. No blocking finding remains.

#### Fix Checklist

- [x] Emit a contracted diagnostic instead of an uncaught `TypeError` when `_metadata.import_requirements` is absent or is not an object. `verify-gtm-import.js:99` (`validateDesiredState`), `:88` (`expectedResources`), and `:291` (`validateRequiredValues`) dereference it before any validation runs, and `serialize-gtm-import.js:80` (`requiredImportValues`) does the same. Reproduced against a copy of `structural-pass` with `_metadata` removed: both scripts print a Node stack trace through the `if (!(error instanceof ...)) throw error` rethrow rather than a `CODE: path: reason` line. This is reachable, not theoretical — `generate-desired-state.md` Step 5 omits `import_requirements` outside the declined GTM branch, so any desired state written before this change, or by a run where the model omits the block, reaches the gate through a `declined` + `gtm` branch artifact. The gate's own `GTM_IMPORT_INTENT_INVALID` check for `applicable !== true` is unreachable because the dereference precedes it. Plan basis: Stage 4 requires mirroring `verify-analytics-apply.js`'s `CODE: path: reason` diagnostics; Stage 1 and D8 require a named HALT.
  - [x] Treat a missing or non-object `_metadata.import_requirements` as `GTM_IMPORT_INTENT_INVALID` in the gate and as `MISSING_IMPORT_INPUT` in the serializer, each naming the desired-state path.
  - [x] Add a `missing-import-intent-fail` fixture whose desired state carries no `_metadata.import_requirements`, expected exit 1, and register it in the `selfTest` case table.
  - [x] Verify: `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0, and a direct run against the new fixture prints one `GTM_IMPORT_INTENT_INVALID: <path>: <reason>` line with no stack trace.
- [x] Give the two currently unexercised gate checks a negative fixture. `internalFieldFindings` (`verify-gtm-import.js:219`) and the import-side duplicate name/ID branch of `validateUniqueFields` (`:149`) are implemented but no fixture reaches either: a recursive scan of all eight `gtm-container-import.json` fixtures finds no `$`-prefixed or internal key and no duplicate name or ID. `duplicate-resource-name-fail` fails earlier, at the desired-state stage — its observed diagnostic is `DUPLICATE_RESOURCE_NAME: ...gtm-desired-state.json: trigger name ... is duplicated` — so the envelope-side duplicate check never runs. Plan basis: Stage 4 requires validating "unique resource names/IDs ... and absence of stripped/internal fields" with "each named negative fixture exits 1 with the smallest failing path/resource."
  - [x] Add an `internal-field-fail` fixture whose import envelope retains one internal key (for example `_metadata` on a tag), expected exit 1.
  - [x] Add a `duplicate-import-id-fail` fixture whose import envelope carries two resources sharing a `tagId`, expected exit 1, with a desired state that itself has no duplicate so the check is reached.
  - [x] Verify: both fixtures appear in the `selfTest` case table and the self-test exits 0; removing either check from the gate makes the self-test fail.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-01 — high — DRY and clones — exact-hash grouping over the 17 fixture directories finds an eleven-member, 67-line `gtm-desired-state.json` full-file clone family, above the 10-line/100-token clone-family floor (SonarQube/Sonar way). The Quality Self-Check records the plan-contract conflict: Stage 4 requires each negative fixture directory to carry its own independently inspectable boundary set, so runtime materialization would contradict the active contract. Smallest remedy inside that constraint is a shared base desired state plus per-case overlay, which requires a plan amendment rather than a review fix.
- AQ-SCOPE-01 — low — Scope precision — `write-deliverables.md` Step 10's outputs.json condition was changed from `{IF mode == "apply":}` to `{IF mode == "apply" AND api_results exists:}`, which reconciles an unrelated historical output list that Stage 3 explicitly excluded. It is a one-line consistency correction that makes the summary agree with Step 7's own condition and cannot regress behavior, so it is recorded rather than required. Smallest remedy is reverting that one condition.
- AQ-DRY-02 — no exceedance — DRY, prior round resolved — the three re-inlined constants, `referencedVariableNames`, and the `consentStatus` literal now live once in `gtm-import-rules.js:1-13,53-60` and both consumers import them; no clone family of at least 100 tokens and 10 lines remains in the three new scripts.
- AQ-COMPLEXITY-01 — no exceedance — Complexity, nesting, size, and signatures — `verifySerializerFixtures` is now a five-helper composition (`verify-gtm-import.js:565-578`), and manual decision-point counting puts the new-script maximum at `resolveApplicability` with cyclomatic 10 against the advisory 10 (McCabe/NIST), nesting 1, 28 body lines against 50, and 1 parameter against 3.
- AQ-CLEANUP-01 — no exceedance — Dead code and resources — every `fs.mkdtempSync` root is removed in a `finally` block (`verify-gtm-import.js:540-542,560-562,575-577`); all eleven rules exports have named consumers in the serializer, gate, or hook test; `package.json` adds two scripts with no dependency or lockfile change.
- AQ-ELEGANCE-01 — no exceedance — Elegance — the forwarding-only `GtmImportInputError` constructor is gone (`verify-gtm-import.js:30-31`); no information-free comment, fallback path, or mode flag was added.
- AQ-SPEED-01 — no exceedance — Execution speed — the 17-case self-test plus serializer determinism, reordering, stale-output, inapplicable-retention, and fidelity-mutation checks measured 0.65 s wall time against the registered 15 000 ms `timeout_ms` gate budget; loop inspection found only bounded resource and fixture traversals.
- AQ-COGNITIVE-01 — not measured — Readability — `eslint-plugin-sonarjs` is absent from `node_modules/.bin`, so SonarSource cognitive complexity was not computed and cyclomatic complexity was not substituted for it. The smallest analyzer that would produce it is `eslint-plugin-sonarjs`.
- AQ-MI-01 — not measured — Maintainability — no Halstead or maintainability-index reporter is installed, so the Visual Studio rebased index was not computed; a line-count proxy was not substituted.
- AQ-DUPLICATE-DENSITY-01 — not measured — DRY — `jscpd` is absent, so changed-line duplicate density was not measured; exact-hash grouping was used instead and is reported as AQ-DRY-01.
- AQ-SURFACE-01 — not applicable to this diff — Tier-2 surfaces — no Python, CSS, HTML/accessibility, web-performance, or browser-rendered surface changed, so those bands were not measured.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: OpenAI Codex (Pi session; exact model label not exposed to assistant)
- Addendum authored by: B
- Issue state: D-merge
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Independent base-to-HEAD review found no mandatory defect. Review A's repairs, the exact consumer consent shape, stale-output removal, branch applicability, fidelity checks, preservation boundaries, registrations, and targeted verification all pass; slot A's merge-ready verdict was already recorded, so slot B's matching verdict advances the issue automatically.

#### Fix Checklist

- [x] No required fixes remain in slot B's review.
- [x] Review A's structured missing/non-object import-intent diagnostics and independent internal-field/duplicate-ID negative cases are repaired and verified.
- [x] The emitted consent parameter exactly includes `key: "consentType"`; bare-array and missing-key fixtures fail.
- [x] Serializer and writer cleanup prevent stale conditional output, and inapplicable apply-elected/`ga4-direct` branches reject retained imports.
- [x] Determinism, local references, required values, bidirectional resource-name fidelity, measurement/Clarity value fidelity, and Clarity-disabled behavior are covered by the 17-case corpus and focused mutations.
- [x] All preservation-only surfaces remain byte-clean, the worktree index audit reports no drift, and no issue-owned failure remains in reached verification.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-01 — high — DRY and clones — exact SHA-256 grouping reproduces an eleven-member, 67-line desired-state full-file clone family, above the 100-token/10-line report floor; complete independently inspectable fixture directories are required by Stage 4 and Review A, so the smallest remedy is a plan amendment allowing shared-base-plus-overlay fixture generation.
- AQ-SIZE-01 — low — Function size context — modified pre-existing TypeScript `run` measures 117 physical body lines versus the advisory 50, improved from 122 at the implementation base; the smallest remedy is a separately scoped test-orchestration split.
- AQ-SCOPE-01 — low — Scope precision — `write-deliverables.md` also tightens the existing outputs-summary condition from apply mode alone to apply mode with `api_results`; it agrees with Step 7 and changes no execution behavior, while the smallest remedy is reverting that one summary condition.
- AQ-COMPLEXITY-01 — no exceedance — Complexity, nesting, size, and signatures — the TypeScript-AST measurement over 122 function-like nodes reproduces new-script maxima of rules `7/1/9/1`, serializer `6/3/26/3`, and verifier `10/4/34/3` against the 10/4/50/3 bands; no remedy is indicated.
- AQ-DEAD-CODE-01 — no exceedance — Dead code and resources — every shared-rules export has a named consumer, both scripts and both package commands are invoked, temporary roots are removed in `finally`, and no dependency or lockfile was added; no remedy is indicated.
- AQ-SPEED-01 — no exceedance — Execution speed — the 17-case self-test plus serializer/applicability/fidelity mutations completed in 0.68 seconds against the 15-second gate budget, with only bounded traversals; no remedy is indicated.
- AQ-COGNITIVE-01 — not measured — Readability — `eslint-plugin-sonarjs` is absent, so Sonar cognitive complexity was not fabricated; that plugin is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — no Halstead/MI reporter is installed, so the Visual Studio rebased maintainability index was not fabricated; a compatible JS Halstead/MI reporter is the smallest optional analyzer.
- AQ-DUPLICATE-DENSITY-01 — not measured — DRY — `jscpd` is absent, so changed-line duplicate density was not measured; that tool is the smallest optional analyzer, while exact-hash clone evidence is reported under AQ-DRY-01.
- AQ-SURFACE-01 — not applicable to this diff — Tier-2 surfaces — no Python, CSS, HTML/accessibility, web-performance, or browser-rendered behavior changed, so those bands were not measured.

### Review - qa

**Verdict:** No mandatory implementation defect was found. The 61-path live inventory is contract-scoped: 13 tracked modifications, three new CommonJS scripts, and 45 JSON/YAML boundary files in 13 fixture directories. D1-D18 and the regression sub-checklists are implemented, subject to the six deliberately unchecked evidence items below. The issue is ready for independent `check-issue` review with the unchanged repository verification blockers disclosed.

**Severity-ordered findings:**

- High: none.
- Medium: none.
- Low workflow evidence repair: the Quality Self-Check counted 100 function-like nodes but omitted the two new error-class constructors, and its `hooks:selftest` sentence placed the analytics test before the settings resolver despite the package command ordering. This review corrected the count to 102, recorded both below-threshold constructor measurements, and corrected the command-reachability statement. No production or test code changed.
- Advisory only: `AQ-DRY-01` reproduces exactly. SHA-256 grouping finds one eight-member, 67-line full-file desired-state clone family, plus twelve-member six-line branch and two-line config groups. The full-file clone is a high advisory threshold exceedance, not a mandatory contract defect: no `AQ-` item was operator-promoted, and the plan intentionally requires complete per-case boundary artifacts. No consolidation repair was made.

**Contract and regression evidence:**

- [x] The serializer is the sole internal-to-import boundary; repeated and reordered structural input produced byte-identical output with stable name-sorted IDs. Missing-input, duplicate-name, unresolved-trigger, and unresolved-variable mutations exited 1, named the owning fields/resources, and left no output.
- [x] Recursive inspection found no `$`-prefixed key, `_metadata`, `_notes`, `_trigger_ref`, or unresolved framework trigger token in serialized output. Local trigger IDs and variable references validate; malformed `firingTriggerId` produces a structured gate diagnostic rather than a stack trace.
- [x] Typed Clarity consent is enforced without an `analytics_storage` literal in serializer or gate. Live hook mutations proved weakened status and removed consent fail while the typed representation passes. Clarity-disabled serialization contains neither the tag nor Constant.
- [x] Tag, trigger, and variable name fidelity plus measurement and Clarity values were checked with the committed corpus and independent add-variable, drop-trigger, measurement-mismatch, and Clarity-mismatch mutations; each failed with the expected fidelity or value diagnostic.
- [x] The five branch outcomes are present in the contract and writer. Apply-elected and declined `ga4-direct` inapplicable fixtures pass without an import; declined GTM success and missing-value HALT are executable fixtures. Plan mode is statically excluded by the writer condition, but its regression line remains unchecked because the plan-mode fixture named by that line does not exist, as the Fidelity Audit already observed.
- [x] `gtm-container-import` is a separate blocking registry element. The pre-existing apply gate and five fixtures, GTM/API apply subroutines, three GTM templates, config schema/template, desired-state reference template, SKILL frontmatter including `produces:`, and `skill-dependencies.yaml` are byte-identical to `HEAD`.
- [x] Guidance and claims are consistent across the three changed operator surfaces: declined import requires both public IDs before generation; the credentialed API/manual route retains post-deployment Constant setup; no changed surface claims consumer acceptance or timeless compatibility. The preserved API-facing Clarity template remains explicitly unresolved under D4.
- [x] Package scripts are adjacent to `test:analytics-id-gate`, both pass directly, and both occur in `framework:verify:core`. Five required reference-index rows are present; the live worktree audit reports `rows: []` and `unscriptable_reasons: []`.

**Quality evidence:**

- [x] The prose-only Quality Self-Check covers all 61 paths and assigns the applicable JavaScript, TypeScript, Agent Markdown, or Tier-1 contract/fixture basis. An independent TypeScript AST measurement over 102 functions reproduced maxima of 5/1/5/1, 6/3/25/3, 10/4/50/3, and 1/0/27/0; the modified pre-existing `run` remains 10/2/117/0 versus 122 lines at `HEAD`.
- [x] `eslint-plugin-sonarjs`, `jscpd`, and installed Halstead/MI reporters are absent, supporting the cognitive-complexity, duplicate-density, and maintainability `not measured` statements. Python, CSS, HTML/accessibility, web performance, and browser rendering are not applicable because none of those surfaces changed.
- [x] The 13-case self-test completed in 0.31 seconds against the 15-second gate budget. Loop and boundary-read inspection found only bounded traversals and one read per applicable boundary artifact. Changed Markdown additions add no skipped headings or bold-as-heading, and `skills:scan` plus `git diff --check` pass.

**Checklist status and unresolved evidence:**

- [ ] Stage 0's implementation-execution-log entry cannot be verified because no separate execution log is present; the active plan itself records `api-template-evidence-unavailable` and both absent artifacts, and changed claims are correctly bounded.
- [ ] Historical before-edit preservation capture cannot be reconstructed by a fresh reviewer. Current preservation is independently verified and its Stage 6 item is checked.
- [ ] D17's exact `framework:verify:core` output cannot reach the two registered scripts because the command stops first on four unchanged lifecycle TypeScript diagnostics. Static registration and both package scripts are verified.
- [ ] The DRY checklist's no-clone condition is intentionally not met; `AQ-DRY-01` remains advisory for the per-case boundary fixture design.
- [ ] The aggregate full-suite item remains unchecked: `hooks:typecheck`, `hooks:verify`, and `framework:verify` exit 2 on the same four unchanged `issues/.scripts/lifecycle/` diagnostics. `hooks:selftest` separately exits 1 in unchanged `test-hook-syntax.ts` because its settings resolver reports `bun` unavailable, before the analytics test; `hooks:analytics-contracts` passes standalone.
- [ ] The plan-mode regression item remains unchecked because no executable plan-mode fixture exists; only the explicit writer exclusion was verified.

#### C-fix Repair Pass - 2026-08-07

**Verdict:** Repair-ready for independent `check-issue` review. This subsection supersedes the earlier QA inventory and repair-readiness counts while retaining the earlier evidence above as historical context. Review A's required fixes and promoted medium AQ repairs are complete; no mandatory implementation defect remains in the reached checks.

**Severity-ordered findings:**

- High: none.
- Medium, fixed during this pass: the hook test's typed consent object made `key` optional even though the seed's consumer evidence requires `key: "consentType"`; the interface now requires the key, the shared emitted object matches the exact shape, and the missing-key fixture fails.
- Low: none.
- Advisory: `AQ-DRY-01` now measures an 11-member 67-line desired-state full-file clone family. It is retained under the explicit Stage 4/Review A complete-fixture-directory contract conflict recorded in the active Quality Self-Check; changed-line duplicate density, cognitive complexity, and maintainability index remain honestly unmeasured because the optional analyzers are absent.

**Repair and regression checklist:**

- [x] Missing and non-object `_metadata.import_requirements` emit one structured `CODE: path: reason` diagnostic with no stack trace in both gate and serializer.
- [x] `missing-import-intent-fail`, `internal-field-fail`, and `duplicate-import-id-fail` independently reach the intended checks; source-copy mutations removing the latter two checks make self-test fail.
- [x] The typed import consent parameter exactly carries `{type:"LIST",key:"consentType",list:[{type:"TEMPLATE",value:"analytics_storage"}]}`; all nine checked applicable imports other than the two consent-shape negatives carry the key and `missing-consent-key-fail` is rejected.
- [x] Serializer failure removes a preexisting output before missing-intent, non-object-intent, or malformed-JSON parsing/building failure.
- [x] Writer cleanup precedes conditional branch evaluation, including plan; retained imports are rejected for apply-elected and declined `ga4-direct` branches.
- [x] Deterministic/reordered serialization, structural pass, Clarity-disabled pass, unresolved trigger/variable references, and add/drop/measurement/Clarity fidelity mutations remain covered.
- [x] Review A's medium DRY repairs centralize shared resource literals and reference extraction, and its medium complexity repair reduces the verifier maximum to 10/4/34/3; naming and placement remain on the existing skill-local CommonJS seams.
- [x] Preservation-only templates, apply/API surfaces, the existing apply gate and fixtures, schema/reference templates, `produces:`, and `skill-dependencies.yaml` remain byte-clean against the implementation base.
- [x] The repaired Quality Self-Check covers the 77-path active inventory, reproduces AST maxima, records unavailable analyzers, and gives the required plan-contract justification for the clone family.
- [x] Targeted GTM/apply self-tests, analytics contracts, verification-gates 31/31, contracts verification, docs drift, skills scan 68/68, skills typecheck, live worktree index audit, and diff-check pass.
- [ ] Full aggregate suites remain blocked before issue-owned tests by the same four unchanged `issues/.scripts/lifecycle/` TypeScript diagnostics; the Stage 6 aggregate item stays unchecked.
- [ ] Plan mode remains statically verified through unconditional writer cleanup and ordering, but its existing regression item stays unchecked because the plan names no executable plan-mode fixture.

## Addendum Log

- 2026-08-07 - Contract review, slot B, checker LLM OpenAI Codex (Pi session; exact model label not exposed to assistant). Base-to-HEAD review found no mandatory defect; Review A repairs, exact consent key, stale-output handling, 17-case/mutation coverage, preservation, registration, and targeted checks pass. Verdict merge-ready; 10 advisory items recorded, one high, two low, three not measured, and one non-applicable surface group.
- 2026-08-07 - Contract re-check, slot A, checker LLM claude-opus-5[1m]. Verified both Review A required fixes against the live worktree: structured `GTM_IMPORT_INTENT_INVALID`/`MISSING_IMPORT_INPUT` diagnostics with no stack trace and no residual output, and `internal-field-fail`/`duplicate-import-id-fail` reaching the previously unexercised checks. 17-case gate self-test, apply-gate self-test, analytics contracts, verification-gates, contracts verification, skills scan, preservation diffs, and the `--worktree` index audit pass; the four `issues/.scripts/lifecycle/` typecheck diagnostics remain pre-existing and untouched by this diff. Verdict merge-ready; 11 advisory items recorded, one high (AQ-DRY-01 fixture clone family retained under the Stage 4 contract), one low scope note, three `not measured`, one non-applicable surface group.
- 2026-08-07 - C-fix QA repair pass verified Review A diagnostics and negative cases, exact consent-key and stale-output behavior, medium AQ repairs, 77-path quality evidence, preservation, and targeted checks; only unchanged full-suite blockers and the absent plan-mode fixture remain open.
- 2026-08-07 - Contract review, slot A, checker LLM claude-opus-5[1m]. Verified D1-D18 against the live worktree diff: 13-case gate self-test, apply-gate self-test, serializer determinism and reordering stability, semantic Clarity hook assertion, gate registry element, package registration, contracts verification, and the `--worktree` index audit all pass, and every preservation boundary is byte-clean. Two required fixes recorded in `### Review - A`: both new scripts stack-trace instead of emitting their contracted diagnostic when `_metadata.import_requirements` is absent, and the internal-field and import-side duplicate checks have no negative fixture. Ten advisory items recorded, two `not measured` (cognitive complexity, maintainability index) and one non-applicable surface group. Confirmed the QA pass's disclosure that `framework:verify` stops on four unchanged `issues/.scripts/lifecycle/` diagnostics that fail identically on `main`; not a regression from this issue. State advanced `C-ready -> C-fix`.
- 2026-08-07 - Mandatory QA reviewer pass. Independently audited the 61-path live diff against D1-D18, all regressions, preservation boundaries, package/index registration, and advisory quality evidence; corrected two stale Quality Self-Check evidence statements, checked 42 verified plan items, and left six historical, advisory, or baseline-blocked items open in `### Review - qa`.
- 2026-08-07 - Implementation completion pass. Preserved the inherited diff, closed Clarity-disabled omission and structured-diagnostic gaps, verified the complete credential-free corpus and deterministic serializer, recorded advisory evidence, and left lifecycle state and commits untouched.

- 2026-08-07 - Implementation synthesis, slot B. Replaced the placeholder with the execution contract for D1-D18. Adopted the shared non-mutation lane, explicit Clarity input, declined-branch GA4 source, deterministic CommonJS serializer invoked by Bash, separate gate, applicable/inapplicable fixtures, prose-only output declaration, correct `--worktree` index audit, and advisory quality constraints. Current evidence disposition is `api-template-evidence-unavailable`, so the accepted-export fixture and any API-template edit are deferred under D4/D12 rather than blocking execution.
- 2026-08-07 - Frozen fork `implementation-contract-boundaries/F1`. Quoted claims: slot A, "The better carrier is ... extend `analytics-config.yaml`'s existing `clarity:` block with `project_id`." Slot B, "record the applicable import requirements in the desired-state metadata before serialization so the validator can compare Clarity enablement and the exact project ID." Consequence: choose between widening the downstream build config or extending the live internal intent metadata. Disposition: both round-2 responses selected Choice 2; use `_metadata.import_requirements`, preserve analytics-config and the reference template, require input/HALT/strip constraints.
- 2026-08-07 - Frozen fork `implementation-contract-boundaries/F2`. Quoted claims: slot A, add "an `api` entry whose value is the shipped template's current shape ... until D4 evidence says otherwise." Slot B, "do not promote its representation to `rules.api`" and make parity mean that "the serializer and gate consume the same import rule." Consequence: executable-looking API authority without evidence versus import-only parity plus semantic template testing. Disposition: both round-2 responses selected Choice 2; no `api` entry, and the hook test asserts the representation-neutral requirement through the rules module.
- 2026-08-07 - Automatic round-2 classification froze the two implementation contract forks above.
- 2026-08-07 - Seeded during portable seed import; planning synthesis and approval are complete.
