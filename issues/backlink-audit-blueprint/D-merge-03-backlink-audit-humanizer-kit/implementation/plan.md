# Implementation Plan — 03 backlink-audit-humanizer-kit

## Inherited Intent Snapshot

**Requested change.** Land the structured anti-AI-smell contract as a stable, citeable kit at `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`, registered as a first-class kit resolver alongside `patent-reference` and `data-studies`, so the validator subroutine in [13] can bind to a real contract instead of opinion.

**Execution outcome sought.** Every artifact described by the synthesized planning decision exists on disk in the kit folder, with stable frontmatter, a parseable per-resolver INDEX, a verbatim cumulative-signals caveat reachable from INDEX and from each density-capped rule's failure output, and a bibliography that marks source roles. `blader/humanizer` is mirrored with MIT attribution and a pinned commit SHA. Wikipedia is summarised at a captured oldid. Every threshold the seed leaves qualitative is encoded `state: requires-calibration` with `TBD` numeric fields. The kit is consumable by [13] without further structural changes.

**Why this implementation matters now.** The Buffalo Exterminators run had to be hand-driven through an AI-smell rewrite pass. Without this kit on disk, every future run repeats that hand work and produces inconsistent results. [13] cannot land without [03]. The planning synthesis is settled; the work is to execute the contract package without transcription drift, schema drift, or routing drift.

**Constraints and exclusions.**
- Do not implement the validator subroutine. That belongs to [13].
- Do not write threshold numeric values into `requires-calibration` rules. [13] resolves those against the [05] fixture corpus and the Buffalo report.
- Do not generate fixtures, calibration data, or test prose.
- Do not edit `blader/humanizer` source content.
- **Do not modify any committed script in this issue, including `kit-smoke-check.py`.** The planning decision's exclusion text ("No validator implementation, scripts, generated fixtures, or calibration logic in this issue") is read literally. Schema-shape assertions land as acceptance criteria and as close-out verification commands the implementer runs and reports, not as a committed script extension. A separate downstream issue extends `kit-smoke-check.py` to cover `humanizer-contract`.
- Do not mark advisory rules as blocking.
- Do not add per-rule rows to the root `kit/INDEX.md`. Only the resolver entry lands at the root level (the existing smoke check forbids per-entry duplication; that rule extends to humanizer-contract by precedent).
- Do not register `humanizer-contract` in the root INDEX before its per-resolver INDEX exists. Registering first creates a transient state where the smoke check fails on a missing file.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Match existing kit precedent (per-entry files, per-resolver INDEX with parseable resolver block, root INDEX with 3-column registration row, smoke-check-as-maintenance-entry pattern). Do not introduce new file shapes, new section types in the root INDEX, parallel verifiers, or commit-shape contracts.

**Execution trigger.** User approves this implementation plan. Issue advances `I-synth -> I-ready`. A separate `implement-issue` cycle then executes the ordered steps below.

## Implementation Scope

In scope (artifact creation):

- `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/SKILL.md` — mirror of `blader/humanizer` SKILL.md.
- `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` — version-pinned Wikipedia essay summary.
- `kit/humanizer-contract/caveat.md` — cumulative-signals caveat verbatim.
- `kit/humanizer-contract/exceptions.md` — `compound-date-range` named exception.
- `kit/humanizer-contract/rules/em-dash.md`, `banned-words.md`, `formulaic-sentences.md`, `promotional-tone.md`, `vague-attribution.md`, `hedging.md`, `formatting-tells.md`, `chatbot-artifacts.md`, `knowledge-cutoff.md`, `filler-substitutions.md`.
- `kit/humanizer-contract/heuristics/voice-and-rhythm.md`.
- `kit/humanizer-contract/two-pass-audit.md`.
- `kit/humanizer-contract/bibliography.md`.
- `kit/humanizer-contract/INDEX.md` — per-resolver INDEX with human table + fenced YAML resolver block + severity contract + pass contract + cumulative-signals caveat section.
- One row added to `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` registering `humanizer-contract` (3-column format match).

