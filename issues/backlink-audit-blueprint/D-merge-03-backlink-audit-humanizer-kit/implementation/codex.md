# Position

The implementation phase should not treat the current `implementation/plan.md` as execution-ready. It is still the original scaffold placeholder, while the real contract lives in the synthesized `planning/plan.md`. My implementation position is therefore: first synthesize a real implementation brief from the planning decision, then execute the kit as a structured transcription package under `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`.

The work should stay boring and mechanical. This is not the validator issue, not a calibration issue, and not a chance to reinterpret the anti-AI-smell standard. The successful implementation is a stable kit surface that [13] can bind to: top-level kit registration, a per-kit `INDEX.md` with both human and parseable resolver data, one rule file per category, source mirrors/pins, caveat and exception files, and bibliography role markers.

The most important implementation constraint is preserving authority boundaries. The parent seed supplies the embedded contract. `blader/humanizer` and the Wikipedia essay are source-of-record context. Supporting commentary can help explain why a signal exists, but it must not become rule authority. Density thresholds that are not specified by a source must remain `requires-calibration`; [13] owns the numbers.

I would make the implementation deliberately data-shaped even though the artifacts are Markdown. Every rule file should expose the same frontmatter fields, and the per-kit `INDEX.md` YAML block should repeat the runtime fields the validator will need. Humans get readable prose; [13] gets predictable fields.

# Recommended Direction

Rewrite `implementation/plan.md` before execution so it is no longer a placeholder. The execution plan should inherit the planning decision and order the work like this:

1. Register the new kit root in `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`.
2. Create `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` with `rules/` and `heuristics/`.
3. Acquire and pin source material:
   - mirror `blader/humanizer` `SKILL.md` without editing its contract text;
   - capture source URL, commit SHA, retrieval date, and MIT attribution;
   - summarize the Wikipedia essay with revision date, oldid URL, and retrieval date;
   - record supporting commentary only in `bibliography.md` with role markers.
4. Write `caveat.md` and `exceptions.md` before individual rules so later files can reference stable names.
5. Write rule files one at a time from the parent seed:
   - `rules/em-dash.md`
   - `rules/banned-words.md`
   - `rules/formulaic-sentences.md`
   - `rules/promotional-tone.md`
   - `rules/vague-attribution.md`
   - `rules/hedging.md`
   - `rules/formatting-tells.md`
   - `rules/chatbot-artifacts.md`
   - `rules/knowledge-cutoff.md`
   - `rules/filler-substitutions.md`
6. Write `heuristics/voice-and-rhythm.md` as advisory pass-2 material.
7. Write `two-pass-audit.md` as the procedural contract for [13], while correcting the seed-level ambiguity: pass-2 advisory evidence is recorded and surfaced, but advisory-only hits do not gate the deliverable.
8. Write `humanizer-contract/INDEX.md` last, after every rule id and file path is final.
9. Run regression verification on the existing kit with `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`, then verify the new kit with explicit file and content checks. Do not add a new committed checker or validator script in this issue.

Use one frontmatter shape everywhere a rule is validator-readable:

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

For hard-fail rules, use `threshold.state: not_applicable` and omit numeric threshold fields. For advisory rules, use `binds_to_pass: 2` and `failure_output.blocks_phase: false`.

The per-kit `INDEX.md` should include:

- a Markdown table for maintainers;
- a fenced YAML resolver block with the same rule ids, severities, pass bindings, file paths, threshold states, and block semantics;
- `## Severity contract`;
- `## Pass contract`;
- `## Cumulative-signals caveat`, copied verbatim from `caveat.md`.

# Risks

1. **The implementation brief is still a placeholder.** If execution starts from it directly, the implementer has to infer the contract from planning prose. The smallest safe fix is to synthesize the implementation plan first.
2. **Transcription drift is the main correctness risk.** The parent seed contains lists where one missing phrase changes validator behavior. The implementation should compare each detection list against the seed immediately after writing that file.
3. **Scope creep into [13] is easy.** The YAML resolver block may tempt implementation of parsing, calibration, fixtures, or verdict code. [03] should ship only the contract artifacts.
4. **Verification can become performative.** The existing smoke check validates `patent-reference` and `data-studies`; it does not prove the new humanizer contract is internally consistent. Use it for regression, then separately inspect rule ids, INDEX parity, caveat wiring, threshold states, and exception references.
5. **Source pinning can be half-done.** A URL without commit SHA or oldid is not a version pin. A mirrored upstream file without MIT attribution is not safely reusable.
6. **The cumulative caveat can be present but unreachable.** `caveat.md` alone is insufficient. Density-capped rules need `failure_output.references_caveat: true`, and the INDEX resolver surface needs the caveat text.
7. **Knowledge-cutoff severity can look arbitrary.** The rule should explicitly say why it is `hard-fail`: those phrases are model disclaimers, not analyst voice.

# Simpler Alternative

A single `humanizer-contract.md` file would be faster to write, but it would make [13] parse prose headings instead of stable fields. I would reject it for execution.

The acceptable simpler path is narrower: keep the full file tree and schema, but avoid building any new helper tooling. Use the existing smoke check for regression and do direct, explicit verification of the Markdown contract files.

# Checklist

