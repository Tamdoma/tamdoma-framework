# Review A: browser-policy-scan

Base: 0d213d6311610e380aa54142e96f39080f03858a
Reviewed head: 729817262 (browser-policy-scan: one walk per scan root, shared BROWSER_TOKEN_PATTERN)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Verification evidence

- `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` — 9 pass, 0 fail. New walk-count test passes: each of the seven roots readdir'd exactly once on the live repo, `<= 1` on scanner-positive. Snapshot test deep-equals `scan-snapshot.json` for both fixtures.
- `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts` — 12 pass, 0 fail.
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `grep -n "browser|chrome|playwright|puppeteer|cdp" .claude/hooks/infrastructure/browser-policy.ts` — line 81 is the single `BROWSER_TOKEN_PATTERN` literal; line 245 is the distinct `automation`-suffixed description regex, untouched per plan.
- Checksums: sha256 of `infrastructure/browser-policy.ts`, `infrastructure/default-browser-policy.ts`, `tests/default-browser-policy.test.ts` all match `checksums.json` entries; `_generated` refreshed. The test-file entry moved to the end because the generator emits `readdirSync` traversal order, not sorted order — consistent with a real generator run.
- Caller audit: `scanDefaultBrowserPolicy` is called only by its test file; no external callers of the converted `gather*`/`collect*` functions. Signature and `DefaultBrowserPolicyScanResult` unchanged.
- Diff review: `RootListings` built once in `scanDefaultBrowserPolicy` with seven `listRepoRelativeFiles` calls; all `gather*` functions are pure filters over listing arrays; `new Set` dedupe and `.sort()` unchanged in place; `forceScanPaths`, allowlists, MCP registry scanning untouched. Snapshot fixture sits at the fixture root, outside scanned `.claude/` subtrees, and is additionally excluded by the `.claude/hooks/tests/fixtures/` allowlist prefix.
- No `AREA.md` files in the diff.

## Findings

### Nits

- N1: No `implementation/report.md` — brief section 8 requires a report with pasted evidence and explicit snapshot-capture order. Not material: all five criteria verified directly in this review, and the refactor is observably behavior-preserving (identical filters, dedupe, sort), so capture order cannot mask a behavior change.
- N2: Plan preamble says `.claude/workspaces` was walked 2x; pre-change code walked it 3x (blueprints + scripts in `collectCandidateFiles`, blueprints again in `collectInstructionSurfaceFiles`). Doc inaccuracy only; the fix correctly walks every root once.
- N3: Double blank line introduced before the new walk-count test in `default-browser-policy.test.ts` (line ~95). Cosmetic.

### Fixes

None.

## Verdict

nits

## Merge evidence (slot A)

- Rebase onto `origin/main` (b8ccfae99): conflict in generated `checksums.json` resolved by taking upstream then regenerating via `generate-checksums.ts` (204 checksums, committed as b0160b6b9); `learnings/LESSONS.md` same-line conflict resolved keeping both true entries.
- Post-rebase checks: `bun run hooks:parity` 13 pass / 0 fail; `bun run contracts:verify` ok (pre-existing warnings); `test_changed` (parity + contracts) pass; `bun run hooks:selftest` 1377 pass / 0 fail across 94 files.
