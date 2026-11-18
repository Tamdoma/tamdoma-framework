# Unit 1 (wave 1): writer region core — write-policy.ts

## 1. Goal

`write-policy.ts` owns only a marked region of `public/_headers`, per plan decisions D1-D5 (plan.md at `issues/open/headers-cache-region/headers-cache-region/plan.md`): markers `# tamdoma:headers:begin`/`# tamdoma:headers:end`, a region reader, an exported collision check, legacy-signature adoption, `security.headers` `Cache-Control` reservation, and compute→check→write ordering so refusals exit before either output.

## 2. Acceptance criteria

- `REGION_BEGIN`/`REGION_END` exported once; `renderHeaders(policy, securityHeaders, analyticsPath)` keeps its signature but returns the region text including markers, holding the `/*` security block, the `https://:version.:subdomain.workers.dev/*` `X-Robots-Tag: noindex` block and `/_assets/*` `Cache-Control: public, max-age=31536000, immutable` in that order.
- `readHeadersRegion(fileText)` exported: `null` when no marker lines; `{ region, before, after }` on a well-formed pair; throws naming the file/line on repeated, unclosed or stray markers (mirroring `emit-map.ts` `findRegionSpan`).
- `checkHeadersRegion(foreignText, regionText, publicDir)` exported, throwing `<file>: <line and fix>` on: an indented header line before any path line; a foreign rule setting `X: v` or detaching `! X:` with `X` = `cache-control` (case-insensitive) whose path is not provably disjoint from `/_assets/`; a foreign `/*` rule setting/detaching any header the region sets; any existing entry inside `<publicDir>/_assets/`. Provably disjoint: exact `/`, or first segment `^[A-Za-z0-9._~-]+$`, not `_assets` (lower-cased), not `.`/`..`, no `..` segment anywhere, no absolute URL.
- `security.headers` key `cache-control` (case-insensitive) refused in `renderHeaders`, joining `RESERVED_HEADERS` for the static path; `mergeSecurityHeaders` unchanged (EmDash headers unaffected).
- Unmarked existing `--out-headers` files adopt by signature: `/*` with an exact-name `Content-Security-Policy` line plus only names in the 3-name baseline {X-Content-Type-Options, Referrer-Policy, X-Frame-Options} or 4-name baseline (+Strict-Transport-Security) ∪ current `security.headers` names; `https://:version.:subdomain.workers.dev/*` holding only `X-Robots-Tag: noindex`; `/_assets/*` holding only the exact immutable Cache-Control value. Signature blocks are dropped; the region replaces the earliest signature block's span; no signature block → region inserted at file head. Refusals naming line+fix before writing: CSP-only `/*` block, any `/*` header name outside the allowed set, any partial signature, a second `/*` or workers.dev rule, a header line before any path.
- Marked existing file: foreign text outside markers kept byte-exact, region replaced.
- `run()` computes the region, merges, runs `checkHeadersRegion` on the foreign text with `publicDir = dirname(resolved --out-headers)`, then writes `--out-headers` and `--out-policy`; every refusal exits before either write. Errors print `write-policy: <detail>` on stderr with exit 1.
- Planned tests `bun test ./.claude/hooks/tests/csp-headers-region.test.ts` describe-blocks "write-policy region write", "unmarked adoption", "refusals" go green; the verify-csp-freshness describe stays red (that is unit 2).
- `bun test ./.claude/hooks/tests/csp-compiler.test.ts` keeps passing except the two whole-file shape assertions the plan rewrites later — do not touch test files.

## 3. Read-first

- Worktree `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (edit here).
- `.claude/skills/dev-build-redirects/scripts/emit-map.ts:15-76` — region marker/span/merge precedent; copy its naming (`REGION_BEGIN`, `findRegionSpan`, `mergeRegion` shape).
- `.claude/hooks/tests/csp-headers-region.test.ts` — the planned red tests defining the contract.
- `.claude/skills/_shared/libraries/csp/effective-policy.ts:454-490` — `_headers` block parsing (`#` lines skipped).
- `git show b5fc2dc47c` / `aee2701bf6` for baseline header sets; `d24e28dff4` for the CSP-only pre-baseline writer.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`. Land first: nothing. Shared test resource: mkdtemp projects via spawnSync, per existing tests. Worktree created at leaf HEAD `e313dd0e0e` (worker installs deps: `bun install --frozen-lockfile --backend=copyfile`).

- Keep `collectContributions`, `toPolicyFile`, `mergeSecurityHeaders`, `renderHeaders`, `parseSecurityHeadersFromYaml`, `BOTPOISON_API_ORIGIN`, `ContributionInputs` exported; `verify-csp-freshness.ts` imports them and must keep compiling.
- Region header names for the `/*` collision check are derived from the rendered region text, not hardcoded, so security.headers additions are covered.
- Legacy `/*` signature: compare header names case-insensitively, but the CSP line requires the exact name `Content-Security-Policy`; values may drift freely.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-csp-freshness.ts`, any test, fixture or doc — owned by units 2-4; a mismatch (wrong interface, red planned test that is itself wrong) returns to A with evidence instead of a scope change. Exception: none within this brief; return a mismatch.
- Do not change `mergeSecurityHeaders` or `compileCsp` — EmDash worker headers must stay identical.
- Do not add CLI flags; `--out-headers`/`--out-policy` contract is fixed.
- A foreign `workers.dev`-pattern rule setting `X-Robots-Tag` is a known kept limitation — do not widen the `/*` collision rule to it.
- Never run `git stash` (shared ref across worktrees); to set work aside commit a WIP commit, `git reset --soft <creation commit>` before returning, and make one final commit.
- Worker writes and edits no test. Restated: only the one owned file; tests stay as committed; mismatches return to A.

## 6. Ordered steps

1. Export `REGION_BEGIN`/`REGION_END` and rewrite `renderHeaders` to emit markers + the three blocks (add the `/_assets/*` rule and `Cache-Control` reservation).
2. Implement `readHeadersRegion` + an internal line/block parser (path lines, indented `X: v` and `! X:` lines, comment/blank lines).
3. Implement legacy signature classification and `mergeHeaders(existing, regionText, filePath, securityHeaderNames)`; implement `checkHeadersRegion` + provably-disjoint.
4. Rewire `run()` to compute → merge → check → write; add the Cache-Control reserved key.
5. Run the targeted commands; commit `feat(headers-cache-region): write-policy owns a marked _headers region` (no test files in it).

Advisory: 1 file, under ~40 turns.

## 7. Commands

- `akrogon run-check --name 'u1-region-tests' -- bun test ./.claude/hooks/tests/csp-headers-region.test.ts` — writer describe blocks green, verifier describe may stay red.
- `akrogon run-check --name 'u1-compiler-suite' -- bun test ./.claude/hooks/tests/csp-compiler.test.ts` — note which asserts fail for A (expected: two whole-file shape tests).

## 8. Done-when, evidence and report

Writer emits the region and passes the new writer tests; refusal cases exit 1 with no outputs written. Commit ID + run-check `check <label>: <exit>` lines in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
