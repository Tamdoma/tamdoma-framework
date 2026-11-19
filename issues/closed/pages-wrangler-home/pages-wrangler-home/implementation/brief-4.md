# Brief U4 — wrangler-path docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/pages-wrangler-home-u4` (detached, creation commit `ba44d9ca982012049cef8db876b3e21529593668`).

## 1. Goal

Two doc edits reflecting the tool-folder move (plan decision D8). All code and fixtures already landed — this is docs only.

## 2. Numbered acceptance criteria

1. `.claude/skills/AREA.md` — the `wrangler-bin.ts` line (currently says the resolver points at `<project_root>/node_modules/.bin/wrangler` or similar) is corrected to name both lanes: pages resolves `<repo root>/.claude/tools/pages-wrangler/node_modules/.bin`, workers keeps `<project_root>/node_modules/.bin`. AREA.md must stay within its ≤40-line shape and its exact second-level sections (Commands, Key files, Non-obvious patterns, See also).
2. `.claude/skills/admin-factory-update/SKILL.md` — gains the design's recovery sentence as a short paragraph after the `## Stopped runs` section: when an update removes a root dependency the site itself uses, restore the site's own version spec from the site's history before it was changed to the release's value, then run `bun install`.
3. No other file changes; no test files.

## 3. Read-first list

- `.claude/skills/AREA.md` — the file, especially the `wrangler-bin.ts` line.
- `.claude/skills/admin-factory-update/SKILL.md` — find `## Stopped runs`, place the new paragraph right after it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files you own:

- `.claude/skills/AREA.md` — one line corrected.
- `.claude/skills/admin-factory-update/SKILL.md` — one short paragraph added.

Chunks that must land first: all of U1–U3 (already on your base). Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do NOT touch any other file; do not expand AREA.md sections or restyle SKILL.md.
- Do NOT run `git stash` in any form — stash is shared across all worktrees. To set work aside: WIP commit, `git reset --soft ba44d9ca982012049cef8db876b3e21529593668`, one returned commit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `AREA.md` (AC1), then `SKILL.md` (AC2).
2. Verify `wc -l .claude/skills/AREA.md` ≤ 40.
3. One commit on the detached HEAD, e.g. `docs(wrangler-home): tool-folder path in AREA and recovery note`. No test changes → no `Test-Change:` trailer.

Advisory size: 2 files, under 8 turns.

## 7. Commands

No test commands — docs only. `wc -l .claude/skills/AREA.md` for the shape check.

## 8. Done-when, evidence and report

Done when AC1–AC3 hold and your one commit exists. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
