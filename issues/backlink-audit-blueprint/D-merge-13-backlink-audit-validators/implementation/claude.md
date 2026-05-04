# Position

The implementation brief is sound. The eight-phase ordering is right, the inherited intent is faithful, and the resolved planning forks (six-kit resolver, named diagnostics, claim-class scope, fixture root, pass-2 reconciliation) are all carried into execution without drift. My independent position layers four judgment calls on top of the brief — none of them re-open a planning fork; all of them tighten how execution should actually happen.

I take five positions:

1. **Phase 1 is the most consequential phase, and the brief understates it.** "Read live contracts and pin assumptions" sounds like a routine pre-flight. It is not. The planning brief was written against the live skill state as of synthesis, but `libraries/citation-resolver-contract.md`, `kit/humanizer-contract/INDEX.md`, and the renderer's placeholder strings can drift between synthesis and implementation. If the diagnostic enum has changed, the renderer placeholder list has grown, or `binds_to_pass` has been replaced by another field, every downstream phase silently bakes the drift in. Phase 1 should not be five fast reads; it should be a deliberate audit pass with a written drift report committed to `## Implementation notes` in both subroutines BEFORE any contract is authored.

2. **Pass-2 is the implementation's only non-deterministic surface, and it needs three pinned details the brief leaves loose: the model identifier, the structured-output enforcement mechanism, and the retry behavior on schema-invalid responses.** The brief says "low temperature, structured output enforced." That is a posture, not a contract. My recommended pin: model `claude-sonnet-4-6`, structured output via tool use (most reliable enforcement; rejects non-conforming responses at the API boundary), temperature `0`, max_tokens sized to the report length plus schema overhead, and retry-once-on-parse-failure with the same input. If the second attempt also fails to parse, treat it as a pass-2 verdict failure (the model couldn't produce a structured tells list, which is itself a non-determinism signal). Without pinning all three, two operators running the same fixture will get different verdicts, and the corpus's "expected verdict" assertions become flaky.

3. **Build source-citation-check first, end-to-end, before starting anti-AI-smell.** The brief lists subroutines in alphabetical-ish order (Phase 2 source-citation, Phase 3 anti-AI-smell, then fixtures together in Phase 4-5). I would tighten that to: Phase 2 source-citation SUBROUTINE → Phase 4 source-citation fixtures → end-to-end verification of source-citation against its corpus → THEN Phase 3 anti-AI-smell SUBROUTINE → Phase 5 anti-AI-smell fixtures → end-to-end verification. Source-citation is fully deterministic (no model invocations). Getting the resolver consumption pattern, the diagnostic surfacing, the closest-match Levenshtein, and the failure record schema right BEFORE adding the model dependency means anti-AI-smell only adds new risk surfaces, never re-debuts old ones. The brief's interleaved ordering would mix two debugging surfaces if either subroutine has problems.

4. **Build the clean-pass fixture before any failure-mode fixture.** The brief lists it as `01-clean-both-reports/` in both validator corpora — first by name. But the implementation order matters more than the file numbering. The clean-pass fixture is the regression bedrock: every subroutine increment should be testable against it from the first commit onward. Without it, you cannot prove a subroutine doesn't generate false positives until the entire failure-mode corpus is built. Put differently: the failure fixtures prove the validator catches failures; the clean fixture proves the validator doesn't catch non-failures. You need the second proof to ship anything.

5. **Calibration (Phase 7) is the highest-risk verification step, and the brief's escalation path is correct but understated.** If any humanizer rule cannot be calibrated (`T_failure <= T_clean`), the implementation cannot ship that rule's gate. The brief says escalate to [03] and record `ESCALATED-TO-[03]` in the rule file. My addition: if any rule escalates, the affected validator is partially-blocking, and the implementation completion report MUST surface a user decision — ship-partial vs. block-this-issue-on-[03]-completion. Do not let the implementation conclude "done" with an `ESCALATED-TO-[03]` footnote tucked into a rule file. The user needs to make the call before this issue marks `C-ready`.

The trap on this implementation is treating the planning synthesis as a copy-paste source. The synthesis decided WHAT the validators do; the implementation decides HOW the runtime actually behaves under load, drift, model non-determinism, and partial-calibration failure. Those are different documents. The independent position above is what I would push the implementer to think about that the brief does not yet say loudly enough.

# Recommended Direction

