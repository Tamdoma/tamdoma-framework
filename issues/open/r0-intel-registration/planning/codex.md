# Position

Codex agrees with the planning brief's resolved direction: this issue should add seven exact per-file rows to `.claude/docs/reference-index.md` for the live `r0-intel-method` component docs, placed immediately after the existing parent `INDEX.md` row. The requested change is narrow and corrective: the framework already treats `.claude/` as the engine zone and reference-index coverage as a framework documentation surface, so the right patch owner is the reference index, not the R0 method docs or the already-merged strategy leaves (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`).

The directory-row alternative should stay rejected. The audit implementation clears an added file only when it has an exact row or an accepted covering directory row, and `findCoveringDirectoryRow` deliberately returns `null` when same-parent file rows exist; the existing `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` row is such a same-parent file row, so a new `.claude/skills/_shared/libraries/r0-intel-method/` directory row would not satisfy the live drift check (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

The seven component docs are real live methodology files, and their own frontmatter/body gives enough purpose text to author honest index rows without changing the docs themselves (`.claude/skills/_shared/libraries/r0-intel-method/brief-intake.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`).

# Recommended Direction

Implement the plan as written, with no broadened scope:

- Add one row each for `brief-intake.md`, `harvest-to-saturation.md`, `voc-mining.md`, `input-distillation.md`, `recon.md`, `intel-sources.md`, and `keyword-opportunity.md`.
- Put the rows directly after the current `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` row so the family stays grouped in the index.
- Keep each Purpose cell specific to that component rather than repeating the parent summary. The component docs already supply clean descriptions: brief intake normalizes client briefs and unknowns; harvest covers saturated source-class research; VOC mining covers market voice, lexicon, and gaps; input distillation covers the 16 audience/concept inputs plus OCEAN/archetype/awareness application; recon covers native search, SERP analysis, and tagging; intel sources covers the marketing-health snapshot and Ahrefs doctrine split; keyword opportunity covers intent-aware demand scoring and fork-seeds.
- Use the parent `r0-intel-method/INDEX.md` as the common Related Docs anchor. Add only direct cross-references the component doc itself asserts, such as the persuasion-doctrine resonance model or OCEAN primitive, when that makes the row more useful without bloating the table.
- Do not edit `issues/config.yaml`, the audit script, any `r0-intel-method` component doc, or any `strategy-7r-audit` issue artifact.

# Risks

- A directory row looks tempting but will not clear the audit because same-parent file rows disable the covering-directory path in the current implementation (`issues/.scripts/audit-reference-index-drift.ts`).
- Rewriting the existing parent `INDEX.md` row would add unnecessary churn and could obscure the clean "seven missing exact rows" repair.
- Purpose cells that are too generic would technically pass the parser but weaken the index as a lookup surface; the live component docs are specific enough to avoid that.
- Related Docs cells can become noisy if every implied relationship is listed. Keep them to the parent index plus explicit cross-references from the component doc.
- Verification must use the actual branch/base pair for the corrective work; a stale base or unrelated head can make the drift report misleading even when the row shape is correct.

# Simpler Alternative

The only simpler acceptable implementation is seven exact rows with the parent `r0-intel-method/INDEX.md` as the sole Related Docs value for every new row. That keeps the patch minimal and should still satisfy the audit. The richer but still bounded version may add explicit component-owned cross-references where they are directly named in the docs.

# Checklist

- [ ] Add exactly seven new rows to `.claude/docs/reference-index.md`, one for each live component doc under `.claude/skills/_shared/libraries/r0-intel-method/`.
- [ ] Place the rows immediately after the existing `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` row.
- [ ] Preserve the existing `INDEX.md` row unchanged.
- [ ] Keep the patch limited to `.claude/docs/reference-index.md`.
- [ ] Write each Purpose cell from the corresponding component doc's actual role.
- [ ] Keep Related Docs cells bounded to the parent index and any explicit component-owned cross-reference.
- [ ] Re-run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` and confirm no output row starts with `.claude/skills/_shared/libraries/r0-intel-method/`.
- [ ] Re-run `bun run framework:verify`.
- [ ] Review `git --no-pager diff -- .claude/docs/reference-index.md` and confirm no unrelated index rows changed.

## Rebuttal Addendum

Claude's independent planning position reaches the same core conclusion Codex reached: the implementation must add seven exact per-file rows and must not use a single directory row. That agreement is grounded in the audit implementation, where `parseReferenceIndexRows` only reads pipe rows whose trimmed line starts with a backtick-wrapped path cell and `findCoveringDirectoryRow` returns `null` when same-parent file rows already exist (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

Codex accepts Claude's parser-format emphasis as a useful implementation constraint. The planning brief already says to match the pipe-table row shape, but Claude's callout makes the failure mode sharper: a visually plausible row that is not backtick-pathed would be invisible to the drift parser and would leave the gate red (`issues/.scripts/audit-reference-index-drift.ts`).

The only refinement is on Related Docs scope. Claude is right that the parent `INDEX.md` names the persuasion-doctrine brain-layer model and OCEAN primitive, and the component docs confirm those relationships for the rows that directly apply them, such as harvest SERP mapping, input distillation, recon, and keyword opportunity (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`). That should not become a blanket requirement to attach every parent-level cross-reference to every component row. The safer synthesis is: every new row links to the parent `r0-intel-method/INDEX.md`; individual component rows add only the cross-references their own content directly asserts.

