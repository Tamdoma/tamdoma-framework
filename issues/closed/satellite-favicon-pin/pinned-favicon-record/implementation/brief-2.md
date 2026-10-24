# Brief U2: audit-side icon-link check

Worktree: /home/ivan/.akrogon/worktrees/framework/pinned-favicon-record-u2

## 1. Goal

Apply plan decisions D2, D3, D4: the per-site audit checks local
`rel="icon"` hrefs for every site WITHOUT a favicon record, resolving each to
a file inside dist, halting `ICON_LINK_TARGET_MISSING` naming site and page.
Recorded sites keep `verifyFavicon`'s existing checks unchanged.

## 2. Acceptance criteria

- New `verifyIconLinks(siteRoot: string, siteId: string): void` in
  `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, called
  from `runPerSiteStrict` immediately after
  `payload.favicon = await verifyFavicon(siteRoot, siteId);` — and ONLY when
  the result is null (recordless site). Recorded sites never reach it.
- Per href in every dist HTML file's `link[rel="icon"]` (existing
  `htmlFiles(siteDist(siteRoot))` inventory + `node-html-parser` `parse`):
  skip empty/external (`scheme:`)/`data:` hrefs; strip `?`/`#` suffix;
  `decodeURIComponent` (malformed percent sequences halt, never throw);
  leading `/` resolves against dist, otherwise against `dirname(filePath)`;
  `resolve()` the result and halt when it is not under `dist` + `sep`, when
  it does not exist, or when it is not a file. Zero icon links passes.
- Halt: `throw new AuditHalt('ICON_LINK_TARGET_MISSING', ...)` with message
  naming siteId, the page file path and the href (e.g.
  `${siteId}: ${filePath} links ${href} ...`). Same code for missing,
  outside-dist and malformed-percent halts.
- The stale pre-1.7.0 comment on `verifyFavicon` is updated to state the new
  rule (recorded sites keep these checks; recordless sites get the icon-link
  scan).
- Docs: add one `ICON_LINK_TARGET_MISSING` row beside `FAVICON_RECORD_MISMATCH`
  in `.claude/skills/test-audit-satellite-network/kit/quickref.md` and one
  bullet in the per-site halt list of
  `.claude/skills/test-audit-satellite-network/subroutines/phases/per-site.md`.
- Planned tests pass (already committed, do not edit): the two `icon-link`
  cases in run-fixtures.ts.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`runPerSiteStrict` ~L442-490, `verifyFavicon` ~L664, `siteDist`/`htmlFiles`/`walkFiles` ~L861-889, imports ~L7-50)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (the two
  `icon-link` captureCase blocks, `writeSiteDist` placeholder)
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` (halt-code table ~L59-90)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/per-site.md` (halt list ~L44-49)
- ponytail.md in the implement-issue skill folder

## 4. Change list and interfaces

Owns: `audit-core.ts`, `kit/quickref.md`,
`subroutines/phases/per-site.md`. No prerequisite units; no shared test
resource. Everything needed (`parse`, `htmlFiles`, `siteDist`, `resolve`,
`dirname`, `sep`, `existsSync`, `statSync`) is already imported in
audit-core.ts — add no dependency.

## 5. Do-not

- Do not alter `verifyFavicon`'s checks, codes or messages — criterion 6
  locks them.
- Do not put the check in `perSiteCheckIds`/`runNamedCheck` or make it a
  named check — design says a direct call from the per-site path.
- Do not check non-icon `link` hrefs (excluded by design).
- Do not write or edit test files; a wrong or persistently red planned test
  returns a mismatch with evidence — the exception is a revised brief from A.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>`.

## 6. Ordered steps (advisory: 3 files, ~12 turns)

1. Add `verifyIconLinks` near `verifyFavicon` in audit-core.ts; update the
   `verifyFavicon` docblock comment.
2. Call it in `runPerSiteStrict` guarded by `payload.favicon === null`.
3. Add the quickref.md row and the per-site.md bullet.
4. Install deps then run the targeted commands in section 7.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only icon-link
bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t "recordless site pinned"
bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t "1.6.3"
```

The `favicon-e2e` `rebuilds with its recorded favicon` test needs the render
unit's guard removal and stays red in this worktree — expected, not yours to
fix. Watch for regressions in the `icon-link`/`FAVICON_RECORD_MISMATCH`
fixture cases only; other fixture suites are A's to verify.

## 8. Done-when, evidence and report

Check implemented, docs updated, targeted commands green. Commit only your
chunk with a plain conventional-commit message (no trailers — you changed no
test file). Keep command output via `akrogon run-check --name <label> -- <cmd>`
and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
