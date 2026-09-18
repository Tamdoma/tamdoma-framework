# Review B: policy-segments

Base: `9c1969b8776d930c42fa7f173f1c2308e68b07a0`
Reviewed head: `b9a09ece2` — `policy-segments: per-segment browser classification with resolved adapter path`

## Verification evidence

- `bun run hooks:selftest` — 1436 pass, 0 fail, 98 files (includes `pretool-web-surface.test.ts` spawned-process fixture with the new `hook-cases.json`).
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run hooks:typecheck` — exit 0. `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` — 9 pass, 0 violations across 2333 files (doc edits did not trip the unchanged static scan).
- Live probes of `classifyBrowserCommand(cmd, '/repo')`: canonical absolute/relative/`$(git rev-parse)` adapter forms → `allowed:browser-core-adapter`; foreign path, `$(pwd)` form, `&`-chained, post-heredoc-terminator → `blocked:raw-browser-core`/`chrome-debug-launch`; `2>&1`, `|&` redirections intact; `#` comment line then foreign node → blocked.
- Fixture audit: every `classifier-cases.json` entry traced to the new semantics; criterion-2 set complete (allowed adapter, foreign blocked, `&&`/`\n`/`&` chains blocked, heredoc unrelated, post-terminator classified).
- `classify-spec-bash-mutation.ts` consumers: `commandSegments`/`splitAdditionalSegments`/`shellSeparators` offset-walk remain consistent — no empty segments emitted, `|&` still classifies `pipe`, `\n`/`&` upstream splits make the local pass-throughs no-ops. `integration-write-non-canonical.ts` gains coverage only.
- No `AREA.md` files in the diff; area check not applicable.

## Findings

- **N1 (Nit):** Command-word extraction does not penetrate wrapper prefixes — `sudo node /x/browser-core.mjs`, `env FOO=1 node ...`, `time node ...`, and `FOO="a b" node ...` (quoted-space env value breaks `stripEnvPrefixes`' `\S+`) all classify `unrelated`, where the removed whole-text `RAW_BROWSER_CORE_PATTERN` blocked them. This is inherent to the locked "command word first" model and the doc's bounded-classifier disclaimer covers it, but it is a real coverage regression versus the deleted matcher.
- **N2 (Nit):** Heredoc bodies are retained inside their owner segment rather than consumed, so unanchored patterns (`INLINE_BROWSER_ENGINE_PATTERN`, `BROWSER_MCP_ADD_PATTERN`) still scan body text — `cat <<EOF\nrequire("puppeteer")\nEOF` blocks `browser-engine`. Deviates from plan D2's "bodies are consumed" wording; direction is conservative, matches pre-change behavior, and the motivating false-positive (`node ...browser-core.mjs` in a heredoc → now `unrelated`) is fixed. Reported in the implementation report's limitations.
- **N3 (Nit):** `classifyNodeScriptToken` maps any leading `~` to `os.homedir()`, so `~user/...` expands incorrectly. Outcome is identical (mismatch → blocked); cosmetic wart in new code.

## Verdict

`nits` — all five done-criteria met, blocking checks green, no broken contract; findings are bounded-classifier tradeoffs and minor warts, none a defect.
