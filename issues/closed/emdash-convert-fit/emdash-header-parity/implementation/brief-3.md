# Sub-brief 3 — kit worker/middleware + site sync

## 1. Goal

Implement plan D1, D6, D7 for leaf `emdash-header-parity`: the Worker wrapper owns merged security headers (outside `/_emdash`) and preview noindex; the middleware drops the security-header merge; the emdash-kit test-site copies sync to the new kit files.

## 2. Acceptance criteria

1. `pattern-emdash-worker.ts`: `withCsp` becomes `wrapResponse(response, request)` (rename as you see fit) and sets, in this order: every `[name, value]` from `./emdash/security-headers.json` (parsed as a JSON module) via `headers.set` — but only when `new URL(request.url).pathname` is not `/_emdash` and does not start with `/_emdash/`; then `Content-Security-Policy` = `csp-policy.json`'s `header` exactly as today; then `X-Robots-Tag: noindex` when `new URL(request.url).hostname` does not equal `canonicalHostJson.host` from `./emdash/canonical-host.json`. The response is rebuilt first (today's clone pattern). Unrelated headers stay untouched.
2. `pattern-emdash-middleware.ts`: remove the `security-headers.json` import and the merge loop; media cache rule and 404 `no-store`/`cache.set(false)` stay. Header comment states the Worker wrapper owns security headers and keeps the `/_emdash` reason (admin SPA needs inline scripts, API sets its own baseline headers).
3. `test/emdash-kit/site/src/worker.ts` and `test/emdash-kit/site/src/middleware.ts` are byte-equal copies of the new kit files (the test bundles the site copy).
4. `worker-response.test.ts` and `cache-response.test.ts` pass green, including the new cases already committed by A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (wrapper :42-49, fetch :52-64)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts`
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — the cases your change must satisfy (stub routes, hosts, map values)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json`, `canonical-host.json` — the committed fixture shapes your imports must read
- `akrogon` skill folder `ponytail.md` (`/home/ivan/Work/infra/akrogon/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Owns: `pattern-emdash-worker.ts`, `pattern-emdash-middleware.ts`, `site/src/worker.ts`, `site/src/middleware.ts` (paths under `.claude/skills/dev-build-astro/`, `test/` = `test/emdash-kit/`).

Fixture shapes (already committed, read them):

```jsonc
// canonical-host.json
{ "host": "fixture-static.test" }
// security-headers.json — merged map, baseline order then sorted additions
{ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN", "Permissions-Policy": "camera=()" }
```

The JSON module imports need `as`-cast typings consistent with the file's existing comment style (`JSON module types widen`; the files are written by conversion).

## 5. Do-not, reasons and exceptions

- Do not touch `write-policy.ts`, `write-profile.ts`, `export.ts`, docs, or any test file — owned by other units / planned tests are A's.
- Do not add the reserved-key refusal — EmDash accepts those keys; the set-order protects CSP/noindex.
- Do not use `url.host` for the canonical compare — `hostname` (a host:port request would never match a bare host; the deploy value is a bare host).
- Return a mismatch with evidence rather than changing scope or interfaces; the exception is a revised brief from A.

Restated: only the four owned files change; no refusals; mismatches go back to A.

## 6. Ordered steps

1. Read kit worker, middleware, and the worker-response test.
2. Edit the worker pattern (import the two JSONs, rewrite the wrapper, pass `request` through both call sites).
3. Edit the middleware pattern (drop merge + import, update header comment).
4. Copy both kit files over the site copies.
5. Run section-7 commands; iterate until green.

Advisory size: 4 files, under 20 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when all four criteria hold and both test files are green. Commit the four files in one commit on the detached HEAD; the commit MUST end with these trailers (the site copies match the `src/test-files.ts` rule):

```
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts synced to the kit file the leaf ships (plan D7)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/middleware.ts synced to the kit file the leaf ships (plan D7)
```

Message like `feat(emdash-header-parity): worker wrapper owns security headers and preview noindex`. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
