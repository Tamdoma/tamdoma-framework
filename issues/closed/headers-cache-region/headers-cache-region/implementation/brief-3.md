# Unit 3 (wave 3): csp-spine test rewrite + sitemap-finalizer check — criterion 5

## 1. Goal

Make the csp-spine suite assert the region property instead of whole-file text (plan D9-D10, brief criterion 5) and verify the fixture finalizer needs no diff.

## 2. Acceptance criteria

- `.claude/hooks/tests/csp-spine.test.ts`: the `expect(run.headersText.startsWith('/*\n'))` assertion (~line 445) becomes a region assertion — `startsWith('# tamdoma:headers:begin\n/*\n')` (use the literal marker; the file has no import from write-policy). Update the adjacent "whole _headers"/stage comments where they describe whole-file semantics.
- Any other assertion in this file that assumes the file's first line is `/*` or counts blocks changes to the region property; stage-4's `dist/_headers === public/_headers` byte-equality stays (that compares write-to-build copy, not shape).
- `bun test ./.claude/hooks/tests/csp-spine.test.ts` green end-to-end (real `bun run build` fixture stage included).
- `.claude/hooks/tests/fixtures/csp-spine/site/sitemap-finalizer.cjs`: verify byte-identity with `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` and report it; already identical → no edit.

## 3. Read-first

- Worktree `.claude/hooks/tests/csp-spine.test.ts` (edit here).
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — current `renderHeaders` output shape (region + markers).
- `.claude/hooks/tests/csp-headers-region.test.ts` — region shape examples.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns `.claude/hooks/tests/csp-spine.test.ts` and `.claude/hooks/tests/fixtures/csp-spine/site/sitemap-finalizer.cjs` (verify-only). Land first: units 1-2 (writer + verifier landed). Worktree created at lane HEAD `68818f2474` (units 1-2 landed); install deps with `bun install --frozen-lockfile --backend=copyfile`.

## 5. Do-not, reasons and exceptions

- This unit is a test rewrite authorized by the plan (lock 4a: whole-file literal pins rewritten to properties). Do not edit product code, other test files or docs — a red test that stays red once the file asserts the region property is a mismatch returned to A.
- Keep `cspLine`, `headerBlocks`, `assertPolicySurface` semantics for what they measure (the `/*` block contents).
- Never run `git stash`; WIP-commit + `git reset --soft <creation commit>` before one final commit.
- The commit needs a `Test-Change:` trailer for `csp-spine.test.ts` citing plan lock 4a (region property replacing whole-file pin).

## 6. Ordered steps

1. Find every whole-file assertion in `csp-spine.test.ts` (`startsWith('/*\n')`, block-count/shape pins, comments).
2. Rewrite to the region property (marker-prefixed `/*` block, `/_assets/*` block present in region).
3. Diff the fixture finalizer vs the kit copy; report.
4. Run the targeted command until green; commit `test(headers-cache-region): csp-spine asserts the marked region` with the `Test-Change:` trailer.

Advisory: 1-2 files, under ~30 turns.

## 7. Commands

- `akrogon run-check --name 'u3-spine' -- bun test ./.claude/hooks/tests/csp-spine.test.ts`

## 8. Done-when, evidence and report

`csp-spine.test.ts` asserts the region property and is green including stages 4-5; fixture finalizer identity reported. Commit ID + `check <label>: <exit>` line in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