Out of scope:

- Validator subroutine (belongs to [13]).
- Patent kit (belongs to [02]).
- Disavow rules kit (belongs to [11]).
- Threshold calibration, fixture generation, test-corpus authoring (belong to [13] and [05]).
- Modifications to `kit-smoke-check.py` (belongs to a downstream housekeeping issue).
- Modifications to any file under `.claude/skills/test-audit-backlink-portfolio/subroutines/`, `libraries/`, `docs/`, or `SKILL.md`.

## Non-goals

- Do not turn the contract into a brittle banlist. The cumulative-signals caveat must stay verbatim and reachable.
- Do not invent threshold numbers. Every threshold the seed does not specify stays `state: requires-calibration` with `TBD` numeric fields.
- Do not depend on commit shape. Per-rule commits are recommended for review, but verification is enforced at close-out and does not require any specific commit cadence.
- Do not blur the supporting-commentary boundary. Detection-list grounding cites only `primary-contract`, `source-of-record`, or `parent-seed` entries. `supporting-commentary` may appear only in `## Why this rule exists` sections as mechanism explanation, never as detection-list authority.
- Do not introduce a parallel verifier (TypeScript, bun, or otherwise).

## Deliverables

Each rule file follows the planning-decision schema:

```yaml
---
rule_id: em-dash
category: punctuation-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: requires-calibration
  per_thousand_words: TBD
  per_paragraph: TBD
exceptions:
  - compound-date-range
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---
```

Body sections (required, planning-inherited):

- `## Rule statement` — verbatim or paraphrased rule from the seed with attribution.
- `## Why this rule exists` — mechanism. Supporting-commentary citations may appear here.
- `## Detection list` — specific tokens, patterns, or regexes. Verbatim from the seed.
- `## Threshold derivation` — `seed | blader/humanizer | wikipedia | requires-calibration` plus the named source block (parent-seed line range, blader/humanizer SKILL.md section, or Wikipedia essay section).
- `## Failure mode` — human-readable description. Binding contract lives in frontmatter; body prose is for maintainers.

Severity vocabulary (operational contracts):

- `hard-fail`: any match blocks the phase. `threshold.state: not_applicable`. No numeric threshold fields. `failure_output.blocks_phase: true`.
- `density-capped`: matches block only when threshold is exceeded. `threshold.state in {seeded, external-source, requires-calibration}`. `failure_output.blocks_phase: true`. `failure_output.references_caveat: true`.
- `advisory`: never blocks pass 1. Surfaces as evidence in pass-2 structured note. `binds_to_pass: 2`. `failure_output.blocks_phase: false`.

Pass binding (structural):

- Pass 1: mechanical rule application. All hard-fail and density-capped rules.
- Pass 2: self-prompted "what makes this still feel AI generated?" review. Advisory rules surface here. Pass-2 hits supply evidence for the structured note and never gate the deliverable.

Per-resolver `INDEX.md` shape:

- Human-readable markdown table: `rule_id | category | severity | pass | file`.
- Fenced YAML resolver block with the same fields plus `threshold.state` and `failure_output.blocks_phase`.
- `## Severity contract` and `## Pass contract` sections.
- `## Cumulative-signals caveat` section — caveat text byte-equal to `caveat.md`.

Top-level kit registration:

- One row in `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`: `| humanizer-contract | humanizer-contract/INDEX.md | humanizer_contract |`. 3-column format. No new section. No per-rule duplication.

## Risks

