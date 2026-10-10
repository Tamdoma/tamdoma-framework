# Brief U4 — writer guidance

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u4` (all paths below are relative to it).

## 1. Goal

Let the writer choose structure via canonical examples instead of the mandatory pattern table (plan D8). Proves brief criterion 8.

## 2. Numbered acceptance criteria

- AC1: `kit/contracts.md` "Section Pattern Emission" mandate (one canonical pattern per section, wireframe role as selector) replaced by free structure choice; wireframe role demoted to a hint in the same section.
- AC2: `kit/templates.md` pattern table (writer pattern → `shape_kind`) replaced by canonical examples for price list, feature rows, table, gallery framing, and lists — short markdown samples, not a selector.
- AC3: both files state the gap rule: a real component-library gap routes to the design owner, never flattened into prose.
- AC4: grep for the mandate remnants (`MUST emit one canonical markdown pattern`, `wireframe role is the selector`, `select one writer pattern per section`) across `.claude/skills/write-content/` returns empty; `bun run contracts:verify` (via section 7) passes.

## 3. Read-first list

- `.claude/skills/write-content/kit/contracts.md` (§ Section Pattern Emission, ~lines 331–342 plus surrounding section)
- `.claude/skills/write-content/kit/templates.md` (Reusable Blocks / pattern table, ~lines 289–296 plus surroundings)
- `.claude/skills/write-content/kit/contracts.md` manifest/frontmatter rules nearby (to match tone, not to change)
- Copy this pattern: the existing Canonical Client Gallery Framing block in `templates.md` — named, example-first, non-mandatory tone.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: nothing. Owned paths: the two kit files above, and only the pattern-mandate sections within them. Shared test resource: none.
Binding facts: the inert `writer_pattern` hint strings in `_shared/schemas/section-shape-contract.ts` stay untouched (plan D5). No composer edit. No test files change; proof is grep-absence + contracts:verify.

## 5. Do-not, reasons and exceptions

- Do not rewrite unrelated kit sections (manifest contract, heading hierarchy, SEO) — minimal diff. Exception: none.
- Do not touch `section-shape-contract.ts`, extraction, check, render, spine, or `package.json` — out of scope / sibling-owned. Exception: none.
- Do not leave a "SHOULD emit" mandate wearing example clothes — examples are illustrative, choice is the writer's. Reason: criterion 8 fails on a soft mandate. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: minimal diff keeps review clean and avoids sibling conflicts; the mandate must actually go, not soften; the only exception path is a revised brief from A.

## 6. Ordered steps

1. `contracts.md` (AC1): replace the mandate paragraph with free-choice + hint wording.
2. `templates.md` (AC2): replace the table with five short canonical examples.
3. Gap rule in both files (AC3).
4. Grep-absence proof (AC4) + section-7 commands.
- Advisory size: 2 files, under 10 turns.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold with pasted command results. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
