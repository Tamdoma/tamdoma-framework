# Position

Implement the issue as a single reference-index edit: add exactly seven parser-visible per-file rows to `.claude/docs/reference-index.md`, immediately after the existing `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` row. The implementation brief is already correctly narrow: one file, additive rows only, no audit-script change, no component-doc rewrite, and no directory-row substitution (`issues/open/r0-intel-registration/implementation/plan.md`; `.claude/docs/reference-index.md`; `issues/.scripts/audit-reference-index-drift.ts`).

The decisive implementation constraint is row visibility. `parseReferenceIndexRows` filters to table lines whose trimmed text starts with a backtick-wrapped path cell, so each new row must use the same pipe-table shape as neighboring rows: ``| `<path>` | <purpose> | <related> |`` (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`). A row that reads well to a human but lacks the backticked first cell would not satisfy the gate.

The directory-row alternative should remain rejected during execution. Because the live audit suppresses covering directory rows when any same-parent file row exists, the existing `r0-intel-method/INDEX.md` row means a `.claude/skills/_shared/libraries/r0-intel-method/` directory row would not clear added-file drift for the seven component docs (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

# Recommended Direction

Keep the implementation mechanical and reviewable:

1. Insert seven rows directly below the existing parent `INDEX.md` row, one for each component doc named by the planning and implementation briefs (`issues/open/r0-intel-registration/planning/plan.md`; `issues/open/r0-intel-registration/implementation/plan.md`).
2. Derive each Purpose cell from that component's own frontmatter and first section, not from a generic parent summary. The purpose should make each row useful in the lookup map without re-transcribing the whole method (`.claude/skills/_shared/libraries/r0-intel-method/brief-intake.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`).
3. Make the Related Docs cell bounded: always include the parent `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`, then add only directly asserted cross-library relationships. `input-distillation.md` directly applies OCEAN and the persuasion brain-layer / relatability models; `harvest-to-saturation.md`, `recon.md`, and `keyword-opportunity.md` directly name the brain-layer model; the other rows should not inherit those links unless their own docs assert them (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`).
4. Verify against the actual corrective base/head pair, then run `bun run framework:verify`. The audit is diff-based, so a green result against the wrong refs is not meaningful (`issues/open/r0-intel-registration/planning/plan.md`; `issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/framework-overview.md`).

# Risks

- **Invisible rows:** Missing backticks around the first cell leaves rows unread by `parseReferenceIndexRows`, preserving drift even though the Markdown looks plausible (`issues/.scripts/audit-reference-index-drift.ts`).
- **Wrong verification refs:** Running the drift audit against stale or unrelated refs can hide whether this issue actually repairs the added `r0-intel-method/` files (`issues/open/r0-intel-registration/planning/plan.md`; `issues/.scripts/audit-reference-index-drift.ts`).
- **Over-broad Related Docs:** Copying every parent-level cross-reference onto every component row would make the index noisier and less honest than the component docs themselves support (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`).
- **Neighbor-row churn:** Editing the parent `INDEX.md` row or unrelated reference-index rows would violate the issue's one-file, seven-addition contract even if verification passes (`issues/open/r0-intel-registration/implementation/plan.md`; `.claude/docs/reference-index.md`).

# Simpler Alternative

The only simpler-looking alternative is a single covering directory row, but it is not a valid implementation because the audit ignores such a covering row when same-parent file rows exist. The smallest valid implementation is therefore still seven additive per-file rows (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

# Checklist

- [ ] Read the seven component docs immediately before authoring the Purpose cells.
- [ ] Add exactly seven rows in `.claude/docs/reference-index.md`, immediately after the existing `r0-intel-method/INDEX.md` row.
- [ ] Use the parser-visible row shape with a backtick-wrapped path cell for every new row.
- [ ] Include the parent `r0-intel-method/INDEX.md` in every Related Docs cell.
- [ ] Add OCEAN or persuasion-doctrine links only when the specific component doc directly names or applies that relationship.
- [ ] Leave the existing `INDEX.md` row and all unrelated rows unchanged.
- [ ] Run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` against the actual corrective base/head pair and confirm zero `r0-intel-method/` drift rows.
- [ ] Run `bun run framework:verify`.
- [ ] Diff-review `.claude/docs/reference-index.md` and confirm the patch is exactly the seven additive rows.

## Rebuttal Addendum

Claude's implementation position lands on the same executable shape as mine: exactly seven additive rows, placed directly after the `r0-intel-method/INDEX.md` row, formatted as the live three-column pipe table, and bounded so each Related Docs cell starts with the parent `INDEX.md` and adds OCEAN or persuasion-doctrine links only when the component doc itself supports them (`issues/open/r0-intel-registration/implementation/plan.md`; `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`). I agree with that direction and would carry it into synthesis without inventing another implementation fork.

The strongest part of Claude's position is the execution hardening around table shape. The live parser only keeps lines whose trimmed text starts with ``| ` ``, then reads the first cell as the indexed path, so Claude is right that a two-column row, a four-column row, or an un-backticked first cell is not a harmless Markdown variation; it is a parser-invisible row and would leave drift in place (`issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`).

One wording should be tightened before the final implementation plan is approved: Claude says to set "head = working state." The audit script's positional mode accepts `<base-ref> <head-ref>` and shells through `git diff --name-status --find-renames <baseRef> <headRef> -- <scopes>`, so the head argument must be a real git ref or commit-ish, not the phrase or concept of an uncommitted working tree (`issues/.scripts/audit-reference-index-drift.ts`). If implementation verifies uncommitted edits, it should do so consciously: either use the script's supported `--worktree <slug>` lane for a managed issue worktree, or use a real head ref while recognizing that `referenceIndexContent` is read from the current repo root. The synthesis should preserve the intent of Claude's warning - verify the actual corrective diff - while naming a supported invocation shape.

I also agree with Claude's low-scope warning about neighboring `image-slot-coverage/INDEX.md` rows. The issue contract is only the seven `r0-intel-method/` component docs, and the implementation brief explicitly excludes unrelated index cleanup (`issues/open/r0-intel-registration/implementation/plan.md`; `.claude/docs/reference-index.md`). That point belongs in preservation constraints, not as expanded scope.

Net: Claude's position confirms the implementation is ready to synthesize as a narrow additive reference-index edit. The only change I would make is to phrase verification as "use the actual corrective base/head or supported worktree audit mode" rather than "head = working state," because the script's public CLI does not define an arbitrary working-state head ref (`issues/.scripts/audit-reference-index-drift.ts`).

## Addendum Log

- 2026-06-21 - Codex wrote the implementation rebuttal against Claude's independent position; both positions converge on seven additive parser-visible rows, with one verification wording correction around supported base/head or worktree audit invocation.
- 2026-06-21 - Codex wrote the independent implementation position: execute the issue as seven additive parser-visible reference-index rows, with bounded Related Docs and verification against the actual corrective base/head pair.
- 2026-06-21 — Placeholder scaffold created during seed import.