**Verification gap risk (the central tradeoff).**
- The planning exclusion forbids modifying `kit-smoke-check.py` in [03]. That means structural assertions (severity vocabulary, threshold-state vocabulary, INDEX/YAML parity, rule_id uniqueness, exception name reachability, caveat byte equality) are not enforced by the kit's existing maintenance check after [03] lands. Future maintainers can add an 11th rule, run the smoke check, see `kit smoke check passed`, and ship without their addition being structurally validated.
- Mitigation: (a) close-out verification commands run by the implementer at the end of [03] catch any defects in the as-shipped artifacts; (b) acceptance criteria #6, #7, #8, #9 below encode the assertion content as a maintainer contract; (c) addendum log includes an explicit follow-up note pointing to a downstream housekeeping issue that extends `kit-smoke-check.py` with `check_humanizer_contract()`.

**External-source acquisition risk.**
- `blader/humanizer` upstream unreachable, deleted, or path moved. Mitigation: capture commit SHA first via `gh api repos/blader/humanizer/commits/main --jq .sha`, then fetch contents pinned to that SHA via `gh api repos/blader/humanizer/contents/SKILL.md?ref=<sha>`. If either call fails, halt and ask the user — do not substitute a cached copy or skip the pin.
- SHA-then-contents race condition. Mitigation: always fetch contents at the captured SHA via the `?ref=<sha>` query parameter, never against the moving `main` ref. Fetch the LICENSE file at the same SHA in the same way.
- Wikipedia oldid not captured. Mitigation: fetch via the `oldid=<id>` permalink pattern from the start (`https://en.wikipedia.org/w/index.php?title=Wikipedia:Signs_of_AI_writing&oldid=<id>`). Record `revision_date` from response metadata, not from a manual stamp.

**Transcription-drift risk.**
- 10 rule files of nearly identical YAML frontmatter; one mistyped severity ("hardfail" vs "hard-fail") and the validator silently misbehaves. Mitigation: close-out verification asserts severity vocabulary and threshold-state vocabulary against every rule file's frontmatter. Per-rule commits during execution are recommended for review but not contract.
- Detection lists paraphrased rather than verbatim. Mitigation: each rule file's `## Threshold derivation` section names the exact source block (parent-seed line range or external-source section). Close-out verification compares each detection list against the named source block.
- Caveat-text drift between `caveat.md` and `humanizer-contract/INDEX.md` `## Cumulative-signals caveat`. Mitigation: close-out byte-equality command (`diff <(grep ... INDEX.md) caveat.md` or equivalent). Equality is acceptance criterion #7.

**Routing-drift risk.**
- Root `kit/INDEX.md` row format is 3-column (`kit | resolver | source_types`); a 4-column row or a new section breaks the existing smoke check's structural rules. Mitigation: read the existing INDEX before editing; mirror format exactly; run existing smoke check after the registration to confirm regression-free.
- Per-rule rows leak into the root INDEX. Mitigation: only the resolver entry lands at the root level. Per-rule table lives only in `humanizer-contract/INDEX.md`.

**Order-of-operations risk.**
- Registering `humanizer-contract` in the root INDEX before the per-resolver INDEX exists creates a transient state where the existing smoke check fails on a missing file. Mitigation: registration is the second-to-last execution step, after `humanizer-contract/INDEX.md` is written.

**Scope-creep risk.**
- Pseudocode for [13]'s validator landing in `two-pass-audit.md`. Mitigation: `two-pass-audit.md` documents what the validator must do (pass ordering, advisory non-gating, deterministic verdict shape), not how (no pseudocode, no code blocks beyond data shape).
- Plausible threshold numbers seeded into `requires-calibration` rules. Mitigation: every such rule keeps `TBD` numeric fields and a `## Threshold derivation` section that names `requires-calibration` as the state, with [13] as the calibrating issue.

**Phase-transition risk.**
- Conflating "writing the implementation plan" with "executing the implementation plan." The current synthesis cycle ends when this plan is approved (`I-synth -> I-ready`). Execution happens in a separate `implement-issue` cycle and ends when the kit is on disk (`I-ready -> C-ready`). Mitigation: this risk is named explicitly here and the rollout-notes section restates the phase transitions.

## Ordered execution structure

