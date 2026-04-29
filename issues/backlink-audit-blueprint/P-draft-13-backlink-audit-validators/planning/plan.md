# Planning Plan — 13 backlink-audit-validators

## User Intent Snapshot

**Requested change.** Make the two contracts enforceable: source-citation check and anti-AI-smell check. Both run on both rendered reports independently. Both block the phase on violation. Ship a synthetic test corpus that exercises every failure mode and at least one clean-pass profile.

**Outcome sought.** `validation/source-citation-check` confirms every analytical claim in `report-team.md` and `report-client.md` resolves to `kit/patent-reference/` or `kit/data-studies/`. It hard-rejects the listed blog-folklore percentage strings ("Branded 35-55%", "Naked URL 15-25%", "Generic 5-15%", "Exact Match 5-15%") plus any other unsupported percentage-target benchmark. `validation/anti-ai-smell` runs both passes against both reports per the humanizer contract kit. Both reports must clear independently.

**Why this matters now.** Without validators, the structural integrity of the seed's contracts collapses at the last mile. The Buffalo run's first-pass blog-sourced "35-55%" benchmark is exactly what `source-citation-check` exists to prevent. The hand-driven AI-smell rewrite is exactly what `anti-ai-smell` exists to make automatic.

**Constraints and exclusions.**
- Both validators run on both reports. Skipping the team report from validation is a regression.
- Validator failures block the phase, not just warn.
- Anti-AI-smell runs two passes per report and records the second-pass note as a structured artifact.
- Test corpus includes at least one fixture per failure mode plus at least one clean-pass profile.
- Calibrate threshold values (left as TBD by [03]) using the test corpus.

**Decision trigger.** Both consultants agree the validator contracts, the test corpus composition, the threshold calibration strategy, and the "both reports must clear independently" enforcement. User approves before I-draft.

## Scope

In scope:

- `subroutines/validation/source-citation-check` — runs against both reports.
- `subroutines/validation/anti-ai-smell` — runs both passes against both reports.
- `kit/test-corpus/` — synthetic profiles for failure-mode and clean-pass coverage.
- Threshold calibration for [03]'s TBD thresholds.

Out of scope:

- Temporal-distribution-sanity check ([09]).
- Patent kit content ([02]).
- Humanizer kit content ([03]).
- Renderer logic ([12]).
- Promotion ([14]).

## Non-goals

- Do not validate disavow.txt. It's a different artifact with different rules.
- Do not modify the kit content here. [13] consumes the kits, doesn't author them.
- Do not write a third validator beyond what the seed names.

## Deliverables

**`source-citation-check` contract:**

```yaml
inputs:
  - path: <run>/report-team.md
  - path: <run>/report-client.md
  - kit: kit/patent-reference/INDEX.md
  - kit: kit/data-studies/INDEX.md
contract:
  For each report:
    Parse markdown. Extract every citation string and every claim.
    For each citation: resolve through INDEX. Hard-fail on resolution miss.
    For each numeric claim with units (%, ratio, count): check supportability.
      Strings hard-rejected unconditionally:
        "Branded 35-55%"
        "Naked URL 15-25%"
        "Generic 5-15%"
        "Exact Match 5-15%"
        any "[X-Y]%" pattern asserted as a target/benchmark unbound to a kit citation
      Strings allowed:
        Numbers from the run's own findings (e.g. "Branded count: 137")
        Numbers from a kit-resolved data study (e.g. "n = 384,614")
        Diff deltas (e.g. "+12 anchors")
    Both reports must clear independently. If either fails, the phase fails.
output:
  - structured failure report per report, with line-numbered hits
failure_modes:
  - team-report-citation-miss (block)
  - client-report-citation-miss (block)
  - team-report-folklore-percentage (block)
  - client-report-folklore-percentage (block)
```

**`anti-ai-smell` contract:**

