# Implementation report — host-version-floor

Base: `debdc6494c03d745c040ae63c22228400b524bb5` · Head: `ca1f44255` · Branch: `host-version-floor` (worktree clean)

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `150b31ab0` | `.claude/hooks/infrastructure/effort-guard.ts`, `.claude/hooks/pretool/pretool-skill.ts` | U1: `GuardReason` +2 literals, `evaluateHostVersion(stamp, source, floor?)` pure decision; `GUARD_FIX_LINES` +2 entries (exhaustive-map fix authorized mid-brief — union extension broke `Record<GuardReason,string>` typecheck otherwise) |
| `813958ddf` | `.claude/hooks/infrastructure/effort-evidence.ts` | U2: `latestVersionStamp(transcriptPath)` — back-to-front scan over `readTranscriptEntries`, first non-empty string `version` wins, `null` unreadable/unstamped |
| `efb4cca7e` | `.claude/hooks/pretool/pretool-skill.ts` | U3: `runAdmission` floor check after effort guard, before resume/slot claim; trigger = known skill + non-empty `transcript_path`; refuse = `effort-guard-decision/v1` block record + `[tamdoma][BLOCK][reason] detail — fix`, exit 2 |
| `53d5013ca` | `.claude/hooks/tests/fixtures/host-version-floor/parent-transcript.jsonl`, `.claude/hooks/tests/pretool-skill.test.ts` | U4: 20-line verbatim real transcript fixture; 6 new tests; `noentry` stamp bumped to 2.1.280; `notranscript` re-asserted as `host-version-unreadable` block. `Test-Change:` trailer present |
| `ca1f44255` | `.claude/workflow/orchestrator/invoke-contract.md` | Plan-named doc: one clause noting the floor refusal on the Skill lane |

## Done-criteria proof

1. **Below floor refused, reason names both versions** — test `host-version floor refuses a below-floor stamp and names both versions`: fixture stamped `2.1.279` exits 2, stderr contains `host-version-below-floor`, `2.1.279`, `2.1.280`; decision record `slot_claimed: false`. PASS
2. **At/above pass** — loop tests at `2.1.280` and `2.1.281` exit 0; verbatim fixture at `2.1.289` exits 0. PASS
3. **Unstamped lines skipped; no stamp refused "could not be read"** — verbatim fixture (unstamped lines 0,1,9,16,17 plus appended `queue-operation`) exits 0; all-versions-deleted copy exits 2 with `host-version-unreadable` + `could not be read`; missing-file case also refuses (updated `notranscript` test). PASS
4. **Single `HOST_VERSION_FLOOR`, no `claude --version`** — grep: one definition at `effort-guard.ts:10`, reused by evidence + preflight; zero `claude --version`/spawn in `pretool-skill.ts`. PASS
5. **Deliberate break** — `evaluateHostVersion('2.1.279', 'fixture', '2.1.279')` returns `allow: true`, proving the comparison binds the below-floor case. PASS

## Commands run (results)

- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 33 pass / 0 fail / 184 expects (seconds)
- `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/session-lease-replay.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts` — 71 pass / 0 fail (22s, affected consumers)
- `bun run hooks:typecheck` — exit 0
- `AKROGON_BASE=debdc6494… bun run hooks:parity` — 17 pass / 0 fail
- `bun run contracts:verify` — `contracts: ok` (3 pre-existing malformed-frontmatter warnings in `test-audit-backlink-portfolio`, untouched, present at base)
- Fixture integrity: `diff` vs source `head -n 20` — byte-identical

All checks commands passed; no advisory entries configured; no slow runs, no credentials, no grants used.

## Deviations / notes for review

- `evaluateHostVersion` takes an optional `floor` parameter (defaults `HOST_VERSION_FLOOR`) so the deliberate-break unit test can lower the effective floor — documented in its docstring.
- Floor check gated on `input.skillKnown && transcript_path non-empty` — synthetic stdin without a transcript (baseline fixtures) skips it; real CC2 calls always carry it.
- U4 split the at/above stamps into two tests (session-lease blocks two dispatches in one fixture state).

## Known limitations / unverified criteria

None. No live-run proof — standing design rules it unnecessary (2.1.280 behavior proven in the scope round).

## 2026-10-05 check.fix — merge-check repair

B's `merge` check `bun run framework:verify` exited 2 with `skills:typecheck` (`Cannot find module 'markdown-it'`), render-satellite consumers, and `test:emdash-kit` cold-install failures. Root cause: the leaf worktree had no `node_modules` (install is the leaf's method and was never run here); `markdown-it`/`astro`/`@playwright/test` are in `bun.lock` but unresolved. `cold-install.test.ts` symlinks repo-root `node_modules` into its scratch, so its fixture tests failed the same way. No cause in the leaf's diff — environment gap, not a code defect; no code change made.

Repair: `bun install --frozen-lockfile` (599 packages, no lockfile drift; `node_modules/` is gitignored).

Proof after repair at head `d23c0807c`:
- `bun run skills:typecheck` — exit 0 (previously the first red subcommand).
- `bun run framework:verify` — full pass: `verify:fast` Done in 141.58s, `verify:core` Done in 1837.62s, zero `(fail)`/`Exited with code !=0` lines. Log: `/tmp/hvf-framework-verify.log` (wall time ~30.6 min).
- Done-criteria unchanged: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` still 35 pass at this head (B's conflicting-stamp tests included).
- Post-verify cleanup: removed `__pycache__` and `.temp` artifacts the suite generated; worktree clean.

Base-run protocol not engaged: the red had an identified non-diff cause (missing deps), which the protocol's "no cause in the leaf's diff" gate addresses by repair of the actual cause; the base worktree would fail identically without an install, adding no signal.
