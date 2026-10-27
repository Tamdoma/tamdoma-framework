# Implementation report: pruned-child-sibling-path

Leaf: `issues/open/recheck-child-paths/pruned-child-sibling-path`
Base: `92702840eeb64e09b7a9e495794c41f131d338ed` (origin/main at refresh; branch already on current main, no rebase moved)
Head: `0e9ef9f6574703469f48bddc8c3cff114e31da8f`
Mode: serial-solo (plan D5 — every wave holds one unit; A implemented, no workers).

## Changed files and reasons

- `.claude/hooks/tests/pruned-child-replay.test.ts` (commit `669ab3f5d`, test-first): worker transcript moves to `<root>/<session>/subagents/agent-<worker>.jsonl` as Claude Code writes it; `childTranscriptPath` becomes the sibling formula; new `doubledChildTranscriptPath` keeps the old doubled formula for the fixture only; new `doubled-only` variant proves the doubled path is refused as missing; missing-refusal cases assert the named path is the sibling path; new `no worker transcript on record` case pins the kept 'cannot be derived' refusal; `clearStateArtifacts` drops `<TEMP_ROOT>/<SESSION>` because the shared ids now collide on one path set across scenarios. Commit carries `Test-Change:` trailer.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (commit `0e9ef9f65`): new `deriveSiblingAgentTranscriptPath(workerTranscriptPath, agentId)` beside `deriveAgentTranscriptPath`, writing the flat subagents layout in one place.
- `.claude/hooks/infrastructure/hook-state.ts` (commit `0e9ef9f65`): re-export `deriveSiblingAgentTranscriptPath`.
- `.claude/hooks/scripts/recheck-completion.ts` (commit `0e9ef9f65`): `proveAbsentChildTerminal` parameter `parentTranscriptPath` → `workerTranscriptPath`; child path now `deriveSiblingAgentTranscriptPath(workerTranscriptPath, childAgentId)`. `deriveAgentTranscriptPath` and its main-session callers (`callingTranscriptPath`, `posttool-taskstop-skill.ts`) untouched per design.

## Criterion proofs (command → commit → result)

Command: `akrogon run-check --name pruned-child-sibling-path -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts`

- C1 (brief 1 — sibling transcripts found, proof records sibling path): red on base `92702840e` — `check pruned-child-sibling-path-base: 1`, `unresolved: child aChildPruned01 transcript missing or unreadable: …/subagents/sess-pruned-child-replay/subagents/agent-aChildPruned01.jsonl` (doubled path, the #394 failure). Green on head `0e9ef9f65` — `check pruned-child-sibling-path: 0` (all three routes complete; criterion-5 asserts `recovered_children[0].transcript_path` is the sibling path with matching sha256).
- C2 (brief 2 — absent sibling still refused naming the sibling path): red on base (refusal named the doubled path, `check pruned-child-sibling-path-base: 1`). Green on head: 'missing transcript' case exits 1, `unresolved`, names child + `missing or unreadable` + the sibling path.
- C3 (brief 3 — doubled-path-only transcript not read): red on base `92702840e` — `check pruned-child-sibling-path-base-doubled: 1`, recheck completed (exit 0) reading the doubled file. Green on head: 'transcript only at the old doubled path' case refuses as `missing or unreadable` naming the sibling path.
- Kept behavior (no worker transcript → `cannot be derived`): green on base and head (`check pruned-child-sibling-path-base-notx: 1` shows its 9 expects passing before the expected base red; head run all 12 cases pass).

## Checks and verification

- `check pruned-child-sibling-path: 0` — leaf test file green on head (`implementation/check-pruned-child-sibling-path-1793046841814-465449.log`).
- `check hooks-typecheck: 0` — `bun run hooks:typecheck` green on head (`implementation/check-hooks-typecheck-1793046845845-465956.log`).
- `akrogon verify` on head `0e9ef9f65` — `verify cheap: 0`, `verify leaf 0e9ef9f6…: green` (`implementation/check-cheap-1793046865835-466166.log`).

## Wall time

All commands sized seconds: leaf test file ~1s, typecheck ~3s, `akrogon verify` (cheap suite) ~4 min. No slow, live or model runs — none are configured by the standing design for this leaf.

## Known limitations and unverified criteria

- No live replay was run; the operator lock scopes testing to live runs followed by seeded issues on failures, and the deterministic own test covers every criterion.
- `selftest-timings.json` timing for this file (1092ms) left as-is; the file runs ~1s isolated on this host.
- `doubled-only` base red was captured via a temporary case reorder (doubled-only first, since the criterion-2 loop fails fast); committed order keeps 'missing' first — same assertions, recorded in plan.md.