- [ ] Rewrite `implementation/plan.md` into a real execution brief before implementation begins.
- [ ] Confirm no implementation step reads or depends on `implementation/claude.md` before the rebuttal phase.
- [ ] Add `humanizer-contract` to `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` with resolver `humanizer-contract/INDEX.md`.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`.
- [ ] Create `rules/` and `heuristics/` under the new kit root.
- [ ] Mirror `blader/humanizer` as `humanizer-contract/SKILL.md` with source URL, commit SHA, retrieval date, and MIT attribution.
- [ ] Create `wikipedia-signs-of-ai-writing.md` with revision date, oldid URL, retrieval date, and summary.
- [ ] Create `caveat.md` with the cumulative-signals caveat verbatim from the parent seed.
- [ ] Create `exceptions.md` with exception id `compound-date-range`.
- [ ] Create every rule file listed in the planning decision with stable frontmatter.
- [ ] Ensure every density-capped rule has `threshold.state: requires-calibration` unless a cited source gives a concrete threshold.
- [ ] Ensure every density-capped rule has `failure_output.references_caveat: true`.
- [ ] Ensure hard-fail rules have `threshold.state: not_applicable` and no numeric threshold fields.
- [ ] Ensure advisory rules bind to pass 2 and never block.
- [ ] Write `two-pass-audit.md` as procedure only, not validator implementation.
- [ ] Write `bibliography.md` with `role` markers for every source.
- [ ] Ensure supporting commentary is not used as rule authority.
- [ ] Write `humanizer-contract/INDEX.md` with both a human table and a fenced YAML resolver block.
- [ ] Verify the INDEX table and YAML resolver block contain the same rule ids and paths.
- [ ] Verify every frontmatter `rule_id` is unique.
- [ ] Verify every INDEX path exists.
- [ ] Verify `em-dash.md` references `compound-date-range`.
- [ ] Verify `knowledge-cutoff.md` documents the hard-fail reasoning.
- [ ] Verify no validator implementation, calibration logic, generated fixtures, or new committed scripts were added.
- [ ] Run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` after the kit edits.
- [ ] Check `git --no-pager diff` for scope: only the new kit contract, top-level kit registration, and phase docs should change.

## Rebuttal Addendum

Claude and I agree on the core implementation shape: the current implementation plan is still a placeholder, the planning synthesis is the real source of truth, the kit should be authored as structured Markdown contract files, `INDEX.md` should be written after the rule files exist, external sources must be pinned, and the caveat/exception layer should be created before individual rules. I also agree with Claude's instinct that verification must be more concrete than "looks right."

The important disagreement is where executable verification belongs in this issue. Claude proposes extending `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` with a `check_humanizer_contract()` pass. That is attractive because it reuses the existing maintenance command, but it conflicts with the planning decision's explicit exclusion: "No validator implementation, scripts, generated fixtures, or calibration logic in this issue." A smoke-check extension is not the validator, but it is still a script change and it would turn [03] from a contract-package issue into a contract-plus-tooling issue. I would keep Claude's assertion list, but move it into the implementation plan's verification checklist rather than into `kit-smoke-check.py`. The implementation should run the existing smoke check as regression for `patent-reference` and `data-studies`, then perform explicit non-committed verification commands against the new files.

I also would not require "one rule per commit" or seed diffs in commit bodies as part of the execution contract. That is a useful human review style when someone is hand-curating commits, but the consult/implement workflow's durable artifact is the issue plan plus final diff, not commit-body metadata. Requiring commit-body seed diffs can become false confidence if the branch is squashed, rebased, or merged differently. The durable requirement should be simpler: every detection list must be compared against the parent seed before close, and the final implementation plan should name the exact source block used for each rule. If the implementer happens to commit per rule, fine; the plan should not depend on that.

Claude's external-source acquisition discipline is directionally right, but the command sketch should be tightened before synthesis. Fetching the commit SHA from `main` and then fetching file contents from `main` in a separate request has a race: `main` can move between calls. If the implementation plan names concrete commands, it should fetch contents at the captured SHA, or clone/fetch once and read both the file and license from the same checkout. The principle is what matters: mirrored file, commit SHA, retrieval date, source URL, and license-at-SHA.

I agree with Claude that duplicate caveat text is drift-prone. My preferred path remains: keep `caveat.md`, embed the caveat verbatim in `humanizer-contract/INDEX.md`, and require the final verification pass to compare the two. I would not enforce that by modifying a committed smoke-check script in [03], but the equality check itself is a good acceptance criterion.

One smaller scope issue: Claude's phase-close note says "Issue advances `I-ready -> C-ready`." For this workflow, after implementation planning synthesis the issue advances to `I-ready`; after the implementation is actually executed by `implement-issue`, it advances to `C-ready`. The implementation consultant file should not imply that writing the implementation plan itself completes execution.

Synthesis should therefore merge Claude's useful execution rigor with Codex's scope boundary: no new committed scripts in [03], no commit-shape dependency, but a stronger implementation plan that requires explicit file/content verification, external pin consistency, INDEX parity, caveat equality, exception wiring, and no validator/calibration spillover.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-30: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, the current kit resolver surface, the existing kit smoke check, and the parent seed contract. Claude's implementation position was not read.
- 2026-04-30: Codex implementation rebuttal written after reading Claude's independent implementation position only. Claude's rebuttal addendum was not read.
