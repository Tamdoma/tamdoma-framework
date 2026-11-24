# unit-outputs: slot B final check 2

Code read at HEAD cd021adb3d on 2026-11-23. No tests run. The cut and the Destination: no defect.

## FV1. Existing gates in `pretool-read.ts` start receiving Grep and Glob

`main` exits early on `toolName !== 'Read'`, then reads `file_path || path`. Once the matcher is `Read|Grep|Glob`, that early exit goes and two things follow that the shape does not name:

- The business-read gate (`resolveBusinessRealPath`, `businessReadDecision`) gets a Grep or Glob `path`, which is a folder. Under a live `read_business_paths` window a folder is never a declared file, so a batch writer's Glob or Grep over the business folder newly blocks `business-read-undeclared`.
- A Grep or Glob with no `path` hits `if (!filePath) exitAllow()` before any new check, so "default cwd" is never tested.

Consequence: paid writer retries, or an unchecked default path. The shape must say the old gates stay Read-only and the scope check runs before the empty-path exit.

## FV2. Glob `pattern`: "`..`-leading" misses a later `..` segment

`seo/../../<sibling>/**` is neither absolute nor `..`-leading. Check any `..` segment and add that case to Done.

## FV3. "The session folder beside `transcript_path`" rests on an unproven payload fact

No PreToolUse payload in `hooks/tests` shows a subagent's `transcript_path`. The repo records only `agent_transcript_path` on stop events and `caller_transcript_path` in `pretool-skill.ts`. If a worker's `transcript_path` is its child file under `<session>/subagents/`, the folder beside it does not hold `tool-results/`. Done uses synthetic payloads, so it passes either way. A needs one captured worker payload, free.

## FV4. `session_id` is absent in the tests named to stay green

`business-read-guard.test.ts` `runRead` sends `agent_id` with no `session_id`. `pretool-agent.ts` `main` refuses when `sessionId === null`. If the moved resolver keeps that refusal, criteria 2 and 4 fail. The shape must say a caller with no `session_id` is unbound.
