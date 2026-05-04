# Position

The validators are the seed's two contracts becoming enforceable. Without them, the kits in [02] and [03] are reference material that the renderer is free to ignore. With them, the kits become hard gates: a report can't ship if it cites unresolvable claims or smells like AI prose. The two validators are independent — they enforce orthogonal contracts — but they share a structural rule: both reports must clear independently, and any failure blocks the phase.

I take three positions:

1. **Pass-2 has to be a deterministic gate, not a soft signal.** A self-prompted reflection that "feels right" doesn't fail builds. The pass-2 prompt is fixed text; the model invocation is bounded (low temperature, structured output); the response is constrained to a schema. If the schema's `tells` array contains any entry with severity ≥ medium, pass 2 fails. Low-severity tells are recorded but don't block. This makes pass-2 reproducible and auditable rather than vibes-based.

2. **The test corpus is the calibration substrate. It's not a "nice to have."** Every TBD threshold from [03] gets a concrete value during this sub-issue's implementation phase, and the calibration data point lives in the rule file. The corpus must include both failure-mode fixtures (the rule must trip) and clean-pass fixtures (the rule must NOT trip on legitimate prose). A threshold that can't satisfy both conditions is a rule that needs revision — escalate to [03] as a follow-on seed rather than ship a brittle threshold.

3. **Source-citation-check has both a positive and a negative rule.** Positive: every analytical claim resolves to the kit. Negative: the four listed blog-folklore percentage strings are hard-rejected unconditionally, plus any unbound `[X-Y]%` pattern asserted as a target. The negative rule catches the specific Buffalo regression directly; the positive rule catches the general class.

4. **Resolution coverage extends to all five kits.** Source-citation-check resolves citations against `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md`, `kit/ahrefs-signal-reference/INDEX.md` (from [15]), `kit/toxicity-rules/INDEX.md` (from [16]), and `kit/spam-signals/INDEX.md` (from [16]). A miss in any kit is a hard fail. The validator's job is to enforce the renderer's contract: no orphan citation strings, no inline citations that don't trace back to a citeable source. The kit count grew from two to five with [15] and [16]; the validator's resolution loop iterates all five.

5. **Vendor-signal integrity check.** When [15]'s grader reports `ungraded` for null-SS links, the team report must not paper over that — and the client report's reference-frame paragraph must NOT include those links in the "X critical / Y high" counts. The validator's responsibility extends to confirming no invented SS values appear in any rendered report (no string like "SS = 23" when the underlying link's `ahrefs_spam_score` was null). This is one of the corpus's grade-ungraded fixtures.

The trap on this sub-issue is the test corpus volume. Twelve-plus fixtures sounds like a lot — and the [15]/[16] back-edits push it past twenty. Don't trim. Each fixture proves a validator works for one failure mode, and skipping any fixture means that failure mode regresses silently in future maintenance. Volume here is a feature; the README map is what makes the volume manageable.

# Recommended Direction

**Source-citation-check structure:**

