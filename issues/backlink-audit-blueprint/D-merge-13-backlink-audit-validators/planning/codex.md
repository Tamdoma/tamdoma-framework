# Position

Codex supports [13] as a hard phase-exit validation issue, but the planning brief needs one important tightening before implementation planning: [13] should enforce the contracts that already exist in the audit skill instead of inventing parallel validator semantics.

The live `test-audit-backlink-portfolio` skill already contains the upstream surfaces this issue must consume:

- `libraries/citation-resolver-contract.md` defines the six-kit citation resolver used by both report renderers.
- `report/render-team-report` and `report/render-client-report` already resolve citation keys before writing reports.
- `kit/humanizer-contract/INDEX.md` defines pass 1 hard-fail and density-capped rules, plus pass 2 advisory rules.
- The skill's dispatch table includes `validation/temporal-distribution-sanity`, but not yet `validation/source-citation-check` or `validation/anti-ai-smell`.

That means [13] should be planned as two runnable validation leaves registered on the existing audit skill:

1. `validation/source-citation-check`
2. `validation/anti-ai-smell`

Both leaves must run against both `report-team.md` and `report-client.md` independently. Either report can fail without masking the other report's diagnostics, and any blocking finding halts the analysis phase.

The source-citation validator should complement the render-time resolver, not duplicate it blindly. Renderers prove that citation keys they know about resolve before write. The validator proves that the final markdown artifacts did not contain post-render leaks: unsupported percentage benchmarks, unresolved citation markers, missing source entries, uncited numerical or prescriptive claims, and citation keys outside the allowed kit namespaces.

The anti-AI-smell validator should bind to the humanizer kit's current severity contract. Pass 1 blocks on `hard-fail` matches and calibrated `density-capped` threshold violations. Pass 2 must always run and write structured notes for both reports. However, the live kit currently says advisory pass-2 findings do not block phase completion by themselves. [13] should not silently turn advisory findings into hard failures. If the desired decision is "any pass-2 tell blocks," [03]'s humanizer kit needs an explicit planning update first so the validator and kit do not disagree.

# Recommended Direction

Plan [13] around a deterministic post-render validation contract:

1. Add `subroutines/validation/source-citation-check.md`.
2. Add `subroutines/validation/anti-ai-smell.md`.
3. Register both in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
4. Use the existing `libraries/citation-resolver-contract.md` as the citation source of truth.
5. Use `kit/humanizer-contract/INDEX.md` as the anti-AI rule source of truth.
6. Add validator fixtures under the existing audit-skill fixture tree unless synthesis deliberately keeps the parent seed's separate `kit/test-corpus/` name.

For `source-citation-check`, the implementation plan should require:

- Inputs:
  - `report_team_path`
  - `report_client_path`
  - live kit roots for `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, and `disavow-rules`
- Per-report checks:
  - parse final markdown with line numbers;
  - collect inline citation keys and `## Sources` entries;
  - resolve every key through the shared resolver;
  - fail on resolver diagnostics: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`;
  - hard-reject the four named folklore benchmark strings;
  - hard-reject unsupported "target", "ideal", "recommended", or "industry standard" percentage ranges;
  - inspect numerical, comparative, risk, and prescription sentences or table rows for a local citation key;
  - report every failure with `target_report`, `line`, `case`, `matched_text`, and `detail`.
- Success behavior:
  - emit a compact structured pass artifact per report;
  - return success only when both reports have no blocking findings.

For `anti-ai-smell`, the implementation plan should require:

- Inputs:
  - `report_team_path`
  - `report_client_path`
  - `kit/humanizer-contract/INDEX.md`
- Pass 1:
  - load every rule where `binds_to_pass == 1`;
  - hard-fail on any `hard-fail` match;
  - block on `density-capped` violations after thresholds are calibrated;
  - include the cumulative-signals caveat in density-capped blocking output.
- Threshold calibration:
  - replace every `TBD` threshold in density-capped rule files with a concrete value;
  - document the calibration fixture and expected clean/fail comparison in the rule file or a single calibration map;
  - fail implementation verification if any `TBD` remains in blocking rule frontmatter.
- Pass 2:
  - run for both reports after pass 1;
  - write `pass-2-note-team.md` and `pass-2-note-client.md`;
  - return structured notes with `rule_id`, `severity`, `source_location`, `reason`, and optional `suggested_rewrite`;
  - block only on findings mapped to a kit rule whose `failure_output.blocks_phase == true`.

For fixtures, prefer a validator corpus organized by contract and expected failure:

```text
kit/fixtures/validation/
  INDEX.md
  source-citation-check/
    01-clean-both-reports/
    02-team-citation-miss/
    03-client-citation-miss/
    04-team-folklore-percentage/
    05-client-folklore-percentage/
    06-unsupported-target-range/
    07-ahrefs-kit-key/
    08-toxicity-kit-key/
    09-spam-signal-kit-key/
  anti-ai-smell/
    01-clean-both-reports/
    02-team-chatbot-artifact/
    03-client-chatbot-artifact/
    04-team-em-dash-density/
    05-client-banned-word-density/
    06-formatting-density/
    07-pass-2-advisory-note/
