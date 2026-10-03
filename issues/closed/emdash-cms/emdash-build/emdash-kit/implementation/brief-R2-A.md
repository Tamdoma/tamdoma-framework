# Brief R2-A: canonical query comparison

## 1. Goal

Exclude canonical-divergent entries whose canonicals differ by query string. Recheck finding F2-query; plan notes R7 (R5a paragraph).

## 2. Numbered acceptance criteria

- R2-A.1: `isCanonicalLocal(canonical, origin, path)` in `kit/emdash/sitemap-builder.ts` (+ identical site copy) compares origin + trailing-slash-normalized pathname + query string, ignoring the hash. `('https://site.example/about?view=print', 'https://site.example', '/about')` is false (drop); query-equal and hash-only-different are true (stay); existing cases (foreign origin, different path, self, trailing-slash variants, malformed) keep their verdicts.
- R2-A.2: Unit tests in `test/emdash-kit/sitemap-builder.test.ts` pin the query cases from R2-A.1.
- R2-A.3: The e2e elsewhere-canonical post uses a canonical WITH a query string (still foreign-origin), so the route-level exclusion proof exercises the query path; full e2e stays green with traces.

## 3. Read-first list

- `plan.md` notes R7 (leaf folder, read-only reference)
- Landed: `kit/emdash/sitemap-builder.ts`, `test/emdash-kit/sitemap-builder.test.ts`, `test/emdash-kit/e2e.spec.ts` (elsewhere-canonical test only)
- Verified facts: EmDash accepts HTTP-URL canonicals with queries and renders them unchanged (`src/seo/media-url.ts`); fragments never reach the server, so the hash is out of the comparison.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: `kit/emdash/sitemap-builder.ts`, `site/src/emdash/sitemap-builder.ts` (kept identical), `test/emdash-kit/sitemap-builder.test.ts`, the e2e elsewhere-canonical value (one line in `test/emdash-kit/e2e.spec.ts`; the suite must stay green, no other spec edits). No prerequisites; independent of R2-B.

## 5. Do-not, reasons and exceptions

- Do not change the noindex or home-mapping logic: proven and out of scope. Exception: none.
- Do not touch the sitemap route files: the helper contract is unchanged (same signature). Exception: none.
- Do not weaken any e2e assertion. Exception: a mismatch with the failing output and trace.
- Do not commit runtime artifacts. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: helper comparison only; route untouched; no weakened assertions; no artifacts; mismatches come back to A.

## 6. Ordered steps

1. Add the query unit tests first, run red. (~4 files, under 20 turns.)
2. Implement the comparison (R2-A.1), run the builder suite green.
3. Edit the e2e canonical value, run the full e2e green with traces (R2-A.3), then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts` and `bun run test:e2e:emdash-kit`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R2-A.1–R2-A.3 hold with pasted results (unit totals, e2e totals, trace path, wall time).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
