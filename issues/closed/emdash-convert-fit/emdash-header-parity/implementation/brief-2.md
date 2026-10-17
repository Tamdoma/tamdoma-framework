# Sub-brief 2 — write-profile emits merged headers + canonical host; export lists it

## 1. Goal

Implement plan D2, D4, D5 for leaf `emdash-header-parity`: `write-profile.ts` writes `src/emdash/security-headers.json` as the csp-library merged map and `src/emdash/canonical-host.json` from `--deploy-config` `worker.canonical_host` (required non-empty, `INVALID_CONFIG` when absent); `export.ts` `computeWrittenPaths` lists the host file.

## 2. Acceptance criteria

1. `write-profile.ts` — in `main()`, `deployRaw` parsing gains `worker.canonical_host` as a required non-empty string; absent, non-string or empty halts `CodedError("INVALID_CONFIG", …)` naming `worker.canonical_host` (same pattern as the `account_label` check at ~:392).
2. The `put("src/emdash/security-headers.json", …)` at ~:570 writes `JSON.stringify(Object.fromEntries(mergeSecurityHeaders(headers)), null, 2) + "\n"` where `mergeSecurityHeaders` is imported from `../../_shared/libraries/csp/scripts/write-policy` (relative import; `write-policy.ts` exports it on this HEAD — verify). `headers` stays `await loadAnalyticsHeaders(...)` (`Record<string,string> | null`; `mergeSecurityHeaders` accepts null). No reserved-key refusal on this path — EmDash accepts `x-robots-tag` etc.
3. A `put` adds `src/emdash/canonical-host.json` = `JSON.stringify({ host: <canonical_host> }, null, 2) + "\n"`.
4. `export.ts` `computeWrittenPaths` gains `path.join("src", "emdash", "canonical-host.json")` beside `security-headers.json`/`csp-policy.json`.
5. `write-profile.test.ts` is green, including the cases A committed (baseline-map assertion, merged-map case, `INVALID_CONFIG` for missing canonical_host, `computeWrittenPaths` assertion).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `deployRaw`/`account_label` check ~:390, `put` helper, kit copies :479-481, headers write :570-571, `CodedError` usage
- `.claude/skills/dev-build-emdash/scripts/export.ts` — `computeWrittenPaths` :128-150
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `mergeSecurityHeaders` (exported on this HEAD)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the committed assertions
- `ponytail.md` (`/home/ivan/Work/infra/akrogon/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Owns: `write-profile.ts`, `export.ts` only.

Interface consumed: `mergeSecurityHeaders(securityHeaders: Record<string, string> | null): ReadonlyArray<readonly [string, string]>` — baseline order, baseline-cased override replacement, additions sorted.

## 5. Do-not, reasons and exceptions

- Do not touch kit files, site copies, docs, or test files — other units/A own them; a red or wrong planned test returns a mismatch, never a test fix.
- Do not add a reserved-key refusal — EmDash deliberately accepts them (headers-single-writer design C F1); the wrapper's set-order is the protection.
- Do not reorder `put` calls or change other generated files.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

Restated: only the two scripts change; no refusal; mismatches go back to A.

## 6. Ordered steps

1. Read `deployRaw` handling, the `put`/`writes` flow, and `mergeSecurityHeaders`.
2. Add the `worker.canonical_host` required-string check beside `account_label`.
3. Change the `security-headers.json` write and add the `canonical-host.json` write.
4. Add the path to `computeWrittenPaths`.
5. Run section-7 command; iterate until green.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the test file is green. Commit the two files in one commit on the detached HEAD; message like `feat(emdash-header-parity): write merged security headers and canonical host`. No `Test-Change` trailer (no test file touched). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