There is no material disagreement to escalate. The shared path is seven additive rows, immediately after the existing parent row, with exact parser-visible row shape, component-specific Purpose cells, bounded Related Docs cells, no edits outside `.claude/docs/reference-index.md`, and verification through the drift audit plus `bun run framework:verify` (`.claude/docs/reference-index.md`; `issues/config.yaml`; `.claude/docs/framework-overview.md`).

**Round 2 - response to Claude's rebuttal-of-rebuttal.** Claude's second addendum does not introduce a new fork; it accepts the bounded Related Docs rule and confirms that the planning synthesis should carry three precise constraints: backtick-visible row shape, correct base/head selection for the drift audit, and Related Docs scoped to the parent index plus only component-owned cross-references. Codex agrees. The live parser contract makes the row-shape constraint non-negotiable because `parseReferenceIndexRows` reads only pipe rows whose trimmed line starts with a backtick-wrapped path cell, while `findCoveringDirectoryRow` confirms that seven exact file rows are still required (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

The only small tightening is wording, not direction: Related Docs richness should not be treated as a quality contest once the row is honest and bounded. The audit gates path coverage; the index's lookup value comes from accurate Purpose cells and directly asserted relationships. Therefore the synthesis should state the authoring rule plainly: every new row links to `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`, and a row adds OCEAN or persuasion-doctrine links only when that specific component doc names or applies that relationship (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`).

Net of the deeper round: no open planning fork remains. The synthesis can now be mechanical and decisive: preserve the seven-row decision, add the parser-visible backtick requirement as an acceptance item, require the implementer to run the drift audit against the actual corrective base/head pair, and keep Related Docs component-bounded (`issues/config.yaml`; `issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/framework-overview.md`).

## Addendum Log

- 2026-06-21 - Placeholder scaffold created during seed import.
- 2026-06-21 - Codex wrote the independent planning position from the planning brief and grounded live surfaces; rebuttal remains pending until Claude's independent position is reviewed.
- 2026-06-21 - Codex wrote the planning rebuttal against Claude's independent position; both positions agree on seven exact per-file rows, with Related Docs kept component-bounded.
- 2026-06-21 - Codex wrote the operator-requested Round 2 response to Claude's rebuttal-of-rebuttal; no new fork remains, and synthesis should carry the parser-visible row shape, base/head audit pairing, and bounded Related Docs rules.
