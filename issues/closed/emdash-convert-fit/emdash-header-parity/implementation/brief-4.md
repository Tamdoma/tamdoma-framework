# Sub-brief 4 — docs: wrapper owns security headers, canonical host source

## 1. Goal

Implement plan D8/D11 (criterion 8) for leaf `emdash-header-parity`: update the three docs so they attribute security headers and preview noindex to the Worker wrapper and name where the canonical host comes from.

## 2. Acceptance criteria

The doc assertions A added must pass:

- `route-fidelity.test.ts` → `convert.md` contains `canonical-host.json`, `worker.canonical_host`, and a `worker … security headers` (case-insensitive, same line) statement.
- `baseline.test.ts` → `kit/README.md` has `pattern-emdash-worker` … `noindex` in its section text and contains `canonical-host.json`; its middleware text mentions media/Cache-Control. `kit/quickref.md` has a worker/security-headers statement and `noindex`.

Content requirements (the meaning the tests can't check):

- `convert.md` step 1: conversion writes `src/emdash/security-headers.json` as the merged map (baseline + analytics `security.headers`) and `src/emdash/canonical-host.json` from deploy-config `worker.canonical_host`; the Worker response wrapper applies them plus compiled CSP and `noindex` on non-canonical hosts — the middleware no longer merges security headers.
- `kit/README.md`: worker entry states the wrapper sets merged security headers (outside `/_emdash`), the compiled CSP, and `X-Robots-Tag: noindex` on non-canonical hosts; reads `canonical-host.json`. Middleware entry: media/image `Cache-Control` and 404 `no-store` only, no header merge.
- `kit/quickref.md` EmDash lines :62-63: same two corrections.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/subroutines/convert.md` (step 1 paragraph)
- `.claude/skills/dev-build-astro/kit/README.md` (:351-363 worker + middleware entries)
- `.claude/skills/dev-build-astro/kit/quickref.md` (:62-63)
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (new doc test ~:185) and `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` (`emdash kit header ownership docs` describe) — the exact assertions
- `ponytail.md` (`/home/ivan/Work/infra/akrogon/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Owns: `subroutines/convert.md`, `kit/README.md`, `kit/quickref.md` only.

## 5. Do-not, reasons and exceptions

- Do not touch `csp-security-guide.md` or `phases/setup.md` — their claims stay true (plan D11).
- Do not touch code or tests; a wrong assertion returns a mismatch, never a test fix.
- Keep doc changes tight — no rewrites, no new sections beyond what the claim needs.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

Restated: only the three docs change; no test edits; mismatches go back to A.

## 6. Ordered steps

1. Read the two test assertions, then the three doc regions.
2. Edit each doc.
3. Run section-7 commands; iterate until green.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts
bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts -t "canonical host file"
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when the doc assertions pass and the prose carries the required meaning. Commit the three files in one commit on the detached HEAD; message like `docs(emdash-header-parity): worker wrapper owns security headers and canonical host`. No `Test-Change` trailer (no test file changed). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
