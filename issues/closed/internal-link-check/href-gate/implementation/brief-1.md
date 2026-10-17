# Worker brief 1 — href-gate check (unit U1, wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/href-gate-u1` (detached at leaf HEAD `b77a5ea8f`).
Leaf plan (authoritative): `/home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/plan.md` — decisions D1–D7, D11, D12 and the Implementation notes section bind this unit.

## 1. Goal

Implement the href resolution inside `scripts/verify-href-gate.js` so every committed self-test case goes green: every `<a href>` in every built page resolves as built file → `_redirects` final target → server-route pattern, failing on proven-missing targets and reporting pattern-only targets as unproven without failing.

## 2. Acceptance criteria

All 14 committed self-test cases pass unchanged:

`missing-target` (exit 1, both `HREF_TARGET_MISSING` lines), `ok-variations` (0), `base-pass` (0), `redirect-missing-terminal` (1, `:redirect-terminal-missing`), `redirect-loop` (1, `:redirect-loop`), `ssr-pattern` (0, unproven `/locations/[slug]` count 2), `ssr-missing` (1), `getstaticpaths-family` (1), `emdash-media` (0, three unproven lines), `zero-pages` (1 `EMPTY_DIST`), `missing-input` (1 `DIST_ROOT_NOT_FOUND`), `no-links` (0), `dangling-target` (1 `HREF_TARGET_MISSING:/:/missing:no-built-file`), `url-form-agreement` (0).

The case table, expectations, fixtures, CLI plumbing and report format are committed and locked — you write and edit no test.

## 3. Read-first list

- Your script: `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` (the `// Resolution not implemented.` stub inside `verifyProject` is the only code you replace).
- `scripts/sitemap-slice.js` — `normalizePathname` (the only pathname canonicalizer you may import).
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileRoute`, `fileUrl`, `readUrlPolicy` (base/format/trailing-slash canonical URL).
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `walkHtmlFiles`, `MetaSliceDistError` (already imported).
- `scripts/lib/dist-dir.js` — `parseDistRoot`, `assertDistRoot` (already wired).
- `scripts/verify-sitemap.js` `expectedPages` — the canonical-route-set pattern to mirror (lines ~130-150).
- `node-html-parser` (installed dep) — same parser meta-slice uses.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Replace the stub body inside `verifyProject(projectPath, distPath)` in `scripts/verify-href-gate.js`. Keep the existing `assertDistRoot`/`walkHtmlFiles` validation and the `href-gate: ok` / findings output contract.
- No new files, no new dependencies, no edits outside that function (you may add module-level helpers in the same file).
- Algorithm per plan D3/D4/D5/D6 and Implementation notes: read `policy` via `readUrlPolicy(dist.distRoot)`; walk HTML files, parse anchors via `node-html-parser`; skip `#`-only and non-http(s) schemes; resolve `new URL(href, canonicalPageUrl)`; skip other hosts; strip `policy.base` prefix when present; `normalizePathname` + lowercase; then in order: built-route set (`normalizePathname(new URL(fileUrl(rel, policy)).pathname)` per walked file `rel`), real file in dist (decoded pathname, case-sensitive), `_redirects` chain (dist file, exact-source match, follow ≤32 hops with visited set, external/absolute terminal = pass, 404/410 status or missing terminal or loop = missing), server-route pattern (report `HREF_TARGET_UNPROVEN:<pattern>:<count>:<examples>` once per pattern, ≤3 examples, longest-prefix-first match), else `HREF_TARGET_MISSING:<page-route>:<href>:<detail>` where page-route is the emitting file's normalized built route.
- Server patterns (D4/D5/notes): parse `output` from `astro.config.mjs`; classify `src/pages/**/*.{astro,ts}` — `[param]`/`[...param]` segments dynamic, `export const prerender = true` in frontmatter = prerendered (not a pattern); under `output: 'server'` every `src/pages` file also contributes its route; `emdash(` in config ⇒ parse `src/middleware.ts` `MEDIA_PATH_PREFIXES` quoted strings and emit `/_emdash` when `src/worker.ts` contains `"/_emdash"`; `/_image` when `output` is `server`.

## 5. Do-not

- Do not touch the self-test table, case expectations, fixture files, `captureRun`/`expectCase`/CLI plumbing, or any file outside `scripts/verify-href-gate.js`. A wrong or still-red planned test after your correct implementation is a mismatch returned to A, never a test edit.
- Do not touch `verify-nav-closure.js`, gate files, docs, `sitemap-slice.js`, the kit finalizer, or `package.json` — owned by other units or already done.
- No network calls, no new deps, no fallback logic: a missing `astro.config.mjs` or `src/pages` simply contributes no patterns.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/href-gate-u1 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (deps needed by meta-slice).
2. Read the script, `sitemap-slice.js`, `file-route/index.js`, and `verify-sitemap.js` `expectedPages`.
3. Implement the resolver per section 4. Advisory: ~1 file, ~350-450 lines of logic, under 30 turns.
4. Run `akrogon run-check --name 'href-gate-selftest' -- node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` until green.
5. Commit only `scripts/verify-href-gate.js` with message `feat(href-gate): resolve same-site href targets across built files, redirects and server patterns`.

## 7. Commands

- `akrogon run-check --name 'href-gate-selftest' -- node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` — the unit's only test command. Keep output via run-check and cite the `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Green self-test on your commit; report the commit ID, the cited `check` line, changed files and reasons, tests run, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