```yaml
parsing:
  Identify "claim segments" in markdown: numeric statements, percentage statements,
  attribution statements, citation strings.

resolution_pass:
  For each claim segment with a citation:
    Extract citation_key (from inline pattern or Sources section back-reference).
    Resolve through (in order):
      kit/patent-reference/INDEX.md          # [02] patents
      kit/data-studies/INDEX.md              # [02] named studies
      kit/ahrefs-signal-reference/INDEX.md   # [15] vendor signals
      kit/toxicity-rules/INDEX.md            # [16] tier definitions with patent bindings
      kit/spam-signals/INDEX.md              # [16] site-agnostic spam signals
    If resolution miss in all five kits: emit failure with line number.

vendor_signal_integrity_pass:
  For each rendered report:
    Match strings of the form "SS\s*[=:]\s*\d+" or "Spam Score\s*[=:]\s*\d+".
    For each match: cross-reference the link in [15]'s LinkGradeFinding[]:
      If the link's ahrefs_spam_score is null in the source data: emit failure
      (renderer claimed an SS value for an ungraded link).

negative_rule_pass:
  For each report:
    Apply hard-reject string list against report text:
      "Branded 35-55%"
      "Naked URL 15-25%"
      "Generic 5-15%"
      "Exact Match 5-15%"
    Apply hard-reject pattern: any "(\d+)\s*[-–]\s*(\d+)\s*%" within 5 tokens of
    "branded|naked|exact|generic|target|industry|standard|typical|recommended".
    On any hit: emit failure with line number.

numeric_supportability_pass:
  For each numeric claim:
    Allowed sources:
      - The run's findings.json (e.g. "Branded count: 137")
      - A kit-resolved data study (e.g. "n = 384,614")
      - A diff delta (e.g. "+12 anchors")
    Disallowed: percentage targets, "industry typical of X%", "should be at X%" patterns.
    On disallowed: emit failure with line number.

both_reports_independent:
  Run all three passes on report-team.md.
  Run all three passes on report-client.md.
  Each report's failures emit independently.
  Phase fails if either has any failure.
```

**Anti-AI-smell structure:**

```yaml
pass_1_mechanical:
  Read kit/humanizer-contract/INDEX.md.
  For each rule where binds_to_pass == 1:
    Apply rule's detection list against report text.
    Severity == hard-fail and any hit: emit failure.
    Severity == density-capped and density > rule.threshold: emit failure.
    Track per-rule hit counts for the structured failure report.

pass_2_self_prompted:
  Fixed prompt text:
    """
    Read the following report carefully. Identify any aspects of the prose that
    feel AI-generated. For each, classify by category (e.g. "trailing-ing-phrase",
    "elegant-variation", "vague-attribution", "voice-rhythm-flat") and severity
    (low, medium, high). Return ONLY a JSON object with shape:
    {"tells": [{"category": "...", "severity": "low|medium|high", "evidence": "<short quote>"}, ...]}
    Do not include any tells that the prose's domain (analytical SEO audit) makes
    necessary. Mark only tells that would feel out of place in a competent human
    analyst's writing.
    """
  Invocation: low temperature, structured output enforced.
  Response parsed against schema.
  If any tell.severity >= medium: emit failure for this report's pass 2.
  Write structured note to <run>/pass-2-note-<audience>.md regardless of pass/fail
  (so audit trail captures even low-severity tells).

both_reports_independent:
  Run pass 1 + pass 2 on report-team.md.
  Run pass 1 + pass 2 on report-client.md.
  Phase fails if either report fails either pass.
```

**Test corpus map** (`kit/test-corpus/README.md`):

