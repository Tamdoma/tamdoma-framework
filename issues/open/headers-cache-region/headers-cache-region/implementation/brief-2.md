# Unit 2 (wave 2): verifier region compare — verify-csp-freshness.ts

## 1. Goal

`verify-csp-freshness.ts` compares only the marked region of `dist/_headers` per plan D6: never adopts, fails unmarked or malformed shipped files as stale, shares the writer's exported refusals, and keeps `CSP_STALE` semantics.

## 2. Acceptance criteria

- `dist/_headers` absent → `HEADERS_STALE reason=missing` (unchanged); no markers → `HEADERS_STALE reason=no_region`; malformed markers → `HEADERS_STALE reason=malformed_markers`; region content ≠ `renderHeaders(...)` output → `HEADERS_STALE reason=drift` naming the first differing header name (e.g. `Strict-Transport-Security`). All still carry `owner=build-owner action=return_to_build_owner`.
- Foreign lines outside the shipped region run the writer's exported `checkHeadersRegion(foreignText, regionText, publicDir)` with `publicDir = <project>/public`; a thrown refusal exits 1 printing `verify-csp-freshness: <detail>` naming the line — never `reason=drift`.
- `security.headers` `Cache-Control` (and existing reserved keys) refuse through the same `renderHeaders` call the writer runs, exiting 1 naming key and file.
- The verifier writes no files and edits no test.
- Planned tests go green: `bun test ./.claude/hooks/tests/csp-headers-region.test.ts` (verify-csp-freshness describe) and `bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts` whole file.
- All contributions/`CSP_STALE` comparisons are unchanged.

## 3. Read-first

- Worktree `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` (edit here).
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — new exports `REGION_BEGIN`, `REGION_END`, `readHeadersRegion`, `checkHeadersRegion`, `renderHeaders` (now returns region text with markers). Landed by unit 1; the worktree already holds it.
- `.claude/hooks/tests/csp-headers-region.test.ts` and `.claude/hooks/tests/csp-headers-freshness.test.ts` — planned red tests defining the contract.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`. Land first: unit 1's writer exports. Shared test resource: mkdtemp projects. Worktree created at the wave-2 lane HEAD (A fills in at wave start; install deps with `bun install --frozen-lockfile --backend=copyfile`).

- Reorder `run()`: read recorded csp block, compute policy + `expectedRegion = renderHeaders(...)` inside the try (security.headers refusal surfaces here), then validate shipped file: missing → `missing`; `readHeadersRegion` `null` → `no_region`, throw → `malformed_markers`; region ≠ expected → `drift` naming the first differing header name; then `checkHeadersRegion(foreign, expectedRegion, project/public)`; then the existing `hasCspRecord` sha/header compare and `CSP_STALE` order as today. Keep exit codes (1 stale, 2 usage).

## 5. Do-not, reasons and exceptions

- Do not edit `write-policy.ts`, tests, fixtures or docs — owned elsewhere; a wrong export or red planned test is a mismatch returned to A, never a local fix.
- Do not add adoption or write anything into `dist/` — the verifier never adopts and never writes.
- Do not change `CSP_STALE` output shape or the `hasCspRecord` logic.
- Never run `git stash`; WIP-commit + `git reset --soft <creation commit>` before one final commit.
- Worker writes and edits no test. Restated: only the one owned file; mismatches return to A.

## 6. Ordered steps

1. Import `readHeadersRegion`, `checkHeadersRegion`, `REGION_BEGIN`/`REGION_END` from the writer.
2. Reorder `run()` per section 4; emit the new `HEADERS_STALE` reasons.
3. Run targeted commands; commit `feat(headers-cache-region): verify-csp-freshness compares the region`.

Advisory: 1 file, under ~30 turns.

## 7. Commands

- `akrogon run-check --name 'u2-region-tests' -- bun test ./.claude/hooks/tests/csp-headers-region.test.ts`
- `akrogon run-check --name 'u2-freshness-tests' -- bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts`
- `akrogon run-check --name 'u2-spine' -- bun test ./.claude/hooks/tests/csp-spine.test.ts` — note failures for A (expected: the `startsWith('/*\n')` assertion and any whole-file pin still pinned to the old shape).

## 8. Done-when, evidence and report

Verifier compares the region only; new refusal/stale paths hold; planned tests green except test-file pins owned by units 3-4. Commit ID + run-check `check <label>: <exit>` lines in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
