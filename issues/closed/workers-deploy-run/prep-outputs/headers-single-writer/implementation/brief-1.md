# Worker brief u1 — csp writer + security-headers parser (leaf headers-single-writer)

Worktree: `/home/ivan/.akrogon/worktrees/framework/headers-single-writer-u1`
Leaf branch is `headers-single-writer`; your worktree is detached at its HEAD `2551c71a9` which already contains the planned (red) tests.

## 1. Goal

Make `write-policy.ts` the single author of a static site's whole `public/_headers` (plan D1-D5): `/*` block = compiled CSP line + three baseline security headers; separate `https://:version.:subdomain.workers.dev/*` rule = only `X-Robots-Tag: noindex`; analytics `security.headers` overrides the three baselines case-insensitively and refuses reserved names. Create the shared sync parser `csp/security-headers.ts` that later units consume.

## 2. Acceptance criteria

1. `bun write-policy.ts --project <dir> ... --out-headers public/_headers --out-policy csp-policy.json` writes `_headers` with, in order: `/*` block whose lines are `Content-Security-Policy: <header>` (header byte-identical to today's render for the same inputs — `toPolicyFile(contributions).header`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`; then a `https://:version.:subdomain.workers.dev/*` rule whose only line is `X-Robots-Tag: noindex`. Rule blocks are separated by a blank line; header lines are indented two spaces (existing file style). `X-Robots-Tag` never appears under `/*`.
2. Zero inputs (`--project` + output flags only) writes the same shape with the baseline CSP.
3. Analytics `security.headers` map: each key matched case-insensitively against the three baseline names replaces that line's value (`x-frame-options: SAMEORIGIN` yields exactly one `X-Frame-Options: SAMEORIGIN` line). Keys not matching a baseline name are emitted as additional `/*` lines after the baseline lines, in sorted key order. Keys lowercasing to `content-security-policy`, `content-security-policy-report-only` or `x-robots-tag` are refused via the existing `fail(filePath, detail)` naming the analytics file path and the key as written; refusal exits 1 and writes neither output file.
4. New `csp/security-headers.ts` exports a sync `parseSecurityHeaders(artifact: unknown)` returning `{ ok: true; headers: Record<string,string> | null } | { ok: false; detail: string }` on an already-loaded YAML document value (inspect `security.headers`; absent → `headers: null`; malformed shape → `ok: false`). It never throws and never reads files.
5. `write-policy.ts` also exports `parseSecurityHeadersFromYaml(filePath: string): Record<string,string> | null` (loads YAML via js-yaml `load` with `{ filename }`, calls `parseSecurityHeaders`, throws via `fail` on error or malformed shape) and `renderHeaders(policy: CspPolicyFile, securityHeaders: Record<string,string> | null, analyticsPath: string | null): string`. Override merge + refusal live inside render (D2); the verifier in unit u3 will call both.
6. The usage comment at the top of write-policy.ts says the file now holds the whole `_headers` (CSP + baseline headers + workers.dev noindex rule + security.headers overrides) and corrects the stale claim: an absent flag is skipped, a flag naming a missing file fails.
7. Planned tests (already committed on HEAD) pass: the 6 new `write-policy CLI` cases in `.claude/hooks/tests/csp-compiler.test.ts`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — all changes here
- `.claude/skills/_shared/libraries/csp/compile.ts` — `CspPolicyFile`, `compileCsp`
- `.claude/hooks/tests/csp-compiler.test.ts` — the planned tests (`headerBlocks` helper, new cases at the end of `write-policy CLI`)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1364-1394` — `analyticsSecurityHeaders`, the function whose ~15-line shape parse you are moving verbatim into `security-headers.ts` (keep identical semantics: `security` absent or no `headers` key → null; `headers` not a record / array / null / non-string values → error)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, new `.claude/skills/_shared/libraries/csp/security-headers.ts`. No other unit touches these paths.

Current writer tail (base): `run()` builds `policy` via `toPolicyFile(collectContributions(...))`, then writes `'/*\n  Content-Security-Policy: ' + policy.header + '\n'` to `--out-headers`.

Change: after `policy` is built, resolve `securityHeaders`: when `args.analytics !== null`, `parseSecurityHeadersFromYaml(path.resolve(project, args.analytics))` (a flag naming a missing/unreadable file fails — the readFileSync error propagates into the same catch as today, printing `write-policy: <err>` exit 1; keep parity with how other inputs fail), else `null`. Then `headersText = renderHeaders(policy, securityHeaders, args.analytics !== null ? path.resolve(project, args.analytics) : null)` inside the try that already converts errors to exit 1, then write both files as today.

`renderHeaders` shape:

```text
/*
  Content-Security-Policy: <policy.header>
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: <value>
[<extra key>: <value>   one per non-baseline map key, sorted]

https://:version.:subdomain.workers.dev/*
  X-Robots-Tag: noindex
```

Refusal inside render: for each map key `k` with `k.toLowerCase()` in the reserved set → `fail(analyticsPath ?? 'security.headers', 'security.headers key ' + k + ' is reserved ...')`. The message must contain the analytics file path and the exact key as written. When the map holds several bad keys, failing on the first is acceptable (tests check name+key presence).

Baseline constant: put the three header name/value constants beside `BASELINE`, e.g. `BASELINE_HEADERS: ReadonlyArray<readonly [string, string]>` in the file's stated order; the override merge walks it.

`security-headers.ts` content: single exported `parseSecurityHeaders(artifact)` implementing the moved parse returning the union above (malformed → `{ ok: false, detail: 'security.headers must be a map of header name to string value' }` or similar — deploy-core's wrapper in unit u2 will raise `INVALID_CONFIG` from `detail`).

## 5. Do-not, reasons and exceptions

- Do not touch `deploy-core.ts`, `verify-csp-freshness.ts`, `write-profile.ts`, docs, or any test file — other units own them; a planned test that stays red or looks wrong is a mismatch returned to A, never fixed by you.
- Do not change the CSP line form, `collectContributions`, `toPolicyFile`, arg parsing, or `--out-policy` output — csp-spine, formspark and EmDash consumers depend on them byte-for-byte.
- Do not put refusal into `security-headers.ts` or `collectContributions` — EmDash reads the same map through deploy-core and must not inherit the refusal (locked design).
- Do not add flags, options, or second writers. Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree if `node_modules` is absent.
2. Read write-policy.ts and the moved parser region in deploy-core.ts.
3. Create `security-headers.ts` (criterion 4).
4. Edit write-policy.ts: constants, `parseSecurityHeadersFromYaml`, `renderHeaders`, `run` rewiring, usage comment (criteria 1-3, 5-6).
5. Run the command in §7; every previously-red case must pass and the 20 pre-existing cases must stay green.

Advisory size: 2 files, under ~20 turns.

## 7. Commands

Targeted tests only, via akrogon run-check:

```bash
cd /home/ivan/.akrogon/worktrees/framework/headers-single-writer-u1
akrogon run-check --name u1-writer -- bun test ./.claude/hooks/tests/csp-compiler.test.ts
```

No other test command; never `akrogon verify`.

## 8. Done-when, evidence and report

All 26 `csp-compiler.test.ts` tests pass (`check u1-writer: 0 <log>`). Commit your chunk (both files) with a `feat`/`fix`-style message; report the commit id. No test files changed — none needed, all tests pre-planned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
