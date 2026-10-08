# Brief 10: .gitignore keeps framework markers last (F8 merge fix)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u10`

## 1. Goal

Fix merge-check failure in `test:factory-update` (plan D5 fixtures): `root-meta.fixtures.ts` requires root `.gitignore` to end with `# <<< tamdoma-framework <<<`, but the leaf added unignore lines after it. Move those lines inside the block so the shape holds and fixture evidence stays tracked.

Failing output (merge-evidence/verify.log, reproduces locally):

```text
error: root .gitignore last line is not the end marker: ["!.claude/hooks/tests/fixtures/unit-outcome/**/.spec","!.claude/hooks/tests/fixtures/unit-outcome/**/.temp",""]
at root-meta.fixtures.ts:43
FAIL root-meta.fixtures.ts
```

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/root-meta.fixtures.ts` prints `meta-gitignore-ok` and exits 0.
2. `git check-ignore -q` exits 1 (not ignored) for `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/files/.spec/x` and for the same path under `.temp/x`, so evidence stays committed.
3. The six existing probes in the fixture (`.spec/x` ignored, `.temp/x` ignored, `node_modules/x` ignored, `.env` ignored, settings ignored, template SKILL.md not ignored) still pass.
4. No lines exist outside the `# >>> tamdoma-framework >>>` / `# <<< tamdoma-framework <<<` markers; the marker lines themselves are byte-identical.

## 3. Read-first list

- `.gitignore` — current file with trailing unignores after the end marker.
- `.claude/skills/admin-factory-update/test/root-meta.fixtures.ts` — marker wrap check and six probes.
- `.claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts` — block-replace policy showing the framework ships inside markers; copy its inside-the-block placement.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.gitignore` only.

Chunks that must land first: none. Shared test resource: none.

Needed change: move the two `!` lines plus their two comment lines from after `# <<< tamdoma-framework <<<` to just before it, keeping the exact `!` patterns:

```text
!.claude/hooks/tests/fixtures/unit-outcome/**/.spec
!.claude/hooks/tests/fixtures/unit-outcome/**/.temp
```

No new interface. No code change.

## 5. Do-not, reasons and exceptions

- Do not edit the marker lines themselves — the fixture pins their exact bytes.
- Do not edit any fixture or test file — the shape expectation is correct and the leaf broke it.
- Do not add new ignore or unignore patterns — only relocation is needed.
- Do not change other files — repairs are grouped by disjoint paths.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: markers stay byte-identical because adoption logic keys on them; tests stay untouched because they caught a real regression; no new patterns because relocation alone restores the shape; scope stays single-file because the sibling repair owns its own path. Exceptions are only a revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree (setup).
2. Reproduce red: `bun .claude/skills/admin-factory-update/test/root-meta.fixtures.ts` throws the end-marker error (criterion 1).
3. Edit `.gitignore`: cut the trailing comment plus two `!` lines and paste them immediately before `# <<< tamdoma-framework <<<`, keeping one trailing newline after the end marker (criteria 1-4).
4. Green: rerun the same fixture file, expect `meta-gitignore-ok` plus the other three `meta-*-ok` lines (criteria 1, 3).
5. Prove evidence stays tracked: `git check-ignore -q` on the two criterion 2 paths exits 1, and `git status --short` shows no deletion of committed fixture `.spec`/`.temp` files (criterion 2).

Advisory size: 1 file, under 8 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u10 && AKROGON_BASE=4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

(`test_changed` resolved per config; also run the targeted `bun .claude/skills/admin-factory-update/test/root-meta.fixtures.ts` and the two `git check-ignore -q` probes from section 6.)

## 8. Done-when, evidence and report

Green fixture file plus green `test_changed`; one commit on the detached worktree with message `fix: keep framework gitignore block last (F8)`; no `Test-Change:` trailer (not a test file); report filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
