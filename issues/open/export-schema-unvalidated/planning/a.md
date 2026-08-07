# Position

Interview scan:

- Scope: `asked` (batch 1, question 1) - resolved to local repair inside `arch-create-analytics-config`.
- Decision triggers: `asked` (batch 1, question 2) - resolved to declaring `gtm-container-import.json` as a real validated output of the declined branch.
- Acceptance criteria: `asked` (batch 1, question 3) - resolved to the narrow "no empty values in outbound artifacts" rule rather than a modeled completion-point concept.
- Non-goals: `asked` (batch 1, question 4) - resolved to excluding the three sibling seeds.
- Risk/rollout posture: `no material fuzz` - the change is confined to one skill's templates, one new gate, and its registration; there is no runtime deployment surface, no migration of existing artifacts in scope (the already-delivered client file is an explicit non-goal in `planning/plan.md` `## Non-Goals`), and the framework's verification suite is the rollout check.

The seed diagnoses a missing validation step. That diagnosis is half right and, taken alone, would produce a fix that leaves the worst defect in place.

Two separate failures are stacked here.

The first is a **content defect in the framework's canonical source**. `kit/gtm-templates/clarity-tag.json` emits `"consentSettings": {"consentStatus": "required", "consentType": ["analytics_storage"]}` — the exact value GTM's error message quoted back. This is not an artifact of the improvised export; it is what the skill ships. The same literal is restated twice as prose in `subroutines/output/clarity-config.md`, in a file whose own Step 2 instructs "Do NOT duplicate the tag payload here. Load from the canonical source to prevent drift." The drift the file warns about already happened inside the file itself. A third shape exists in `kit/gtm-templates/consent-mode-tag.json`, which expresses consent types as typed parameter list-items. Three occurrences, two shapes, no arbiter.

This defect is load-bearing on the credentialed path too. `subroutines/apply/execute-api-sequence.md` sends tag payloads to the GTM API after stripping `$`-prefixed metadata keys; it does not reshape `consentSettings`. Whatever the apply path currently does with a bare array, the repo has no surface that states GTM's accepted shape, so nothing in the framework can distinguish a correct payload from the rejected one.

Worse, `.claude/hooks/tests/test-analytics-config-contracts.ts` asserts the literal string `"consentType": ["analytics_storage"]` must appear in `clarity-tag.json`. The regression suite protects the rejected shape. Any repair that does not touch this test cannot land.

The second failure is **an undeclared path**, and it is the one the seed mislabels. `SKILL.md` declares six outputs; `gtm-container-import.json` is not among them, and no subroutine in the skill tree emits a GTM import payload. `kit/templates/gtm-desired-state.json.j2` carries `"$schema": "gtm-desired-state-v1"` — a Tamdoma-internal shape. The operator on the declined branch has a documented need (get this configuration into GTM) and no supported artifact that meets it, so one was invented mid-run. The empty-valued `Clarity Project ID` constant was invented in the same act: `kit/gtm-templates/clarity-tag.json` `_notes.variable_requirement` and `.claude/docs/analytics-tracking.md` both say the operator creates that Constant *by hand in the GTM UI*, and neither describes shipping an empty one inside an import file.

So the failure mode is not "a generator skipped a check." It is: a branch with no declared deliverable produced an improvised one, from templates that were already wrong, past a gate that passes that branch unconditionally. `scripts/verify-analytics-apply.js` returns success for `decision: "declined"` before reading any artifact content, and `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` matches `<FILL: ...>`, bracket placeholders, and TBD/TODO/FIXME tokens — an empty string and a bare array are invisible to both.

One more gap found while grounding the gate pattern: `scripts/verify-analytics-apply.js` supports `--self-test` and ships a five-case fixture corpus under `scripts/fixtures/analytics-apply/`, but no `package.json` script invokes it, so `framework:verify:core` never runs it. Its sibling `dev-build-astro/scripts/verify-analytics-id.js` *is* registered, as `test:analytics-id-gate` in `package.json`. The analytics-apply gate is an unexercised check — the same defect class as the issue itself, one level up.