```yaml
inputs:
  - path: <run>/report-team.md
  - path: <run>/report-client.md
  - kit: kit/humanizer-contract/INDEX.md
contract:
  For each report:
    Pass 1 (mechanical):
      For each rule in INDEX.md where binds_to_pass == 1:
        Apply rule's detection list against report text.
        If hard-fail rule and any hit: phase fails.
        If density-capped rule and density > threshold: phase fails.
      Threshold values resolved from kit (concrete after calibration) or kit-default.
    Pass 2 (self-prompted):
      Self-prompt the report text: "What makes this still feel AI generated?"
      Record the answer as a structured note alongside deliverable: pass-2-note-team.md or pass-2-note-client.md.
      If pass 2 returns ANY tells beyond noise: phase fails.
  Both reports must clear independently.
output:
  - <run>/pass-2-note-team.md
  - <run>/pass-2-note-client.md
  - structured failure report per report and per pass
failure_modes:
  - team-pass-1-fail (block)
  - team-pass-2-fail (block)
  - client-pass-1-fail (block)
  - client-pass-2-fail (block)
```

**Test corpus** (`kit/test-corpus/`):

```
kit/test-corpus/
  README.md                          # corpus map: which fixture trips which rule
  clean-pass/
    report-team.md                   # representative clean team report
    report-client.md                 # representative clean client report
    expected: both validators pass
  citation-miss/
    report-team.md                   # contains a citation_key that doesn't resolve
    expected: source-citation-check fails on team report
  client-percent-leak/
    report-client.md                 # contains "Branded 35-55%" string
    expected: source-citation-check fails on client report
  team-em-dash-density/
    report-team.md                   # over em-dash density threshold
    expected: anti-ai-smell pass-1 fails on team report
  client-banned-words/
    report-client.md                 # over banned-word density threshold
    expected: anti-ai-smell pass-1 fails on client report
  client-chatbot-artifact/
    report-client.md                 # contains "Let's dive in" and "I hope this helps"
    expected: anti-ai-smell pass-1 hard-fails on client report
  pass-2-tell/
    report-client.md                 # passes pass-1 but contains a subtle AI-tell
    expected: anti-ai-smell pass-2 fails on client report
  ...
```

Each failure-mode fixture has at least one entry. Clean-pass fixture matches the production renderer's output against the canonical fixture from [05].

**Threshold calibration:**

```
For each TBD threshold in kit/humanizer-contract/rules/:
  Run anti-ai-smell pass 1 against clean-pass fixture: must NOT trigger.
  Run anti-ai-smell pass 1 against the corresponding failure-mode fixture: MUST trigger.
  Set threshold so both conditions hold.
  Document the calibration data point in the rule's "Threshold derivation" section.
```

