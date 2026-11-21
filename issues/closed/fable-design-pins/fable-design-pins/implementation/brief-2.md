# Brief 2: U2 recorded-session tests check the recorded pin

## 1. Goal

Recorded-session tests check each recording against the pin it was recorded at, not the live skill pin. This means a pin change does not force a re-record. Plan decisions D6 and D7.

## 2. Numbered acceptance criteria

1. `declared-surfaces.test.ts`: each `STAGES` entry gets `recordedPin: { model: 'claude-opus-5-5', effort: 'medium' }`, with a one-line comment above `STAGES`: `// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.` The `skillPin` helper and the `extractFrontmatter` import are removed. The loop destructures `recordedPin`. The test title becomes `child transcript matches the pin it was recorded at`, and the test passes `recordedPin` to `checkChildTier`.
2. `media-intake-spine.test.ts`: the `skillPin` const helper (with its F2 comment) and the `extractFrontmatter` import are removed. In stage 4 and stage 5, `const pin = { model: session.tier_check.model, effort: session.tier_check.effort };` follows the comment `// Each recording is checked at the pin it was captured at (tier_check), not the live pin.` The `declared model` expectation and the two `recorded pin model` and `recorded pin effort` expectations are removed. The `tier.pass` message reads `' tier check vs recorded pin: '`.
3. In `media-intake-spine.test.ts`, the local `SessionJson.tier_check` type (about line 827) narrows to `{ pass: boolean; failure: string | null; model: string; effort: string }`. All 8 recordings under `fixtures/mockup-bundle/recordings` and `fixtures/mockup-video/recordings` hold `claude-opus-5-5`/`medium`, so this states the real shape. Without it, `hooks:typecheck` fails with TS2345. Add no cast and no null check.
4. Both test files pass, and `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/tests/declared-surfaces.test.ts:20-130`
- `.claude/hooks/tests/media-intake-spine.test.ts:50-60, 820-870, 980-1010, 1130-1160`
- `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier`)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/fable-design-pins/fable-design-pins/plan-trial.patch`, which holds the exact hunks for both files, already applied and green at plan time, plus the line-827 type fix
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/tests/declared-surfaces.test.ts`, `.claude/hooks/tests/media-intake-spine.test.ts`.

Must land first: none. Shared test resource: none (it reads the committed recordings only). Worktree created at commit 856f21049.

Interface: `checkChildTier(dispatch, { path, entries }, pin: { model: string; effort: string })` returns `{ pass, failure }`.

These are planned changes to existing tests, decided by the locked #734 decision. You make them because the plan assigns them to this unit, not as an ad-hoc test edit.

## 5. Do-not, reasons and exceptions

- Do not re-record or hand-patch any recording or fixture. The hard limits forbid it.
- Do not touch skill frontmatter, the pool or `contracts-verify.ts`. They belong to brief 1.
- Change nothing else in the two test files beyond section 2. Any other red test is a mismatch to return to A.
- Never run any `git stash` subcommand. All worktrees share one stash. Set work aside with a WIP commit, then `git reset --soft 856f21049` before returning and make one unit commit.
- Do not stop processes by pattern. Use `akrogon stop-run <run-id>`.
- Scope or interface changes go back to A as a mismatch with evidence. The exception is a revised brief from A.

These exclusions keep the recordings authentic, keep this unit apart from brief 1, and keep the shared stash safe.

## 6. Ordered steps

1. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `declared-surfaces.test.ts` (criterion 1).
3. Edit `media-intake-spine.test.ts` (criteria 2 and 3).
4. Run the section 7 commands (criterion 4).
5. Make one commit, with the message below.

Advisory size: 2 files, under 12 turns.

Commit message:

```
test(recordings): check recorded sessions against the pin they were recorded at

Test-Change: .claude/hooks/tests/declared-surfaces.test.ts tier check uses per-stage recordedPin instead of the live SKILL.md pin; source: #734 decision, recorded-session tests check each recording against the pin it was recorded at
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts tier check uses session.tier_check instead of the live SKILL.md pin, tier_check type narrowed to the recorded string shape; source: #734 decision, recorded-session tests check each recording against the pin it was recorded at
```

Do not add a Co-Authored-By line.

## 7. Commands

- `akrogon run-check --name u2-recorded -- bun test --timeout=30000 ./.claude/hooks/tests/declared-surfaces.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Both commands exit 0. Cite each printed `check <label>: <exit> <path>` line, and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