```

If synthesis keeps `kit/test-corpus/`, the contents should still follow this split and should not create a second fixture convention with different naming, expected-output shape, or verifier behavior.

# Risks

1. The current planning brief overstates what a markdown-only validator can prove when it says "every analytical claim." A deterministic validator can enforce citation grammar for known claim classes: numeric claims, comparative claims, risk labels, prescriptions, source statements, and report tables. It should not pretend to semantically prove every prose sentence without a renderer-owned claim map.

2. The planning brief and live humanizer kit disagree on pass-2 gating. The brief says pass 2 fails on any tell beyond noise. The kit says advisory pass-2 findings never block phase completion. Shipping [13] without resolving this would make future failures look arbitrary.

3. Creating `kit/test-corpus/` beside the existing `kit/fixtures/` tree risks fixture fragmentation. The audit skill already uses `kit/fixtures/<subroutine>/<case>/` with expected outputs and verifier scripts. Validators should reuse that style unless the synthesis explicitly chooses to rename the whole corpus.

4. Citation validation can drift from renderer validation if [13] reimplements resolver rules instead of loading the shared resolver contract. The validator should share the same namespaces, duplicate-key behavior, citation-string matching rule, and caveat-field rule.

5. [15] and [16] back-edits widen citation resolution beyond the original patent/data-study pair. The source validator must include `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, and `disavow-rules` where reports cite those surfaces, or it will reject valid sibling-issue report content.

# Simpler Alternative

The smallest safe plan is:

- add two validator subroutine docs under `subroutines/validation/`;
- register them in the existing skill table;
- reuse `libraries/citation-resolver-contract.md` and `kit/humanizer-contract/INDEX.md`;
- add only validator fixtures and expected structured diagnostics;
- leave renderer behavior, kit authorship, disavow validation, and promotion wiring to their existing sibling issues.

Do not add a new validator framework, a new citation resolver, or a model-judgment-only gate. The issue should make the existing contracts executable.

# Checklist

Planning synthesis should require the implementation plan to cover:

- [ ] Confirm both validator leaves are scoped to `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/`.
- [ ] Confirm both leaves are registered in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
- [ ] Confirm the validators are explicit analysis-phase targets until [14] wires the full analysis sequence.
- [ ] Confirm `report-team.md` and `report-client.md` are separate inputs and separate verdict surfaces.
- [ ] Confirm each validator emits structured diagnostics for both reports even when one report fails.
- [ ] Confirm any blocking diagnostic halts the phase.
- [ ] Confirm `source-citation-check` uses the existing citation resolver namespace list.
- [ ] Confirm source validation includes the sibling kit namespaces from [15] and [16].
- [ ] Confirm the four folklore percentage strings are unconditional hard failures.
- [ ] Confirm generic target-range language is blocked when not bound to a kit citation.
- [ ] Confirm numeric, comparative, risk, and prescription claim classes require local citation support.
- [ ] Confirm source diagnostics include report path, line number, case, matched text, and detail.
- [ ] Confirm `anti-ai-smell` loads rules from `kit/humanizer-contract/INDEX.md`.
- [ ] Confirm pass 1 blocks on hard-fail and calibrated density-capped violations.
- [ ] Confirm pass 2 runs for both reports and writes `pass-2-note-team.md` and `pass-2-note-client.md`.
- [ ] Resolve the pass-2 gating fork before implementation: advisory-only notes either stay non-blocking per the live kit, or [03] is updated first.
- [ ] Confirm every `TBD` threshold in density-capped humanizer rules is calibrated or the implementation is blocked.
- [ ] Confirm calibration records the clean fixture, failure fixture, selected threshold, and reason.
- [ ] Confirm validator fixtures include at least one clean pass and one fixture per failure mode.
- [ ] Confirm fixture layout follows the audit skill's existing fixture conventions or the synthesis explicitly chooses a different corpus root.
- [ ] Confirm no disavow file validation is added here.
- [ ] Confirm no renderer rewrite is smuggled into this issue except a documented dependency if claim-map support is judged necessary.