(Executed by `implement-issue` after this plan is approved and the issue moves `I-synth -> I-ready`. Per-rule commit cadence is recommended for review but not contract.)

```
Step 1 — External-source acquisition
  1a. SHA = gh api repos/blader/humanizer/commits/main --jq .sha       # capture first
  1b. gh api repos/blader/humanizer/contents/SKILL.md?ref=$SHA          # fetch at pinned SHA
  1c. gh api repos/blader/humanizer/contents/LICENSE?ref=$SHA           # confirm MIT at same SHA
  1d. Write kit/humanizer-contract/SKILL.md with attribution header
      (mirrored_from, commit_sha, license, license_sha, retrieved_at) above mirrored content.
  1e. Curl Wikipedia "Signs of AI writing" via oldid permalink; capture oldid + revision_date.
  1f. Write kit/humanizer-contract/wikipedia-signs-of-ai-writing.md with summary,
      source_url (oldid permalink), revision_date, retrieved_at.
  1g. Pull Sean Goedecke, Plagiarism Today (2025-06-26), Augmented Educator, Tom's Guide,
      Ringer articles. Capture publication dates and URLs to a working note (lands in
      bibliography.md at Step 7).
  Halt-on-unreachable: if any external source is unreachable, halt and ask the user.

Step 2 — Integrity layer
  2a. caveat.md — cumulative-signals caveat verbatim from
      issues/P-draft-seo-backlink-portfolio-blueprint.md. No edits beyond markdown wrapping.
  2b. exceptions.md — define `compound-date-range` exception with the en-dash-in-compound-dates rule.

Step 3 — Hard-fail rules (simplest schema first)
  3a. rules/chatbot-artifacts.md
      severity: hard-fail, binds_to_pass: 1, threshold.state: not_applicable,
      failure_output.blocks_phase: true, no numeric threshold fields.
  3b. rules/knowledge-cutoff.md
      severity: hard-fail. Body documents WHY hard-fail (deliberate assignment from
      planning Fork B): "as of [date]" and "to the best of my knowledge" are pure
      chatbot leakage with no legitimate analyst-voice usage.

Step 4 — Density-capped rules
  4a. rules/em-dash.md         (exceptions: [compound-date-range], references_caveat: true)
  4b. rules/banned-words.md    (high-frequency list ~30 terms + three era-clustered companion
                                lists 2023->mid-2024, mid-2024->mid-2025, mid-2025->;
                                append-only note in bibliography.md, references_caveat: true)
  4c. rules/formulaic-sentences.md   (copula avoidance, negative parallelisms, trailing -ing,
                                      "Despite X", forced rule-of-three, elegant variation,
                                      references_caveat: true)
  4d. rules/promotional-tone.md      (significance-inflation list, references_caveat: true)
  4e. rules/vague-attribution.md     (body wires resolution into kit/patent-reference/ and
                                      kit/data-studies/ by name, references_caveat: true)
  4f. rules/hedging.md               (density caps for hedging language, references_caveat: true)
  4g. rules/formatting-tells.md      (title case headings, mechanical bolding, inline-header
                                      bullet density, curly quotes, decorative emoji,
                                      hyphenated compound modifier density, asterisk emphasis,
                                      references_caveat: true)

Step 5 — Advisory + heuristics
  5a. rules/filler-substitutions.md
      severity: advisory, binds_to_pass: 2, failure_output.emits_suggested_rewrite: true,
      failure_output.blocks_phase: false.
  5b. heuristics/voice-and-rhythm.md
      severity: advisory, binds_to_pass: 2, failure_output.blocks_phase: false.

Step 6 — Procedural contract
  6a. two-pass-audit.md
      Documents: pass ordering, expected artifacts, deterministic verdict shape,
      failure semantics, advisory non-gating constraint. No pseudocode. No code blocks
      beyond data shape.

Step 7 — Bibliography
  7a. bibliography.md
      blader/humanizer SKILL.md       -> role: primary-contract       (URL, commit_sha,
                                                                       retrieved_at, license,
                                                                       license_sha)
      Wikipedia "Signs of AI writing" -> role: source-of-record       (oldid permalink,
                                                                       revision_date,
                                                                       retrieved_at)
      Sean Goedecke article           -> role: supporting-commentary  (URL, pub_date)
      Plagiarism Today (2025-06-26)   -> role: supporting-commentary  (URL, pub_date)
      Augmented Educator article      -> role: supporting-commentary  (URL, pub_date)
      Tom's Guide article             -> role: supporting-commentary  (URL, pub_date)
      Ringer article                  -> role: supporting-commentary  (URL, pub_date)
      Parent seed                     -> role: parent-seed            (internal path, retrieved_at)
      Maintenance section: era-clustered banned-word lists are append-only.
      Verbatim quote excerpts allowed only on `supporting-commentary` entries (optional),
      marked as context preservation.

Step 8 — Per-resolver INDEX
  8a. humanizer-contract/INDEX.md
      - Human table: rule_id | category | severity | pass | file
      - Fenced YAML resolver block (same fields + threshold.state + failure_output.blocks_phase)
      - ## Severity contract section
      - ## Pass contract section
      - ## Cumulative-signals caveat section (text byte-equal to caveat.md)

Step 9 — Top-level kit INDEX registration (last, to avoid transient broken state)
  9a. Edit .claude/skills/test-audit-backlink-portfolio/kit/INDEX.md:
      Add row: | humanizer-contract | humanizer-contract/INDEX.md | humanizer_contract |
      Match the existing 3-column format exactly.
      Do not add per-rule rows.
      Do not add a new section.

Step 10 — Close-out verification (commands run by the implementer; results recorded
                                  in the C-ready check phase)
  10a. Regression: python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py
       Expected: "kit smoke check passed". Confirms patent-reference, data-studies, and
       the no-duplication root INDEX rule still hold after the registration row landed.
  10b. Schema vocabulary check (per rule file frontmatter):
       - severity in {hard-fail, density-capped, advisory}
       - threshold.state in {seeded, external-source, requires-calibration, not_applicable}
       - rule_id matches filename stem
  10c. Hard-fail discipline:
       - hard-fail rules: threshold.state == not_applicable, no per_thousand_words / per_paragraph
       - density-capped rules: failure_output.references_caveat == true
       - advisory rules: binds_to_pass == 2, failure_output.blocks_phase == false
  10d. INDEX parity:
       - rule_id set in human table == rule_id set in YAML resolver block
       - severity, binds_to_pass, file agree per rule_id between table and YAML
       - rule_id set across rules/ + heuristics/ files == rule_id set in INDEX
       - every INDEX file path opens to a real file
       - rule_id values are unique
  10e. Caveat equality:
       - byte-diff caveat.md against the ## Cumulative-signals caveat section in
         humanizer-contract/INDEX.md after extracting the section body and normalizing
         line endings. Must be identical.
  10f. Exception wiring:
       - exceptions.md defines compound-date-range
       - rules/em-dash.md frontmatter exceptions list contains compound-date-range
  10g. Bibliography roles:
       - every entry has role in {primary-contract, source-of-record, supporting-commentary,
         parent-seed}
       - primary-contract and source-of-record entries have no quote-excerpt section
       - supporting-commentary entries may include verbatim excerpts (optional, marked as
         context preservation)
  10h. Authority boundary:
       - rule body `## Detection list` sections cite only entries with role in
         {primary-contract, source-of-record, parent-seed}
       - supporting-commentary citations appear only in `## Why this rule exists` sections
  10i. Knowledge-cutoff documentation:
       - rules/knowledge-cutoff.md body documents WHY severity is hard-fail (planning Fork B)
  10j. Threshold derivation:
       - every density-capped rule's `## Threshold derivation` section names the source state
         (`requires-calibration` for unspecified-by-seed rules) and the source block reference
       - no numeric threshold appears on a `requires-calibration` rule's frontmatter
  10k. Scope discipline:
       - git diff against I-ready baseline shows only:
         * new files under kit/humanizer-contract/
         * one row added to kit/INDEX.md
         * the issue plan and consultant files
       - no edits to subroutines/, libraries/, docs/, SKILL.md, or any committed script
       - no validator code, fixtures, calibration data, or new committed scripts