# Recommended Direction

Repair the source of truth first, then declare the path, then gate it. In that order — gating an artifact built from broken templates just moves the failure.

**1. Establish one machine-readable definition of GTM's payload rules.**

Do not invent a new abstraction. `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` is the host codebase's existing pattern for exactly this: a shared literals module consumed by both implementation prose and a gate script, with parity self-tested by the gate. Mirror it as `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`, exporting the accepted `consentSettings.consentType` parameter shape and the non-empty-value predicate. Every other occurrence references it instead of restating it.

**2. Correct the templates and delete the prose duplicates.**

Fix `consentType` in `kit/gtm-templates/clarity-tag.json` to GTM's typed parameter form. Audit `kit/gtm-templates/ga4-config-tag.json` and `kit/gtm-templates/consent-mode-tag.json` against the same rules module. In `subroutines/output/clarity-config.md`, remove both duplicated `consentSettings` JSON blocks and point at the canonical template, honoring the instruction that file already gives at its Step 2.

**3. Rewrite the pinning assertion.**

`test-analytics-config-contracts.ts` should assert that the Clarity tag *requires `analytics_storage` consent*, evaluated through the rules module, not that a specific string appears. The intent the test was written to protect survives; the shape it accidentally froze does not.

**4. Declare `gtm-container-import.json` as a real output.**

Add the template under `kit/templates/`, a `subroutines/output/gtm-container-import.md` subroutine, an entry in `SKILL.md`'s declared outputs, and the write call in `subroutines/output/write-deliverables.md`. This follows the skill's existing template-plus-subroutine-plus-declared-output layout with no new structural pattern.

**5. Resolve the Clarity Project ID before generation, or omit Clarity from the import.**

Under the operator's lock, an empty value may not be emitted. That leaves two legal outcomes, decided at generation time: collect the project ID when Clarity is enabled and emit a populated Constant, or, when the operator cannot supply it, omit the Clarity tag and its variable from the import entirely and record the manual post-import addition in `implementation-guide.md` — where the manual GTM-UI step is already documented. Never a third outcome that ships an unimportable file.

**6. Gate it, in the shape the skill already uses.**

Register a blocking `gtm-container-import` gate in `verification-gates.json` alongside the existing `analytics-apply-output` entry, backed by `scripts/verify-gtm-import.js`, a fixture corpus under `scripts/fixtures/gtm-import/`, and a `--self-test` flag. Register that self-test as a `package.json` script and add it to `framework:verify:core`, matching how `test:analytics-id-gate` is wired.

**7. Register the existing analytics-apply gate's self-test in the same pass.**

Small, mechanical, and the same defect class: a check that exists but never runs is indistinguishable from no check. I recommend including it rather than seeding a separate issue for a one-line `package.json` addition.

# Risks

- **The corrected consent shape is inferred from an error message, not from an in-repo contract.** The target form comes from the operator's reproduced GTM rejection, recorded in `planning/plan.md` `## Evidence` lineage. It is credible but unverified against GTM's published schema, and no in-repo surface arbitrates. If the shape is wrong in a second way, the new gate will confidently pass an unimportable file. Mitigation: the fixture corpus must include the exact rejected payloads as failing cases, so at minimum the two reproduced defects can never regress.
- **The credentialed apply path may already depend on the current shape.** `subroutines/apply/execute-api-sequence.md` passes tag payloads through with only `$`-key stripping. If the GTM API tolerates the bare array while the UI importer does not, correcting the template changes behavior on a path this issue did not set out to touch. This must be checked before the template is edited, not after.
- **Item 7 is scope expansion.** It is defensible and one line, but it is not what the operator asked for. If it complicates the change, drop it.
- **A validator on the export can drift from the templates.** Two places would then encode GTM's rules. The rules module in item 1 is what prevents this; if the implementation skips it and inlines the checks into the gate script, the issue reproduces itself in a year.

# Simpler Alternative

