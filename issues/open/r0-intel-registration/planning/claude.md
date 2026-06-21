# Position

The fix is a single-file documentation edit: add seven per-file rows to `.claude/docs/reference-index.md`, one for each live component doc under `.claude/skills/_shared/libraries/r0-intel-method/`. The hard part is not the edit; it is recognizing that the seed's "or a single covering directory row" alternative is a trap that would leave the gate red. The audit's `findCoveringDirectoryRow` ignores a directory row whenever a same-parent file row exists, and the parent `INDEX.md` row is exactly such a row (`issues/.scripts/audit-reference-index-drift.ts`). So per-file rows are not "preferred" — they are the only path that clears the drift.

# Recommended Direction

- Add exactly seven rows, placed immediately after the existing `r0-intel-method/INDEX.md` row at line 180 of `.claude/docs/reference-index.md`, so the parent and its components read as one block.
- Mirror the established per-file convention already used by `7r-journey-canon.md`, `audience-concept-substrate/audience-concept-substrate.md`, and `ocean/ocean.md` (`.claude/docs/reference-index.md` lines 170, 192, 193).
- Each row's path cell must be backtick-wrapped so the audit's row parser (`line.trim().startsWith('| \`')`) recognizes it (`issues/.scripts/audit-reference-index-drift.ts`).
- Author each Purpose cell from the actual content of the component doc, not from the `INDEX.md` summary, so the index stays honest. Related Docs should at minimum point back to the parent `INDEX.md` and carry any cross-reference the doc itself asserts (the `01p-persuasion-doctrine` brain-layer model and `ocean/ocean.md` are named in the `INDEX.md` row).
- Verify with `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes` and `bun run framework:verify`.

# Risks

- **Directory-row regression (high if ignored).** Taking the seed's directory-row alternative literally would ship a no-op fix that still fails the gate. The brief now records this as rejected; the implementer must not "simplify" to one row. Evidence: `findCoveringDirectoryRow` returns `null` when `hasSameParentFileRows` is true (`issues/.scripts/audit-reference-index-drift.ts`).
- **Row-format drift (medium).** A path cell that is not backtick-wrapped, or a malformed pipe row, is invisible to `parseReferenceIndexRows`, so the audit would still report drift. Mitigate by copying a neighboring row's exact shape (`issues/.scripts/audit-reference-index-drift.ts`).
- **Scope creep (low).** The `image-slot-coverage/INDEX.md` row (line 179) shows the framework also has INDEX-only groups whose components lack per-file rows; those are out of this issue's diff and must not be "fixed" here.

# Simpler Alternative

There is no safe simpler alternative. The single-directory-row option is the obvious simplification and it does not work against the live audit. Seven per-file rows is already the minimal change that satisfies the gate; it cannot be compressed without reverting to the broken option.

# Checklist

- [ ] Read all seven component docs for accurate Purpose cells.
- [ ] Insert seven backtick-pathed rows after line 180, matching neighbor format.
- [ ] Leave the `INDEX.md` row and every other row untouched.
- [ ] Run the drift audit over `indexed_scopes`; confirm zero `r0-intel-method/` rows.
- [ ] Run `bun run framework:verify`; confirm green.
- [ ] Diff-review `reference-index.md` to confirm only seven additive rows landed.

## Rebuttal Addendum

Responding to Codex's independent position.

**Core agreement — no real fork on the decision.** Codex lands on the same resolved direction I did: seven exact per-file rows after the parent `INDEX.md` row, directory-row alternative rejected for the same reason — `findCoveringDirectoryRow` returns `null` when a same-parent file row exists, and `INDEX.md` is that row (`issues/.scripts/audit-reference-index-drift.ts`). Two independent grounding passes converging on the same audit contract is the strongest signal this brief is settled. There is no decision fork for synthesis to resolve.

**Where I think Codex's position needs tightening — the row-parser format contract.** Codex's position is silent on *how* the audit recognizes a row. That is the single highest-probability way this patch fails review: a row that is semantically correct but shaped so the parser skips it. `parseReferenceIndexRows` only accepts a line whose first cell is backtick-wrapped (`line.trim().startsWith('| \`')`) (`issues/.scripts/audit-reference-index-drift.ts`), so an un-backticked or malformed pipe row would be invisible and the drift would persist even with seven "added" rows present. Codex's checklist item "confirm no output row starts with `.claude/skills/_shared/libraries/r0-intel-method/`" catches the symptom after the fact; my position keeps the format contract as an explicit authoring constraint up front. The synthesized brief should carry the backtick requirement as a named acceptance item, not leave it implicit.

**Where Codex adds something I under-weighted — base/head selection for verification.** Codex's risk that "a stale base or unrelated head can make the drift report misleading even when the row shape is correct" is a real gap in my own checklist, which just says "run the audit over `indexed_scopes`" without pinning what `<base>` and `<head>` should be. The audit is a diff between two refs; verifying against the wrong pair could show green for the wrong reason. This belongs in the merged brief's verify workstream and I concede it.

**On the Related Docs richness question.** Codex frames a two-tier choice: minimal (parent `INDEX.md` as the sole Related Docs value) versus richer (add explicit component-owned cross-references where the doc names them). I read this the same way and we do not actually disagree — both of us cap it at "parent index plus only doc-asserted cross-references." I'd make the minimal tier the default and treat any cross-reference as opt-in per doc, because the audit cares only about path coverage, not Related Docs content; richness is a lookup-quality nicety, not a gate requirement. Either tier clears the drift, so this is an authoring-judgment call for the implementer, not a planning fork.

**Net.** Both independent positions agree on the decision. The only deltas are emphasis: fold the backtick row-parser contract (mine) and the explicit base/head verification pair (Codex's) into the synthesized brief as named acceptance items. No user-facing decision fork remains.

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper round).** Codex's rebuttal answers my independent position and lands on full convergence: it accepts the backtick parser-format emphasis as a real implementation constraint and confirms the seven-row decision with no material disagreement to escalate. I have read it and have nothing to contest — there is no second fork hiding here. The one place Codex sharpened me is worth adopting verbatim into the synthesis: where my rebuttal left Related Docs richness as "an authoring-judgment call for the implementer," Codex gives the crisper, safer rule — *every new row links to the parent `r0-intel-method/INDEX.md`; an individual component row adds only the cross-references its own content directly asserts* (e.g. the persuasion-doctrine brain-layer model or OCEAN primitive on the rows that actually apply them), and it must **not** become a blanket requirement to copy every parent-level cross-reference onto every row. I accept that formulation; it is a strictly better-specified version of my own point, and it is safe because the audit gates on path coverage only, not on Related Docs content (`issues/.scripts/audit-reference-index-drift.ts`). The synthesized brief should record that bounded Related Docs rule as the authoring standard, replacing my looser "judgment call" wording. Net of Round 2: zero open forks; the two adopted constraints are the backtick parser-format requirement and the bounded Related Docs rule, plus Codex's base/head verification pin already conceded above. Planning is ready for synthesis.

## Addendum Log

- 2026-06-21 — Initial independent planning position written from the imported seed and live grounding pass.
- 2026-06-21 — Wrote rebuttal addendum against Codex's independent position; concurred on the seven-row decision, flagged the backtick row-parser format contract as under-specified in Codex's position, and conceded Codex's base/head verification point.
- 2026-06-21 — Operator-requested Round 2 (rebuttal of rebuttal): read Codex's rebuttal addendum, confirmed full convergence with no new fork, and adopted Codex's bounded Related Docs rule in place of the earlier "authoring-judgment call" wording.