Step 11 — Phase close
  11a. All Step 10 verifications report green. Any failure is fixed by editing the rule
       files, never by relaxing the assertions.
  11b. Issue advances I-ready -> C-ready (implementation execution complete; checking next).
       The C-ready phase re-runs Step 10 verifications independently.
```

## Review Addendum

- Last review date: 2026-04-30
- Checked by agent: Claude
- Checker LLM: claude-opus-4-7
- Addendum authored by: Claude
- Issue state: D-merge-03-backlink-audit-humanizer-kit
- Summary: C-fix re-check is clean. Codex's prior mojibake finding is resolved — local SKILL.md body is byte-equal to upstream pinned at SHA `8b3a17889fbf12bedae20974a3c9f9de746ed754` (27,674 chars both, no mojibake markers). All 14 acceptance criteria pass, smoke check green, no scope leakage. Issue advances to D-merge.

### Fix Checklist
- [x] Replace the mirrored body in `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/SKILL.md` with a faithful UTF-8 copy of `https://github.com/blader/humanizer/blob/8b3a17889fbf12bedae20974a3c9f9de746ed754/SKILL.md`, preserving the local attribution header.
  - [x] Verified the post-header local body matches the pinned upstream body after line-ending normalization (byte-equal, 27,674 chars).
  - [x] No mojibake markers present (`Ã©`, `â€™`, `Â`, etc. all absent); non-ASCII characters are legitimate U+2014, U+2192, emoji, and curly quotes from the upstream.
  - [x] Re-ran `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`: `kit smoke check passed`.
  - [x] Re-ran caveat byte-equality: `caveat.md` and `humanizer-contract/INDEX.md` `## Cumulative-signals caveat` section match (361 bytes both).
  - [x] Re-ran schema discipline across all 11 rule/heuristic files: severity, threshold-state, hard-fail/density-capped/advisory frontmatter all conform.
  - [x] Re-ran INDEX human table ↔ YAML resolver block parity: 11 rows each, agree on `rule_id | severity | binds_to_pass | file`.
  - [x] Re-ran exception wiring: `compound-date-range` defined in `exceptions.md` and listed in `rules/em-dash.md`.
  - [x] Re-ran bibliography role check: 8 source entries, all roles in `{primary-contract, source-of-record, supporting-commentary, parent-seed}`.
  - [x] Re-ran authority boundary: rule `## Detection list` sections cite only `parent-seed`, `primary-contract`, or `source-of-record`.
  - [x] Re-ran scope discipline: no edits to `scripts/`, `SKILL.md`, `subroutines/`, `libraries/`, `docs/`.

