# Brief 4 — shallow replay on a mini source repo (leaf fixture-flakes, unit U4, plan D4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/fixture-flakes-u4` (detached at leaf HEAD cfc9a1aee). Edit and commit only there.

## 1. Goal

The test `recorded skill source replays in a fresh shallow checkout without the source commit` in `.claude/hooks/tests/check-shape-inline-trace.test.ts` currently `git clone --depth 1`s the whole 36 619-file framework checkout (~5.6 s measured, timed out under load). Replace it with a depth-1 clone of a minimal source repo holding only the checker surface + the recorded skill tree. The committed file-count guard (`< 200` files in the checkout) must pass.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` fully green including the committed `< 200 files` assert inside the shallow test.
2. The replay still proves the real boundary: `git -C <clone> cat-file -e <recorded source_revision>^{commit}` fails (clone lacks the source commit), the checker script runs *from inside the clone* (`bun <clone>/.claude/workflow/scripts/check-shape-inline-trace.ts`), and it exits 0 with `{pass:true}` against the committed receipt.
3. Deliberate-break evidence (never committed): mutate the clone's `.claude/skills/design-create-components/SKILL.md` (one byte) after cloning, run the same checker → it must fail with `revision-mismatch`. Paste the output, revert.
4. Restore the test's `{ timeout: 30000 }` (base had 30 000; a sibling leaf raised it to 120 000 for the big clone — the mini clone is ~seconds so the tighter bound stands under cut-rules 5a).
5. The committed fixture `fixtures/shape-inline-trace/` is unchanged.

## 3. Read-first list

- Your file: `.claude/hooks/tests/check-shape-inline-trace.test.ts` (esp. the shallow test + `FIXTURE_DIR`, `SKILL_TREE`).
- `/.claude/workflow/scripts/check-shape-inline-trace.ts` — imports: `./lib/session-trace`, `../../hooks/infrastructure/frontmatter-utils`, `./shared-utils`, `js-yaml`. What the replay uses from the checkout: `skillSourceTree('HEAD')` → `git -C defaultRoot() rev-parse HEAD:.claude/skills/design-create-components` and `skillPinFromFile(defaultRoot()/.claude/skills/.../SKILL.md)`; `defaultRoot()` is `import.meta`-relative, so the script must sit at `.claude/workflow/scripts/` inside the clone.
- `/.claude/workflow/scripts/shared-utils.ts`, `/.claude/workflow/scripts/lib/session-trace.ts`, `/.claude/hooks/infrastructure/frontmatter-utils.ts` — enumerate the real import closure (grep their `import`/`from` lines; include e.g. `.claude/hooks/types.ts` if imported).
- The committed receipt: `.claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json` → `extension.source_skill_tree` and `source_revision`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Build the mini source repo per test:

1. `git init` a scratch `mini-src`.
2. Materialize `.claude/skills/design-create-components/` at the *recorded* tree: `git -C <repoRoot> archive <recorded.extension.source_skill_tree> | tar -x -C mini-src/.claude/skills/design-create-components` (tree sha from the committed receipt, not HEAD's working tree — they should coincide today; assert equality and fail loudly if they drift).
3. Copy the checker import closure listed in section 3, preserving relative layout (`.claude/workflow/scripts/...`, `.claude/hooks/...`). Use `git show HEAD:<path>` or direct cp — committed bytes.
4. `git -C mini-src add -A && git -C mini-src -c user.email=t@t -c user.name=t commit -qm x`, then `git clone --no-local --no-tags --depth 1 file://<mini-src> <clone>` (or plain path clone — `--no-local` keeps it a real clone).
5. Keep the existing `cat-file -e` absence assert and `node_modules` symlink; run the checker from the clone as today.

Keep all other tests untouched.

## 5. Do-not

- Do not edit `check-shape-inline-trace.ts`, the fixture dir, or any other test file. Mismatch otherwise.
- Do not weaken the committed `< 200` assert or drop the `cat-file -e` absence assert.
- If the recorded `source_skill_tree` no longer equals the tree a fresh `HEAD:` resolves, do NOT paper over it — that means the committed-receipt replay test is already red; return a mismatch with the two shas.
- Do not commit the deliberate break.

Restated: one owned file, replay still exercised at the real boundary inside a minimal shallow clone, receipt untouched; conflicts go back to A.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/fixture-flakes-u4 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Rework the shallow test per section 4; restore `{ timeout: 30000 }`.
3. `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` — all green (acceptance 1–2); paste wall time.
4. Deliberate break per acceptance 3, record, revert.
5. Commit with trailer `Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts leaf fixture-flakes plan D4: replay in a depth-1 clone of a minimal source repo instead of the full checkout`. Report the commit id.

Advisory: 1 file, ~15 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Tests: `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts`
- Keep output only via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Shallow test green on the mini clone (file count + absence asserts hold), all other tests green, `revision-mismatch` break pasted and reverted, wall time pasted, commit id reported, worktree clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
