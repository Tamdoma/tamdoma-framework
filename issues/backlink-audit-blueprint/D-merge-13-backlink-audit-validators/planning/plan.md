# Planning Plan — 13 backlink-audit-validators

## User Intent Snapshot

**Requested change.** Make the two contracts enforceable: source-citation check and anti-AI-smell check. Both run on both rendered reports independently. Both block the phase on violation. Ship a synthetic test corpus that exercises every failure mode and at least one clean-pass profile.

**Outcome sought.** `validation/source-citation-check` confirms every analytical claim in `report-team.md` and `report-client.md` resolves to the live six-kit citation namespace (`patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, `disavow-rules`). It hard-rejects the listed blog-folklore percentage strings ("Branded 35-55%", "Naked URL 15-25%", "Generic 5-15%", "Exact Match 5-15%") plus any other unsupported percentage-target benchmark. `validation/anti-ai-smell` runs both passes against both reports per the humanizer contract kit. Both reports must clear independently.

**Why this matters now.** Without validators, the structural integrity of the seed's contracts collapses at the last mile. The Buffalo run's first-pass blog-sourced "35-55%" benchmark is exactly what `source-citation-check` exists to prevent. The hand-driven AI-smell rewrite is exactly what `anti-ai-smell` exists to make automatic.

**Constraints and exclusions.**
- Both validators run on both reports. Skipping the team report from validation is a regression.
- Validator failures block the phase, not just warn.
- Anti-AI-smell runs two passes per report and records the second-pass note as a structured artifact.
- Test corpus includes at least one fixture per failure mode plus at least one clean-pass profile.
- Calibrate threshold values (left as TBD by [03]) using the test corpus.
- The validators must consume existing live skill contracts (`libraries/citation-resolver-contract.md`, `kit/humanizer-contract/INDEX.md`); do not invent parallel resolvers or rule frameworks.
- The anti-AI-smell validator must not contradict the humanizer kit text. Pass-1 rule severities track the kit verbatim; pass-2's blocking verdict comes from the validator's own self-prompt mechanism, not from re-reading the kit's pass-1 rules with stricter severity.

**Decision trigger.** Both consultants now agree the validator contracts, the resolver source-of-truth, the test corpus composition, the threshold calibration strategy, the pass-2 reconciliation, and the "both reports must clear independently" enforcement. User approves before I-draft.

## Scope

In scope:

- `subroutines/validation/source-citation-check` — runs against both reports; consumes the live six-kit resolver.
- `subroutines/validation/anti-ai-smell` — runs both passes against both reports; consumes the live humanizer kit.
- `kit/fixtures/validation/<validator>/<case>/` — synthetic profiles for failure-mode and clean-pass coverage, organized under the audit skill's existing fixture convention.
- Threshold calibration for [03]'s TBD thresholds using the corpus.
- Skill registration: both validators added to `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table.

Out of scope:

- Temporal-distribution-sanity check ([09]).
- Patent kit content ([02]).
- Humanizer kit content ([03]) — except the explicit pass-2 reconciliation note clarifying that the validator's self-prompt verdict is a separate mechanism from the kit's advisory pass-2 rules. No kit-text severity changes.
- Renderer logic ([12]).
- Promotion ([14]).
- End-to-end revalidation of [11], [15], [16] sibling workflows. The corpus may carry cross-issue fixtures, but only as proof that validators catch report-level leaks; not as a regression suite for sibling subroutines.

## Non-goals

- Do not validate disavow.txt. It's a different artifact with different rules ([11] owns it).
- Do not modify the kit content here. [13] consumes the kits, doesn't author them.
- Do not write a third validator beyond what the seed names.
- Do not introduce a new validator framework.
- Do not introduce a parallel citation resolver. Use the live `libraries/citation-resolver-contract.md`.
- Do not introduce a model-judgment-only gate for source-citation. The source-citation validator is mechanical (resolver diagnostics + pattern matches + claim-class scope). The model-judgment surface is confined to anti-AI-smell pass-2.

## Deliverables

### `source-citation-check` contract

```yaml
inputs:
  - path: <run>/report-team.md
  - path: <run>/report-client.md
  - resolver: libraries/citation-resolver-contract.md (six-kit shared)
  - kit_roots: patent-reference, data-studies, ahrefs-signal-reference,
               toxicity-rules, spam-signals, disavow-rules
  - source_data: [15] LinkGradeFinding[] for vendor-signal integrity check
contract:
  For each report:
    Parse final markdown with line numbers.
    Collect every inline citation key and every "## Sources" entry.

    resolution_pass:
      For each citation key:
        Resolve through the shared six-kit resolver.
        Surface every resolver diagnostic verbatim:
          MISSING_KEY, DUPLICATE_KEY, INDEX_ROW_MISSING_FILE,
          CITATION_STRING_MISMATCH, MISSING_CAVEAT_FIELD.
        On resolver failure: list all six kits attempted and the closest-match
        (Levenshtein distance) per kit so the analyst can identify whether the
        key was misspelled or the kit entry is missing.

    negative_rule_pass:
      Hard-reject string list:
        "Branded 35-55%"
        "Naked URL 15-25%"
        "Generic 5-15%"
        "Exact Match 5-15%"
      Hard-reject pattern: any "(\d+)\s*[-–]\s*(\d+)\s*%" within 5 tokens of
        "branded|naked|exact|generic|target|industry|standard|typical|recommended|ideal".
      Hard-reject rendered placeholder leakage: "{{UNRESOLVED CITATION:" or
        equivalent renderer placeholder strings.

    claim_class_pass:
      Inspect the closed set of enforceable claim classes for a local citation:
        - numeric claims (counts, ratios, percentages)
        - comparative claims ("higher than", "more than X")
        - risk labels ("toxic", "spammy", "high risk")
        - prescriptions ("should", "recommended", "must")
        - source statements ("studies show", "according to")
        - report-table rows asserting the above
      If a claim in this closed set lacks a local citation key: emit failure.
      Out-of-scope prose (narrative paragraphs without enforceable claim class)
      is not enforced.

    numeric_supportability_pass:
      Allowed numeric sources:
        - The run's findings.json (e.g. "Branded count: 137")
        - A kit-resolved data study (e.g. "n = 384,614")
        - A diff delta (e.g. "+12 anchors")
      Disallowed: percentage targets, "industry typical of X%", "should be at X%"
      patterns that survived the negative-rule pass without a kit citation.

    vendor_signal_integrity_pass:
      Match strings of the form "SS\s*[=:]\s*\d+" or "Spam Score\s*[=:]\s*\d+".
      For each match: cross-reference the link in [15]'s LinkGradeFinding[].
      If the source row's ahrefs_spam_score is null (ungraded): emit failure
        — the renderer claimed an SS value for a link [15] could not grade.
      If the source row's ahrefs_spam_score is non-null: pass.
      Scope: rendered unsupported vendor metric claims fail. This pass does NOT
      revalidate the grader, tier classifier, TLD-collapse logic, or cumulative
      disavow merge — those belong to [15], [16], [11].

  Both reports must clear independently. Run all passes on both reports;
  emit all failures; do not short-circuit. Phase fails if either report has any
  blocking finding.

output:
  - per-report structured failure record:
    target_report, line, case, matched_text, detail
  - structured pass artifact when no blocking findings

failure_modes:
  - team-report-resolver-diagnostic (block)
  - client-report-resolver-diagnostic (block)
  - team-report-folklore-percentage (block)
  - client-report-folklore-percentage (block)
  - team-report-unbound-target (block)
  - client-report-unbound-target (block)
  - team-report-uncited-claim (block)
  - client-report-uncited-claim (block)
  - team-report-vendor-signal-invented (block)
  - client-report-vendor-signal-invented (block)
  - team-report-placeholder-leak (block)
  - client-report-placeholder-leak (block)
```

### `anti-ai-smell` contract

```yaml
inputs:
  - path: <run>/report-team.md
  - path: <run>/report-client.md
  - kit: kit/humanizer-contract/INDEX.md
contract:
  For each report:
    pass_1_mechanical:
      Read kit/humanizer-contract/INDEX.md.
      For each rule where binds_to_pass == 1:
        Apply rule's detection list against report text.
        Severity == hard-fail and any hit: emit failure.
        Severity == density-capped and density > calibrated threshold: emit failure.
        Track per-rule hit counts for the structured failure report.
      Pass-1 severity tracks the kit verbatim. The validator does not promote
      kit-advisory severities into blocking severities.

    pass_2_self_prompted:
      Run an independent self-prompted reflection on the report text.
      This is a SEPARATE mechanism from re-reading the kit's pass-1 rules.
      Fixed prompt text (version-pinned in the subroutine contract):
        """
        Read the following report carefully. Identify any aspects of the prose
        that feel AI-generated. For each, classify by category and severity.
        Where possible, bind to a rule_id from kit/humanizer-contract/INDEX.md;
        leave rule_id null if the tell does not map cleanly to a kit rule.
        Return ONLY a JSON object with shape:
          {"tells": [{
            "rule_id": "<kit rule id or null>",
            "category": "<short category label>",
            "severity": "low|medium|high",
            "source_location": "<line range or quoted span>",
            "reason": "<why this reads as AI-generated>",
            "suggested_rewrite": "<optional rewrite sketch>"
          }, ...]}
        Do not include tells that the prose's domain (analytical SEO audit)
        makes necessary. Mark only tells that would feel out of place in a
        competent human analyst's writing.
        """
      Invocation: low temperature, structured output enforced.
      Response parsed against schema.
      Validator verdict (independent of kit pass-1 rule severities):
        Any tell with severity in {medium, high} blocks the phase.
        Low-severity tells are recorded but do not block.
      Write the structured note to <run>/pass-2-note-<audience>.md regardless
      of pass/fail so the audit trail captures even low-severity tells.

  Both reports must clear independently. Run pass-1 + pass-2 on both reports.
  Phase fails if either report fails either pass.

output:
  - <run>/pass-2-note-team.md
  - <run>/pass-2-note-client.md
  - structured per-report per-pass failure report

failure_modes:
  - team-pass-1-fail (block)
  - team-pass-2-fail (block on medium/high tells)
  - client-pass-1-fail (block)
  - client-pass-2-fail (block on medium/high tells)
```

### Test corpus (`kit/fixtures/validation/`)

```text
kit/fixtures/validation/
  INDEX.md                                    # corpus map: which fixture trips which rule
  source-citation-check/
    01-clean-both-reports/                    # both validators pass on both reports
    02-team-citation-miss/                    # team report key not in any kit
    03-client-citation-miss/                  # client report key not in any kit
    04-team-folklore-percentage/              # contains "Branded 35-55%"
    05-client-folklore-percentage/            # contains "Branded 35-55%"
    06-unsupported-target-range/              # "industry typical of 40%" without citation
    07-vague-attribution-no-resolution/       # "studies show" without kit binding
    08-ahrefs-kit-key/                        # exercises ahrefs-signal-reference resolution
    09-toxicity-kit-key/                      # exercises toxicity-rules resolution
    10-spam-signal-kit-key/                   # exercises spam-signals resolution
    11-disavow-kit-key/                       # exercises disavow-rules resolution (caveat banner)
    12-vendor-signal-invented/                # SS value rendered for ungraded link (null SS)
    13-vendor-signal-graded-allowed/          # SS value rendered for graded link (must pass)
    14-placeholder-leak/                      # "{{UNRESOLVED CITATION: ...}}" leakage
  anti-ai-smell/
    01-clean-both-reports/                    # both validators pass
    02-team-em-dash-density/                  # over em-dash density threshold
    03-client-em-dash-density/
    04-team-banned-words-density/             # "leverage", "showcase", "valuable" over threshold
    05-client-banned-words-density/
    06-team-chatbot-artifact/                 # "Let's dive in", "I hope this helps" (hard-fail)
    07-client-chatbot-artifact/
    08-team-knowledge-cutoff/                 # "as of [date]"
    09-client-promotional-tone/               # "groundbreaking", "indelible mark"
    10-pass-2-elegant-variation/              # cycles synonyms for one entity
    11-pass-2-flat-rhythm/                    # metronomic 25-word sentences
    12-pass-2-trailing-ing/                   # "...highlighting their significance"
    13-pass-2-low-severity-only/              # produces only low-severity tells (must NOT block)
  cross-cutting/
    # These fixtures prove validator behavior on rendered surfaces produced by
    # sibling subroutines. They DO NOT revalidate the sibling subroutines.
    grade-clean/                              # renderer must NOT trip vendor-signal integrity
    grade-critical-floor/                     # renderer renders critical-tier evidence
    grade-sponsored-not-overflagged/          # sponsored/UGC sample with SS<30; must NOT trip critical
    grade-ungraded/                           # null-SS profile; vendor-signal integrity must catch invented values
    tier-0-clean/                             # report carries no tier evidence; validators pass
    tier-1-exact-match/                       # tier-1 evidence rendered with patent_citation_keys; resolver passes
    tier-2-concat-fingerprint/                # tier-2 evidence rendered; resolver passes
    tier-3-direct-spam/                       # tier-3 evidence rendered; resolver passes
    tier-mixed-justified/                     # disavow-justification.status == "justified";
                                              # report carries normal disavow citation; resolver passes
    tier-mixed-unjustified/                   # status == "unjustified-with-override";
                                              # report carries caveat banner with disavow-rules citation;
                                              # resolver MUST resolve the caveat banner key
    cumulative-merge/                         # report references cumulative disavow file; resolver passes
    tld-collapse-applies/                     # report cites TLD-aggressive variant; resolver passes
    tld-collapse-does-not-apply/              # report does NOT cite TLD-aggressive; resolver passes
```

Each failure-mode fixture has at least one entry. Clean-pass fixture matches the production renderer's output against the canonical fixture from [05]. Cross-cutting fixtures prove the validators' resolver+integrity behavior on surfaces produced by sibling issues, not the sibling logic itself.

### Threshold calibration

```text
For each TBD threshold T in kit/humanizer-contract/rules/:
  T_failure = the value where the corresponding failure-mode fixture trips
  T_clean   = the value where the clean-pass fixture does NOT trip
  Set T = midpoint of [T_clean, T_failure], rounded sensibly.
  Append to the rule's "Threshold derivation" section:
    "Calibrated against kit/fixtures/validation/anti-ai-smell/<failure-fixture>
     (trips at density X) and kit/fixtures/validation/anti-ai-smell/01-clean-both-reports
     (passes at density Y). Set to <value>."
  If T_failure < T_clean (the rule cannot distinguish): escalate to [03]
  for rule revision (follow-on seed).
Implementation verification fails if any TBD remains in blocking rule frontmatter.
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Live `libraries/citation-resolver-contract.md` — six-kit shared resolver.
- Live `libraries/caveat-banner-contract.md` — drives `disavow-rules` resolution in rendered reports.
- Live `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md` ([02]).
- Live `kit/humanizer-contract/INDEX.md` ([03]) — pass-1 hard-fail and density-capped rules; pass-2 advisory rules.
- Live `kit/ahrefs-signal-reference/INDEX.md` ([15]).
- Live `kit/toxicity-rules/INDEX.md`, `kit/spam-signals/INDEX.md`, `kit/disavow-rules/INDEX.md` ([16], [11]).
- Live `report/render-team-report` and `report/render-client-report` — both already invoke the six-kit resolver pre-write.
- Live `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table — currently registers `validation/temporal-distribution-sanity` but not the two new validators.
- The Buffalo report (clean-pass reference for client report shape).
- A synthetic AI-smelly paragraph (one example in the seed: "showcases", "delve", "highlighting their significance" etc.).

## Findings

- Both validators bind to existing live skill contracts; they're consumers, not authors. The renderer-side resolver and the validator must share `libraries/citation-resolver-contract.md` so they cannot drift.
- The kit count is six, not five. `disavow-rules` is the sixth — the renderer's caveat banner resolves `disavow-justification-stance` through that namespace, and a validator that omits it will reject valid sibling-issue report content.
- A markdown-only validator cannot semantically prove arbitrary prose. The enforceable surface is a closed claim-class set: numeric, comparative, risk, prescription, source statement, table row. The seed's intent is preserved because the four blog-folklore strings, the unbound percentage-target pattern, and the vendor-signal integrity pass all live inside that closed set.
- The vendor-signal integrity pass is a real correctness gate that the resolver does not catch (no citation key on a fabricated value). Scope it narrowly to "rendered unsupported vendor metric claims fail," not "all [15]/[16] behavior revalidated here."
- Pass-2 produces a deterministic verdict only when the prompt is fixed text, the model invocation is bounded (low temperature, structured output), and the response is constrained to a schema. The validator's pass-2 verdict is an independent mechanism from the kit's pass-1 advisory rules.
- The test corpus is the calibration substrate. Every TBD threshold from [03] gets a concrete value during this sub-issue's implementation phase, with the calibration data point recorded in the rule file. Volume is a feature; the `INDEX.md` corpus map is what makes the volume manageable.
- Cross-cutting fixtures from [11], [15], [16] back-edits prove validator behavior on rendered surfaces those sibling issues produce. They do not impose [13] ownership of sibling regression suites.

## Judge synthesis

Both consultants converged on the same skeleton: two independent validator subroutines, registered on the live audit skill, both consuming live kit contracts, both running on both reports independently, with failures blocking the phase. The forks were tightening, not direction.

**Resolver source of truth.** Codex won. The audit skill ships `libraries/citation-resolver-contract.md` and the renderers already call into it. The validator must call into the same resolver and react to its diagnostic enum verbatim — duplicating resolver logic in [13] would drift. Claude conceded in rebuttal.

**Kit count and namespaces.** Codex won. The shared resolver covers six kits, not five — `disavow-rules` was missing from Claude's list and is required because the renderer's caveat banner resolves `disavow-justification-stance` through that namespace. Claude conceded in rebuttal.

**Resolver diagnostics.** Codex won. Surface the resolver's named diagnostics verbatim (`MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`) so analysts and downstream tooling can dispatch on the code. Claude's "emit failure with line number" was vague.

**Claim-class scope.** Codex won. "Every analytical claim" overstated what a markdown-only validator can prove. The enforceable surface is a closed set of claim classes (numeric, comparative, risk, prescription, source statement, table row). Out-of-scope prose is not enforced. The seed's intent survives because the negative rules, vendor-signal integrity, and folklore-percentage patterns all live inside the closed set.

**Fixture location.** Codex won. The audit skill already uses `kit/fixtures/<subroutine>/<case>/` with expected-output and verifier conventions. Validator fixtures live under `kit/fixtures/validation/<validator>/<case>/`. The seed's "test corpus" language survives as the conceptual deliverable; the on-disk path matches the existing convention.

**Vendor-signal integrity pass.** Merged. Claude pushed back to preserve the pass; Codex agreed in rebuttal but narrowed the scope. Final scope: only invented values (rendered SS where source SS is null) hard-fail. Rendered SS values for graded links pass. The pass does NOT revalidate the grader, tier classifier, TLD-collapse logic, or cumulative disavow merge.

**[16] back-edit fixtures.** Merged. Claude pushed back to preserve the fixture surface; Codex agreed in rebuttal but reframed them as cross-cutting validator-leak fixtures, not sibling regression suites. Final placement: `kit/fixtures/validation/cross-cutting/` with explicit "validators catch report leaks; sibling logic is not revalidated here" framing.

**Pass-2 gating fork (the most consequential synthesis).** Merged via Codex's clean split. The seed mandates pass-2 blocks. The live humanizer kit says advisory pass-2 rules do not block phase completion. Claude proposed a [03] kit revision (Option A in rebuttal); Codex offered a more elegant alternative — distinguish two mechanisms:

- The kit's pass-1 rules (binds_to_pass == 1) drive pass-1 detection. Their severities track the kit verbatim. The validator does not promote kit-advisory severities into blocking severities.
- The validator's pass-2 is a SEPARATE mechanism: a self-prompted reflection that produces an independent structured verdict. The validator's verdict blocks on medium/high tells. It does not re-read the kit's pass-1 rules with stricter severity.

This split avoids contradicting the kit text (the kit's advisory rules remain advisory in pass-1) while still honoring the seed's requirement that pass-2 blocks (the validator's self-prompt verdict is the blocking mechanism). It also avoids cross-issue scope creep (no [03] revision required). The merged plan adopts this split. Codex won the formulation; Claude's underlying concern (pass-2 must block) is preserved.

**Pass-2 schema.** Merged. Codex's `rule_id` discipline is adopted, with the addition that `rule_id` is optional (null when the tell does not map to a kit rule). Severity is the model's own structured output, independent of kit `failure_output.blocks_phase`. The validator's blocking decision is "severity in {medium, high} blocks." Schema fields: `rule_id (optional)`, `category`, `severity`, `source_location`, `reason`, `suggested_rewrite (optional)`.

**Explicit non-goals.** Merged. Codex's three non-goals (no new framework, no parallel resolver, no model-judgment-only gate) are added to the brief.

## Decision

Adopt the merged plan above. The validator contracts, fixture layout, threshold calibration discipline, vendor-signal integrity scope, and pass-2 reconciliation are all resolved. There is no remaining decision fork that requires a user choice. The brief is ready for I-draft once the user approves.

## Dependencies

- `libraries/citation-resolver-contract.md` (live; consumed read-only).
- `libraries/caveat-banner-contract.md` (live; consumed indirectly via the resolver).
- `kit/humanizer-contract/INDEX.md` (live; consumed for pass-1 rules and for pass-2 `rule_id` taxonomy).
- `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md`, `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, `kit/spam-signals/INDEX.md`, `kit/disavow-rules/INDEX.md` (live; consumed via resolver).
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (live; modified to register the two new validation leaves).
- `[15]`'s `LinkGradeFinding[]` source data (live; consumed for vendor-signal integrity cross-reference).

## Detailed checklist

### Workstream A — `source-citation-check` subroutine

- [ ] Create `subroutines/validation/source-citation-check/SUBROUTINE.md` with the contract above.
- [ ] Validator calls `libraries/citation-resolver-contract.md`; does NOT reimplement resolution.
- [ ] Resolver covers all six kits in declaration order: `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, `disavow-rules`.
- [ ] Resolver diagnostics surfaced verbatim: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`.
- [ ] Failure messages on resolver miss include all six kits attempted plus closest-match (Levenshtein) per kit.
- [ ] Hard-reject string list documented (4 folklore strings).
- [ ] Hard-reject percentage-pattern regex with keyword proximity (`branded|naked|exact|generic|target|industry|standard|typical|recommended|ideal`).
- [ ] Hard-reject placeholder leakage strings (`{{UNRESOLVED CITATION:` etc.).
- [ ] Claim-class enforcement scoped to closed set (numeric, comparative, risk, prescription, source statement, table row); narrative prose not enforced.
- [ ] Numeric supportability pass: allowed sources documented; disallowed patterns documented.
- [ ] Vendor-signal integrity pass: matches `SS=N` / `Spam Score=N` patterns; cross-references [15]'s `LinkGradeFinding[]`; hard-fails on invented values (source SS is null); allows graded values.
- [ ] Vendor-signal integrity pass scope explicitly limited to rendered claim verification; does NOT revalidate grader, tier classifier, TLD-collapse, or cumulative disavow merge.
- [ ] Both reports validated independently; "run all, emit all," not fail-fast.
- [ ] Failure record schema: `target_report`, `line`, `case`, `matched_text`, `detail`.
- [ ] Structured pass artifact emitted when no blocking findings.

### Workstream B — `anti-ai-smell` subroutine

- [ ] Create `subroutines/validation/anti-ai-smell/SUBROUTINE.md` with the contract above.
- [ ] Validator loads pass-1 rules from `kit/humanizer-contract/INDEX.md`.
- [ ] Pass-1 rule severities track the kit verbatim; the validator does NOT promote advisory severities into blocking severities.
- [ ] Pass-1 hard-fail rules: emit failure on any hit.
- [ ] Pass-1 density-capped rules: emit failure when density > calibrated threshold; cumulative-signals caveat included in blocking output.
- [ ] Pass-2 prompt text version-pinned in the subroutine contract.
- [ ] Pass-2 invocation: low temperature, structured output enforced.
- [ ] Pass-2 response schema enforced: `rule_id (optional)`, `category`, `severity`, `source_location`, `reason`, `suggested_rewrite (optional)`.
- [ ] Pass-2 verdict is an independent mechanism from kit pass-1 rule severities.
- [ ] Pass-2 blocking decision: any tell with severity in `{medium, high}` blocks the phase; low-severity tells are recorded but do not block.
- [ ] Pass-2 note files written to `<run>/pass-2-note-team.md` and `<run>/pass-2-note-client.md` regardless of pass/fail (full audit trail).
- [ ] Both reports validated independently; pass-1 and pass-2 both run on both reports.

### Workstream C — Test corpus

- [ ] Create `kit/fixtures/validation/INDEX.md` enumerating all fixtures with failure-mode coverage.
- [ ] Source-citation fixtures (14 entries from the corpus tree above), one per failure mode plus clean-pass.
- [ ] Anti-AI-smell fixtures (13 entries), including a low-severity-only fixture that must NOT block.
- [ ] Cross-cutting fixtures (12 entries) framed as validator-leak proofs, not sibling regression suites.
- [ ] Each fixture includes: input report file(s), expected validator verdict, expected structured failure record (or pass artifact).
- [ ] Verifier scripts located beside fixtures per audit-skill convention.
- [ ] No parallel `kit/test-corpus/` tree created; the fixture root is the existing `kit/fixtures/` convention.

### Workstream D — Threshold calibration

- [ ] For each TBD threshold in `kit/humanizer-contract/rules/`: calibrate against the failure-mode fixture and the clean-pass fixture; set midpoint value.
- [ ] Each calibrated rule records the calibration data point in its "Threshold derivation" section: failure fixture path + trip density, clean fixture path + non-trip density, selected value.
- [ ] No `TBD` remains in any density-capped rule frontmatter after this sub-issue lands.
- [ ] If a threshold cannot satisfy both conditions: escalate to [03] for rule revision as a follow-on seed; do NOT ship a brittle threshold.

### Workstream E — Skill registration

- [ ] Add `validation/source-citation-check` and `validation/anti-ai-smell` to `.claude/skills/test-audit-backlink-portfolio/SKILL.md` dispatch table.
- [ ] Both validators are explicit analysis-phase targets until [14] wires the full analysis sequence.
- [ ] Run `meta-update-skill-subroutines` to refresh registration.

### Workstream F — Verification

- [ ] Both validators clear on clean-pass corpus fixtures (`source-citation-check/01-clean-both-reports/`, `anti-ai-smell/01-clean-both-reports/`, `cross-cutting/grade-clean/`, `cross-cutting/tier-0-clean/`).
- [ ] Each failure-mode fixture trips its expected validator and only its expected validator.
- [ ] Source-citation rejects all four blog-folklore strings on both reports.
- [ ] Source-citation resolves citation keys across all six kits; failure on miss in any kit.
- [ ] Source-citation rejects the unbound percentage-target pattern with the keyword-proximity rule.
- [ ] Source-citation enforces the closed claim-class set; out-of-scope prose is not flagged.
- [ ] Source-citation rejects renderer placeholder leakage.
- [ ] Vendor-signal integrity pass: `cross-cutting/grade-ungraded/` fixture's rendered invented SS values hard-fail; `cross-cutting/grade-clean/` and `cross-cutting/grade-critical-floor/` rendered SS values pass.
- [ ] Cross-cutting tier fixtures: tier-1/2/3 evidence resolves through `toxicity-rules` and `spam-signals` namespaces; tier-0 produces no tier evidence.
- [ ] `cross-cutting/tier-mixed-justified/`: caveat banner absent; resolver passes.
- [ ] `cross-cutting/tier-mixed-unjustified/`: caveat banner present; `disavow-rules` namespace resolves the caveat key.
- [ ] `cross-cutting/cumulative-merge/`: report references the cumulative disavow file via a resolvable citation key.
- [ ] `cross-cutting/tld-collapse-applies/` and `tld-collapse-does-not-apply/`: report citations resolve in both cases.
- [ ] Anti-AI-smell pass-1 fails on hard-fail and over-density fixtures; pass-1 severities track the kit verbatim.
- [ ] Anti-AI-smell pass-2 blocks on medium/high tell fixtures; low-severity-only fixture does NOT block.
- [ ] Pass-2 notes written to expected paths regardless of pass/fail.
- [ ] One report's failure does not mask the other report's evaluation; both reports always run.

### Workstream G — Pass-2 reconciliation note

- [ ] `subroutines/validation/anti-ai-smell/SUBROUTINE.md` includes an explicit "Reconciliation with kit" section documenting that pass-1 severities track the kit verbatim and that pass-2's blocking verdict comes from the validator's independent self-prompt mechanism.
- [ ] The kit text (`kit/humanizer-contract/INDEX.md`) is NOT modified by [13]. Pass-2 advisory rules in the kit remain advisory.
- [ ] If a future maintainer wants the kit to mark pass-2 rules as blocking, that change goes to [03] as a follow-on, not [13].

### Workstream H — Sign-off prerequisites

- [ ] Both consultants agree the validator contracts and corpus composition.
- [ ] Both consultants agree the pass-2 reconciliation (validator's self-prompt verdict blocks; kit advisory rules unchanged).
- [ ] Both consultants agree the threshold calibration discipline.
- [ ] User approves before I-draft.

## Acceptance criteria

This sub-issue lands when:

1. Both validators exist under `subroutines/validation/` and are registered in the audit skill's dispatch table.
2. `source-citation-check` consumes the live six-kit shared resolver and surfaces resolver diagnostics verbatim.
3. `source-citation-check` rejects the four blog-folklore percentage strings unconditionally and the unbound percentage-target pattern with keyword proximity.
4. `source-citation-check` enforces the closed claim-class set; out-of-scope narrative prose is not enforced.
5. `source-citation-check` runs the vendor-signal integrity pass and hard-fails only on invented (null-source) SS values.
6. `anti-ai-smell` runs both passes against both reports.
7. Pass-1 severities track the live humanizer kit verbatim; the validator does not contradict the kit.
8. Pass-2 produces a structured note bound to the agreed schema and blocks on medium/high tells via its own self-prompt mechanism (not by re-reading kit pass-1 rules).
9. Test corpus exists under `kit/fixtures/validation/` with one fixture per failure mode plus clean-pass and cross-cutting fixtures.
10. All TBD thresholds in the humanizer kit are calibrated and documented; no TBD remains.
11. Validator failures block the phase, not just warn.
12. Both reports clear independently; "run all, emit all" — failure on one does not mask the other.

## Done means

The blueprint refuses to promote a report containing folklore percentages, unsupported target benchmarks, uncited enforceable claims, invented vendor-signal values, renderer placeholder leakage, kit-defined hard-fail prose tells, over-threshold density violations, or self-prompt-detected medium/high AI tells. Future maintainers can extend the test corpus and recalibrate thresholds without restructuring the validators or contradicting the kit text.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. `source-citation-check` resolution pass extends to `kit/ahrefs-signal-reference/INDEX.md` — citations to ahrefs-ss-spec, ahrefs-link-type-spec, ahrefs-dr-spec, ahrefs-traffic-spec, ahrefs-ss-availability-note, google-link-attributes must all resolve. Test corpus adds: `grade-clean/`, `grade-critical-floor/` (SS >= 70 links seeded), `grade-sponsored-not-overflagged/` (sponsored/UGC sample that should not trip critical), `grade-ungraded/` (null-SS profile). Validator confirms no invented SS values appear in any rendered report.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Three additions: (1) `source-citation-check` resolution pass extends to `kit/toxicity-rules/INDEX.md` (tier_id → patent_citation_keys) and `kit/spam-signals/INDEX.md`. Citations to tier-0, tier-1, tier-2, tier-3, plus spam-vendor-tokens, telegram-patterns, generic-anchors must all resolve. (2) Test corpus adds: `tier-0-clean/`, `tier-1-exact-match/`, `tier-2-concat-fingerprint/`, `tier-3-direct-spam/`, `tier-mixed-justified/`, `tier-mixed-unjustified/`, `cumulative-merge/`, `tld-collapse-applies/`, `tld-collapse-does-not-apply/`. (3) Validators confirm tier rendering, justification banner behavior, cumulative disavow union, and TLD-collapse rendering at the report-leak level (not full sibling-subroutine revalidation).
- 2026-05-04: Planning synthesis. Both consultant independent positions plus both rebuttals merged into one coherent decision brief. Resolver source-of-truth is the live `libraries/citation-resolver-contract.md` (six kits including `disavow-rules`). Resolver diagnostics surface the named enum verbatim. Claim-class scope constrained to a closed set. Fixture root relocated to `kit/fixtures/validation/<validator>/<case>/` with a `cross-cutting/` subdirectory for [11]/[15]/[16] back-edit fixtures framed as validator-leak proofs. Pass-2 reconciliation adopts Codex's clean split: pass-1 severities track the kit verbatim; pass-2's blocking verdict comes from the validator's independent self-prompt mechanism with severity in `{medium, high}` blocking. Pass-2 schema adopts `rule_id (optional)`, `category`, `severity`, `source_location`, `reason`, `suggested_rewrite (optional)`. Vendor-signal integrity pass preserved with narrowed scope (only invented null-source SS values fail). Three explicit non-goals added (no new framework, no parallel resolver, no model-judgment-only gate). No unresolved decision fork remains; awaiting user approval to advance to I-draft.