## Regression checklist

- [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` returns `kit smoke check passed`.
- [x] `kit/patent-reference/` resolver, INDEX, and entries unchanged.
- [x] `kit/data-studies/` resolver, INDEX, and entries unchanged.
- [x] `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` source unchanged.
- [x] `.claude/skills/test-audit-backlink-portfolio/SKILL.md` unchanged.
- [x] `.claude/skills/test-audit-backlink-portfolio/subroutines/` unchanged.
- [x] `.claude/skills/test-audit-backlink-portfolio/libraries/` unchanged.
- [x] `.claude/skills/test-audit-backlink-portfolio/docs/` unchanged.
- [x] Root `kit/INDEX.md` retains the existing `patent-reference` and `data-studies` rows verbatim and adds exactly one new row for `humanizer-contract`.
- [x] Root `kit/INDEX.md` "Maintenance check" line is unchanged.

## Rollout notes

- All work happens in `worktree-03-backlink-audit-humanizer-kit`. No edits in the main checkout during execution.
- Per-rule commits are recommended for review but are not contract. Squash, rebase, or merge-commit at merge time according to project preference; verification is enforced by close-out commands and acceptance criteria, not by commit shape.
- Phase transitions: `I-synth -> I-ready` happens when this plan is approved. `I-ready -> C-ready` happens after Step 11. `C-ready -> D-merge` happens after the C-ready check phase reports green. The implementation consultant file does not advance state on its own.
- After [03] ships, open a downstream housekeeping issue to extend `kit-smoke-check.py` with `check_humanizer_contract()`. That issue inherits the assertion content from Step 10b–10j and turns the close-out commands into a permanent maintenance check. Without it, future maintainers can add or edit humanizer-contract files without structural validation; with it, the kit's verification surface stays unified across all three resolvers.

## Done means

The kit is on disk, registered, and passes every close-out verification. [13]'s validator can route to `kit/humanizer-contract/` from the top-level kit INDEX, read `humanizer-contract/INDEX.md`'s YAML resolver block, iterate every `rule_id`, open the rule file, read the frontmatter (`severity`, `binds_to_pass`, `threshold`, `exceptions`, `failure_output`), and apply the detection list against rendered prose. On a hit, the validator emits a finding with the `rule_id`, severity, threshold state, and — for density-capped rules — the cumulative-signals caveat. The two-pass-audit procedure file is the validator's runtime contract for pass ordering, advisory-rule handling, and verdict shape. [13] is the only issue that can resolve `requires-calibration` thresholds into numbers. The kit is consumable by [13] without further structural changes.

Acceptance criteria (closure conditions for the C-ready check):

1. `kit/humanizer-contract/` exists with the rule files, heuristic file, procedural file, exceptions file, caveat file, bibliography, and per-resolver INDEX.
2. `humanizer-contract` is registered in `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` as a 3-column row alongside `patent-reference` and `data-studies`. No per-rule rows added to the root.
3. `blader/humanizer` SKILL.md is mirrored with MIT attribution, commit SHA, retrieval date. SKILL.md content was fetched at the captured SHA via `?ref=<sha>` (no race against `main`). LICENSE was fetched at the same SHA.
4. Wikipedia essay summary carries the `oldid=<id>` permalink, revision date, and retrieval date.
5. Every rule has `severity in {hard-fail, density-capped, advisory}`, `binds_to_pass in {1, 2}`, `threshold.state in {seeded, external-source, requires-calibration, not_applicable}`, and `failure_output` with `blocks_phase`, `emits_suggested_rewrite`, `references_caveat` in frontmatter.
6. Thresholds the seed specifies use `state: seeded`. Thresholds from blader/humanizer or Wikipedia use `state: external-source`. Thresholds the seed does not specify use `state: requires-calibration` with `TBD` numeric fields. Hard-fail rules use `state: not_applicable` and omit numeric fields.
7. The cumulative-signals caveat is preserved verbatim, byte-equal between `caveat.md` and the `## Cumulative-signals caveat` section in `humanizer-contract/INDEX.md`, and referenced from every density-capped rule's `failure_output.references_caveat: true`.
8. The compound-date exception is structurally available to the em-dash rule via `exceptions: [compound-date-range]`.
9. `INDEX.md` includes both a human-readable table and a fenced YAML resolver block with matching `rule_id`, `severity`, `binds_to_pass`, and `file` for every rule.
10. `bibliography.md` marks every source's role. No `supporting-commentary` source appears as detection-list authority in any rule body. Verbatim quote excerpts appear only on `supporting-commentary` entries when present at all.
11. `knowledge-cutoff` severity is documented in the rule body as deliberate assignment, not inherited from a sample table.
12. `two-pass-audit.md` documents pass ordering, deterministic verdict shape, advisory non-gating, and failure semantics. No pseudocode for [13]'s validator.
13. `git diff` against the I-ready baseline shows only new kit artifacts, the single root-INDEX row, and the issue plan/consultant files. No edits to `kit-smoke-check.py`, subroutines, libraries, docs, or `SKILL.md`. No validator implementation, fixtures, calibration data, or new committed scripts.
14. The kit is consumable by [13] without further structural changes.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-04-30: Synthesis pass executed. Both consultants wrote substantive independent positions plus substantive rebuttal addendums. Plan rewritten from placeholder into one coherent execution brief that integrates the planning-synthesis decision with the resolved implementation forks. Resolved Fork 1 (verification scope) by adopting Codex's boundary — `kit-smoke-check.py` is not modified in [03] — while adopting Claude's assertion content as close-out verification commands and acceptance criteria, and adding a downstream housekeeping follow-up note. Resolved Fork 2 (root INDEX registration order) by adopting Claude's last-step ordering to avoid the transient state where the smoke check would fail on a missing per-resolver INDEX file. Resolved Fork 3 (per-rule commits) as merged: per-rule commits recommended for review, fidelity enforced at close-out via source-block citation and detection-list comparison, no commit-shape contract. Adopted Codex's correction on external-source acquisition (fetch contents at the captured SHA via `?ref=<sha>` rather than against the moving `main`). Adopted Codex's correction on phase-state advancement (`I-synth -> I-ready` on plan approval, `I-ready -> C-ready` after execution). Adopted Codex's sharpened supporting-commentary boundary (detection-list grounding cites only `primary-contract`, `source-of-record`, or `parent-seed`; supporting-commentary may appear only in `## Why this rule exists`).
- 2026-04-30: QA review by Codex, Checker LLM: GPT-5 Codex. Verified the humanizer-contract file set, frontmatter schema, severity/pass/threshold discipline, INDEX table/YAML/frontmatter parity, source pinning metadata, Wikipedia oldid metadata, bibliography roles, protected-scope diffs, and smoke check. Found and fixed the strict caveat byte-equality edge by removing the blank separator line before the caveat text in `humanizer-contract/INDEX.md`.
- 2026-04-30: Second-pass C-ready check by Codex flagged mojibake in `kit/humanizer-contract/SKILL.md` Unicode-bearing lines; issue moved `C-ready -> C-fix`. SKILL.md mirror was replaced with a byte-faithful UTF-8 copy of upstream at SHA `8b3a17889fbf12bedae20974a3c9f9de746ed754`, attribution header preserved.
- 2026-04-30: C-fix re-check by Claude, Checker LLM: claude-opus-4-7. Re-fetched upstream SKILL.md via `gh api repos/blader/humanizer/contents/SKILL.md?ref=8b3a17889fbf12bedae20974a3c9f9de746ed754` and confirmed local body is byte-equal (27,674 chars, line-ending normalized). No mojibake markers present. Re-ran every Step 10 verification: smoke check passes, caveat byte-equality holds, schema discipline conforms across all 11 rule/heuristic files, INDEX table↔YAML parity holds, exception wiring intact, bibliography roles valid, detection-list authority boundary respected, scope discipline confirmed (no edits to scripts/SKILL.md/subroutines/libraries/docs). All 14 acceptance criteria pass. No fixes required. Issue advances `C-fix -> D-merge`.
- 2026-04-30: Contract review by Codex, Checker LLM: GPT-5 Codex. Verified file inventory, root resolver registration, rule frontmatter, required rule sections, INDEX table/YAML/frontmatter parity, caveat equality, bibliography roles, protected-scope diffs, and smoke check. Found one blocking fidelity defect: the mirrored `blader/humanizer` SKILL body contains mojibake in Unicode-bearing lines and does not match the pinned upstream body after line-ending normalization. Issue moved to `C-fix-03-backlink-audit-humanizer-kit`.
