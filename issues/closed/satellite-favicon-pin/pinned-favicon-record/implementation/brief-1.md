# Brief U1: render-side pinned favicon record

Worktree: /home/ivan/.akrogon/worktrees/framework/pinned-favicon-record-u1

## 1. Goal

Apply plan decisions D1 and D5: a site with a `favicon-assignment.json` record
rebuilds its recorded favicon on any pinned frozen renderer, not only on the
current `RENDERER_VERSION`. Fresh mark allocation stays current-renderer only.

## 2. Acceptance criteria

- `renderSiteRecorded` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
  calls `verifyFaviconRecord` and both `commitFavicon` calls WITHOUT the
  `input.rendererVersion === RENDERER_VERSION` guard. Commit stays before
  `treeHash` in both the dev-source and frozen-bundle branches.
- The stale comment "Favicon records render only on the current renderer;
  older pins ship no favicon" is replaced by the record rule (the record or
  plan entry the functions read decides).
- `commitFavicon` in `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`:
  the comment `// old-pin site: no favicon` becomes a "no record" statement.
  No other change to favicon-assign.ts.
- `planFavicons` is untouched: `currentVersion` restricts fresh marks to
  current-version targets.
- Planned test passes: `a recorded site pinned to 1.8.4 rebuilds with its
  recorded favicon and passes the per-site audit` in
  `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` (already
  committed, do not edit).

## 3. Read-first

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (renderSiteRecorded, ~L285-340)
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` (verifyFaviconRecord, commitFavicon)
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` (the new `pinned` tests)
- ponytail.md in the implement-issue skill folder

## 4. Change list and interfaces

Owns: `.claude/skills/dev-render-satellite/scripts/render-sites.ts`,
`.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`.
No prerequisite units; no shared test resource.

## 5. Do-not

- Do not touch `planFavicons`, `resolveRendererVersion`, `RENDERER_VERSION`, or
  any file under `renderers/` — locked design exclusions.
- Do not write or edit any test file. A planned test that is wrong or stays
  red after correct code returns a mismatch with evidence.
- Do not change any interface or scope; return a mismatch instead — the
  exception is a revised brief from A.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>`.

## 6. Ordered steps (advisory: 2 files, ~8 turns)

1. In render-sites.ts remove the version guard from `verified` (lines ~286-295)
   and from both `faviconCommitted` expressions (~305-314 and ~331-340);
   update the stale comment to state the record rule.
2. In favicon-assign.ts change `// old-pin site: no favicon` to a "no record"
   comment.
3. Install deps then run the targeted test in section 7.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t "rebuilds with its recorded favicon"
```

The sibling `pinned` test (`recordless site pinned to 1.8.4`) needs the audit
unit's ICON_LINK_TARGET_MISSING code and stays red in this worktree — expected,
not yours to fix.

## 8. Done-when, evidence and report

Guard removed, comments updated, targeted test green. Commit only your chunk
with a plain conventional-commit message (no trailers needed — you changed no
test file). Keep command output via `akrogon run-check --name <label> -- <cmd>`
and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