**Construction order (modifies the brief's Phase 4-6 interleaving):**

```text
Phase 1   Read live contracts; commit drift report to both SUBROUTINE.md drafts.
Phase 4a  Build source-citation clean-pass fixture (01-clean-both-reports/).
Phase 2   Author source-citation-check/SUBROUTINE.md.
Phase 4b  Build remaining 13 source-citation fixtures.
Phase 4c  End-to-end verification: run source-citation against its full corpus;
          all expected verdicts match.
Phase 5a  Build anti-AI-smell clean-pass fixture (01-clean-both-reports/).
Phase 3   Author anti-AI-smell/SUBROUTINE.md with pass-2 pins (model, schema
          enforcement mechanism, retry behavior).
Phase 5b  Build remaining 12 anti-AI-smell fixtures, INCLUDING 13-pass-2-low-
          severity-only/ (the only test of the no-block branch).
Phase 5c  Iterate the pass-2 prompt against the corpus until verdicts are
          stable across at least 3 consecutive runs on the same fixture set.
Phase 6   Build cross-cutting fixtures with sibling-surface version pins.
Phase 7   Calibrate humanizer thresholds; surface any T_failure<=T_clean
          rule for user decision before continuing.
Phase 8   Register validators; run full corpus; QA reviewer pass.
```

**Pass-2 invocation contract (pin in `anti-ai-smell/SUBROUTINE.md`):**

```yaml
model: claude-sonnet-4-6
temperature: 0
max_tokens: <calculated from report length plus 2KB schema overhead>
structured_output: tool_use
  tool_name: report_pass_2_tells
  tool_schema:
    type: object
    properties:
      tells:
        type: array
        items:
          type: object
          properties:
            rule_id: {type: ["string", "null"]}
            category: {type: string}
            severity: {type: string, enum: [low, medium, high]}
            source_location: {type: string}
            reason: {type: string}
            suggested_rewrite: {type: ["string", "null"]}
          required: [category, severity, source_location, reason]
        required: []
    required: [tells]
on_invalid_response:
  retry_once: true
  on_second_failure: emit pass-2 verdict failure with reason
                     "structured output non-deterministic"
```

**Vendor-signal integrity join (pin in `source-citation-check/SUBROUTINE.md`):**

- Source data location: `<run>/findings.json` → `links[]` → `LinkGradeFinding` rows produced by [15].
- Join key: `link.normalized_url` per [15]'s normalization rule (lowercase scheme, lowercase host, no trailing slash, www stripped if [15] strips it).
- If [15]'s normalization rule is not yet stable (Phase 1 surface drift check), record the drift and use the most recent published rule version.

**Levenshtein cache (pin in `source-citation-check/SUBROUTINE.md`):**

- Load all six kit indexes once per validator run.
- Cache the `Map<kit_name, Set<citation_key>>` for the duration of the run.
- Each closest-match lookup is O(six × kit_entries × edit_distance) with early termination at edit_distance >= 5.

**Two-PR shipping shape (recommended but optional):**

- PR-1: `source-citation-check` only — subroutine, fixtures (14 source-citation + relevant cross-cutting), skill registration partial (only source-citation), end-to-end verification.
- PR-2: `anti-ai-smell` — subroutine, fixtures (13 anti-AI-smell + remaining cross-cutting), pass-2 prompt iteration, threshold calibration, skill registration completion, end-to-end verification.

If scope/timeline allows a single PR, that is fine. The two-PR shape reduces review burden and lets source-citation start catching folklore percentages even if pass-2 needs another iteration round.

# Risks

Implementation-execution risks (orthogonal to the brief's already-listed risks):

- **Phase 1 drift report skipped or under-written.** The brief lists Phase 1 as five fast reads. If the implementer treats it as a checklist tick rather than a deliberate audit pass, downstream phases silently bake in drift. Mitigation: Phase 1's exit gate is a written drift report committed to both subroutines; reviewer checks it explicitly.

- **Pass-2 prompt iteration loop with no exit criterion.** The pass-2 prompt is itself a deliverable that will need iteration. Without a stop condition, the implementer can iterate forever or under-iterate and ship a flaky prompt. Mitigation: stop condition is "verdicts are stable across at least 3 consecutive runs on the same fixture set." If stability is not reached after, say, 5 iterations, the prompt has a structural problem and the issue should pause for a brief redesign discussion rather than continue iterating.

- **Pass-2 schema enforcement falls back to prompted JSON.** If the implementer cannot get tool-use schema enforcement working, the natural fallback is "prompt the model to emit JSON and parse." That is strictly worse — schema violations become parse errors instead of API rejections, and the validator silently accepts malformed responses. Mitigation: tool-use is the contract; falling back to prompted JSON is a SUBROUTINE-level deviation that requires the user's explicit nod.

- **Retry-on-parse-failure behavior unspecified.** The brief implies determinism but doesn't say what happens when the model emits invalid JSON. My recommended pin is "retry once with the same input; if the second attempt also fails to parse, treat as pass-2 verdict failure." Without this pin, two implementers will make two different choices and the validator's blocking behavior will diverge.

- **Vendor-signal data source location not pinned by the brief.** The integrity pass cross-references rendered SS values against [15]'s `LinkGradeFinding[]`, but the brief doesn't say where that lives at validator runtime. Plausible candidates: `<run>/findings.json`, a separate `<run>/links.json`, or [15]'s own internal artifact. Mitigation: Phase 1 step 6 reads [15]'s output schema and pins the path in `source-citation-check/SUBROUTINE.md` before any fixture is built.

- **Cross-cutting fixture sibling-surface drift between snapshot and validation.** The cross-cutting fixtures snapshot rendered shapes from [11]/[15]/[16]. If those issues' surface shapes change between fixture creation and validator run (or between this implementation and any future re-run), the fixtures encode stale surfaces and the validator's verdicts become unreliable. Mitigation: each cross-cutting fixture records a `sibling-surface-version` pin in its `expected.json`; the verifier asserts the live surface matches the pinned version.

- **Calibration completion ambiguity.** If 3 of 7 density-capped rules calibrate cleanly and 4 escalate, what is the validator's runtime behavior? The brief says "partially-blocking" but doesn't define the dispatch behavior. Mitigation: define partially-blocking as "the validator runs all rules; calibrated rules block; escalated rules emit a non-blocking warning that explicitly cites the escalated rule and links to the [03] follow-on." The user decides ship-partial vs. block-on-[03] before this issue marks `C-ready`.

- **Verifier interface non-conformance.** The audit skill has an existing fixture+verifier convention. If the implementer invents a different verifier shape (different input/output contract, different exit semantics), that is exactly the "parallel idiom" Codex's planning rebuttal warned against. Mitigation: Phase 1 step 4 explicitly reads an existing subroutine's verifier and matches its interface; the reviewer checks for shape conformance.

- **Subroutine registration ordering vs. [14].** [14] promotion's phase sequence depends on the validators being registered. If [14] lands first, promotion dispatches on a missing entry. Mitigation: Phase 8 registration is part of THIS implementation, not deferred. If [14] is being implemented in parallel, the merge order must put [13] first or [14] guards on validator presence.

- **Two-PR shape risks dependency tangle.** If the two-PR shape is adopted, the cross-cutting fixtures span both PRs (some are source-citation surface tests; some are anti-AI-smell-relevant). Mitigation: the brief's `kit/fixtures/validation/cross-cutting/` directory is built in PR-2 (after both validators exist); PR-1's cross-cutting fixtures are limited to the source-citation-relevant subset (resolver passes on tier evidence, caveat banner resolution, etc.) and the rest defer to PR-2.

- **End-to-end Buffalo regression test.** Phase 8 step 4 says "run both validators against the canonical Buffalo-style fixture; confirm the original failure modes are now caught." But the brief doesn't say where the Buffalo fixture lives. If it doesn't exist as a corpus entry yet, the implementer must either reconstruct it from the historical run logs or skip the test. Mitigation: add a `kit/fixtures/validation/regression/buffalo-2026-04/` fixture (or similar) explicitly to the Phase 4 corpus build; treat it as a permanent regression bedrock.

# Simpler Alternative

**Ship source-citation-check and anti-AI-smell pass-1 only; defer pass-2 to a follow-on issue.**

This is the natural fallback if pass-2 implementation hits non-determinism the validator cannot tolerate (prompt iteration cannot reach the 3-consecutive-stable-runs bar). It is NOT my recommended path because:

- The seed mandates both passes.
- The planning synthesis already negotiated the pass-2 reconciliation (validator self-prompt verdict separate from kit advisory rules); deferring pass-2 throws away that work.
- Source-citation alone catches the Buffalo-style folklore-percentage regression. Anti-AI-smell pass-1 alone catches the chatbot-artifact and density-capped failures. But the AI-smell rewrite the seed describes ("showcases", "delve", "highlighting their significance" patterns) is exactly what pass-2 is supposed to catch — pass-1 mechanical detection misses it.

If the simpler alternative is taken, the deferred pass-2 lands as a follow-on `[13b]` issue with the pass-2 contract carried verbatim from this brief.

**Reject: a single-validator combined check.** Already rejected at the planning phase. Re-rejection rationale unchanged: source-citation and anti-AI-smell are orthogonal contracts; combining produces unnatural code paths and complicates the "both reports must clear independently" surface.

**Reject: skip the cross-cutting fixtures.** Already rejected at planning rebuttal. Re-rejection rationale unchanged: the cross-cutting fixtures are validator-leak proofs, not sibling regression suites; without them, the validator's behavior on rendered surfaces from [11]/[15]/[16] is unverified.

# Checklist

**Pre-flight (Phase 1)**
- [ ] Read live `libraries/citation-resolver-contract.md`. Confirm diagnostic enum matches brief: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`. Record any drift.
- [ ] Read live `libraries/caveat-banner-contract.md`. Pin the citation-key shape used by the caveat banner.
- [ ] Read live `kit/humanizer-contract/INDEX.md`. Inventory: rules with `binds_to_pass == 1`, density-capped rules with TBD thresholds, advisory pass-2 rules.
- [ ] Read an existing audit-skill subroutine fixture (e.g. `kit/fixtures/temporal-distribution-sanity/`). Pin verifier-script interface.
- [ ] Read [12] renderer subroutines. Enumerate placeholder strings the renderer can emit.
- [ ] Read [15] `LinkGradeFinding[]` schema and link-URL normalization rule. Pin source-data location for vendor-signal integrity join.
- [ ] Commit Phase 1 drift report to `## Implementation notes` in BOTH subroutine drafts BEFORE proceeding.

**Source-citation-check (Phases 2 + 4)**
- [ ] Build `kit/fixtures/validation/source-citation-check/01-clean-both-reports/` first (regression bedrock).
- [ ] Author `subroutines/validation/source-citation-check/SUBROUTINE.md` with all fields from the planning brief contract.
- [ ] Pin the resolver call (calls `libraries/citation-resolver-contract.md`; does NOT reimplement).
- [ ] Pin the six-kit declaration order including `disavow-rules`.
- [ ] Pin the diagnostic enum surfaced verbatim.
- [ ] Pin the closest-match (Levenshtein) on miss; cache loaded indexes per run.
- [ ] Pin the hard-reject string list (4 folklore strings).
- [ ] Pin the hard-reject percentage-pattern regex with keyword proximity (`branded|naked|exact|generic|target|industry|standard|typical|recommended|ideal`).
- [ ] Pin the hard-reject placeholder strings (enumerated from Phase 1).
- [ ] Pin the closed claim-class scope (numeric, comparative, risk, prescription, source statement, table row).
- [ ] Pin the numeric supportability rules (allowed sources; disallowed patterns).
- [ ] Pin the vendor-signal integrity pass scope (only invented null-source SS values fail; rendered SS for graded links pass).
- [ ] Pin the vendor-signal join key (`link.normalized_url` per [15] normalization).
- [ ] Pin the failure record schema (`target_report`, `line`, `case`, `matched_text`, `detail`).
- [ ] Build remaining 13 source-citation fixtures.
- [ ] End-to-end verification: full corpus passes expected verdicts.

**Anti-AI-smell (Phases 3 + 5)**
- [ ] Build `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/` first.
- [ ] Author `subroutines/validation/anti-ai-smell/SUBROUTINE.md` with all fields from the planning brief contract.
- [ ] Pin pass-1 rule loader (read `binds_to_pass == 1` rules).
- [ ] Pin pass-1 severity tracks the kit verbatim (no severity promotion).
- [ ] Pin pass-1 hard-fail and density-capped behavior.
- [ ] Pin pass-2 prompt text version-pinned (full text inline in SUBROUTINE.md).
- [ ] Pin pass-2 model: `claude-sonnet-4-6`.
- [ ] Pin pass-2 invocation: temperature `0`, max_tokens calculated from report length + schema overhead.
- [ ] Pin pass-2 structured-output enforcement: tool use with `report_pass_2_tells` tool schema.
- [ ] Pin pass-2 retry behavior: retry-once-on-parse-failure; second-failure → pass-2 verdict failure.
- [ ] Pin pass-2 schema: `rule_id` (optional), `category`, `severity`, `source_location`, `reason`, `suggested_rewrite` (optional).
- [ ] Pin pass-2 verdict: severity in `{medium, high}` blocks; low does not.
- [ ] Pin pass-2 note files: `<run>/pass-2-note-team.md` and `<run>/pass-2-note-client.md`, written regardless of pass/fail.
- [ ] Include explicit `## Reconciliation with kit` section: pass-1 severities track kit verbatim; pass-2's blocking verdict is the validator's independent self-prompt mechanism; kit text unchanged; future severity changes go to [03] as follow-on.
- [ ] Build remaining 12 anti-AI-smell fixtures, including `13-pass-2-low-severity-only/`.
- [ ] Iterate the pass-2 prompt until verdicts are stable across 3 consecutive runs on the same fixture set.
- [ ] If 5 iterations cannot reach stability: pause and surface for design discussion.
- [ ] End-to-end verification: full corpus passes expected verdicts.

**Cross-cutting fixtures (Phase 6)**
- [ ] Build all 12 cross-cutting fixtures.
- [ ] Each fixture records `sibling-surface-version` pin in its `expected.json`.
- [ ] INDEX.md cross-cutting section explicitly framed: "validator-leak proofs, not sibling regression suites."
- [ ] Verifier asserts the live sibling surface matches the pinned version; fail-fast on drift.
- [ ] Add `kit/fixtures/validation/regression/buffalo-2026-04/` (or similar) as a permanent Buffalo-regression bedrock.

**Threshold calibration (Phase 7)**
- [ ] For each density-capped rule with TBD threshold:
  - [ ] Compute `T_failure` from corresponding failure-mode fixture.
  - [ ] Compute `T_clean` from clean-pass fixture.
  - [ ] If `T_failure <= T_clean`: stop; mark rule `ESCALATED-TO-[03]`; record escalation in rule file.
  - [ ] Else: set `T = midpoint(T_clean, T_failure)`, rounded; append calibration data point to "Threshold derivation" section.
- [ ] Assert no `TBD` remains in any density-capped rule frontmatter.
- [ ] If any rule escalated: surface user decision (ship-partial vs. block-on-[03]) in implementation completion report.

**Skill registration and end-to-end (Phase 8)**
- [ ] Add `validation/source-citation-check` and `validation/anti-ai-smell` to `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table.
- [ ] Run `meta-update-skill-subroutines`.
- [ ] Run both validators against every corpus fixture; assert verdicts match expected.
- [ ] Run both validators against the Buffalo regression fixture; assert original failure modes are caught.
- [ ] Spawn QA reviewer-agent pass; address findings.

**Regression preservation**
- [ ] No file under `libraries/citation-resolver-contract.md` modified.
- [ ] No file under `kit/humanizer-contract/INDEX.md` modified (rule list, severities, `binds_to_pass` unchanged).
- [ ] Only TBD threshold values are written to `kit/humanizer-contract/rules/<rule>.md`, and only by Phase 7.
- [ ] No file under `report/render-team-report/` or `report/render-client-report/` modified.
- [ ] No new validator framework, runner, or resolver abstraction introduced.
- [ ] No second fixture root created.
- [ ] No third validator subroutine introduced.
- [ ] [09], [11], [15], [16] subroutines unchanged.
- [ ] [14] promotion wiring not introduced as part of [13].

**Sign-off prerequisites**
- [ ] Both consultants agree the construction order, the pass-2 invocation pins, and the calibration escalation handling.
- [ ] Both consultants agree the cross-cutting fixture sibling-surface-version pin discipline.
- [ ] If the simpler alternative is invoked: user explicitly approves deferring pass-2 to a follow-on issue.
- [ ] User approves the implementation completion report (especially any `ESCALATED-TO-[03]` rules) before this issue marks `C-ready`.

## Rebuttal Addendum

Codex did real repo inspection that I did not, and that turned up four execution constraints I missed. I concede on three concrete points, push back lightly on the construction-order step that would collapse the build-verify discipline, and extend my own pass-2 pins with one important branch Codex's caveat exposed.

**Conceded — three sibling kit directories are NOT live yet; use fixture-local mock indexes.**

Codex inspected the live tree and found that `kit/patent-reference`, `kit/data-studies`, `kit/disavow-rules`, `kit/humanizer-contract`, and `kit/fixtures` exist, but `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, and `kit/spam-signals` do NOT. I was working from the synthesized planning brief and assumed all six kits were live. They are not. The implementation must not create those three sibling-owned directories — that would invade [15]/[16] ownership and ship live kit content this issue does not own.

The correct path: the `source-citation-check` subroutine declares six-kit resolution. For namespaces without live kit roots at execution time, the source-citation fixtures (entries 08-ahrefs-kit-key, 09-toxicity-kit-key, 10-spam-signal-kit-key) use **fixture-local mock kit indexes** — small INDEX.md stubs scoped to the fixture directory, exercising the resolver's namespace dispatch without committing live kit content. The live citation resolver contract already supports this fixture-mock pattern. When [15] and [16] eventually ship their live kit roots, the validator's behavior is unchanged because it always asks the resolver, never the live kit directly. This update belongs in Phase 1's drift report and in `source-citation-check/SUBROUTINE.md`'s `## Implementation notes` section.

**Conceded — fixtures are artifact-driven, not script-driven; do NOT add a per-fixture verifier-script convention.**

Codex searched the live tree and found no per-fixture verifier-script pattern. The existing audit-skill fixtures use `INDEX.md`, `input.json`, expected markdown, expected JSON, and expected HALT/error artifacts. My Phase 1 step 4 ("read an existing subroutine's fixture; pin verifier-script interface") and my repeated checklist mention of "verifier scripts beside fixtures" both presumed a script convention that does not exist. Adding one would be exactly the "parallel idiom" Codex's planning rebuttal warned against.

The correct path: each fixture entry contains `INDEX.md` (per-fixture description and expected verdict), `input.json` (validator inputs: report file paths, kit roots if mocked), the report markdown(s) being validated, and `expected.json` (the structured failure record or pass artifact the validator MUST produce). End-to-end verification (Phase 4c, Phase 5c, Phase 8) runs the validator against each fixture and asserts the actual output matches the `expected.json` contents. No script harness; the assertion is part of the validator's own self-test loop. Update Phase 1 step 4 to "confirm artifact-driven shape; pin the artifact filenames" and remove every checklist mention of verifier scripts.

**Conceded — `meta-update-skill-subroutines` is verification-only; confirm it exists before invoking.**

I included `meta-update-skill-subroutines` in Phase 8 step 2 as a routine registration refresh. Codex couldn't find it by filename search in the live worktree. I should not fabricate a command invocation. The correct path: Phase 8 first verifies whether the command exists locally (skill, script, or aliased Bash entry). If it exists, run it. If it does not exist, the dispatch table edit in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` is itself the registration — no refresh command is required. Document the actual mechanism in the implementation completion report.

**Adopted with extension — pass-2 runtime structured-output enforcement is conditional on the audit skill's actual invocation surface; the SUBROUTINE.md must HALT rather than pretend determinism if the runtime cannot enforce.**

My pass-2 invocation contract pinned model `claude-sonnet-4-6`, temperature `0`, tool-use schema enforcement, and retry-once-on-parse-failure. Codex's risk #3 correctly observes that I assumed the audit skill runtime can invoke the Claude API with tool use enforced at the API boundary. If the runtime is a CLI subprocess with no API access, or uses a different invocation pattern (prompted JSON, plain completion, an internal model gateway with different schema-enforcement guarantees), my retry-once branch is moot — there's nothing to retry against, and the validator's pass-2 behavior is unspecified.

The correct path: Phase 1 step 7 is added — **read `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and any existing model-invocation subroutines to identify the actual model-call surface this skill uses**. Then `anti-ai-smell/SUBROUTINE.md` carries one of two pass-2 invocation contracts:

- If the runtime supports tool-use schema enforcement: pin model, temperature, tool schema, retry-once-on-parse-failure, second-failure → pass-2 verdict failure (my original pin stands).
- If the runtime does NOT support schema-enforced structured output: pin model, temperature, prompted-JSON request with explicit schema in the prompt, retry-once-on-parse-failure, second-failure → **HALT the validator with reason `pass-2 runtime cannot enforce structured output; phase blocked`** rather than emit a verdict. This is stricter than retry — it refuses to ship a non-deterministic gate.

The Phase 1 audit determines which contract ships. Either branch is acceptable; what is not acceptable is shipping the validator with an enforcement assumption that doesn't match the runtime.

**Pushed back lightly — do not author both full SUBROUTINE.md contracts before any fixture exists.**

Codex's recommended order step 1 says "Author the two subroutine contracts first." That would have us freezing the pass-2 prompt text, the pass-2 schema, the closest-match Levenshtein details, and the failure record schema before any clean-pass fixture exists to test them against. The pass-2 prompt in particular is a deliverable that needs iteration against the corpus until it produces stable verdicts (my Phase 5c criterion: 3 consecutive stable runs). Freezing the prompt text in `anti-ai-smell/SUBROUTINE.md` before that iteration loop runs means either the prompt ships untested, or the SUBROUTINE.md is rewritten mid-implementation.

The middle path that captures both intents: **draft the SUBROUTINE.md skeleton up-front** (frontmatter, section headers, Phase 1 drift notes under `## Implementation notes`, the parts of the contract that are fixture-independent — inputs, six-kit declaration, diagnostic enum, hard-reject string list, claim-class scope, etc.), then fill in the fixture-dependent parts (pass-2 prompt text, closest-match cache shape, calibrated thresholds) AFTER the corresponding fixtures exist and exercise them. This preserves Codex's intent (the contract structure is established before fixture-by-fixture work begins) without losing my build-verify-build-verify discipline (no contract field is frozen before being tested).

Updated construction order:

```text
Phase 1   Read live contracts; commit drift report to both SUBROUTINE.md drafts.
          Confirm: (a) which sibling kits are live vs. require fixture-local mocks;
                   (b) artifact-driven fixture shape (no scripts);
                   (c) whether meta-update-skill-subroutines exists;
                   (d) the runtime model-invocation surface.
Phase 2a  Draft skeleton of source-citation-check/SUBROUTINE.md (frontmatter,
          section headers, fixture-independent contract fields).
Phase 3a  Draft skeleton of anti-AI-smell/SUBROUTINE.md (frontmatter, section
          headers, fixture-independent contract fields).
Phase 4a  Build source-citation clean-pass fixture (artifact-driven shape).
Phase 2b  Fill in source-citation-check/SUBROUTINE.md fixture-dependent fields
          (closest-match cache shape, vendor-signal join key, placeholder list).
Phase 4b  Build remaining 13 source-citation fixtures including fixture-local
          mock indexes for absent [15]/[16] namespaces.
Phase 4c  End-to-end verification: run source-citation against full corpus.
Phase 5a  Build anti-AI-smell clean-pass fixture.
Phase 3b  Fill in anti-AI-smell/SUBROUTINE.md fixture-dependent fields
          (pass-2 prompt text, pass-2 invocation contract per Phase 1 (d)).
Phase 5b  Build remaining 12 anti-AI-smell fixtures including 13-pass-2-low-
          severity-only/.
Phase 5c  Iterate pass-2 prompt until verdicts stable across 3 consecutive runs.
Phase 6   Build cross-cutting fixtures with sibling-surface version pins.
Phase 7   Calibrate humanizer thresholds; surface any T_failure<=T_clean
          rule for user decision before continuing.
Phase 8   Register validators; run full corpus; QA reviewer pass.
          Conditional Phase 8 step: invoke meta-update-skill-subroutines only
          if Phase 1 (c) confirmed it exists.
```

**Aligned — preserve everything else.**

Codex and I converged on: blocking on both reports independently, surfacing resolver diagnostics verbatim, calibrating only existing TBD thresholds in existing density-capped rule files, never modifying rule severity / pass-binding / advisory behavior, preserving the closed claim-class scope, preserving the narrow vendor-signal integrity scope, never creating `kit/test-corpus/`, never creating a third validator, never modifying renderer / [11] / [15] / [16] / [14] behavior, no opt-out flag for the validators, calibration escalation lands as a recorded escalation rather than a decorative midpoint. None of these need adjustment.

Codex's simpler-alternative ("ship one clean and one blocking case per failure family") is more aggressive than my own ("ship pass-1 only, defer pass-2"). My alternative remains the recommended fallback because it preserves complete corpus coverage of source-citation; Codex's alternative would shrink the corpus itself. The synthesis can choose; both are real fallback paths.

**Net synthesis posture.**

The merged implementation brief should: adopt fixture-local mock indexes for the three absent sibling kits; drop every reference to verifier scripts and use the artifact-driven fixture shape (`INDEX.md`, `input.json`, `expected.json`, plus the report markdown); treat `meta-update-skill-subroutines` as conditional and verify-then-invoke; add a Phase 1 sub-step that pins the runtime model-invocation surface; carry both pass-2 invocation contracts in the SUBROUTINE.md drafting plan with the choice deferred to Phase 1's audit; adopt the skeleton-first/fill-in-later subroutine drafting pattern that preserves both the contract-structure-up-front intent and the fixture-driven iteration discipline; preserve the pass-2 invocation pins (model, temperature, retry-or-HALT branches), the calibration escalation user decision, the Buffalo regression fixture, the Levenshtein cache, and the vendor-signal join-key normalization rule. The three concessions tighten execution to the live repo's actual shape; the one pushback preserves the build-verify discipline; the one extension closes the runtime-enforcement uncertainty Codex correctly surfaced.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-04: Independent implementation position written from `implementation/plan.md` (hydrated from approved planning synthesis) and inherited `../planning/plan.md` decision context. Codex's `implementation/codex.md` was not read. Position layers five judgment calls on top of the brief: (1) Phase 1 is a deliberate audit pass with a written drift report, not a routine pre-flight; (2) pass-2 needs three pinned details (model identifier, structured-output enforcement mechanism, retry behavior) the brief leaves loose; (3) build source-citation end-to-end before starting anti-AI-smell; (4) build the clean-pass fixture before any failure-mode fixture; (5) calibration escalation requires explicit user decision before this issue marks `C-ready`. Recommended Direction modifies the brief's Phase 4-6 interleaving to a sequential build-verify-build-verify pattern, pins the pass-2 invocation contract (model `claude-sonnet-4-6`, temperature 0, tool-use schema enforcement, retry-once), pins the vendor-signal join key (`link.normalized_url` per [15] normalization), and offers a two-PR shipping shape as optional. Simpler Alternative is "ship source-citation + anti-AI-smell pass-1 only; defer pass-2 as follow-on" — flagged as natural fallback if pass-2 cannot reach stability, not the recommended path. Risks added cover Phase 1 drift report skipping, pass-2 iteration loop, schema enforcement fallback, retry behavior, vendor-signal data source location, cross-cutting sibling-surface drift, calibration completion ambiguity, verifier interface non-conformance, registration ordering vs. [14], two-PR dependency tangle, and Buffalo regression fixture availability.
- 2026-05-04: Rebuttal addendum written against Codex's independent implementation position. Conceded three execution constraints I missed: (1) `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, and `kit/spam-signals` are NOT live yet — the implementation must use fixture-local mock kit indexes for those namespaces rather than create sibling-owned content; (2) the live audit-skill fixture convention is artifact-driven (`INDEX.md`, `input.json`, `expected.json`, report markdown), not script-driven — drop every "verifier script" reference and use the existing artifact pattern; (3) `meta-update-skill-subroutines` may not exist in the live repo — verify-then-invoke; if absent, the SKILL.md dispatch table edit is itself the registration. Adopted with extension Codex's runtime-enforcement uncertainty: Phase 1 adds a sub-step that pins the actual runtime model-invocation surface; the pass-2 SUBROUTINE.md carries one of two contracts (tool-use enforcement → retry-once-then-verdict-fail; runtime cannot enforce → HALT validator with explicit reason rather than ship a non-deterministic gate). Pushed back lightly on Codex's "author both subroutine contracts first" order — replaced with skeleton-first/fixture-driven-fill-in pattern: draft fixture-independent contract fields (frontmatter, headers, six-kit declaration, diagnostic enum, hard-reject strings, claim-class scope) up-front under Phase 2a/3a; defer fixture-dependent fields (pass-2 prompt text, closest-match cache shape, calibrated thresholds) to Phase 2b/3b after the corresponding fixtures exist. Updated construction order pinned in the rebuttal preserves build-verify-build-verify discipline. All other deliverables aligned: blocking on both reports, resolver diagnostics verbatim, only TBD threshold values written, no rule severity changes, closed claim-class scope, narrow vendor-signal integrity scope, no `kit/test-corpus/`, no third validator, no sibling-issue behavior changes, no opt-out flag, calibration escalation surfaced for user decision before C-ready, Buffalo regression fixture preserved, Levenshtein cache preserved, vendor-signal join-key normalization preserved. Codex's rebuttal addendum was not read.
