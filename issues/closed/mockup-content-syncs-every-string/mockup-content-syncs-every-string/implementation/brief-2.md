# Brief 2: U2 fixture runner (verify-refine-fixtures.ts)

## 1. Goal

`verify-refine-fixtures.ts` mirrors the new manifest shape. Plan decision D4: an entry carrying `applied_text` or `replaced_text` fails its schema guard; an `applied_content` entry needs a non-empty `replacements` list of `{replaced_text, applied_text}` with non-blank strings; every pair is checked against `present`/`absent` (applied_text equals a present member, replaced_text is a substring of some absent literal); shared-string parity runs per `applied_text`.

## 2. Acceptance criteria

1. `bun run test:mockup-refine` prints PASS for `two-round-baseline` and exits 0. The fixture `.claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline/deliverable/_applied-annotations.json` is already moved to `replacements` on the branch; you do not edit it.
2. `bun run hooks:typecheck` exits 0 (if the script is outside that tsconfig, also run `bun run skills:typecheck`).

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-syncs-every-string/mockup-content-syncs-every-string/plan-sketch.patch`, the first `diff --git` block (`verify-refine-fixtures.ts`). It is the planning sketch that passed. Start from it.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

- Owned path: `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` only.
- Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 0a80daf92a5659e0ebcabc2d37632d9b0628dd8b.
- `git apply --include='.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts' <plan-sketch.patch path>`, then review against D4.

## 5. Do-not

- Do not edit any test or fixture. A red planned check once your code is right is a mismatch you return. Exception: a revised brief from A.
- Do not touch `integrations/lens/closure-proof.ts` or prose (other workers). Exception: a revised brief.
- No acceptance of the old single-pair keys (design: fail loud).
- Never run any `git stash` subcommand (shared stash). Use a WIP commit, then before returning `git reset --soft <creation commit>` and commit the unit once.
- Never stop processes by pattern.

Reasons restated: tests locked after planning; scope split by unit; fail-loud design; shared stash. Exceptions only via a revised brief from A.

## 6. Steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Apply the sketch block (D4).
3. Run section 7 commands; fix until green.
4. Commit once: `feat(mockup-refine): fixture runner checks every replacement` (no co-author line).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-mockup-refine -- bun run test:mockup-refine`
- `akrogon run-check --name u2-typecheck -- sh -c 'bun run hooks:typecheck && bun run skills:typecheck'`

## 8. Report

Paste the `check <label>: <exit> <path>` lines. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