Do items 1 through 3 only: fix the templates, centralize the rules, unpin the test. Then take question 2's Option B instead of Option A — state plainly in `SKILL.md` and `implementation-guide.md` that the declined branch produces a plan, not an importable artifact, and that GTM changes require the apply path or manual UI configuration.

This closes both reproduced defects, removes the drift, and costs no new deliverable, no new gate, no new fixture corpus, and no registration wiring. Its cost is real: credential-free operators keep doing GTM configuration by hand, which is the pressure that produced the improvised export in the first place. I do not recommend it, because it treats the symptom of an undeclared path by removing the path rather than declaring it — but it is the honest lower-complexity option, and if implementation reveals that GTM's import format is materially harder to generate correctly than expected, this is the fallback.

# Checklist

**Workstream 1 - Source of truth**

- [ ] Verify the credentialed apply path's current handling of `consentSettings` in `subroutines/apply/execute-api-sequence.md` before editing any template. Verify: the payload transformation steps are enumerated and it is stated in writing whether `consentSettings` is passed through unmodified.
- [ ] Create `scripts/gtm-import-rules.js` exporting the accepted `consentType` parameter shape and a non-empty-value predicate, following the structure of `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`. Verify: `node .claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` (or the gate's `--self-test`) exercises the exported literals.
- [ ] Correct `consentType` in `kit/gtm-templates/clarity-tag.json`. Verify: the file parses as JSON and its `consentSettings` matches the rules module's accepted shape.
- [ ] Audit `kit/gtm-templates/ga4-config-tag.json` and `kit/gtm-templates/consent-mode-tag.json` against the rules module. Verify: every in-repo `consentSettings` occurrence conforms or is explicitly recorded as a non-GTM-import surface.
- [ ] Remove both duplicated `consentSettings` JSON blocks from `subroutines/output/clarity-config.md` and reference the canonical template. Verify: `grep -c 'consentType' subroutines/output/clarity-config.md` returns 0.

**Workstream 2 - Unpin the regression suite**

- [ ] Rewrite the Clarity assertion in `.claude/hooks/tests/test-analytics-config-contracts.ts` to test consent intent through the rules module rather than a string literal. Verify: `bun run hooks:analytics-contracts` passes with the corrected template.
- [ ] Confirm no other test pins a GTM payload literal. Verify: `grep -rn 'consentType' .claude/hooks/tests/` returns only the rewritten assertion.

**Workstream 3 - Declare the export**

- [ ] Add `kit/templates/gtm-container-import.json.j2` producing GTM's container-import shape. Verify: rendering the template against a fixture input yields JSON that the new gate accepts.
- [ ] Add `subroutines/output/gtm-container-import.md` following the existing `subroutines/output/` subroutine frontmatter and section shape. Verify: `bun run skills:scan` passes.
- [ ] Declare the new output in `SKILL.md` alongside the existing six `output_path_pattern` entries. Verify: the declared path matches what `write-deliverables` actually writes.
- [ ] Wire the write call into `subroutines/output/write-deliverables.md`. Verify: a declined-branch fixture run produces the file at the declared path.
- [ ] Implement the Clarity Project ID resolution: collect before generation, or omit the Clarity tag and variable and record the manual step in `kit/templates/implementation-guide.md.j2`. Verify: no fixture run emits a constant with an empty `value`.

**Workstream 4 - Gate and register**

- [ ] Add `scripts/verify-gtm-import.js` with a `--self-test` flag, mirroring `scripts/verify-analytics-apply.js`'s argument parsing and exit-code contract. Verify: `node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` exits 0.
- [ ] Add `scripts/fixtures/gtm-import/` covering, at minimum: the exact rejected bare-array payload (fail), the exact rejected empty-constant payload (fail), a Clarity-omitted pass, a Clarity-populated pass, and a no-Clarity pass. Verify: the self-test asserts each case's expected verdict.
- [ ] Register the blocking gate in `verification-gates.json` next to `analytics-apply-output`. Verify: `bun .claude/hooks/tests/test-verification-gates.ts` passes.
- [ ] Register the self-test as a `package.json` script and add it to `framework:verify:core`, matching `test:analytics-id-gate`. Verify: `bun run framework:verify` runs it.
- [ ] Register `scripts/verify-analytics-apply.js --self-test` the same way. Verify: `bun run framework:verify` runs it.

**Workstream 5 - Preservation and regression**

- [ ] The declined branch must still pass `analytics-apply-output` without `outputs.json`. Verify: the existing `scripts/fixtures/analytics-apply/declined-pass/` case still passes.
- [ ] Clarity's consent gating must remain `required` for `analytics_storage`; only the encoding changes. Verify: the rewritten contract assertion states the requirement and passes.
- [ ] `.claude/docs/analytics-tracking.md` and `kit/quickref.md` must not contradict the new export behavior. Verify: both describe the same Clarity Project ID handling as the implemented path.
- [ ] Add a `.claude/docs/reference-index.md` row for `kit/gtm-templates/` and the new gate script, per `## Doc/Code Tensions` T5. Verify: `bun run docs:audit-drift` passes.
- [ ] Full suite. Verify: `bun run framework:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position is better than mine on gate placement, fixture strategy, and claim scoping. I concede those below. But its load-bearing premise is unverified, and if that premise is wrong the whole design branch preserves a live defect on the credentialed path.

**R1 - B's central premise is unestablished, and everything downstream of it depends on the answer. (Severity: blocking.)**

B's architecture rests on this: "`clarity-tag.json` ... is loaded into desired state and then posted as a GTM API tag payload; its `consentType` array expresses the required consent meaning in that API-facing representation," and therefore correcting the template "would risk repairing manual import by breaking the credentialed API path."

The risk framing is right — I named the same risk. The factual claim is not established, and B's own cited surfaces do not carry it. `subroutines/apply/execute-api-sequence.md` `### Step 5: Create Tags` shows only that the tag is POSTed after `remove_fields(tag, ["_trigger_ref", "_notes"])` and `remove_keys_starting_with(tag_payload, "$")`; `consentSettings` passes through untouched. That proves the array reaches the API. It says nothing about whether the API accepts it. `.claude/skills/_shared/subroutines/connectors/gtm-api.md` — the framework's only GTM API contract surface — does not mention `consentSettings` at any endpoint.

So the repo establishes neither shape. B treats "the array is the correct API representation" as given; I treated "the array is wrong" as given. Both are guesses, and they lead to opposite implementations:

- If the array is genuinely API-correct and only the import format differs, B's serializer boundary is right and my template edit is a regression.
- If the array is wrong for both — the case where a container export/import file *is* the serialized form of the same GTM resources — then B's plan enshrines a defect as "the semantic source," and the credentialed path stays broken with a fixture corpus asserting it is correct.

This must be settled empirically before either design is chosen, and it is cheap to settle: the operator has a successfully imported container. Whatever `consentSettings` shape that file carries, compared against a tag fetched from the same container via the API, answers it in one step. I am withdrawing my "correct the template" instruction as a decision and restating it as conditional on that finding. B should withdraw the serializer boundary as a premise on the same terms.

**R2 - Conceded: extend the existing gate, do not add a second one.**

B's item 4 is right and my Workstream 4 was wrong. `analytics-apply-output` already owns the apply/decline boundary, is already registered blocking on `analytics-apply-execute`, and already reads the branch artifact that determines applicability. A second gate would re-derive the same applicability rules from the same input. `## Standard Review Sequence`'s reuse-first rule applies against my own proposal here. Drop the new gate; widen the declined branch of `scripts/verify-analytics-apply.js` and update the existing `verification-gates.json` description.

**R3 - Endorsed, and it resolves my worst open risk.**

B's "seed the fixture corpus with a sanitized export that has successfully imported" is the strongest single item in either position. My Risk 1 was that the corrected shape is inferred from an error message with nothing in-repo to arbitrate. A real accepted export is ground truth and retires that risk outright. It also happens to be the same artifact that settles R1. This should be a prerequisite of the implementation plan, not a fixture nicety.

B's version-bounding (item 5, risk 3) is likewise better than my framing: claim conformance to the checked-in export format version, not to GTM in perpetuity. Adopted.

**R4 - B's plan encodes GTM's rules in two places with nothing holding them together.**

B has a serializer under `scripts/` performing the consent translation and reference resolution, and a widened `verify-analytics-apply.js` validating consent representation, non-empty required values, and reference integrity. Those are the same rules, written twice, in two files that can drift. That is the failure this issue exists to fix, reproduced one layer up.

The host codebase already has the primitive for this and B's position does not use it. `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` is a shared literals module consumed by both implementation prose and its gate script, with source parity self-tested by the gate — the reference index describes it in exactly those terms. My Workstream 1 item 2 proposed mirroring it as `scripts/gtm-import-rules.js`. I am keeping that item and pressing it against B's design: whichever way R1 resolves, the accepted shapes and the non-empty predicate belong in one module that both the serializer and the validator import.

**R5 - B's HALT matrix is right for GA4 and too harsh for Clarity.**

I proposed "collect the ID before generation, or omit Clarity from the import." B proposes HALT on any missing required public value, including an enabled-Clarity project ID. HALT is correct for the GA4 measurement ID: it is structural, every tag path depends on it, and an import without it is not a degraded artifact but a broken one.

Clarity is different. `kit/contracts.md` `### Clarity Decision Rules` and `subroutines/decisions/clarity-decision.md` treat Clarity as optional and conditionally enabled. Halting an otherwise complete, importable container because one optional tag's ID is unavailable trades a success-shaped bad artifact for a hard stop on a good one. Omitting the Clarity tag and its Constant, and recording the manual post-import addition in the implementation guide, satisfies the operator's lock — no empty value is emitted — without blocking delivery. B's own item 6 already requires the doc reconciliation that makes this legible.

This is a refinement, not a fork. If synthesis prefers B's uniform HALT for predictability, I do not object strongly; I object to it being applied without noticing that Clarity's optionality makes it a different case from the measurement ID.

**R6 - The semantic anchor B wants already exists, and it is not `clarity-tag.json`.**

B proposes keeping `clarity-tag.json` as "the canonical semantic source for the API desired-state path: Clarity requires `analytics_storage`." That file is a payload, not a semantics file — it is a concrete serialization with a concrete encoding, which is precisely why the regression test could pin its encoding by substring. `kit/contracts.md` already states the requirement representation-neutrally: `consentStatus: "required"` for `analytics_storage`, with no encoding prescribed. That is the semantic source. Point the rewritten assertion and both representations at it, rather than promoting one serialization to arbiter of meaning.

**R7 - Independent convergence worth recording.**

B found the same unregistered self-test I did: `scripts/verify-analytics-apply.js` ships a `--self-test` lane and a fixture corpus that no `package.json` script invokes, so `framework:verify:core` never runs it. Two independent passes reaching the same finding raises my confidence that this belongs in scope despite being adjacent to the reported defect. I withdraw the hedge in my own Risks section suggesting it could be dropped.

**What I am not contesting.**

B's conditional-output declaration across `SKILL.md`, `kit/contracts.md`, `write-deliverables.md`, and the public output docs is more complete than my Workstream 3 and should replace it. B's branch matrix — including `ga4-direct` producing no import output — is a real gap in my position. B's reference-resolution and metadata-stripping requirements for the serializer are correct and I had underspecified them.

## Fidelity Audit

Pending; applies to the implementation phase only.

## Addendum Log

- 2026-08-07 - Placeholder file created during portable seed import.
- 2026-08-07 - Slot A initial independent planning position written after the position interview resolved all four decision gates; consequence-bearing locks recorded in `planning/plan.md` `## Addendum Log`.
- 2026-08-07 - Slot A rebuttal round 1 written against slot B's independent position; conceded gate reuse and fixture strategy, withdrew the template-edit instruction pending an empirical determination of the GTM API consent shape.
