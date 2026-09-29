# Brief U5: mpa fixture wiring and negative harness (canonical-gates)

## 1. Goal

Implement plan D10 plus checklist items 10-11: wire the `build-origin` integration into the mpa-navigation fixture and add the negative phase to its runner. All paths below are under `.claude/skills/dev-build-astro/test/mpa-navigation/` in your worktree unless stated otherwise.

## 2. Numbered acceptance criteria

AC-U5.1: `test/mpa-navigation/build-origin.cjs` is a byte-equal copy of the landed `kit/pattern-build-origin.cjs` (copy with `cp`, prove with `cmp`). `test/mpa-navigation/astro.config.mjs` imports and registers the `build-origin` integration in the same shape as the kit template.
AC-U5.2: `run.js` gains a negative phase after the main gates pass: copy the fixture to `os.tmpdir` via `mkdtempSync` excluding `node_modules`, `dist`, `.astro` and `test-results`; symlink `node_modules` from the fixture; in the temp copy only, revert the `BaseLayout.astro` canonical default from `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)` to `Astro.url.href`; run `bunx astro build` with `SITE=http://localhost` in the temp dir; run `scripts/verify-sitemap.js` on the temp dir and assert exit nonzero with a `HEAD_TAG_MISMATCH` finding in combined output; remove the temp dir in a `finally`. The temp copy is never under the repo. Match the file's ESM style (`node:` imports).
AC-U5.3: `bun run test:mpa-navigation` passes end to end, including the negative phase. The Playwright trace paths printed by the run are pasted in your report.
AC-U5.4: After the run, `grep -rn "Astro.url.href" .claude/skills/dev-build-astro/test/mpa-navigation/src/` returns empty (no revert left in the tree).

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`
- `.claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro` (the canonical-default line to revert in temp only)
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` (landed by U1; your copy source)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Prerequisite chunks: U1 (kit file to copy), U2 (`verify-sitemap.js` emitting `HEAD_TAG_MISMATCH`), U3 (`verify-404.js` new checks, enforced by the runner's 404 gate). Confirm all three are present in your worktree with grep before editing; if any is absent, stop and return a mismatch naming it.
- Owned paths: `test/mpa-navigation/astro.config.mjs`, `test/mpa-navigation/build-origin.cjs` (new), `test/mpa-navigation/run.js`.
- Consumed outputs: U1 record writer, U2/U3 gate findings.
- Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `src/layouts/BaseLayout.astro` in the repo; the revert exists only in the temp copy. Reason: the brief forbids leaving the revert in the tree.
- Do not weaken the existing head-tag check or any gate invocation in `run.js`. Reason: the negative phase adds coverage, it must not subtract any.
- Do not touch verifiers, kit files, fixtures, or docs. Reason: other units own them.
- On a scope or interface conflict, including a red baseline that looks unrelated to this brief, return a mismatch with evidence instead of working around it. The exception is a revised brief from B authorizing that change.
- Restated: reasons keep the revert temporary and existing coverage intact; the only exception path is a revised brief.

## 6. Ordered steps

1. Run `bun install` at the worktree root; grep-confirm the U1/U2/U3 prerequisites.
2. Copy the kit file with `cp`, verify with `cmp`, wire `astro.config.mjs` (AC-U5.1).
3. Extend `run.js` with the negative phase (AC-U5.2).
4. Run `bun run test:mpa-navigation`. This is slow (two astro builds plus Playwright; install Chromium with `bunx playwright install chromium` first if the run reports missing browsers). Allow a long timeout; if the command exceeds the tool timeout, rerun it in the background writing to `/tmp/canonical-gates-u5-mpa.log` and poll the log to completion (AC-U5.3).
5. Run the AC-U5.4 grep and the section 7 commands; commit only owned paths.

Advisory size: 3 files, under 16 turns plus the slow e2e run.

## 7. Commands

From the worktree root:

```bash
bun run test:mpa-navigation
AKROGON_BASE=17c2d82de9db17824adeaa42f7c846a21c4862bb : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run any other suite.

## 8. Done-when, evidence and report

Done when AC-U5.1 through AC-U5.4 hold, section 7 is green, and only owned paths are committed. Paste the `cmp` result, the negative-phase output lines, the Playwright trace paths, the AC-U5.4 grep result, and the section 7 output. Full log to `/tmp/canonical-gates-u5.log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
