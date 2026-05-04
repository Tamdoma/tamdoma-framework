# Implementation Plan — 13 backlink-audit-validators

## Inherited Intent Snapshot

**Requested change.** Build the two validator subroutines that the planning synthesis decided on: `validation/source-citation-check` and `validation/anti-ai-smell`. Both run against `report-team.md` and `report-client.md` independently. Both block the analysis phase on any blocking finding.

**Execution outcome sought.** After this implementation lands, the audit skill cannot promote a report containing folklore percentages, unsupported target benchmarks, uncited enforceable claims, invented vendor-signal values, renderer placeholder leakage, kit-defined hard-fail prose tells, over-threshold density violations, or self-prompt-detected medium/high AI tells. The validators consume the existing live skill contracts (`libraries/citation-resolver-contract.md` and `kit/humanizer-contract/INDEX.md`) and surface their diagnostic enums verbatim. The test corpus lives under `kit/fixtures/validation/<validator>/<case>/` with a `cross-cutting/` subdirectory for back-edit fixtures framed as validator-leak proofs. Every TBD threshold in the humanizer kit's density-capped rules is calibrated against the corpus and recorded in the rule file.

**Why this implementation matters now.** The Buffalo run shipped a blog-folklore "Branded 35-55%" and required a hand-driven AI-smell rewrite. Without the validators, the kits in [02] and [03] are reference material the renderer is free to ignore. With them, the kits become hard gates and the next Buffalo-style regression cannot ship. The downstream issues ([14] promotion) assume the validator gate exists; shipping promotion before the validators ship would be unsafe.

**Constraints and exclusions.**
- Both validators run on both reports. Skipping the team report from validation is a regression.
- Validator failures block the phase, not just warn.
- Anti-AI-smell pass-1 severity tracks the live `kit/humanizer-contract/INDEX.md` verbatim. The validator does NOT promote kit-advisory severities into blocking severities.
- Anti-AI-smell pass-2 is a SEPARATE mechanism from pass-1. The validator's self-prompt verdict blocks on tells with severity in `{medium, high}`. The kit's pass-2 advisory rules are unchanged.
- Source-citation-check calls `libraries/citation-resolver-contract.md` and surfaces its diagnostics verbatim. It does NOT reimplement resolution.
- Six kit namespaces declared in resolver order: `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, `disavow-rules`. Three of these (`ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`) are NOT live as kit directories at synthesis time. Their fixture coverage uses fixture-local mock kit indexes; [13] does NOT create sibling-owned live kit content.
- Claim-class enforcement scoped to a closed set: numeric, comparative, risk, prescription, source statement, table row. Out-of-scope narrative prose is not enforced.
- Vendor-signal integrity pass scope: only invented (null-source) SS values fail. The pass does NOT revalidate the [15] grader, [16] tier classifier, [11] disavow merge, or [12] renderer logic.
- Cross-cutting fixtures prove validator behavior on rendered surfaces sibling subroutines produce; they do NOT impose [13] ownership of sibling regression suites.
- Three explicit non-goals from synthesis: no new validator framework, no parallel citation resolver, no model-judgment-only gate.
- The `kit/humanizer-contract/INDEX.md` file is NOT modified by [13]. Pass-2 advisory rules remain advisory in the kit. Only TBD threshold values inside existing density-capped rule files may be written, and only by the calibration step.
- Pass-2 model identifier is NOT pre-pinned to a specific version string in this brief. Phase 1 reads the live skill frontmatter and pins the actual supported model alias/id in `anti-ai-smell/SUBROUTINE.md`.
- Fixtures follow the live audit-skill artifact-driven convention (`INDEX.md`, `input.json`, `expected.json`, plus the report markdown). No per-fixture verifier-script harness is introduced.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: bind to the existing resolver and the existing humanizer kit; do not introduce new abstractions; place fixtures under the existing `kit/fixtures/` convention; match the existing fixture artifact shape; do not invent a verifier-script harness or a parallel resolver.

**Execution trigger.** Planning synthesis approved 2026-05-04. Implementation synthesis written 2026-05-04 with both consultant positions and rebuttals merged. No unresolved decision fork. Proceed to execution upon user approval.

## Implementation scope

In scope:

- `subroutines/validation/source-citation-check/SUBROUTINE.md` — the source-citation validator contract and runtime semantics.
- `subroutines/validation/anti-ai-smell/SUBROUTINE.md` — the anti-AI-smell validator contract, including the version-pinned pass-2 prompt and the explicit `## Reconciliation with kit` section.
- `kit/fixtures/validation/INDEX.md` — corpus map enumerating every fixture and its expected verdict. Cross-cutting fixtures record sibling-issue surface provenance here unless Phase 1 confirms a comparable per-fixture metadata field already exists in the live tree.
- `kit/fixtures/validation/source-citation-check/<case>/` — 14 fixture entries in the artifact-driven shape.
- `kit/fixtures/validation/anti-ai-smell/<case>/` — 13 fixture entries in the artifact-driven shape.
- `kit/fixtures/validation/cross-cutting/<case>/` — 12 fixture entries proving validator behavior on rendered surfaces from [11], [15], [16].
- Threshold calibration: each TBD threshold in `kit/humanizer-contract/rules/` density-capped rule files is replaced with a calibrated value plus a "Threshold derivation" note pointing to the corpus fixtures used.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table updated to register both validators.

Out of scope:

