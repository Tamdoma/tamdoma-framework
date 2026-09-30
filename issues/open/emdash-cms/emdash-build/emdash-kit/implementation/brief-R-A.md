# Brief R-A: worker redirect repair

## 1. Goal

Fix the two worker-redirect defects plus the missing type import. Findings B-F1, A-F1; plan notes R6 (B-F1 paragraph). Acceptance AC6 redirect parts.

## 2. Numbered acceptance criteria

- R-A.1: `kit/emdash/worker-redirects.ts` `matchWorkerRedirect(url, table)` returns an ABSOLUTE destination: `new URL(rule.destination, url)` resolved against the request URL, then every request query param appended via `URL.searchParams` ops (never string concatenation). Cases: relative `/` + `?utm=x` → `http://host/?utm=x`; destination with own `?ref=kept` + request `?utm=x` → `?ref=kept&utm=x`; off-site untouched except appended params; miss → null; trailing-slash strip unchanged. A malformed rule destination throws from the URL constructor (loud, committed data).
- R-A.2: `kit/emdash/pattern-emdash-worker.ts` and fixture `site/src/worker.ts` (kept identical) add `import type { ExportedHandler } from "@cloudflare/workers-types"` for the `satisfies` clause; redirect branch unchanged otherwise (410 → empty 410, else `Response.redirect` with the now-absolute destination).
- R-A.3: `worker-redirects.test.ts` goldens updated to absolute URLs plus merge cases and an assertion that every returned destination parses via `new URL()` (absolute) across all table shapes.
- R-A.4: A worker-response test in the pinned workerd runtime (Miniflare from wrangler 4.143.1's toolchain, compatibility date `2026-09-01`, real matcher + real fixture table, stubbed adapter): `/old.html?utm=x` → 301 with absolute Location, miss → adapter. If Miniflare is not runnable in this environment after a genuine attempt, leave this criterion under "Unverified criteria" with the attempt evidence instead of faking it.

## 3. Read-first list

- `plan.md` notes R6, finding B-F1/A-F1 (leaf folder, read-only reference)
- Landed: `kit/emdash/worker-redirects.ts`, `kit/emdash/pattern-emdash-worker.ts`, `test/emdash-kit/site/src/worker.ts`, `test/emdash-kit/worker-redirects.test.ts`, `site/src/emdash/worker-redirects.json`
- Verified facts: workerd `Response.redirect` throws `Unable to parse URL` on relative destinations (B's Miniflare repro; Bun accepts them, so Bun-only checks miss it); `@cloudflare/workers-types` declares `ExportedHandler` as a module export, never global (A's tsc repro: `TS2304`); the package is present transitively via `@astrojs/cloudflare`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: `kit/emdash/worker-redirects.ts`, `kit/emdash/pattern-emdash-worker.ts`, `site/src/worker.ts`, `test/emdash-kit/worker-redirects.test.ts`, and a new worker-response test file if R-A.4 proves feasible (under `.claude/skills/dev-build-astro/`). No prerequisites; independent of R-B/R-C.

Signature stays `matchWorkerRedirect(url: URL, table: WorkerRedirectTable): { destination: string, status } | null`; only the destination semantics change per R-A.1.

## 5. Do-not, reasons and exceptions

- Do not string-concatenate URLs anywhere in the matcher: that is the reported corruption. Exception: none; URL ops only.
- Do not weaken the trailing-slash or miss behavior: probe-pinned semantics. Exception: none.
- Do not add miniflare (or any package) to a lockfile without pinning the exact version and recording why; do not fake a runtime test with Bun semantics. Exception: none.
- Do not touch other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: URL ops only; pinned semantics kept; no faked runtime proof; own files only; mismatches come back to A.

## 6. Ordered steps

1. Update the matcher tests to absolute/merge expectations first, run red. (~5 files, under 24 turns.)
2. Implement R-A.1 + R-A.2, run green.
3. Attempt R-A.4 (timebox ~45 min): resolve Miniflare from the pinned toolchain, bundle worker + real matcher/table + stub adapter, assert redirect + miss responses. Keep or record-unverified per section 2.
4. Prove the A-F1 fix with `tsc --noEmit` on the fixture worker (needs `bun install` in `site/`; remove `node_modules` after), then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R-A.1–R-A.4 hold (or R-A.4 is evidenced-unverified) with pasted results, including the tsc probe output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
