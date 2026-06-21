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

Pending peer (`codex.md`) independent position.

## Addendum Log

- 2026-06-21 — Initial independent planning position written from the imported seed and live grounding pass.