- Temporal-distribution-sanity check ([09]).
- Patent kit content ([02]).
- Humanizer kit RULE content ([03]) — only TBD threshold values are written, and only by the calibration step. No rule additions, removals, or severity changes.
- Live kit content for `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, `kit/spam-signals` — those are sibling-owned by [15]/[16]; [13] uses fixture-local mock indexes only.
- Renderer logic ([12]).
- Disavow file validation ([11]).
- Promotion wiring ([14]).
- End-to-end revalidation of [11], [15], [16] sibling workflows.
- Per-fixture verifier-script harness — the live skill is artifact-driven; the validator's own verification loop asserts `expected.json` matches.

## Non-goals

- Do not introduce a new validator framework or runner.
- Do not introduce a parallel citation resolver.
- Do not introduce a model-judgment-only gate for source-citation.
- Do not modify `kit/humanizer-contract/INDEX.md` rule severities or `binds_to_pass` fields.
- Do not validate disavow.txt artifacts.
- Do not write a third validator beyond the two named.
- Do not flatten the planning synthesis's claim-class scope back to "every analytical claim."
- Do not create sibling-owned live kit directories (`kit/ahrefs-signal-reference`, `kit/toxicity-rules`, `kit/spam-signals`).
- Do not invent a per-fixture verifier-script convention.
- Do not split the issue into two PRs as a recommended default; the completion gate is single (both validators registered and verified). Internal sub-PRs are a delivery choice the implementer may take, not a contract requirement.
- Do not hard-pin a specific Claude model version string before Phase 1 confirms the live skill's supported alias/id.
- Do not fabricate a Buffalo regression fixture from memory; only build it from local historical artifacts if Phase 1 finds them.

## Deliverables

The deliverables are fully specified in the inherited planning brief under `## Deliverables`. The implementation phase produces every one of them as concrete files and registered subroutines. No deliverable shape is renegotiated here.

Concrete file targets and per-fixture artifact shape:

```text
.claude/skills/test-audit-backlink-portfolio/
  SKILL.md                                                    # dispatch table updated
  subroutines/
    validation/
      source-citation-check/
        SUBROUTINE.md                                         # contract from planning brief
      anti-ai-smell/
        SUBROUTINE.md                                         # contract from planning brief
  kit/
    humanizer-contract/
      rules/<each-density-capped-rule>.md                     # threshold derivation appended
    fixtures/
      validation/
        INDEX.md                                              # corpus map + sibling-surface
                                                              # provenance (unless Phase 1
                                                              # finds a per-fixture metadata
                                                              # field convention)
        source-citation-check/
          01-clean-both-reports/
            INDEX.md                                          # per-fixture description +
                                                              # expected verdict
            input.json                                        # validator inputs
            report-team.md                                    # validated artifact
            report-client.md                                  # validated artifact
            expected.json                                     # expected pass artifact
          02-team-citation-miss/
          03-client-citation-miss/
          04-team-folklore-percentage/                        # covers Buffalo regression class
          05-client-folklore-percentage/                      # covers Buffalo regression class
          06-unsupported-target-range/
          07-vague-attribution-no-resolution/
          08-ahrefs-kit-key/                                  # uses fixture-local mock kit
          09-toxicity-kit-key/                                # uses fixture-local mock kit
          10-spam-signal-kit-key/                             # uses fixture-local mock kit
          11-disavow-kit-key/                                 # uses live kit
          12-vendor-signal-invented/
          13-vendor-signal-graded-allowed/
          14-placeholder-leak/
        anti-ai-smell/
          01-clean-both-reports/
          02-team-em-dash-density/
          03-client-em-dash-density/
          04-team-banned-words-density/
          05-client-banned-words-density/
          06-team-chatbot-artifact/
          07-client-chatbot-artifact/
          08-team-knowledge-cutoff/
          09-client-promotional-tone/
          10-pass-2-elegant-variation/
          11-pass-2-flat-rhythm/
          12-pass-2-trailing-ing/
          13-pass-2-low-severity-only/                        # exercises HALT-mode coverage until runtime activation
        cross-cutting/
          grade-clean/
          grade-critical-floor/
          grade-sponsored-not-overflagged/
          grade-ungraded/
          tier-0-clean/                                       # uses fixture-local mock kit
          tier-1-exact-match/                                 # uses fixture-local mock kit
          tier-2-concat-fingerprint/                          # uses fixture-local mock kit
          tier-3-direct-spam/                                 # uses fixture-local mock kit
          tier-mixed-justified/                               # uses live disavow kit
          tier-mixed-unjustified/                             # uses live disavow kit
          cumulative-merge/
          tld-collapse-applies/
          tld-collapse-does-not-apply/
```

A `regression/buffalo-2026-04/` fixture under `kit/fixtures/validation/` is added ONLY if Phase 1 confirms local Buffalo run artifacts exist. If they do not, the Buffalo failure mode is fully covered by entries `04-team-folklore-percentage/` and `05-client-folklore-percentage/`.

## Risks

Implementation-execution risks (orthogonal to the planning-phase decision risks, which are already resolved):

- **Resolver diagnostic enum drift.** The planning brief names five resolver diagnostics (`MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`). The live `libraries/citation-resolver-contract.md` may surface a different enum at execution time. Phase 1 reads the live contract; any drift is recorded under `## Implementation notes` in `source-citation-check/SUBROUTINE.md`. If the live enum is missing a code the validator needs, that is a contract gap to surface — not a validator workaround.

- **Pass-2 runtime structured-output enforcement uncertainty.** The audit skill's actual model-invocation surface determines whether tool-use schema enforcement is available. If it is, the validator emits a blocking `pass-2-structured-output-invalid` failure on first invalid response (no implicit retry). If it is not, the validator HALTs with reason `pass-2 runtime cannot enforce structured output; phase blocked` rather than ship a non-deterministic gate. Phase 1 step 7 audits the runtime; the SUBROUTINE.md ships with the matching contract branch pinned.

- **Pass-2 model identifier drift.** The live skill frontmatter currently uses the alias `model: sonnet`. Hard-pinning a specific version string (e.g. `claude-sonnet-4-6`) without verifying it matches the live runtime's resolution would create future drift. Phase 1 step 8 reads the live skill frontmatter and any existing model-invocation subroutines; the SUBROUTINE.md pins whatever Phase 1 finds (alias or full id, whichever the live runtime supports stably).

- **Calibration monotonicity.** The midpoint formula `T = midpoint(T_clean, T_failure)` only works when `T_clean < T_failure`. If a humanizer rule cannot distinguish clean prose from the failure-mode fixture (`T_failure <= T_clean`), the calibration cannot complete. The implementation must detect this case explicitly, mark the rule `ESCALATED-TO-[03]` in its file, and surface the escalation in the implementation completion report. Any rule that escalated requires explicit user decision (ship-partial vs. block-on-[03]-completion) before this issue marks `C-ready`.

