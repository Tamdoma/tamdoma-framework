# Brief R1: seal resolves canonical handoff paths (review-B F1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/copy-review-record-r1` (created at commit `0937e17007` — edit there, commit there).

## 1. Goal

Repair review finding F1: `seal-copy-review.ts` must resolve canonical marker-rooted handoff paths (`/seo/...`, `/.spec/...`) through the framework's repo-path helper instead of opening them natively, so the satellite lane's Exit — which passes the handoff's own path values verbatim — can seal a real review.

## 2. Numbered acceptance criteria

1. The already-committed test "copy review seal handoff paths > canonical marker-rooted paths seal exactly like native paths" in `.claude/hooks/tests/review-copy-edit.test.ts` passes (it is red on your base — do NOT edit it or any test; a wrong or red planned test is a mismatch returned to me).
2. All other tests in that file still pass (23 pass before, one other red — "scope equality is by set" is a DIFFERENT repair's reproduction and stays red in your lane; everything else green).
3. Native absolute paths (the existing tests' inputs) keep working unchanged.

## 3. Read-first list

- `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` — the file you edit; the four positional args at the `import.meta.main` block.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (L178): canonical marker-rooted paths (`.spec`/`.claude`/`.temp` first segment) resolve relative to the repo root; `.spec` redirects to `TAMDOMA_TEST_SPEC_ROOT` when set; leading-slash paths whose first segment is an existing repo-root directory (like `/seo/...` when `<root>/seo` exists) resolve inside the repo; other native absolute paths stay native.
- `.claude/workflow/orchestrator/handoff-schema.md` "Path Requirements" section — the contract: consumers resolve canonical handoff values through this helper.
- `.claude/hooks/tests/review-copy-edit.test.ts` — the red test near the end (read-only) shows the exact call: the seal subprocess invoked with `/seo/satellite-network/<id>` as network_root and `/.spec/...` paths for before/log/handoff. The test subprocess inherits `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` pointing at the temp project root, which is how the resolution binds.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` only. No other file.

The smallest correct repair: resolve the four CLI positional arguments (`network_root`, `before.json`, `log_path`, `handoff_path`) through `resolveRepoPathField` (import it from `../../_shared/libraries/repo-paths/index.ts` — check the exact existing sibling import style in other scripts) before use. Resolution happens once at the CLI boundary in `seal()` or the main block. FS operations (existsSync, readFileSync, spawn args to check-review-edit, writeJsonAtomic) consume the resolved paths.

Decide and document in one code comment: what the record entry's `log_path` stores — the verbatim argument or the resolved path. Prefer the verbatim argument (the entry records what the handoff declared, and existing tests pass native paths so both readings pass); do not overthink this.

Do NOT touch `check-review-edit.ts` — it takes plain filesystem paths because the seal resolves before spawning it.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — a wrong or red planned test is a mismatch, return it with evidence. Exception: none.
- Do not change scope-comparison logic — that is repair R2, a separate serial wave. Exception: none.
- Do not edit any other file. Exception: none.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft 0937e17007` and make the unit's single returned commit.

## 6. Ordered steps

1. Read the files in section 3.
2. Apply the resolution in `seal-copy-review.ts`.
3. Install deps (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), run the section-7 command, iterate until the F1 test passes and no other test regressed.
4. Commit one commit, message starting `fix(copy-review-record): resolve canonical handoff paths in the seal`.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` (from your worktree root) — expected after repair: 24 pass 1 fail, the only failure being "scope equality is by set: repeated handoff ids never write out-of-scope entries" (a different repair's reproduction). If anything else fails, repair or report.
- `bun run skills:typecheck` — must produce no errors in your file (pre-existing errors elsewhere: report them, do not fix).

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The F1 test passes, no other regression, one commit exists in your worktree, and you return the commit id plus this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
