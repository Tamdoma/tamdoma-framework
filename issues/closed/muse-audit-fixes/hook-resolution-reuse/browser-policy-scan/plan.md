# Plan: browser-policy-scan

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `.claude/skills` is walked 3x (gatherSkillMarkdown, gatherSkillInstructionMarkdown, gatherSkillScripts), `.claude/workflow`, `.claude/workspaces`, `.claude/browser-packs`, `.claude/docs` are walked 2x each (once per collector), and `.claude/hooks` + `.claude/scripts` are walked 1x each. The brief names five roots; the code has seven — the fix covers all seven. `BROWSER_SKILL_PATTERN` and `BROWSER_MCP_NAME_PATTERN` at browser-policy.ts:81-82 are byte-identical literals.

## Decisions

- D1: In `default-browser-policy.ts`, add a `RootListings` record built once per scan inside `scanDefaultBrowserPolicy`: seven keys (`skills`, `hooks`, `workflow`, `browserPacks`, `workspaces`, `scripts`, `docs`), each holding the sorted-in-walk-order repo-relative file list from one `listRepoRelativeFiles` call. Every `gather*` function becomes a pure filter taking the listing array instead of `rootDir`; `collectCandidateFiles` and `collectInstructionSurfaceFiles` take the listings record. Dedupe via `new Set` and `.sort()` stay exactly where they are, so membership and order are unchanged.
- D2: In `browser-policy.ts`, replace `BROWSER_SKILL_PATTERN` and `BROWSER_MCP_NAME_PATTERN` with one `const BROWSER_TOKEN_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;` used at both call sites (classifyBrowserSkillName, classifyBrowserMcpRecord). No other regex touched.
- D3: In `default-browser-policy.test.ts`, add a walk-count test using `spyOn(fs, 'readdirSync')` (verified working cross-module in Bun 1.4) on the live repo scan: each of the seven root directories is readdir'd exactly once. Assert on normalized absolute root paths; missing roots in fixtures are covered by asserting `<= 1` per root on the `scanner-positive` fixture scan.
- D4: Snapshot test: before editing source, run a throwaway capture script that spies `fs.readFileSync` during `scanDefaultBrowserPolicy` on `scanner-positive` and `scanner-negative` fixture roots and records the ordered scanned-file list plus `violations` and `filesScanned` into `fixtures/browser-policy/scan-snapshot.json`. The committed test re-runs the scans and asserts deep equality with the fixture. The snapshot file lives at the fixture root (not under a scanned `.claude/` subtree), so it never enters a listing.
- D5: Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` runs after all code/test edits are committed (working bytes == committed bytes under `eol=lf`), then `.claude/hooks/checksums.json` is committed; rerun after any rebase. Never hand-edit.

## Read-first

- `.claude/hooks/infrastructure/default-browser-policy.ts` (walkFiles:62-74, listRepoRelativeFiles:89-91, gather*:93-147, collectors:149-161, scanDefaultBrowserPolicy:336-372)
- `.claude/hooks/infrastructure/browser-policy.ts` (lines 81-82, 223, 245)
- `.claude/hooks/tests/default-browser-policy.test.ts` (withScannerFixture helper, full file)
- `.claude/hooks/tests/fixtures/browser-policy/` (scanner-positive, scanner-negative, scanner-malformed trees)
- `.claude/hooks/scripts/generate-checksums.ts`
- `learnings/LESSONS.md` (2026-09-13 checksums-last-write, leaf-artifacts-authoritative-checkout, bun-test-dot-slash entries)

## Interfaces

- `scanDefaultBrowserPolicy(rootDir?, options?)` signature and `DefaultBrowserPolicyScanResult` shape unchanged — the only caller is the test file.
- `spyOn(fs, 'readdirSync')` from `bun:test` intercepts the module's `fs.readdirSync` calls cross-module; restore in `finally`.
- `listRepoRelativeFiles(rootDir, ...segments)` stays as the single walk primitive; gather functions lose their `rootDir` parameter.

## Ordered checklist

1. Capture `scan-snapshot.json` from the unmodified source via the throwaway script (delete script after capture).
2. Refactor `default-browser-policy.ts` per D1.
3. Consolidate the token regex per D2.
4. Add walk-count test (D3) and snapshot test (D4) to `default-browser-policy.test.ts`.
5. Run verification below; commit code; run generate-checksums.ts; commit checksums.json.

## Acceptance criteria

1. `spyOn(fs, 'readdirSync')` shows each of the seven roots walked exactly once per scan on the live repo; `<= 1` per root on `scanner-positive`.
2. Post-change scans of `scanner-positive` and `scanner-negative` deep-equal `scan-snapshot.json` (ordered scanned files, violations, filesScanned); allowlists and `forceScanPaths` behavior unchanged (existing force-scan test still passes).
3. `browser-policy.test.ts` and `browser-path-policy.test.ts` pass; `grep -n "browser|chrome|playwright|puppeteer|cdp" .claude/hooks/infrastructure/browser-policy.ts` shows one token regex literal.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `.claude/hooks/checksums.json` regenerated as the last write and matches committed bytes of every touched file.

## Verification

```text
bun test ./.claude/hooks/tests/default-browser-policy.test.ts
bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts
bun run hooks:parity && bun run contracts:verify
grep -n "browser|chrome|playwright|puppeteer|cdp" .claude/hooks/infrastructure/browser-policy.ts
```

## Open limitation

The scan still reads every file's full content on each invocation; per-file content caching across scans is out of scope (design: no cross-scan caching).

## Dependencies

None.