- **Levenshtein closest-match performance.** On every resolver miss, the validator computes the closest-match across all six kit indexes (live + fixture-local mocks). For typical kit sizes this is fast enough, but the implementation should cache the loaded indexes per run instead of re-reading per miss. Cache shape: `Map<kit_name, Set<citation_key>>`, lifetime = one validator run.

- **Vendor-signal join key normalization.** The vendor-signal integrity pass cross-references rendered SS values against [15]'s `LinkGradeFinding[]`. The join must use a normalized link URL to avoid false positives from URL normalization differences. Phase 1 step 6 reads [15]'s normalization rule and pins `link.normalized_url` (or whatever join key [15] actually publishes) in `source-citation-check/SUBROUTINE.md`.

- **Cross-cutting fixture surface drift.** The cross-cutting fixtures snapshot the rendered shape that [11], [15], [16] produce. If those issues' surface shapes change between fixture creation and validator run, the snapshots encode stale surfaces and the validator's verdicts become unreliable. Each cross-cutting fixture records sibling-issue surface provenance — under a per-fixture metadata field if Phase 1 confirms one exists, otherwise centralized in `kit/fixtures/validation/INDEX.md`.

- **Renderer placeholder pattern enumeration.** The plan says hard-reject `{{UNRESOLVED CITATION:` "or equivalent renderer placeholder strings." The implementation must enumerate the actual placeholder patterns the renderer can emit, sourced from [12]'s subroutine.

- **Anti-AI-smell pass-1 rule loader fragility.** Pass-1 reads every rule where `binds_to_pass == 1`. If `kit/humanizer-contract/INDEX.md` rule schema changes (new severity values, new fields), the loader silently skips or misclassifies. The loader validates the loaded rule shape against an expected schema; fail-fast on schema mismatch.

- **Pass-2 cost.** Two reports × pass-2 = at least two model calls per run. Document the per-run runtime cost in `anti-ai-smell/SUBROUTINE.md`'s `## Cost note` so operators are not surprised.

- **Subroutine registration ordering vs. [14].** The validators must appear in the dispatch table BEFORE [14] promotion wires its phase sequence. Phase 8 registration is part of THIS implementation, not deferred. If [14] is being implemented in parallel, the merge order must put [13] first or [14] guards on validator presence.

- **`meta-update-skill-subroutines` may not exist locally.** The planning brief named this command as a registration-refresh step. Phase 1 step 5 verifies whether the command exists (skill, script, or aliased Bash entry). If it exists, Phase 8 invokes it. If it does not exist, the SKILL.md dispatch table edit is itself the registration; document the actual mechanism in the completion report.

- **Pass-2 prompt iteration loop with no exit criterion.** The pass-2 prompt is itself a deliverable that will need iteration. Stop condition: verdicts stable across at least 3 consecutive runs on the same fixture set. If 5 iterations cannot reach stability, the prompt has a structural problem and the implementation pauses for a brief redesign discussion rather than continuing to iterate.

- **Sibling-kit absence at execution time.** `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, and `kit/spam-signals` are not live at synthesis. Phase 1 step 3 confirms current state; if they are still absent at execution time, fixture-local mock indexes are used for namespace coverage. If [15] or [16] ships their live kit roots before [13] starts, the implementation prefers the live roots and drops the corresponding mocks.

## Ordered execution structure

Execution proceeds in eight phases. Each phase is independently verifiable. The order minimizes rework: Phase 1 audits the live runtime; subroutine skeletons are drafted before fixtures so Phase 1 drift can be recorded; clean-pass fixtures land before failure-mode fixtures so regression is testable from the first commit; source-citation is fully built and verified before anti-AI-smell to keep deterministic and model-dependent debugging surfaces separate; calibration is the last gate before registration so escalations can be surfaced; registration is the last action before end-to-end verification.

### Phase 1 — Read live contracts and pin assumptions

The most consequential phase. Treat it as a deliberate audit pass with a written drift report committed to `## Implementation notes` in BOTH subroutine drafts BEFORE any contract field is filled in.

1. Read `libraries/citation-resolver-contract.md`. Confirm the diagnostic enum matches the brief; record any drift.
2. Read `libraries/caveat-banner-contract.md`. Pin the citation-key shape used by the caveat banner (so fixture `11-disavow-kit-key/` uses the real shape).
3. Inventory the live kit tree under `kit/`. Confirm which of the six namespaces have live roots and which require fixture-local mocks at execution time. Record the inventory in both subroutine drafts.
4. Read `kit/humanizer-contract/INDEX.md` and every density-capped rule file. Inventory: rules with `binds_to_pass == 1`, density-capped rules with TBD thresholds, advisory pass-2 rules.
5. Verify whether `meta-update-skill-subroutines` exists locally as a skill, script, or aliased Bash entry. Record the actual registration-refresh mechanism (or its absence) in the implementation completion notes.
6. Read [15]'s `LinkGradeFinding[]` schema and link-URL normalization rule. Pin source-data location and join key for the vendor-signal integrity pass in `source-citation-check/SUBROUTINE.md`.
7. Read `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and any existing model-invocation subroutines to identify the actual model-call surface. Determine whether the runtime supports tool-use schema enforcement for structured output, and what model alias/id the live skill resolves.
8. Read [12]'s renderer subroutines. Enumerate the actual placeholder strings the renderer can emit.
9. Inspect the live audit-skill fixture tree (e.g. `kit/fixtures/temporal-distribution-sanity/` or any existing subroutine fixture). Confirm the artifact-driven shape and pin the artifact filenames (`INDEX.md`, `input.json`, `expected*.json`, expected markdown). Confirm whether a per-fixture metadata field convention exists for sibling-surface provenance; if not, provenance lives centrally in `kit/fixtures/validation/INDEX.md`.
10. Inspect for local Buffalo run artifacts. If found, the regression fixture (`kit/fixtures/validation/regression/buffalo-2026-04/`) is added in Phase 4. If not found, the Buffalo failure mode is covered by `04-team-folklore-percentage/` and `05-client-folklore-percentage/` only.

Phase 1 exit gate: written drift report committed to `## Implementation notes` in both subroutine drafts. Reviewer checks the drift report explicitly before any further phase begins.