```markdown
# Test corpus

Each fixture is a complete-ish report file plus an "expected" verdict.

## Clean pass
- clean-pass/report-team.md → both validators pass
- clean-pass/report-client.md → both validators pass

## Source-citation failures
- citation-miss/report-team.md → source-citation-check team fail (citation_key not in kit)
- citation-miss/report-client.md → source-citation-check client fail
- folklore-percentage-team/report-team.md → contains "Branded 35-55%"; source-citation-check fails
- folklore-percentage-client/report-client.md → contains "Branded 35-55%"; source-citation-check fails
- unbound-percentage-target/report-client.md → "industry typical of 40%" without citation; fails
- vague-attribution-no-resolution/report-team.md → "studies show" without kit binding; fails

## Anti-AI-smell pass-1 failures
- em-dash-density/report-team.md → over em-dash density threshold
- em-dash-density/report-client.md
- banned-words-density/report-team.md → "leverage", "showcase", "valuable" over threshold
- banned-words-density/report-client.md
- chatbot-artifact/report-client.md → "Let's dive in", "I hope this helps"
- knowledge-cutoff/report-team.md → "as of [date]"
- promotional-tone/report-client.md → "groundbreaking", "indelible mark"

## Anti-AI-smell pass-2 failures
- pass-2-elegant-variation/report-client.md → cycles synonyms for one entity
- pass-2-flat-rhythm/report-client.md → metronomic 25-word sentences
- pass-2-trailing-ing/report-client.md → "...highlighting their significance"

## Vendor-signal integrity ([15])
- grade-clean/                               → entirely clean SS profile; both validators pass
- grade-critical-floor/                      → SS >= 70 links seeded; renderer must show critical-tier evidence
- grade-sponsored-not-overflagged/           → sponsored/UGC sample with SS<30; must NOT trip critical
- grade-ungraded/                            → null-SS profile; renderer must NOT invent SS values
                                               (vendor_signal_integrity_pass catches inventions)

## 4-tier classification ([16])
- tier-0-clean/                              → pure baseline; classifier emits all rows as Tier 0
- tier-1-exact-match/                        → exact-match keyword anchors at scale; expected:
                                               classifier emits Tier 1 rows; disavow includes after corroboration
- tier-2-concat-fingerprint/                 → programmatic concatenation patterns; classifier emits Tier 2
- tier-3-direct-spam/                        → Telegram + vendor-blurb + body-scrape mix; classifier emits
                                               Tier 3; disavow includes on tier alone
- tier-mixed-justified/                      → full mix with disavow_justification.status == "justified";
                                               disavow files generated normally
- tier-mixed-unjustified/                    → full mix with status == "unjustified-with-override";
                                               disavow files generated WITH explicit caveat banner;
                                               renderer caveat banner verified
- cumulative-merge/                          → simulated second run with prior canonical pack's disavow.txt;
                                               cumulative file unions correctly; dedup verified
- tld-collapse-applies/                      → 5+ toxic roots on synthetic .test-pbn TLD at ≥95% toxic share;
                                               TLD collapses in disavow-tld-aggressive.txt
- tld-collapse-does-not-apply/               → mixed roots on .com that must NOT collapse
```

**Threshold calibration discipline:**

```
For each TBD threshold T in kit/humanizer-contract/rules/:
  T_failure = the value where the corresponding failure-mode fixture trips
  T_clean = the value where clean-pass fixture does NOT trip
  Set T = midpoint of [T_clean, T_failure], rounded sensibly.
  Append to rule's "Threshold derivation" section:
    "Calibrated against test-corpus/<failure-fixture> (trips at density X) and
     test-corpus/clean-pass/<report> (passes at density Y). Set to <value>."
```