## Rebuttal Addendum

Claude's position is directionally strong. I agree with the core conclusions: two independent validators, both reports checked independently, failures blocking the phase, explicit threshold calibration, a serious corpus rather than token fixtures, and source validation that includes the [15]/[16] citation surfaces. Most of Claude's plan should carry into synthesis.

There are four points I would adjust before the shared planning brief advances.

First, the resolver should be described as six-kit report-time resolution, not five-kit resolution. Claude includes `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, and `spam-signals`. The live `libraries/citation-resolver-contract.md` also includes `disavow-rules`, and the report renderers load `libraries/caveat-banner-contract.md`, which resolves `disavow-justification-stance` through that namespace. If `source-citation-check` validates final rendered reports, it should either use the existing six-kit resolver contract or explicitly exempt the disavow caveat banner. The cleaner answer is to use the shared six-kit resolver so renderer and validator cannot drift.

Second, Claude's vendor-signal integrity check is valid, but it should be scoped as a source-support check rather than a new validator responsibility. The issue should not grow a third validator or become a full [15]/[16] correctness audit. It is reasonable for `source-citation-check` to reject rendered claims such as `SS = 23` when the cited/source row was `ungraded` with a null vendor metric. It is not reasonable for [13] to re-verify the entire grader, tier classifier, TLD-collapse behavior, cumulative-disavow merge, and renderer section semantics. Those belong to [15], [16], [11], and [12]. [13]'s corpus can include cross-issue fixtures that prove validators catch report leaks, but the acceptance criteria should not make [13] responsible for proving every sibling workflow end to end.

Third, Claude's pass-2 severity gate is a good synthesis candidate, but the plan must reconcile it with the live humanizer contract. Claude proposes fixed prompt plus structured output, with `severity >= medium` blocking. That matches the current planning brief's decision framing and is more deterministic than "any tell beyond noise." The remaining issue is source of truth: `kit/humanizer-contract/INDEX.md` currently says advisory pass-2 rules do not block phase completion. Synthesis should make the distinction explicit: pass-2 advisory rule hits remain advisory, while the `anti-ai-smell` validator's self-prompt verdict can block when the structured `tells` array contains medium/high entries. If that distinction feels too subtle, then [03]'s kit contract must be updated before [13] implementation. Do not ship a validator whose blocking behavior contradicts the kit text.

Fourth, corpus volume is necessary, but the fixture root should follow the live skill's convention unless the synthesis deliberately chooses otherwise. Claude keeps `kit/test-corpus/`, which matches the seed brief. The repo already has extensive `kit/fixtures/<subroutine>/<case>/` structure for this audit skill. I still prefer `kit/fixtures/validation/...` because it keeps validator fixtures beside existing subroutine fixtures and expected outputs. If synthesis keeps `kit/test-corpus/`, it should define how verifier scripts locate it and prevent a parallel fixture idiom from confusing future maintainers.

Recommended merge:

- Adopt Claude's deterministic pass-2 schema and `medium|high` blocking threshold.
- Adopt Claude's insistence that threshold calibration is a required deliverable and no `TBD` may remain.
- Adopt Claude's negative rule for the Buffalo folklore percentages and nearby target/benchmark ranges.
- Replace Claude's five-kit resolver wording with the live six-kit resolver contract, including `disavow-rules`.
- Narrow vendor-signal integrity to "rendered unsupported vendor metric claims fail," not "all [15]/[16] behavior is revalidated here."
- Keep the corpus large enough to cover every validator failure mode, but separate validator obligations from sibling-subissue regression obligations.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding.
- 2026-05-04: Codex independent planning position written from `planning/plan.md` and live repo context. Peer file `planning/claude.md` was not read.
- 2026-05-04: Codex rebuttal addendum written in response to Claude's independent planning position only.