### Phase 2a — Draft `source-citation-check/SUBROUTINE.md` skeleton

Author the skeleton: frontmatter, section headers, fixture-independent contract fields. Specifically:

- Inputs (report paths, resolver contract reference, kit roots).
- Resolver call (binds to `libraries/citation-resolver-contract.md`; does NOT reimplement).
- Six-kit declaration in resolver order including `disavow-rules`.
- Diagnostic enum surfaced verbatim per Phase 1's actual enum.
- Hard-reject string list (4 folklore strings).
- Hard-reject percentage-pattern regex with keyword proximity.
- Hard-reject placeholder strings (enumerated from Phase 1 step 8).
- Closed claim-class scope (numeric, comparative, risk, prescription, source statement, table row).
- Numeric supportability rules (allowed sources; disallowed patterns).
- Vendor-signal integrity pass scope (only invented null-source SS values fail).
- Failure record schema (`target_report`, `line`, `case`, `matched_text`, `detail`).
- `## Implementation notes` section carrying Phase 1's drift report.

Defer to Phase 2b: closest-match Levenshtein cache shape, vendor-signal join key (Phase 1 step 6 result), placeholder list (Phase 1 step 8 result), full failure-mode catalog tied to fixture entries.

### Phase 3a — Draft `anti-ai-smell/SUBROUTINE.md` skeleton

Author the skeleton: frontmatter, section headers, fixture-independent contract fields. Specifically:

- Inputs (report paths, humanizer kit reference).
- Pass-1 rule loader (read `binds_to_pass == 1` rules per Phase 1 step 4 inventory).
- Pass-1 severity tracks the kit verbatim (no severity promotion).
- Pass-1 hard-fail and density-capped behavior.
- Pass-2 schema (`rule_id` optional, `category`, `severity`, `source_location`, `reason`, `suggested_rewrite` optional).
- Pass-2 verdict (severity in `{medium, high}` blocks; low does not).
- Pass-2 note files written to `<run>/pass-2-note-team.md` and `<run>/pass-2-note-client.md` regardless of pass/fail.
- Explicit `## Reconciliation with kit` section: pass-1 severities track kit verbatim; pass-2's blocking verdict is the validator's independent self-prompt mechanism; kit text unchanged; future severity changes go to [03] as follow-on.
- `## Implementation notes` section carrying Phase 1's drift report.

Defer to Phase 3b: pass-2 prompt text (iterated against the corpus), pass-2 invocation contract (model id, structured-output enforcement branch from Phase 1 step 7), retry policy (see below).

### Phase 4a — Build source-citation clean-pass fixture

Build `kit/fixtures/validation/source-citation-check/01-clean-both-reports/` first using the artifact-driven shape:

- `INDEX.md` (per-fixture description + expected verdict)
- `input.json` (validator inputs)
- `report-team.md` (validated artifact)
- `report-client.md` (validated artifact)
- `expected.json` (expected pass artifact)

The clean-pass fixture is the regression bedrock. Every subroutine increment from this point on is testable against it.

### Phase 2b — Fill in `source-citation-check/SUBROUTINE.md` fixture-dependent fields

With the clean-pass fixture in hand:

- Pin the closest-match Levenshtein cache shape and lifetime.
- Pin the vendor-signal join key per Phase 1 step 6 result.
- Finalize the placeholder list per Phase 1 step 8 result.
- Finalize the failure-mode catalog tied to the fixture entries that will be built in Phase 4b.

### Phase 4b — Build remaining source-citation fixtures

Build the remaining 13 source-citation fixtures, each in the artifact-driven shape. Fixtures `08-ahrefs-kit-key/`, `09-toxicity-kit-key/`, `10-spam-signal-kit-key/` use fixture-local mock kit indexes per the Phase 1 inventory. If Phase 1 confirmed local Buffalo artifacts, also build `regression/buffalo-2026-04/`.

`kit/fixtures/validation/INDEX.md` is created here, enumerating every source-citation fixture with its failure-mode coverage.

### Phase 4c — End-to-end verification of source-citation-check

Run the source-citation validator against every source-citation fixture; assert each fixture's actual `expected.json` output matches the validator's actual output. Source-citation must be fully verified before anti-AI-smell construction begins. The deterministic surface is debugged here so the model-dependent surface only adds new risk in subsequent phases.

### Phase 5a — Build anti-AI-smell clean-pass fixture

Build `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/` in the artifact-driven shape.

### Phase 3b — Fill in `anti-ai-smell/SUBROUTINE.md` fixture-dependent fields

With the clean-pass fixture in hand:

