# Sub-brief 1 — csp library: export the shared header merge

## 1. Goal

Implement plan D3 for leaf `emdash-header-parity`: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` exports a `mergeSecurityHeaders` function and `renderHeaders` builds its `/*` block through it, byte-identical output. This is the shared merge the EmDash Worker wrapper will consume (write-profile writes its result as `security-headers.json`).

## 2. Acceptance criteria

1. `write-policy.ts` exports `mergeSecurityHeaders(securityHeaders: Record<string, string> | null): ReadonlyArray<readonly [string, string]>` returning `BASELINE_HEADERS` entries in file order with case-insensitive name matches replaced by the override value, then the remaining `securityHeaders` keys appended in sorted key order with keys written as given.
2. `renderHeaders` emits the exact same text as before this change for every input shape (baseline-only, overrides, additions): it keeps its `RESERVED_HEADERS` refusal first, then produces its header lines from `mergeSecurityHeaders`'s result. No behavior change.
3. No reserved-key refusal in `mergeSecurityHeaders` itself — EmDash must accept `x-robots-tag`/`content-security-policy` keys (headers-single-writer design C F1).

## 3. Read-first list

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `BASELINE_HEADERS` :55-59, `RESERVED_HEADERS` :62-66, `renderHeaders` :405-434, `fail` helper
- `.claude/skills/_shared/libraries/csp/security-headers.ts` — the EmDash-safe parser precedent (refusal deliberately absent there)
- `akrogon` skill folder `ponytail.md` (`/home/ivan/Work/infra/akrogon/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` only.

- Move the override/additions classification from `renderHeaders` into `mergeSecurityHeaders` and rebuild `renderHeaders`'s return from the merged list: `'  Content-Security-Policy: ' + policy.header`, then each merged pair `'  ' + name + ': ' + value`. Byte-identical today means baseline order, overrides applied to the baseline-cased names, additions sorted by `compareText` (already in file).
- No new imports needed.

## 5. Do-not, reasons and exceptions

- Do not change `run`, `parseArgs`, `parseSecurityHeadersFromYaml`, `collectContributions`, or `toPolicyFile` — outside scope.
- Do not add the refusal to `mergeSecurityHeaders`; the refusal is static-site-only (exception: `renderHeaders` keeps it).
- Do not write or edit any test file; a red or wrong planned test returns a mismatch, never a test fix.
- Return a mismatch with evidence rather than changing scope or the signature; the exception is a revised brief from A.

Restated: only `write-policy.ts` changes; refusal stays in `renderHeaders`; mismatches go back to A.

## 6. Ordered steps

1. Read the file regions named above.
2. Add `mergeSecurityHeaders` (pure, no file I/O) exporting the tuple list.
3. Rewrite `renderHeaders`'s classification onto it, preserving exact output.
4. Run the section-7 command; every test must pass.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test ./.claude/hooks/tests/csp-compiler.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the targeted test file is green. Commit only this file on the detached HEAD; message like `feat(emdash-header-parity): export shared security-headers merge from write-policy`. No `Test-Change` trailer needed (no test file touched). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
