# Review A: policy-segments

Base: `9c1969b8776d930c42fa7f173f1c2308e68b07a0`
Reviewed head: `b9a09ece270787387ac4cf8f0221fa6af367b6d6` — `policy-segments: per-segment browser classification with resolved adapter path`

Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verdict: nits

All plan decisions D1–D11 implemented; every blocking check green; no defect found.

## Verification evidence

- `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/pretool-web-surface.test.ts ./.claude/hooks/tests/default-browser-policy.test.ts` — 32 pass, 0 fail; repo scan 0 violations across 2333 files.
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings only). `bun run hooks:typecheck` — clean.
- Checksums verified current: sha256 of `browser-policy.ts`, `classify-spec-bash-mutation.ts`, `browser-path-policy.ts`, `browser-policy.test.ts` match `checksums.json` entries; `_generated` 2026-09-18T10:26:41Z post-dates all hook-tree writes in the single head commit.
- Live probes against the built classifier: canonical `$(git rev-parse)` adapter allowed (`browser-core-adapter`), relative `./.claude/...` and bare `.claude/...` forms allowed, `/opt/other` and `~/.claude` paths blocked `raw-browser-core`, `&&`/`\n`/`&`-chained chrome launches blocked `chrome-debug-launch`, heredoc chrome text unrelated, post-terminator `npx playwright codegen` blocked `browser-engine`, `|&`/`>&` redirections unsplit, `#` comments skipped, unterminated heredoc consumes to end.
- `classify-spec-bash-mutation.ts` imports the relocated heredoc primitives; `commandSegments`/`splitAdditionalSegments`/`isBackgroundSeparator`/`isInterpreterSeparator` left as harmless pass-throughs per D3.
- `browser-path-policy.ts` passes `repoRoot()` (D6); `live.ts` builds the adapter from `git rev-parse --show-toplevel` (D9); `browser-default.md` carve-out and boundary paragraph updated (D8) with no `STATIC_RAW_BROWSER_CORE_PATTERN` match (scan at zero).
- No `AREA.md` files in the diff; `git status` clean.

## Findings

- N1 (Nit): D7 lists `node /opt/other/.claude/browser-core/scripts/browser-core.mjs list_tabs` among new `classifier-cases.json` blocked cases, but it landed only in `hook-cases.json` `blockedBash`. The foreign-path block is still verified end-to-end via the spawned-process fixture and by live probe; only the classifier-level fixture entry is missing.
- N2 (Nit): a heredoc marker followed by `&&`/`;` on the same line (`cat <<EOF && echo done\nbody\nEOF\nnext`) closes the segment at the `&&`, so the body text is pushed into the following segment. Direction is conservative (body scanned by unanchored patterns, same exposure the report already documents); the construct is rare.
- N3 (Nit): command-word scoping narrows the deleted whole-text `RAW_BROWSER_CORE_PATTERN` — `sudo node <foreign-adapter>` or `env node <foreign-adapter>` classify `unrelated`. This is D4's specified shape (first token after env prefixes), recorded for awareness.
- N4 (Nit): env-prefix stripping requires `\S+` values, so `FOO="a b" node <foreign-adapter>` misses the node path check and falls to generic checks (`unrelated`). Narrow edge case.

## Notes

- D11 limitation confirmed: `node "$ENTRY"` is unresolvable → `unrelated`; `bun <path>` adapter invocations unclassified, matching the criterion's `node` scope.
- Report's known limitation confirmed by probe: unanchored patterns (`INLINE_BROWSER_ENGINE_PATTERN`, `BROWSER_MCP_ADD_PATTERN`) still scan heredoc body text inside the owner segment.

## Merge record (slot A)

- Rebase target: `origin/main` @ `b4eaf440cc5844a8c7f1e06797709c519a61a748`
- Prior reviewed head: `b9a09ece270787387ac4cf8f0221fa6af367b6d6`
- Resolved head: `0bde7fe63` — `policy-segments: per-segment browser classification with resolved adapter path`
- Conflict: `.claude/hooks/checksums.json` (generated file) — resolved by regenerating via `generate-checksums.ts` after the rebase applied code changes (216 checksums written).
- Post-rebase checks (AKROGON_BASE=`b4eaf440c`): `bun run hooks:parity` 14 pass 0 fail; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `bun run hooks:selftest` 1463 pass 0 fail across 99 files.
- Lesson recorded: `learnings/LESSONS.md` + `learnings/history/2026-09-18-plan-named-fixture-sibling-file.md` (N1), left for operator commit.
