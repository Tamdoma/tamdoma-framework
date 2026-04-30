# Position

The planning brief is pointed in the right direction. This issue should produce a stable, structured contract kit, not a prose-only style guide and not the validator itself. The current backlink audit skill is still a scaffold, and `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` only routes existing `patent-reference` and `data-studies` kits. That means [03] has to create the `humanizer-contract` package and register it clearly enough that [13] can consume it without guessing.

The key planning correction I recommend is to treat the contract as two linked surfaces:

1. Human-auditable source files that preserve the parent seed's intent, source attribution, cumulative-signals caveat, and exceptions.
2. A machine-readable resolver surface that [13]'s `anti-ai-smell` validator can iterate deterministically.

The brief already names most of the right files, but the execution contract needs to be slightly sharper about schema. A markdown file with front matter is fine for each rule, but `INDEX.md` should not be only a human table. It should include, or point to, a parseable block with rule IDs, paths, severities, pass bindings, threshold state, and exception hooks. Otherwise [13] will have to parse prose tables or reinvent a second index. That would recreate the exact "validation is opinion" failure this issue is meant to remove.

I agree with the per-category rule-file model. The validator consumes rule IDs, detection lists, thresholds, pass bindings, and failure semantics. A single `contract.md` would be easier to read once but harder to bind at runtime. Per-category files also match the existing kit pattern: top-level kit index, per-kit resolver, and cited reference files under the kit directory.

I also agree with the three severity levels, but the plan should define them as operational contracts, not labels:

- `hard-fail`: any match blocks the phase.
- `density-capped`: matches block only when a resolved threshold is exceeded.
- `advisory`: never blocks pass 1 by itself; it supplies evidence for the pass-2 note.

The largest open planning risk is threshold ownership. The [03] brief says unspecified thresholds should remain `TBD`, while the [13] validator brief says [13] calibrates TBD thresholds using the test corpus and then no TBD remains in shipped rule files. That split can work, but only if [03] records the threshold state explicitly as `seeded`, `external-source`, or `requires-calibration`. It should not leave bare `TBD` values that look forgotten. [13] can then replace only `requires-calibration` thresholds, with a calibration note in the rule file.

The second important risk is source admissibility. The parent seed allows supporting commentary only when it cites primary research, while also listing several popular articles. [03] should preserve those as bibliography context, not as rule authority. The authoritative sources should be the mirrored `blader/humanizer` skill, the version-pinned Wikipedia essay summary, the parent seed's embedded contract, and any directly cited primary research captured through the bibliography. That distinction matters because future maintainers will otherwise treat SEO or media commentary as a source of validator truth.

Finally, the cumulative-signals caveat needs to be more than a standalone file. It should be linked from `INDEX.md`, referenced in each density-capped rule's failure mode, and included in the validator handoff language for [13]. The caveat is the guardrail that keeps the kit from becoming a brittle banlist.

# Recommended Direction

Proceed with the current plan, with these refinements before synthesis:

- Keep the planned file tree under `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`.
- Add `humanizer-contract` to `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` as a first-class kit resolver.
- Require `kit/humanizer-contract/INDEX.md` to expose a parseable resolver block, not just prose.
- Give every rule file stable front matter:

```yaml
---
rule_id: em-dash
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
---
```

- Use `threshold.state` to distinguish `seeded`, `external-source`, `requires-calibration`, and `not_applicable`.
- Keep hard-fail rules threshold-free with `threshold.state: not_applicable`.
- Keep advisory heuristics out of pass-1 blocking logic and bind them to pass 2.
- Preserve the parent seed's cumulative-signals caveat verbatim in `caveat.md`.
- Treat supporting articles as bibliography context unless the rule cites a primary source or the parent seed itself as the source of the contract.
- Make `two-pass-audit.md` describe only the contract [13] must implement, including pass ordering, expected artifacts, and failure semantics. Do not implement validator behavior in [03].
- Add a maintenance note that the kit has a manual review cadence and that model-drift vocabulary updates should extend era-clustered lists rather than rewriting older clusters.

The planning decision should explicitly say that [03] ships a versioned contract with calibration placeholders, and [13] owns turning `requires-calibration` placeholders into concrete values using fixtures.

# Risks

1. **Bare `TBD` thresholds can become accidental production defaults.** If the rule files only say `TBD`, [13] may have to infer which values are intentionally deferred. Use a structured threshold state.

2. **A prose-only `INDEX.md` can force validator-specific parsing.** Existing kit routing already points consumers to per-kit indexes. The humanizer index should give [13] stable fields to read.

3. **Source authority can blur.** Popular articles may be useful context, but the rule contract should not depend on unsupported commentary. The bibliography needs to mark each source's role.

4. **The caveat can be preserved but ignored.** A standalone `caveat.md` satisfies the letter of the seed, but [13] also needs to see the caveat through index metadata or failure-message guidance.

5. **Pass-2 can become overpowered.** The kit should describe pass-2 heuristics, but [13] must decide deterministic verdict shape. [03] should not imply that subjective rhythm notes are pass-1 hard failures.