If `T_failure < T_clean` (the rule can't distinguish the two), escalate to [03] for rule revision.

# Risks

- **Pass-2 nondeterminism.** Self-prompted reflections vary across invocations even at low temperature. Mitigation: structured output schema constrains response shape; severity threshold (>=medium) means low-severity vibes don't block; test corpus's pass-2 fixtures are deliberate enough that the prompt should consistently flag them.

- **Test corpus dilution.** Maintainers add fixtures without updating the README map; the corpus loses its "every failure mode covered" property. Mitigation: README.md is part of the kit contract; every new fixture must update README in the same commit.

- **Threshold calibration over-fitting.** Calibrating only against the canonical clean-pass risks the validator failing on legitimate variation in real reports. Mitigation: clean-pass fixture is realistic (matches the production renderer's output against a varied analysis); a second clean-pass fixture covers an alternate vertical (e.g. plumbing instead of pest control) when feasible.

- **Negative rule too aggressive.** The percentage-pattern regex might trip on legitimate uses (e.g. "the surge cluster represents 35-40% of new anchors in the window"). Mitigation: the regex requires proximity to keywords like "industry|standard|typical|recommended" so factual percentages survive.

- **Renderer placeholder leakage.** If the renderer emits "{{UNRESOLVED CITATION: ...}}" the validator must hard-fail on it. Mitigation: source-citation-check explicitly looks for the placeholder string as part of the resolution pass.

- **Pass-2 prompt drift.** A maintainer "improves" the prompt and the validator's behavior changes silently. Mitigation: prompt text is version-pinned in the subroutine contract; changes require a kit revision, not just code edits.

- **"Both reports must clear independently" interpretation.** Tempting to short-circuit on first failure. Don't — run all validators on both reports and emit all failures. Mitigation: subroutine contract explicitly says "run all, emit all," not "fail-fast."

- **Cost of pass-2 invocations.** Two reports × pass-2 = at least two model calls per run. Mitigation: budgetary concern, not a correctness one. The seed accepts this cost as part of the contract.

- **Five-kit resolution miss attribution.** A citation_key that fails to resolve doesn't tell the analyst which kit was expected to carry it. Mitigation: validator's failure message lists all five kits attempted and the closest-match (Levenshtein distance) per kit so the analyst can identify whether the key was misspelled or the kit entry is missing.

- **Vendor-signal integrity false positives.** A legitimate diff finding that says "+12 SS=70 links" might trip the SS-value pattern. Mitigation: the integrity check resolves matches against [15]'s LinkGradeFinding source data; if any match in the data shows the link as graded (non-null SS), the rendered SS value is allowed. Only invented values (rendered SS where source SS is null) hard-fail.

- **Test corpus volume regression.** With 25+ fixtures, future maintenance might trim "redundant" ones. Mitigation: README enumerates each fixture's failure-mode coverage explicitly; trimming requires updating the README map AND demonstrating the failure mode is covered elsewhere. Without that demonstration, the trim is rejected at review.

# Simpler Alternative

Single combined validator. Rejected because:

- Source-citation and anti-AI-smell are orthogonal contracts; combining produces unnatural code paths.
- "Both reports must clear independently" is awkward to express across two contracts inside one subroutine.
- Future seed adding a third validator is cleaner as a sibling than as another branch in a combined validator.

A second simpler alternative: only pass-1 of anti-AI-smell, no pass-2. Rejected because the seed mandates two passes and the second pass catches subjective tells the mechanical pass misses.

A third simpler alternative: validate only the client report, treat the team report as internal. Rejected because the seed says "Skipping the team report from validation on grounds that it is internal is a regression." Both reports clear independently, no exceptions.

# Checklist

**Source-citation-check**
- [ ] `subroutines/validation/source-citation-check/SUBROUTINE.md` — parsing, resolution, negative-rule, numeric-supportability, vendor-signal-integrity passes.
- [ ] Hard-reject string list documented.
- [ ] Percentage-pattern regex with keyword proximity rule.
- [ ] Resolution pass iterates all five kits (patent-reference, data-studies, ahrefs-signal-reference, toxicity-rules, spam-signals).
- [ ] Vendor-signal-integrity pass: matches "SS=N" / "Spam Score=N" patterns and cross-references [15]'s LinkGradeFinding source data; hard-fails on invented values.
- [ ] Failure messages name which kits were attempted on resolution miss; closest-match suggested.
- [ ] Both reports validated independently.

**Anti-AI-smell**
- [ ] `subroutines/validation/anti-ai-smell/SUBROUTINE.md` — pass 1 mechanical, pass 2 self-prompted.
- [ ] Pass-2 prompt text version-pinned.
- [ ] Pass-2 response schema enforced.
- [ ] Pass-2 note files written regardless of pass/fail.
- [ ] Both reports validated independently.

**Test corpus**
- [ ] `kit/test-corpus/README.md` enumerates all fixtures with failure-mode coverage.
- [ ] Clean-pass fixture for both reports.
- [ ] At least one fixture per source-citation/anti-AI-smell failure mode (citation miss, folklore percentage, unbound percentage, em-dash density, banned-word density, chatbot artifact, knowledge-cutoff, promotional-tone, pass-2 tells).
- [ ] Vendor-signal integrity fixtures from [15]: `grade-clean/`, `grade-critical-floor/`, `grade-sponsored-not-overflagged/`, `grade-ungraded/`.
- [ ] 4-tier classification fixtures from [16]: `tier-0-clean/`, `tier-1-exact-match/`, `tier-2-concat-fingerprint/`, `tier-3-direct-spam/`.
- [ ] Justification-banner fixtures: `tier-mixed-justified/`, `tier-mixed-unjustified/`.
- [ ] Cumulative-disavow fixture: `cumulative-merge/` (simulated second run with prior canonical pack's disavow.txt).
- [ ] TLD-collapse fixtures: `tld-collapse-applies/` (≥5 toxic on synthetic .test-pbn at ≥95% share) and `tld-collapse-does-not-apply/` (mixed on .com).

**Threshold calibration**
- [ ] For each TBD threshold from [03]: calibrate against corpus, set value, record calibration in rule file.
- [ ] No TBD remains in humanizer kit rule files after this sub-issue lands.
- [ ] If any threshold can't satisfy both conditions: escalate to [03] for rule revision.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register both validators.

**Verification**
- [ ] Both validators clear on clean-pass corpus fixtures (including tier-0-clean, grade-clean).
- [ ] Each failure-mode fixture trips its expected validator and only its expected validator.
- [ ] Source-citation rejects the four blog-folklore strings on both reports.
- [ ] Source-citation resolves citation_keys across all five kits; failure on miss in any kit.
- [ ] Vendor-signal-integrity pass: grade-ungraded fixture's renderer must NOT include invented SS values; validator hard-fails if it does.
- [ ] 4-tier evidence rendering: tier-1/2/3 fixtures produce expected sections in the team report; tier-0 is omitted from evidence (per [16]'s analyst-needs analysis).
- [ ] tier-mixed-justified: disavow files generated normally; no caveat banner.
- [ ] tier-mixed-unjustified: disavow files generated WITH explicit caveat banner; renderer caveat banner verified on both reports.
- [ ] cumulative-merge fixture: cumulative file unions correctly; dedup verified across normalisation differences; sort order verified.
- [ ] tld-collapse-applies fixture: TLD collapse line emitted in disavow-tld-aggressive.txt; per-domain disavow.txt does NOT collapse.
- [ ] tld-collapse-does-not-apply fixture: commodity-TLD does NOT collapse.
- [ ] Anti-AI-smell pass-1 fails on appropriate fixtures.
- [ ] Anti-AI-smell pass-2 fails on subtle-tell fixtures.
- [ ] Pass-2 notes written to expected paths.
- [ ] One report's failure does not mask the other report's evaluation.

**Sign-off prerequisites**
- [ ] Both consultants agree the validator contracts and corpus composition.
- [ ] Both consultants agree the pass-2 determinism strategy.
- [ ] Both consultants agree the threshold calibration discipline.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex read the live audit skill more carefully than I did and caught real omissions. I concede on five points, push back on one with a concrete bridge, and extend the merged plan with three preservations Codex left out.

**Conceded — reuse `libraries/citation-resolver-contract.md` instead of reinventing resolution.**

Codex is correct that the audit skill already ships a citation-resolver contract that the renderers consume before write. My recommended `resolution_pass` implicitly described a parallel resolver. That is duplication and it will drift. The validator should call into the existing resolver and react to the resolver's diagnostic enum, not parse + resolve from scratch. The validator's distinct value is post-render: it inspects the markdown artifact for citation strings the resolver never saw, plus negative rules and supportability checks the resolver does not own.

**Conceded — six kits, not five.**

I missed `kit/disavow-rules/INDEX.md`. With [11]'s disavow build emitting artifacts that the renderer can cite (override banners, justification-status references, TLD-collapse decisions), a report can carry a disavow-rules citation key that must resolve. The synthesized brief should iterate six kits in resolver order: `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, `disavow-rules`. My five-kit-resolution-miss-attribution risk extends to a six-kit Levenshtein closest-match suggestion across all six namespaces.

**Conceded — bind to the resolver's named diagnostics.**

Codex's enumeration is concrete and actionable: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`. My "emit failure with line number" was vague. The validator should surface each diagnostic class verbatim so analysts and downstream tooling can dispatch on the code, not parse free-text reasons. Failure records should carry `target_report`, `line`, `case`, `matched_text`, and `detail` per Codex's shape.

**Conceded — constrain to enumerated claim classes, not "every analytical claim."**

My framing overpromised. A markdown-only validator cannot semantically prove arbitrary prose. The enforceable surface is a closed set: numeric claims, comparative claims, risk labels, prescriptions ("should", "recommended", "must"), source statements, and report-table rows. Anything outside that set is out of scope for citation enforcement. The seed's intent is preserved because the four blog-folklore strings, the unbound percentage-target pattern, and the vendor-signal integrity pass all live inside the closed set.

**Conceded — fixture location is `kit/fixtures/validation/<validator>/<case>/`, not a separate `kit/test-corpus/` tree.**

The audit skill already uses `kit/fixtures/<subroutine>/<case>/` with expected-output and verifier conventions. My `kit/test-corpus/` would have created a parallel corpus root with no good reason. The synthesized brief should adopt Codex's tree structure and place the fixture map under `kit/fixtures/validation/INDEX.md`. The seed's "test corpus" language survives as the conceptual deliverable; the on-disk path matches the existing convention.

**Pushed back, with a concrete bridge — pass-2 gating is a real fork that the brief must resolve before I-draft, not paper over.**

Codex is right to flag the disagreement between the seed ("If pass 2 returns ANY tells beyond noise: phase fails") and the live `kit/humanizer-contract/INDEX.md` (advisory pass-2 findings do not block phase completion). I disagree with treating this as a reason to weaken [13]'s validator to advisory-only by default. The seed is explicit: pass-2 blocks. The right move is to surface this fork in `plan.md` for user decision before I-draft, with two named options:

- **Option A (recommended):** [13] adds a planning prerequisite — [03] revises the humanizer kit to mark pass-2 tell categories as `failure_output.blocks_phase: true` for medium/high severity. The revision is small (frontmatter edit on the affected rule files) and lands inside [13]'s scope as Workstream G. The validator and the kit then agree.
- **Option B:** Ship [13] with pass-2 as advisory-only until [03] catches up in a follow-on seed. Pass-2 still runs and writes notes; failures are recorded but do not block. The seed contract is explicitly weakened until the humanizer kit is updated.

The validator and the kit must not disagree at runtime — Codex's risk #2 is correct on that point. My position favors Option A because the seed's enforcement is the whole reason [13] exists; deferring the gating to a follow-on means the next Buffalo-style regression ships through pass-2 unblocked.

**Pushed back — preserve the vendor-signal integrity pass.**

Codex's recommended source-citation-check structure does not mention the `vendor_signal_integrity_pass` from my position. This is a real correctness gate, not optional polish. [15]'s grader emits `ungraded` for null-SS links; the renderer can still emit prose like "SS = 23" if it pulls from the wrong field. The resolver does not catch invented numbers because there is no citation key on a fabricated value. Only a post-render pattern match cross-referenced against [15]'s `LinkGradeFinding[]` source data catches this class. The synthesized brief should keep the pass with the false-positive mitigation (only invented values where source SS is null hard-fail; rendered SS values for graded links pass).

**Pushed back — preserve the [16] back-edit fixtures.**

Codex's fixture tree stops at `07-pass-2-advisory-note/` and drops the [16] back-edit additions: `tier-mixed-justified/`, `tier-mixed-unjustified/`, `cumulative-merge/`, `tld-collapse-applies/`, `tld-collapse-does-not-apply/`. Each of these proves a distinct rendering or disavow behavior the validator must catch:

- `tier-mixed-justified/` and `tier-mixed-unjustified/` prove the override-banner caveat appears (or does not appear) in both reports per [16]'s justification-status contract.
- `cumulative-merge/` proves the cumulative disavow file unions correctly across runs with dedup, which the renderer references.
- `tld-collapse-applies/` and `tld-collapse-does-not-apply/` prove the TLD-aggressive variant collapses on the synthetic `.test-pbn` TLD at ≥95% toxic share and does not collapse on commodity `.com` mixes.

These are not optional. The synthesized fixture tree should add them under `kit/fixtures/validation/source-citation-check/` (vendor-signal and disavow-citation surfaces) or under a `kit/fixtures/validation/cross-cutting/` group, but they must not be dropped.

**Adopted — pass-2 response schema.**

Codex's pass-2 schema is better than mine: `rule_id`, `severity`, `source_location`, `reason`, `suggested_rewrite`. Binding each tell to a `rule_id` from the humanizer kit makes the diagnostic reproducible and testable; my unbound `category` string was free-form and would have allowed the model to invent novel categories. The synthesized brief should adopt Codex's schema for `pass-2-note-team.md` and `pass-2-note-client.md`.

**Adopted — explicit non-goals from Codex's simpler-alternative.**

The synthesized brief should record three explicit non-goals from Codex: no new validator framework, no parallel citation resolver, no model-judgment-only gate. These prevent scope creep during I-draft.

**Net synthesis posture.**

The merged planning brief should: bind to the existing resolver contract; iterate six kits with named diagnostics; constrain to enumerated claim classes; preserve the vendor-signal integrity pass; resolve the pass-2 gating fork via a [03] kit update inside [13]'s scope (Option A); adopt Codex's pass-2 schema; relocate fixtures to `kit/fixtures/validation/<validator>/<case>/`; and preserve the full [15]/[16] back-edit fixture surface. The five concessions tighten the validator's contract; the three preservations keep the seed's enforcement intact.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Body propagated per QA audit. Position now carries five numbered points (added five-kit resolution coverage and vendor-signal integrity check). Recommended Direction's source-citation-check structure now iterates five kits in declaration order and includes a `vendor_signal_integrity_pass` that cross-references rendered SS strings against [15]'s LinkGradeFinding source data. Test corpus map gained the [15] vendor-signal-integrity fixtures (grade-clean / grade-critical-floor / grade-sponsored-not-overflagged / grade-ungraded), the [16] 4-tier classification fixtures (tier-0/1/2/3), justification-banner fixtures (tier-mixed-justified / tier-mixed-unjustified), the cumulative-merge fixture, and the TLD-collapse fixtures (applies / does-not-apply). Risks added five-kit-resolution-miss-attribution, vendor-signal-integrity-false-positives, and test-corpus-volume-regression. Checklist Source-citation-check / Test corpus / Verification all rewritten for five-kit resolution, vendor-signal integrity, and the new fixture surfaces.
- 2026-05-04: Rebuttal addendum written against Codex's independent planning position. Conceded reuse of `libraries/citation-resolver-contract.md`, six-kit (not five-kit) resolver coverage including `disavow-rules`, named resolver diagnostics enum, enumerated claim-class scope, and `kit/fixtures/validation/<validator>/<case>/` fixture relocation. Pushed back on dropping the vendor-signal integrity pass and the [16] back-edit fixtures (tier-mixed-justified, tier-mixed-unjustified, cumulative-merge, tld-collapse-applies, tld-collapse-does-not-apply). Surfaced the pass-2 gating fork between the seed (blocking) and the live humanizer kit (advisory) and recommended Option A (add a [03] kit revision as Workstream G inside [13]). Adopted Codex's pass-2 response schema (`rule_id`, `severity`, `source_location`, `reason`, `suggested_rewrite`) and Codex's three explicit non-goals (no new framework, no parallel resolver, no model-judgment-only gate). Codex's rebuttal addendum was not read.