If a threshold cannot satisfy both conditions, the rule needs revision (escalate to [03] as a follow-on seed).

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md` ([02]).
- `kit/humanizer-contract/INDEX.md` ([03]).
- The Buffalo report (clean-pass reference for client report shape).
- A synthetic AI-smelly paragraph (one example in the seed: "showcases", "delve", "highlighting their significance" etc.).

## Findings (initial)

- Both validators bind to existing kits; they're consumers, not authors.
- The test corpus is the most labor-intensive deliverable. It must include enough fixtures that future maintainers can re-calibrate without inventing new test inputs.
- Pass-2 is a self-prompted reflection that must be reproducible enough to be a CI gate. Recommend the prompt is fixed text, the model invocation is deterministic, and the output is matched against a small structured schema (returns a list of "tells" with severity).

## Decision framing

Three real decisions:

1. **How does pass-2 produce a deterministic verdict?** Recommend: fixed prompt, fixed model invocation, output schema constrains response to `{"tells": [{"category": "...", "severity": "low|medium|high", "evidence": "..."}, ...]}`. If `tells` array contains any entry with severity >= medium, the pass fails. Low-severity tells are recorded but do not block.

2. **Test corpus scope.** Recommend at least one fixture per validator failure mode (12+ fixtures). The kit's `README.md` enumerates them so a maintainer can add a new fixture without losing track.

3. **Threshold calibration discipline.** Recommend calibration is part of the implementation phase: each TBD threshold gets a concrete value during [13]'s implementation, with the calibration data point recorded in the rule file. Don't ship TBD thresholds.

## Detailed checklist

**Workstream A — Source-citation validator.**
- [ ] `subroutines/validation/source-citation-check/SUBROUTINE.md` — parsing rules, resolution logic, blog-folklore string list, percentage-pattern detection.
- [ ] Both reports validated independently.

**Workstream B — Anti-AI-smell validator.**
- [ ] `subroutines/validation/anti-ai-smell/SUBROUTINE.md` — pass 1 mechanical, pass 2 self-prompted.
- [ ] Pass 2 prompt text fixed and version-pinned.
- [ ] Pass 2 output schema enforced.

**Workstream C — Test corpus.**
- [ ] `kit/test-corpus/README.md` — corpus map.
- [ ] One fixture per failure mode (citation miss, percentage leak, em-dash density, banned-word density, chatbot artifact, pass-2 tell, etc.).
- [ ] Clean-pass fixture for both reports.

**Workstream D — Threshold calibration.**
- [ ] For each TBD threshold in [03]'s rule files: calibrate against corpus, record value, document calibration data point.
- [ ] No TBD remains in shipped rule files.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register both validators.

**Workstream F — Verification.**
- [ ] Both validators pass on clean-pass fixture.
- [ ] Each failure-mode fixture trips its expected validator.
- [ ] Both reports validated independently — failure on one does not mask passes on the other.
- [ ] Pass-2 produces structured note files at `<run>/pass-2-note-team.md` and `<run>/pass-2-note-client.md`.

## Acceptance criteria

This sub-issue lands when:

1. Both validators exist under `subroutines/validation/` and are registered.
2. Source-citation-check rejects the four blog-folklore percentage strings unconditionally.
3. Anti-AI-smell runs both passes against both reports.
4. Pass-2 produces structured notes alongside deliverables.
5. Test corpus exists with one fixture per failure mode plus a clean-pass fixture.
6. All TBD thresholds in the humanizer kit are calibrated and documented.
7. Validator failures block the phase, not just warn.

## Done means

The blueprint refuses to promote a report containing folklore percentages or AI-smell prose. Future maintainers can extend the test corpus and recalibrate thresholds without restructuring the validators.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. `source-citation-check` resolution pass extends to `kit/ahrefs-signal-reference/INDEX.md` — citations to ahrefs-ss-spec, ahrefs-link-type-spec, ahrefs-dr-spec, ahrefs-traffic-spec, ahrefs-ss-availability-note, google-link-attributes must all resolve. Test corpus adds: `grade-clean/`, `grade-critical-floor/` (SS >= 70 links seeded), `grade-sponsored-not-overflagged/` (sponsored/UGC sample that should not trip critical), `grade-ungraded/` (null-SS profile). Validator confirms no invented SS values appear in any rendered report.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Three additions: (1) `source-citation-check` resolution pass extends to `kit/toxicity-rules/INDEX.md` (tier_id → patent_citation_keys) and `kit/spam-signals/INDEX.md`. Citations to tier-0, tier-1, tier-2, tier-3, plus spam-vendor-tokens, telegram-patterns, generic-anchors must all resolve. (2) Test corpus adds: `tier-0-clean/` (pure baseline; classifier emits all rows as Tier 0), `tier-1-exact-match/` (exact-match keyword anchors at scale; expected: classifier emits Tier 1 rows; disavow builder includes them after corroboration), `tier-2-concat-fingerprint/` (programmatic concatenation patterns; expected: classifier emits Tier 2 rows), `tier-3-direct-spam/` (Telegram + vendor-blurb + body-scrape mix; expected: classifier emits Tier 3 rows; disavow builder includes them on tier alone), `tier-mixed-justified/` (full mix with `manifest.disavow_justification.status == "justified"`; expected: disavow files generated normally), `tier-mixed-unjustified/` (full mix with status=`unjustified-with-override`; expected: disavow files generated WITH explicit caveat banner in headers; renderer caveat banner verified), `cumulative-merge/` (simulated second run with prior canonical pack's disavow.txt; expected: cumulative file unions correctly; dedup verified). (3) Validators confirm: tier assignments match seeded fixture composition; patent citation_keys resolve through [02]; the disavow files (per-domain, TLD-aggressive, cumulative) all produce when toxicity is present and produce header-only when toxicity is absent. The TLD-aggressive variant requires its own corpus entry (`tld-collapse-applies/` with 5+ toxic roots on a synthetic `.test-pbn` TLD at ≥95% toxic share, plus `tld-collapse-does-not-apply/` with mixed roots on `.com` that must NOT collapse).
