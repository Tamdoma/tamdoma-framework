# Report: admin-csp

Serial-solo run (one unit per plan; A implemented directly, no workers).

## Base and head

- Base (`AKROGON_BASE`): `77cde526f` (`origin/main`; refresh fetch/rebase on entry: already up to date, no move)
- Committed head: `3a32df4a7`
- Test-first commit: `5707a49c3` (planned tests, `Test-Change:` trailer citing #274 + brief)

## Changed files and reasons

- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (commit `5707a49c3`, at plan.synthesis): new adapter-stub routes `/_emdash/admin` (real `buildEmDashCsp` output), `/_emdash/api/health` (no CSP), `/_emdash-other` (boundary), media sandbox CSP; `buildEmDashCsp` imported from the site's pinned `node_modules/emdash@1.0.1` via `requireFromSite.resolve("emdash")` → `src/astro/middleware/csp.ts`. Three new tests + renamed `/_emdash` test asserting the upstream CSP survives.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (commit `3a32df4a7`): D1 guard — `wrapped.headers.set("Content-Security-Policy", …)` only when `!(emdashOwned && response.headers.has("Content-Security-Policy"))`; header comment updated.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` (commit `3a32df4a7`): byte-identical copy of the pattern via the kit publication path (`cp`, diff-verified).
- `.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`, `libraries/csp-security-guide.md` (commit `3a32df4a7`): CSP ownership sentences gain the `/_emdash` upstream-keep exception.

## Commands run and proof results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name 'worker-response' -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | `5707a49c3` (before product code) | exit 1 — the two CSP-keep assertions red on unchanged `wrapResponse` (site policy replaced upstream CSP), 8 pass. `check worker-response: 1 implementation/check-worker-response-1792279966083-1588144.log` |
| same | `3a32df4a7` | exit 0 — 10 pass, 0 fail, 80 expect calls, 3.74 s. `check worker-response: 0 implementation/check-worker-response-1792280026632-1596723.log` |
| `akrogon verify` (checks: cheap) | `3a32df4a7` | green — `verify cheap: 0 implementation/check-cheap-1792280067017-1599215.log`; wall time ~90 s (minutes-sized run) |

Criterion → test mapping (all four share the one command above):
1. Byte-identical upstream CSP incl. media sandbox → `/_emdash keeps its own CSP and headers` + `an upstream CSP on /_emdash paths is kept byte-identical`.
2. `/_emdash` without CSP gets site CSP → `a /_emdash response without an upstream CSP gets the site CSP`.
3. Boundary + site paths + noindex → `/_emdash-other is outside the namespace`, `canonical-host responses carry the merged security headers`, `non-canonical hosts carry noindex`.
4. Real `buildEmDashCsp` output kept, `form-action 'self'` included → `an upstream CSP on /_emdash paths is kept byte-identical`.

## Known limitations

- No production-mode core runtime proof (locked amendment, B dissent recorded): which core responses carry a CSP is read from `node_modules/emdash/src/astro/middleware/auth.ts:304-338` and `routes/api/media/file/[...key].ts:82-89`, not run. The admin UI effect is not claimed.
- The expected admin policy is computed by the pinned core's real `buildEmDashCsp` shipped in `src/` (dist does not re-export it); the import path is `node_modules/emdash/src/astro/middleware/csp.ts` under Bun.
- No unverified criteria.