6. **License attribution can drift.** Mirroring `blader/humanizer` requires commit pin, source URL, retrieval date, and MIT attribution in or near the mirrored file.

# Simpler Alternative

The simplest acceptable version is:

- Mirror `blader/humanizer` with attribution.
- Add the Wikipedia summary and bibliography.
- Create one rule file per category with stable front matter.
- Create `INDEX.md` with a parseable resolver block.
- Preserve `caveat.md`, `exceptions.md`, and `two-pass-audit.md`.
- Leave only structured `requires-calibration` thresholds for [13].

Do not add new validator subroutines, scripts, generated fixtures, or calibration logic in this issue. Those belong to [13].

# Checklist

- [ ] Confirm the target root is `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`.
- [ ] Add the kit to `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`.
- [ ] Require `humanizer-contract/INDEX.md` to include parseable resolver metadata for every rule.
- [ ] Require unique `rule_id` values across rules, heuristics, exceptions, and procedure references.
- [ ] Require each rule file to declare `severity`, `binds_to_pass`, `threshold.state`, and `failure_output`.
- [ ] Encode `hard-fail`, `density-capped`, and `advisory` as operational semantics.
- [ ] Mark unspecified numeric caps as `threshold.state: requires-calibration`, not bare unresolved prose.
- [ ] Preserve the compound-date exception as a named exception hook for the em-dash rule.
- [ ] Preserve the cumulative-signals caveat verbatim and link it from index or failure guidance.
- [ ] Mark source roles in `bibliography.md`: primary contract, source-of-record, supporting commentary, or parent seed.
- [ ] Pin the mirrored `blader/humanizer` copy by URL, commit SHA, retrieval date, license, and local mirror path.
- [ ] Pin the Wikipedia essay summary by URL, revision or retrieval date, and local summary path.
- [ ] Keep [03] out of validator implementation and test-corpus calibration.
- [ ] Leave [13] with enough structured inputs to calibrate thresholds and run both reports independently.
- [ ] Verify no `claude.md` content informed this independent position.

## Rebuttal Addendum

Claude and Codex are aligned on the major planning decisions: one rule file per category, three severity levels, explicit pass binding, `caveat.md` preserved verbatim, `exceptions.md` wired into the em-dash rule, and no validator implementation inside [03]. That convergence is strong enough that synthesis should not revisit the single-file-contract alternative except to reject it.

The main place I would tighten Claude's position is `INDEX.md`. Claude proposes a markdown table with rule ID, category, severity, pass, and file. That is useful for humans, but [13] needs a runtime resolver. A markdown table is parseable in theory, but it is brittle: spacing, wrapping, and future prose edits can break a validator that treats the table as data. I still recommend that `INDEX.md` include a machine-readable block or point to a machine-readable resolver block with stable fields. The human table can stay as documentation, but it should not be the only contract.

I also want to preserve the threshold distinction I raised in the initial position. Claude's "TBD with explicit reference to fixture calibration" is directionally right, but bare `TBD` is still too easy to mistake for unfinished work. The synthesized plan should require `threshold.state: requires-calibration` for uncalibrated caps, plus `seeded`, `external-source`, and `not_applicable` for the other cases. That gives [13] a precise handoff: calibrate only the fields marked as calibration-owned.

On source handling, I agree with Claude that version pinning matters, especially for `blader/humanizer` license state and the Wikipedia revision. I disagree with making "a short verbatim quote from the source" a default bibliography requirement. For source-of-record items, commit SHA, oldid/revision URL, retrieval date, license state, and local mirror path are cleaner and lower-risk. For supporting commentary, quoted snippets can also blur the line between context and authority. The bibliography should mark each source role instead: primary contract, source-of-record, supporting commentary, or parent seed.

Claude's warning about transcription drift is exactly right and should be carried forward. The implementation plan should explicitly verify each detection list against the parent seed, because this issue is largely a structured transcription task. That is a better verification mechanism than broad prose review.

One smaller severity issue needs synthesis attention: Claude's sample `INDEX.md` marks `knowledge-cutoff` as `hard-fail`, while the planning brief says those disclaimers are "flagged" and the parent contract distinguishes hard-fail chatbot artifacts from other tells. I would not let the sample table silently decide that severity. The final plan should assign severity deliberately for `knowledge-cutoff`, probably by naming whether it is a hard-fail because any such phrase is incompatible with analyst voice, or a density/advisory rule because some date-qualified audit prose can be legitimate. The current brief should make that explicit rather than inherit it from an example.

I agree with Claude that the caveat should be authored early and treated as an integrity layer. I would add that it also has to be reachable from the resolver surface, not only present as prose, so [13] can surface it in failure messaging and avoid banlist-style enforcement.

Net: Claude's position strengthens the authoring and verification sequence. Codex's additions should still be merged in for machine-readable resolver data, structured threshold state, source-role bibliography, and explicit severity assignment for borderline rules.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-04-30: Codex wrote independent planning position from `planning/plan.md`, parent seed evidence, current backlink kit layout, and [13] validator planning context. Claude's planning file was not read.
- 2026-04-30: Codex wrote rebuttal addendum after reading Claude's independent planning position only. Claude's rebuttal addendum was not read.