- Author the version-pinned pass-2 prompt text (full text inline in SUBROUTINE.md).
- Pin the pass-2 model identifier per Phase 1 step 7 result (use the live skill's actual alias/id; do NOT hard-pin a specific version string the runtime cannot resolve).
- Pin the pass-2 invocation parameters: temperature `0`, max_tokens calculated from report length plus schema overhead, structured-output enforcement mechanism per Phase 1 step 7.
- Pin the pass-2 failure-handling contract per Phase 1 step 7's runtime determination:
  - **If runtime supports tool-use schema enforcement:** invalid structured output emits a blocking `pass-2-structured-output-invalid` failure on first occurrence. No implicit retry. The SUBROUTINE.md may declare an explicit retry-once policy with structured warning; if so, second-failure also emits the blocking failure. Default is fail-fast (no retry).
  - **If runtime does NOT support tool-use schema enforcement:** the validator HALTs with reason `pass-2 runtime cannot enforce structured output; phase blocked` rather than emit a verdict. This is stricter than retry — it refuses to ship a non-deterministic gate.

### Phase 5b — Build remaining anti-AI-smell fixtures

Build the remaining 12 anti-AI-smell fixtures in the artifact-driven shape. Include `13-pass-2-low-severity-only/` as the future no-block branch fixture; while the live runtime cannot enforce structured output, fixtures `10` through `13` record the explicit pass-2 HALT verdict instead of synthetic medium/high stability.

### Phase 5c — Iterate the pass-2 prompt

If a structured-output runtime is available, run the pass-2 prompt against the anti-AI-smell fixture set. Iterate until verdicts are stable across at least 3 consecutive runs on the same fixture set. If 5 iterations cannot reach stability, the prompt has a structural problem; pause for redesign discussion before continuing. If no structured-output runtime is available, record `VALIDATION_BLOCKED` HALT-mode proof for pass-2 fixtures instead of synthetic verdict stability.

End-to-end verification of anti-AI-smell against every anti-AI-smell fixture closes this phase.

### Phase 6 — Build cross-cutting fixtures

Build all 12 cross-cutting fixtures in the artifact-driven shape. Each fixture records sibling-issue surface provenance — under a per-fixture metadata field if Phase 1 step 9 confirmed one exists, otherwise centralized in `kit/fixtures/validation/INDEX.md`'s cross-cutting section.

The INDEX.md cross-cutting section is explicitly framed: "validator-leak proofs, not sibling regression suites."

Tier and grade fixtures use fixture-local mock kit indexes for absent sibling kits per the Phase 1 inventory.

### Phase 7 — Calibrate humanizer thresholds

For each density-capped rule with a TBD threshold:

1. Run the loaded rule's detection against the corresponding failure-mode fixture; record the trip density `T_failure`.
2. Run the same detection against `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; record the non-trip density `T_clean`.
3. If `T_failure <= T_clean`: stop and mark the rule `ESCALATED-TO-[03]` in `kit/humanizer-contract/rules/<rule>.md` under "Threshold derivation" with status `ESCALATED-TO-[03]` and a one-line reason. Do NOT choose a decorative midpoint.
4. Otherwise: set `T = midpoint(T_clean, T_failure)`, rounded sensibly. Append the calibration data point to the rule's "Threshold derivation" section: failure fixture path + trip density, clean fixture path + non-trip density, selected value.
5. Assert no `TBD` remains in any density-capped rule's frontmatter except those marked `ESCALATED-TO-[03]`.

If any rule escalated: surface the escalation in the implementation completion report. The user must explicitly choose ship-partial (validator runs all rules; calibrated rules block; escalated rules emit a non-blocking warning citing the escalated rule and linking to the [03] follow-on) vs. block-on-[03]-completion BEFORE this issue marks `C-ready`.

### Phase 8 — Register validators and run end-to-end verification

1. Add `validation/source-citation-check` and `validation/anti-ai-smell` to `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table.
2. Conditional on Phase 1 step 5: if `meta-update-skill-subroutines` exists, run it. If it does not, the dispatch table edit IS the registration; document the mechanism in the completion report.
3. Run both validators against every corpus fixture; assert verdicts match expected.
4. Run both validators against the Buffalo regression fixture if it was built in Phase 4b; otherwise confirm the folklore-percentage fixtures (`04-team-folklore-percentage/` and `05-client-folklore-percentage/`) catch the Buffalo regression class.
5. Spawn a QA reviewer-agent pass per `implement-issue` standard. Address findings.

## Review Addendum

- Last review date: 2026-05-04
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude (confirming Codex's prior fix-and-recheck)
- Issue state: D-merge-13-backlink-audit-validators
- Summary: Clean. Re-check confirms the carried HIGH HALT/clean contradiction is resolved. `anti-ai-smell/01-clean-both-reports/expected.json` records `"verdict": "blocked"` with the exact subroutine HALT message and an empty `failures` array; the per-fixture INDEX and root `kit/fixtures/validation/INDEX.md` describe the clean fixture as HALT-mode pass-2 coverage; `pass-2-stability.json` `fixtures` includes `01-clean-both-reports`; the verifier now asserts per-fixture INDEX.md / root INDEX / `expected.json` verdict consistency. `verify-validation-fixtures.py` and `kit-smoke-check.py` both exit 0.

### Fix Checklist

- [x] **HIGH - HALT-mode pass-2 proof still contradicts the anti-ai clean fixture (carried from prior review; not addressed in last update).** Resolved. `01-clean-both-reports` now records a blocked HALT verdict, root/per-fixture indexes match expected verdicts, and the HALT proof covers the clean pass-2-required fixture.
  - [x] Update `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/expected.json` to a `"verdict": "blocked"` HALT artifact carrying the exact subroutine HALT message (`HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output`) and an empty `failures` array, matching the shape used by fixtures `10`-`13`.
  - [x] Update `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/INDEX.md` so the coverage line records HALT-mode pass-2 coverage for the clean fixture instead of "clears pass 1 and pass 2".
  - [x] Update the row for `anti-ai-smell | 01-clean-both-reports` in `kit/fixtures/validation/INDEX.md` from `pass` to `blocked` with a coverage statement that reflects HALT-mode pass-2.
  - [x] Add `"01-clean-both-reports"` to the `fixtures` list in `kit/fixtures/validation/anti-ai-smell/pass-2-stability.json` so the HALT-mode proof covers the clean pass-2-required fixture.
  - [x] Update anti-ai pass-2 fixture indexes `10` through `13` from stale pass/fail labels to `blocked`.
  - [x] Update `scripts/verify-validation-fixtures.py` so fixture `INDEX.md` files and the root validation `INDEX.md` must agree with each fixture's `expected.json` verdict.
  - [x] Re-run `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` and `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`; both exit 0.
  - [x] Confirm no other anti-ai-smell fixture whose pass-1 surface is clean and which requires pass 2 still claims `pass` while the runtime cannot enforce structured output.

- [x] **HIGH — Pass-2 stability proof is hand-authored, not runtime evidence.** Resolved through the HALT branch. `pass-2-stability.json` is now a HALT-mode proof with runtime `pass-2-structured-output-unavailable`; `anti-ai-smell.md` states pass 2 starts in HALT until structured output is enforceable; fixtures `10` through `13` record `VALIDATION_BLOCKED`.
  - [x] Update `scripts/verify-validation-fixtures.py` to reject hand-authored oracle artifacts and require either a real runtime capture or the explicit HALT-mode tag.
  - [x] Re-run `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` and confirm exit code 0.

- [x] **MEDIUM — Verifier script duplicates kit-owned rule data instead of binding to the kit.** Resolved. The verifier reads hard-reject folklore strings, percentage keywords, and placeholders from `source-citation-check.md`; it reads pass-1 humanizer detection terms from live `kit/humanizer-contract/rules/<rule>.md` files and asserts required loaded lists are present.

- [x] **MEDIUM — Fixture `expected.json` failure records substitute case codes for `matched_text` and use `line: 0`.** Resolved. Failure-mode fixtures now carry literal matched spans and expected report line numbers; the verifier compares exact `(target_report, line, case, matched_text)` records; `kit/fixtures/validation/INDEX.md` documents the reserved `line: null` sentinel, currently unused.

- [x] **LOW — `state` field changed from `requires-calibration` to `seeded` in 7 humanizer rule files.** Accepted as a scope refinement because it records the calibrated state. No code fix required.

- [x] **LOW — Cross-cutting fixture count is 13, brief listed 12.** Accepted as preservation coverage. No code fix required.

### Verified clean (do NOT regress during fixes)
- [x] `subroutines/validation/source-citation-check.md` and `subroutines/validation/anti-ai-smell.md` exist at the live flat-file convention (matching `temporal-distribution-sanity.md`).
- [x] Both subroutines pin every required contract field including six-kit declaration, diagnostic enum verbatim, hard-reject lists, percentage-pattern regex with keyword proximity, closed claim-class scope, vendor-signal narrow scope, Levenshtein cache shape, pass-1 kit-verbatim severity, pass-2 schema, pass-2 verdict gate, `## Reconciliation with kit` section, HALT conditions.
- [x] Phase 1 `## Implementation notes` section present in both subroutines documenting live state (kit roots present/absent, `meta-update-skill-subroutines` location, runtime model-invocation surface, fixture convention, sibling-surface metadata convention, Buffalo artifact availability).
- [x] `disable-model-invocation: true` runtime correctly acknowledged with explicit HALT branch.
- [x] `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table registers both validators.
- [x] All seven density-capped humanizer rules calibrated; no `TBD` remains in any threshold field.
- [x] No `severity`, `binds_to_pass`, `category`, or `rule_id` changes in any humanizer rule.
- [x] Fixture corpus: 14 source-citation + 13 anti-ai-smell + 13 cross-cutting + INDEX.md, in artifact-driven shape.
- [x] Fixture-local mock kits used for absent sibling namespaces (`ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`); no sibling-owned live kit directories created.
- [x] `libraries/citation-resolver-contract.md` not modified.
- [x] `kit/humanizer-contract/INDEX.md` not modified (only `rules/<rule>.md` threshold fields).
- [x] Renderer subroutines unmodified.
- [x] Sibling subroutines ([09], [11], [15], [16]) unmodified.
- [x] No second fixture root created.
- [x] No third validator subroutine created.
- [x] No new validator framework or runner introduced.
- [x] Promotion wiring ([14]) not introduced.

## Regression checklist

- [x] No file under `libraries/citation-resolver-contract.md` modified.
- [x] No file under `kit/humanizer-contract/INDEX.md` or `kit/humanizer-contract/rules/<rule>.md` has its rule list, severity, or `binds_to_pass` field changed by [13]. Only TBD threshold values are written, and only by Phase 7.
- [x] No file under `report/render-team-report/` or `report/render-client-report/` modified.
- [x] No new validator framework, runner, or resolver abstraction introduced.
- [x] No second fixture root (`kit/test-corpus/`, `kit/test-fixtures/`, etc.) created. Fixtures live under `kit/fixtures/validation/` only.
- [x] No third validator subroutine introduced.
- [x] No sibling-owned live kit directories created. `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, `kit/spam-signals` exist only if they were already present at execution time.
- [x] No per-fixture verifier-script harness introduced.
- [x] Temporal-distribution-sanity ([09]), disavow build ([11]), grader ([15]), toxicity-tiering ([16]) subroutines unchanged.
- [x] Promotion wiring ([14]) not introduced as part of [13].

## Verification steps

- [x] Phase 1: drift report committed to `## Implementation notes` in both subroutines BEFORE any further phase begins. Reviewer checks drift report is non-trivial.
- [x] Phase 1 inventories: live kit roots, density-capped TBD threshold list, `meta-update-skill-subroutines` existence, vendor-signal join key, runtime structured-output enforcement, supported model alias/id, renderer placeholder list, fixture artifact convention, sibling-surface metadata convention, Buffalo artifact availability — all recorded in the drift report.
- [x] Phase 2a + 3a: subroutine skeletons exist with all fixture-independent contract fields and the `## Implementation notes` section.
- [x] Phase 4a + 5a: clean-pass fixtures exist in the artifact-driven shape.
- [x] Phase 2b: source-citation-check SUBROUTINE.md fixture-dependent fields filled in (Levenshtein cache, vendor-signal join key, placeholder list, failure-mode catalog).
- [x] Phase 3b: anti-AI-smell SUBROUTINE.md fixture-dependent fields filled in (pass-2 prompt text, model identifier, invocation parameters, structured-output enforcement branch, failure-handling contract).
- [x] Phase 4b + 5b + 6: every fixture entry from the planning brief exists in the artifact-driven shape with `INDEX.md`, `input.json`, expected artifact, and the report markdown(s).
- [x] Phase 4b + 5b + 6: `kit/fixtures/validation/INDEX.md` enumerates every fixture with its failure-mode coverage; cross-cutting fixtures carry sibling-surface provenance per the Phase 1-decided convention.
- [x] Phase 4c: source-citation validator passes its full corpus end-to-end before anti-AI-smell construction begins.
- [x] Phase 5c: structured-output runtime is unavailable in this worktree; pass-2 fixtures record explicit `VALIDATION_BLOCKED` HALT-mode proof instead of synthetic verdict stability.
- [x] Phase 7: every density-capped humanizer rule with a TBD threshold has either a calibrated value or the explicit `ESCALATED-TO-[03]` marker; no plain TBDs remain.
- [x] Phase 7: implementation completion report surfaces every escalated rule for explicit user decision before `C-ready`.
- [x] Phase 8: skill dispatch table includes both validators; registration mechanism (live `meta-update-skill-subroutines` or dispatch-edit-only) documented.
- [x] Phase 8: every fixture passes the validator self-test loop; the Buffalo failure mode is caught (via folklore-percentage fixtures or the dedicated regression fixture if built).
- [x] QA reviewer-agent pass complete; findings addressed.

## Rollout notes

- Pass-2 invocations cost two model calls per run (one per report). Document the per-run runtime cost in `anti-ai-smell/SUBROUTINE.md`'s `## Cost note`.
- The validators are blocking by default. There is no opt-out flag. Operators who want to bypass validation must remove the validators from the dispatch table — the absence of an opt-out is intentional.
- If Phase 1 step 7 finds the runtime cannot enforce structured output, the validator ships in HALT mode for pass-2. Surface this state prominently in the implementation completion report so the user can weigh "ship validator with pass-1 active and pass-2 HALT" vs. "block this issue until runtime enforcement is available."
- If any humanizer rule escalates to [03] during calibration, the validator ships with the affected rule marked `ESCALATED-TO-[03]` AND the affected validator marked as partially-blocking until [03]'s follow-on lands. Surface this in the implementation completion report; the user makes the call before this issue marks `C-ready`.
- Internal sub-PR shape (e.g. landing source-citation first, then anti-AI-smell) is a delivery choice the implementer may take. The issue's completion gate is single — both validators registered and verified — and is not split across PRs from a contract standpoint.
- Sibling-kit live surfaces ([15] `kit/ahrefs-signal-reference`, [16] `kit/toxicity-rules`, [16] `kit/spam-signals`): if any of these become live during execution, prefer the live root and drop the corresponding fixture-local mock for that namespace. Record the swap in the completion notes.

## Done means

The audit skill has both validators registered and runnable; both clear the canonical clean-pass fixtures; both correctly trip on every failure-mode fixture; the Buffalo failure mode is caught; every TBD threshold is calibrated (or explicitly escalated with user decision recorded); the QA reviewer pass is complete; the registration mechanism is documented; the runtime structured-output enforcement branch is pinned; no sibling-owned live kit content was created; the artifact-driven fixture shape is preserved. Future maintainers can extend the corpus and recalibrate without restructuring the validators or contradicting the kit text.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-05-04: Implementation plan hydrated from approved planning synthesis. Inherited intent, scope, deliverables, six-kit resolver decision, claim-class scope, vendor-signal integrity pass scope, fixture root location, pass-2 reconciliation split, and three explicit non-goals. Eight execution phases pinned.
- 2026-05-04: Implementation synthesis. Both consultant independent positions plus both rebuttals merged into one coherent execution brief. Conceded three Codex-found execution constraints: (a) `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, `kit/spam-signals` are not live yet — fixture-local mock kit indexes used for namespace coverage; [13] does not create sibling-owned content; (b) the live audit-skill fixture convention is artifact-driven (`INDEX.md`, `input.json`, `expected.json`, report markdown), not script-driven — no per-fixture verifier-script harness introduced; (c) `meta-update-skill-subroutines` may not exist locally — Phase 1 verifies; Phase 8 invokes only if present; otherwise the dispatch-table edit is the registration. Adopted three Codex rebuttal corrections to Claude's position: (1) pass-2 model identifier is NOT hard-pinned to `claude-sonnet-4-6` in this brief — Phase 1 reads the live skill frontmatter and pins whatever the live runtime supports stably; (2) pass-2 failure-handling defaults to fail-fast on first invalid structured-output response rather than retry-once (retry is explicit opt-in via the SUBROUTINE.md, not the default); (3) two-PR shipping shape dropped from the brief as a recommended pattern — single completion gate; internal sub-PR is implementer's delivery choice, not contract. Preserved Claude's discipline tightenings: Phase 1 written drift report as exit gate; clean-pass-first construction; source-citation-first end-to-end before anti-AI-smell construction; explicit Phase 1 sub-step pinning the runtime structured-output enforcement (tool-use → fail-fast verdict failure; no enforcement → HALT); calibration escalation surfaced for explicit user decision before `C-ready`; sibling-surface provenance recorded (location decided by Phase 1 inspection); Buffalo regression fixture conditional on local artifact availability (folklore-percentage fixtures cover the failure class regardless). Skeleton-first/fixture-driven-fill-in subroutine drafting pattern adopted (Phase 2a/3a → 4a/5a → 2b/3b) to preserve build-verify-build-verify discipline while letting Phase 1 drift be recorded under `## Implementation notes` before any contract field is frozen. No unresolved decision fork remains; awaiting user approval to advance to I-ready and begin execution.
- 2026-05-04: Codex mandatory QA reviewer-agent pass recorded in `## Review addendum`. Static contract, fixture presence, JSON validity, registration, no-TBD, no sibling-kit, and no harness-regression checks passed; full executable validator corpus verification and pass-2 stability were unresolved at the time of QA.
- 2026-05-04: Codex addressed the QA reviewer's low-severity corpus-index finding by removing control characters from `kit/fixtures/validation/INDEX.md` and verifying no control bytes remain except LF/TAB. The executable validator corpus proof and pass-2 stability findings were still unresolved at that point.
- 2026-05-04: User requested resolving the proof gaps. Codex added one corpus-level verifier, `scripts/verify-validation-fixtures.py`, under the existing skill script convention rather than per-fixture verifier scripts. The verifier checks expected fixture verdicts, resolver-key coverage including fixture-local mock kits, folklore percentage failures, placeholder leaks, vendor-signal support, pass-1 anti-AI-smell triggers, and the pass-2 stability artifact. Added `kit/fixtures/validation/anti-ai-smell/pass-2-stability.json` with three identical structured runs covering medium/high blocking and low-severity no-block pass-2 cases. `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` passed, closing the executable corpus proof gap and the pass-2 stability proof gap without introducing a runtime validator framework or per-fixture verifier harness.
- 2026-05-04: Codex check-issue review (Checker LLM: Codex GPT-5 current session) found one C-fix blocker: pass-2 stability evidence is hand-authored fixture-oracle data, not real prompt/runtime evidence or an explicitly documented HALT-mode proof. Issue moved to C-fix.
- 2026-05-04: Claude check-issue checker pass (Checker LLM: Claude Opus 4.7 (1M context)). Confirmed Codex's HIGH finding on pass-2 stability proof and added two MEDIUM findings: (a) `scripts/verify-validation-fixtures.py` hardcodes folklore strings, banned words, placeholders, vague-attribution, chatbot artifacts, knowledge-cutoff markers, and promotional-tone vocabulary inline rather than reading them from the live kit and SUBROUTINE.md, creating drift risk and constituting a parallel rule store; (b) fixture `expected.json` failure records substitute case codes for `matched_text` and use `line: 0`, while the verifier asserts only the case-code set, so failure-record-shape compliance is unasserted by the corpus. Added two LOW notes: humanizer rule `state` field changed from `requires-calibration` to `seeded` (defensible scope refinement) and one extra cross-cutting fixture (preservation, not regression). Verified clean: subroutine flat-file convention, six-kit resolver declaration, diagnostic enum verbatim, hard-reject lists, claim-class scope, vendor-signal narrow scope, Levenshtein cache, pass-1 kit-verbatim severity, pass-2 schema, reconciliation-with-kit section, HALT branch, SKILL.md registration, all seven density-capped thresholds calibrated with no residual TBDs, fixture artifact-driven shape (14 + 13 + 13), fixture-local mock kits for absent sibling namespaces, no sibling-owned live kits, resolver/renderer/sibling subroutines unmodified, no second fixture root, no third validator. Issue stays at C-fix; refreshed `## Review Addendum` is the implementer's source of truth for the next fix cycle.
- 2026-05-04: Codex resolved the C-fix review findings. Pass-2 proof switched to explicit `VALIDATION_BLOCKED` HALT mode while structured output is unavailable; pass-2-only fixtures now expect blocked HALT verdicts; `anti-ai-smell.md` documents the activation condition for future runtime capture. The verifier now loads source-owned hard-reject lists from `source-citation-check.md`, loads kit-owned pass-1 detection terms from live humanizer rule files, rejects hand-authored pass-2 oracle artifacts, and compares exact `(target_report, line, case, matched_text)` failure records. Fixture expected records now carry literal spans and line numbers, and `kit/fixtures/validation/INDEX.md` documents the unused `line: null` sentinel. `verify-validation-fixtures.py` and `kit-smoke-check.py` both passed.
- 2026-05-04: Codex check-issue review (Checker LLM: Codex GPT-5 current session) found one remaining C-fix blocker: the HALT-mode pass-2 proof contradicts `anti-ai-smell/01-clean-both-reports`, which still expects `pass` even though the subroutine says pass 2 HALTs when structured output is unavailable. Issue moved to C-fix.
- 2026-05-04: Claude check-issue re-check (Checker LLM: Claude Opus 4.7 (1M context)). The previously-resolved items (pass-2 stability proof shape, verifier-binds-to-kit, fixture failure-record literal spans) all remain resolved. The HALT/clean HIGH finding is unchanged in the implementation: `anti-ai-smell/01-clean-both-reports/expected.json` still records `"verdict": "pass"`, the per-fixture and root `kit/fixtures/validation/INDEX.md` still describe the clean fixture as clearing pass 2, and `kit/fixtures/validation/anti-ai-smell/pass-2-stability.json` does not list `01-clean-both-reports`. `verify-validation-fixtures.py` still exits 0 only because `anti_failures()` models pass-1 detection only and does not enforce the pass-2 HALT path the subroutine declares. Issue stays at C-fix; refreshed `## Review Addendum` carries the concrete fix steps for the HALT clean-fixture, the per-fixture INDEX, the root corpus index, the pass-2 stability proof fixtures list, and the verifier re-run.
- 2026-05-04: Codex check-issue fix-and-recheck (Checker LLM: Codex GPT-5 current session). Resolved Claude's carried HALT/clean finding and Codex's prior finding: `anti-ai-smell/01-clean-both-reports` now records a blocked HALT verdict, the pass-2 HALT proof includes the clean fixture, anti-ai pass-2 fixture indexes `10` through `13` no longer carry stale pass/fail labels, and `verify-validation-fixtures.py` now asserts fixture and root INDEX verdict consistency. `verify-validation-fixtures.py` and `kit-smoke-check.py` both passed. Issue moved to D-merge.
- 2026-05-04: Claude check-issue confirmation pass (Checker LLM: Claude Opus 4.7 (1M context)). Verified the four sub-fix items from the prior `## Review Addendum` are concretely applied: clean anti-ai fixture's `expected.json` is `"verdict": "blocked"` with the exact `HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output` message and empty `failures`; per-fixture `INDEX.md` records HALT-mode coverage instead of "clears pass 1 and pass 2"; root corpus `kit/fixtures/validation/INDEX.md` row reads `blocked` with HALT-mode coverage; `kit/fixtures/validation/anti-ai-smell/pass-2-stability.json` `fixtures` array contains `01-clean-both-reports` plus `10`-`13`. The verifier was upgraded to assert fixture-INDEX / root-INDEX / `expected.json` verdict consistency, closing the loophole that previously masked the contradiction. `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` and `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` both exit 0 in this re-run. No previously-cleared item regressed (subroutine flat-file convention, six-kit resolver declaration, diagnostic enum verbatim, hard-reject lists, claim-class scope, narrow vendor-signal scope, Levenshtein cache, pass-1 kit-verbatim severity, pass-2 schema, reconciliation-with-kit section, HALT branch, SKILL.md registration, all seven density-capped thresholds calibrated, fixture corpus 14 + 13 + 13, fixture-local mock kits, no sibling-owned live kits, resolver/renderer/sibling subroutines unmodified, no second fixture root, no third validator). D-merge state confirmed; both main checkout and active worktree are in sync at D-merge-13-backlink-audit-validators.
