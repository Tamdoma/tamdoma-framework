# Worker brief u2 — deploy-core prep check + halt code + parser wrapper (leaf headers-single-writer)

Worktree: `/home/ivan/.akrogon/worktrees/framework/headers-single-writer-u2`
Leaf branch is `headers-single-writer`; your worktree is detached at lane HEAD (u1 + u4 already landed: `csp/security-headers.ts` exists and `parseSecurityHeaders` is exported).

## 1. Goal

Plan D7-D9: prep stops writing `public/_headers` — the `runPrep` `dist_root` block becomes a static-runtime byte-equality check halting `HEADERS_STALE`; `HEADERS_STALE` joins the halt-code and error-schema lists; `loadAnalyticsHeaders` becomes a wrapper over the shared parser.

## 2. Acceptance criteria

1. `runPrep` (deploy-core.ts, block currently at ~line 2066 gated on `handoff.inputs.dist_root !== undefined`): for `runtime !== "emdash"` only, read `<dist_root>/_headers` via `loadBuiltHeaders(distRoot)` and `<project_root>/public/_headers` (readFile, ENOENT → null). Unless both exist and are byte-equal, `halt("HEADERS_STALE", "<message>", "prep/emit-deploy-config", { dist_root: <path>, public_headers: <path> })` — context names both paths (absolute or handoff-relative as the code already carries them; the test asserts the strings `published-dist` and `_headers` appear in the serialized context); the message says which side is missing or that they differ. The `csp_headers_absent` `console.warn` is gone. With no `dist_root`, nothing is checked. Under `runtime: "emdash"` the block does nothing at all (no read, no write, no warn). Never `mkdir`/`writeFile` under `public/` — prep writes no `_headers` on any path.
2. `HEADERS_STALE` added to `HALT_CODES` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and to the `error_code` enum in `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` (UPLOAD_KIT_MISMATCH precedent: both lists, no `_schema_version` change).
3. `analyticsSecurityHeaders` (deploy-core.ts ~1364) is deleted and `loadAnalyticsHeaders` (~1381) keeps its export, signature `async (configPath) => Promise<Record<string,string> | null>`, its YAML-load `INVALID_CONFIG` halt, and becomes a wrapper: `const parsed = parseSecurityHeaders(artifact); if (!parsed.ok) halt("INVALID_CONFIG", "analytics config " + parsed.detail, "prep/emit-deploy-config", { config_path: configPath }); return parsed.headers;` — preserve the existing message wording ("analytics config security.headers must be a map of header name to string value") so the INVALID_CONFIG message stays identical. Import `parseSecurityHeaders` from `../../../../_shared/libraries/csp/security-headers` (match the file's existing relative-import style; compute the real depth, do not trust this spelling).
4. Planned tests (already committed on lane HEAD) pass — see §7.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `analyticsSecurityHeaders` :1364, `loadAnalyticsHeaders` :1381, `loadBuiltHeaders` :1396, `runPrep` dist_root block :2066-2077, `halt`/`DeployHalt` usage, `emdash` flag computed earlier in `runPrep` (~:2047 `const emdash = handoff.inputs.runtime === "emdash"`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` list, `halt()`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `error_code` enum
- `.claude/skills/_shared/libraries/csp/security-headers.ts` — `parseSecurityHeaders(artifact)` returning `{ ok: true; headers } | { ok: false; detail }` (already on your HEAD)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the changed prep `_headers` cases (~:2183-2300 and ~:8390-8450) are your green contract; do not edit them
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `deploy-core.ts`, `halt-codes.ts`, `deploy-error.schema.json`. No other unit touches them this wave.

Consumed (already landed): `parseSecurityHeaders` from `csp/security-headers.ts`; `loadBuiltHeaders(distRoot): Promise<Buffer | null>` already in deploy-core — reuse it for the dist side; for `public/_headers` read with the same ENOENT→null pattern.

Consumers: `write-profile.ts` calls `loadAnalyticsHeaders` unchanged; EmDash gets the same map or `INVALID_CONFIG` halt.

Prerequisite landed: wave 1 (u1 writer+parser, u4 docs). u3 runs in your wave on disjoint paths — coordinate nothing.

## 5. Do-not, reasons and exceptions

- Do not touch write-policy.ts, verify-csp-freshness.ts, write-profile.ts, docs, or test files — other units/planning own them; a planned test red or wrong is a mismatch returned to A.
- Do not write `public/_headers` anywhere in prep — the whole point is prep stops writing it.
- Do not change `loadAnalyticsHeaders`' signature, halt code or message wording — `write-profile.ts` and criterion 5 depend on identical behavior.
- Do not reorder runPrep checks — upload-scope and stale-record halts must keep firing before the dist_root block (tests at ~8713/9540 prove it).
- Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.
2. Add `HEADERS_STALE` to both lists.
3. Rewire `loadAnalyticsHeaders` onto the shared parser; delete `analyticsSecurityHeaders`.
4. Replace the dist_root block per criterion 1 (keep it inside `if (handoff.inputs.dist_root !== undefined && !emdash)`, after the upload-scope checks).
5. Run §7 filtered tests, then the full file.

Advisory size: 3 files, under ~25 turns (the full test file is minutes).

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/headers-single-writer-u2
akrogon run-check --name u2-prep -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '_headers|headers check|csp_headers_absent|header bytes'
akrogon run-check --name u2-file -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

`u2-prep` must be fully green; `u2-file` must end 0 failures. Never `akrogon verify`.

## 8. Done-when, evidence and report

Both commands green (`check u2-*: 0 <log>`). Commit your chunk (three files); report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
