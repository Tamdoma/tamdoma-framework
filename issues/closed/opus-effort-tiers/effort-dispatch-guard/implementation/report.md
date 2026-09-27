# Implementation report: effort-dispatch-guard

Base: `e0deac18a` (opus-effort-pins). Head: `d17c51460`. Branch: `effort-dispatch-guard`. Six sequential workers, one B-side one-line repair.

## Changed files and reasons

New infrastructure:
- `.claude/hooks/infrastructure/effort-guard.ts`: pure `evaluateDispatch`, `classifyEvidence`, `EFFORT_ORDER`, `HOST_VERSION_FLOOR=2.1.280`, tuple version comparator.
- `.claude/hooks/infrastructure/effort-settings.ts`: read-only env plus user/project/local/managed settings reads; unreadable sources listed, never block.
- `.claude/hooks/infrastructure/transcript-host.ts`: `findRunningVersion` by `tool_use_id` filtered on `session_id`, 3 s poll, `unknown` fallback.
- `.claude/hooks/infrastructure/effort-evidence.ts`: fork completeness, inline intervals, `effort-evidence/v1` build and append.

New CLIs:
- `.claude/hooks/scripts/effort-preflight.ts`: JSON report, always exit 0.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`: no-arg fresh-process upgrade with `supersedes`, once-only deferred work.
- `.claude/workflow/scripts/run-effort-guard-live.ts`: scratch builder plus four live dispatches and receipts.
- `.claude/workflow/scripts/check-effort-guard-live.ts`: session-correlated checker writing `live-run.json`.

Modified hooks:
- `pretool/pretool-skill.ts`: reconcile-first, guard before slot claim, decision records, launch-time `expected_pin`, exit 2 with fix line. B-side repair: map `findRunningVersion` `'unknown'` to `null` so `host-version-unknown` is reachable (worker 5 mismatch, design.md:127).
- `posttool/subagentstop-skill.ts`: reads `agent_transcript_path` and `effort.level`, 5 s completeness wait.
- `posttool/posttool-skill.ts`: early-stop drain passes held evidence; inline sync path defers to `pending_inline_completions`.
- `posttool/posttool-taskstop-skill.ts`: derives `agent-<id>.jsonl` evidence path.
- `posttool/skill-completion.ts`: evidence after claim on every branch, failure write, `unverified` deferral, `effortEligible` progression gate, re-run clearing.
- `infrastructure/hook-state-core.ts`: `expected_pin`, held evidence fields, three new keyed maps, strict-preserve.
- `infrastructure/hook-state-tracking.ts`: held-field carry plus seven keyed helpers.
- `infrastructure/hook-state.ts`: facade re-exports.
- `infrastructure/enforcement/rules/verification-gate-failure.ts`: blocks on any effort failure, lists all, same skill/phase/handoff re-run allowed.
- `.claude/hooks/checksums.json`: regenerated last.

Tests:
- New `effort-guard.test.ts` (39), `transcript-host.test.ts` (11), `effort-evidence.test.ts` (33), `effort-failures.test.ts` (19).
- Extended `pretool-skill.test.ts` (8 guard cases), `subagent-stop-completion.test.ts` (live-* repair plus effort-a..j), `posttool-skill.test.ts` (5 inline cases), `slot-dispatch.test.ts` (pinned fixtures), `pretool-skill-baseline.json` (slot cases gain transcript fixtures).

Reverted before commit: `context-loading-coverage.md` auto-regeneration (unrelated drift, stale at HEAD, not checksum-covered).

## Commands run with results

- `bun run hooks:verify` → exit 0, full chain green (typecheck, selftest, parity 17/17, library and mojibake scans).
- `bun run hooks:typecheck` → clean.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run lint` → 8 errors, all pre-existing at base on lines this diff does not touch (verified: taskstop flagged line byte-identical at HEAD; 0 errors in the 8 new files). No new lint errors.
- Targeted: `effort-guard` + `transcript-host` 50/50; `effort-evidence` 33/33; `effort-failures` 19/19; pretool + subagent-stop + posttool-skill + slot-dispatch 74/74; overhead + parity 23/23.
- `effort-preflight.ts` and `effort-evidence-reconcile.ts` direct CLI runs → expected JSON keys, superseding `verified` record, once-only effects.
- Live: `run-effort-guard-live.ts` four sessions exit 0 each; `check-effort-guard-live.ts` → `{"pass":true,...}` exit 0. Artifacts (gitignored, worktree `.temp/`): `effort-dispatch-guard/runs.json`, `effort-dispatch-guard/live-run.json`, `effort-dispatch-guard/runner.log`, scratch consumer `.temp/effort-dispatch-guard-live/`.
- `git diff -- .claude/settings.json` → empty, no new hook entries.

## Known limitations

- Pin-less dispatches persist `unverified` but progress normally (pretool already blocks `effort-pin-missing`; completion sees pin-less only from pre-guard launches or legacy tests). Recorded in plan Implementation notes.
- Guard skips when stdin lacks `session_id`/`tool_use_id`/`transcript_path` (production stdin always has them; legacy/test inputs only). Recorded in plan notes.
- Unreadable sources (`--settings`, server-managed, MDM, org cap) never block by design.
- Early-stop drain can record `unverified` before the child transcript flushes; the reconcile CLI supersedes it (observed once in the live verified run).
- Below-floor host blocking proved by fixtures only; host is 2.1.280 with no older binary.
- Managed-dir OS paths tested via a `roots` seam, not real OS locations. Cap levels outside `EFFORT_ORDER` skipped as unreadable. Model alias resolution covers `opus`/`sonnet`/`haiku` families only.
- With two or more outstanding failures a single re-run cannot match all; reconcile clears entries individually.

## Unverified criteria

None. AC1-AC9 all hold with the evidence above.

## Repair round 1 (check.fix)

Before: `d17c51460`. After: `b0e0313ae`. Three worker micro-briefs (repair-1/2/3.md), all round 1 of 3.

- Review-B F1: rule normalizes both handoff sides; positional invocations (`handoffPath: null`) skip the path arm per "when present". Regression tests: leading-slash re-run, positional re-run against stored args.
- Review-A F1: new `skill-registry.getSkillEffortPin` (single reader; pretool switched to it); posttool defers positional inline on the frontmatter pin and passes pin/skill/tool_use_id at fork bind; bind replaces claimed records; both reconcile sites use the pruned path for claimed-or-missing dispatches. Tests: positional inline verify, forked verified/mismatch, sequential-fork distinct ids, positional re-run allow and clear.
- Nits done: CLI inner take removed (B-N2), window-close doc clause (B-N3), `interval.end` scan-only (A-N1, one assertion updated to the corrected null semantic), literal `lane: script` test (A-N3).
- Declined with reason: B-N1 (allow-record semantics stay), A-N2 (launch-failure blocking confirmed as intended).
- B verification at `b0e0313ae`: 7 leaf test files 175/175, `hooks:verify` exit 0 with 0 fails, 0 lint errors in repair-touched files, `.claude/settings.json` untouched, `context-loading-coverage.md` re-drift reverted, checksums regenerated.
