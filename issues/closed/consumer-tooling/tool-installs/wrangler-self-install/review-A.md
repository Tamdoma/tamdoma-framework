# Review A: wrangler-self-install

Base: `587e44bbccc1b89bdb47ae66bb5316b9345f006f` (post-refresh AKROGON_BASE; `no-auto-install` merged mid-pass).
Reviewed head: `d02482afab` — `fadbd113a7` (tests, planning) + cherry-picked `0e402067cf` (runner change).
Diff: 3 files, +180/−71. `wrangler-runner.ts` (+47/−10), `deploy-core.test.ts` (+136/−…), `project-wrangler.fixtures.ts` (4a/4b rewrite).

## Findings

None at Fix level. Per-decision check:

- **D1/D3 installer seam**: `install` param `(root) => {exitCode, output} | Promise` with default `installWranglerTool`; both preflights call with one arg — unchanged as designed. `spawnSync(process.execPath, ["install","--frozen-lockfile","--cwd",root], {encoding:"utf8"})` has no `env` key, so the process environment reaches the child (design correction B W4); `rmSync` before and on error/non-zero after, output = stdout+stderr. Matches locked decision 1 verbatim.
- **D2 flow**: probe → manifest present → `console.log("installing wrangler <expected> into <root>")` → one install → re-probe → `missing`/`failed`/`mismatch` map to `WRANGLER_NOT_INSTALLED`/`WRANGLER_VERSION_MISMATCH` with `redact`ed install output, `redact`ed probe stderr where present, unchanged context fields (`wrangler_bin`/`exit_code`/`expected`+`actual`), and `bun install --frozen-lockfile --cwd <root>` in the message.
- **D3 no-manifest**: `existsSync(<root>/package.json)` gate runs no install and prints nothing; each status keeps today's code, message names `<root>/package.json` ("no <manifest> to install from"), no `bun install` text. Verified in code and by the three rewritten tests.
- **No-lock / no-retry**: single install call per invocation; `run-network.ts` untouched (decision 4 withdrawn); `_shared/wrangler-bin.ts`, workers runner, updater `runInstall`, replay harness untouched.
- **Exclusions**: no `.env` read, no Cloudflare call, no paid launch; `spawnSync` without a timeout mirrors `runInstall`'s synchronous shape (a hung install freezes the preflight, same as the updater's own behavior — accepted design form, not a regression).
- **stdout pollution checked**: pages deploy entry points emit no machine stdout — the `console.log` install line breaks no consumer; the fixture reads the same line as its install-ran evidence.
- **Test changes**: deleted "the named install command installs the real 4.54.0 pin…" is cited to brief criterion 1's deletion order (signpost 5a); the three rewritten message assertions cite the design's no-manifest halt; both deletions have real sources. `Test-Change:` trailers present on `fadbd113a7`.
- **Docs**: no `AREA.md` in the diff. Documented behavior: `dev-cf-pages-deploy/kit/quickref.md` lists halt codes only (still accurate); `.claude/skills/AREA.md` describes `wrangler-bin.ts` resolution (unchanged). No documented behavior changed.
- **Proof recency**: all green runs are on the reviewed head — `check a3-deploy-core: 0` (81 pass), `check crit1-self-install: 0` (65 fixtures, `tool-preflight-recovery-ok version=4.54.0`), `check crit4-hash-identical-v2: 0` (39 pass), `akrogon verify` green on `d02482afab`. Plan-time reds recorded for the new cases (7 expected fails on the pre-change head).
- **No commits during review.** No red checks encountered; no rerun needed.

## Verdict

ready
