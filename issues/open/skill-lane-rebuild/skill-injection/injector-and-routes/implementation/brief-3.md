# Brief 3: injected `!` blocks + replay-injection.sh

## 1. Goal

Insert the two-`!`-line injected block into every SKILL.md and `_template`, and write `replay-injection.sh`. Plan D4, D11. Criteria 3, 4 of `brief.md`.

## 2. Acceptance criteria

1. Every `.claude/skills/*/SKILL.md` excluding `_shared` and `_principles`, plus `.claude/skills/_template/SKILL.md`, contains exactly one injected block of two `!` lines:
   - `` !`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` ``
   - `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill-name> "$ARGUMENTS"` `` with `<skill-name>` replaced by the skill's directory name.
2. `grep -c '^!`' on every covered SKILL.md = 2; `_template` included.
3. Placement matches the reference shape in `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` (injected block position in the skill body); if that file is absent, place the block immediately after frontmatter.
4. `.claude/skills/_shared/scripts/replay-injection.sh <handoff>`: extracts the `!` lines from the target skill's SKILL.md, substitutes `$ARGUMENTS` with the handoff path, runs them, lists `## ` section headers as "injected"; computes "declared" from frontmatter (principles + kit + route's subroutines + mapped libraries); diffs the two lists and prints both. Bash, `set -euo pipefail`.
5. Replay verified end-to-end: run it against a real or fixture handoff for `dev-build-astro` and paste output showing declared = injected.

## 3. Read-first

`../plan.md` D4/D11; `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md`; `.claude/skills/_template/SKILL.md`; `.claude/skills/dev-build-astro/SKILL.md`; the `inject-context.ts` delivered by brief-2 (its CLI and section headers); `ponytail.md`.

## 4. Change list

- ~69 SKILL.md edits (all skills minus `_shared`/`_principles`) + `_template/SKILL.md`.
- New `.claude/skills/_shared/scripts/replay-injection.sh` (executable).
- Depends on brief-2 output: the injector CLI and its `## ` section header format.

## 5. Do-not

- Do not modify `inject-context.ts` — report defects as a mismatch.
- Do not add `!` lines to `_shared` or `_principles` SKILL.md files.
- Do not change invoke-contract or handoff-schema — the `$ARGUMENTS` shape question is flagged for orchestrator-docs-skill-lane, not this leaf.
- No edits under `issues/`.
- Mismatch → return evidence to B. Restating: these exclusions keep dispatch-contract decisions in their owning leaf; the exception is a revised brief from B.

## 6. Ordered steps

1. Read the reference `!` shape and the injector's output format. Write the block template.
2. Apply the block to all covered SKILL.md files (a script loop is fine; verify count with `grep -c '^!'` per file = 2). (criteria 1–3)
3. Write `replay-injection.sh`. (criterion 4)
4. Run replay against a `dev-build-astro` handoff (fixture from brief-2's test is fine); paste declared-vs-injected output. (criterion 5)
5. Run test_changed.

Advisory: ~71 files, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`.

## 8. Done-when

Criteria 1–5 verified; replay output pasted showing declared = injected; test_changed output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
