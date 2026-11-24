# Unit outputs and worker scope

## Question

Q1 (#800, status). `unit-outcomes.ts` `unitStatus` returns `complete` when a record has `disposition: complete` and `current: true`, where `current` compares recorded revisions to disk. A batch worker overwrote nine other units' evidence files with a placeholder (`anchor_judgments_body_sha256: "0"`, no `generation`); the batch that recorded after the overwrite hashed the placeholder, so its six units stayed `complete` at `batch-lane.ts sync`. At HEAD `finalize-network.ts` halts `EVIDENCE_UNSTAMPED` on keep-set evidence with no `generation` stamp (6408376809), and `assemble-page.ts` writes `generation.body_sha256`. What makes a unit complete, so a unit whose owned output does not carry its own valid content is never `complete` at sync, and what does the finalize halt become?

Q2 (#800, writes). The declared-output window (`hooks/pretool/declared-output-window.ts`, `validate-orchestrator-work.ts`) admits a worker caller inside any live covering window, not only its own dispatch's, and the reported overwrite was a shell loop. How does a batch worker's write reach only its own handoff's unit outputs, or is the overwrite caught by Q1's content rule alone?

Q3 (#856, reads). A `network-research` worker (`arch-discover-providers`) read another client's network files in a sibling consumer repo and built pools from them; every check passed because copied entries carry valid `source_url` and `observed_at`. `pretool-read.ts` gates only business reads and large artifacts. Under signpost 4a client isolation is hard safety. What keeps a worker's reads inside its own consumer repo, and does `build-pools.ts` need any provenance rule beyond that?

### Carries

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-state-truth/INTAKE.md (seeds #800, #856).
- Signposts (session, A's picks): forks/signposts.md. 1a status from the content of owned inputs, never bytes another step or worker can write; 3a one executable contract every side imports; 4a hooks keep hard safety and spend guards only, client isolation (a worker never reads another client's folder or writes another unit's output) counts as hard safety, a misfiring workflow hook is narrowed or deleted; 5a tests only as done-criterion proofs, the leaf deletes what it makes redundant; 8a new walks only.
- Needs: N1 supplied, N5 observed denied.
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view, loops and stocks; learn from previous merge mistakes; no flaky or redundant tests.
- Opening map: issues/chart/merge-suite-truth/slots/map-merged.md, G3: #800 a window admits only its own worker's declared outputs (B,C), C adds an evidence validator at sync, B keeps status logic; #856 a read scope, the necessary addition under signpost 4 (A,B,C).
- Related fork: forks/build-input-truth.md (#860, #861).

## Findings

Blind notes slots/unit-outputs-A.md, -B.md, -C.md; merged slots/unit-outputs-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md; final shapes -final-shape.md, -final-shape-2.md with checks -final-check-B/C.md, -final-check2-B/C.md (2026-11-23, HEAD cd021adb3d). Research tier: better-than-training (HEAD code; Claude Code docs `code.claude.com/docs/en/settings-reference`, `sandboxing`, `hooks`, fetched 2026-11-23 by B and C; CLI 2.1.330 binary carries the keys, A). Consumer repos of #800 and #856 are not on this host; both reports stay seen once.

- The `complete` stock fills at `evaluateAttempt` after the Skill returns, which hashes whatever is on disk; `domainCheck` asks only "exists, non-empty"; the only content sensor is finalize, after every batch is paid, and it tests presence of `generation` only (A,B,C).
- Every batch window on a network declares the whole network root, and satellite paths outside `.spec/` fall through `validateWritePath` to allowed for any caller (B,C). The normal evidence write is `assemble-page.ts` through Bash (B).
- A worker's identity is not known before its first call: 23 of 24 forked skills declare `agent: general-purpose`, and dispatch binding happens at PostToolUse Skill or stop time (B,C). The prior chart declined caller binding for the same reason (`hook-guards/forks/hook-scope.md`).
- `pretool-read.ts` handles Read only and fails open outside the repo; Grep and Glob have no hook; no Bash path check; no sandbox (B,C).
- The operator's user settings list `/home/ivan/Work` in `additionalDirectories`, so `blockReadsOutsideWorkingDirectories` and the sandbox's working-directory reads refuse nothing between client repos (B, verified by A).
- `.claude/settings.json` is the framework's own live settings and ships verbatim to consumers; a sandbox there breaks git in leaf worktrees (`.git` points into the main checkout) and framework reads of `~/.akrogon` (B,C).
- #856's sibling folders were other client repos (INTAKE).
- A's charting probe (read-only, 2026-11-23): the shared evidence check passes `fixture-network` (77), `client-voice-spine` (12), `unit-outcome/satellite-update` (1). `unit-outcome/rendered-review` holds 170 evidence files whose stamps do not match their pages; their consumers run none of the new call sites. Slugs can carry a path.

## Charting proofs

- Fixture probe above (free, done).
- Worker hook payload: `deriveAgentTranscriptPath` (`hook-state-tracking.ts`) already resolves a worker transcript as `<dirname(transcript_path)>/<session_id>/subagents/...`, so the caller's session folder is `<dirname(transcript_path)>/<session_id>/`. Code evidence, no run.
- Bash sandbox harness proof: cut with the sandbox leaf (N5 observed denied, and no consumer-only settings home).

## Taken

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and two final-shape checks. Signposts that decided: 1a (status from owned content), 3a (one evidence check every side imports), 4a (hooks keep hard safety only; client isolation counts), 5a, 8a, and the operator's "remove before add".

Q1 a unit is complete only by its own valid content (leaf `unit-complete-by-own-content`).
- One shared function in `_shared/libraries` holds the evidence checks `verify-network.ts` makes inline: evidence parses against `page-evidence.schema.json`, `slug` equals the unit's slug (which can carry a path), `generation` present, `generation.body_sha256` and `anchor_judgments_body_sha256` equal the sha256 of the page body at the unit `path`.
- `unit-outcomes.ts` `domainCheck` calls it for write-satellite-batch page units (not `dilutor_choice`, `chrome`, `display`); a failing unit records `unresolved`, sync shows `pending`, the lane reissues it. The evaluator always hashes the manifest unit's `evidence_path`.
- `finalize-network.ts` `EVIDENCE_UNSTAMPED` keeps its code, place and recovery groups and calls the shared function instead of its presence test; `verify-network.ts` calls it in place of its inline checks.
- `finding-records.ts` `generation_missing` remedy says rerun `assemble-page.ts`.
- Seeds with dummy satellite evidence seed a computed valid file. The `rendered-review` fixture stamps are left as they are unless a new call path reaches them, then computed (free).
- Done: (1) a placeholder over a running batch's unit evidence before it records leaves that unit `pending` at sync naming it; (2) the same after recording reads `pending`; (3) untouched units stay `complete`; (4) finalize and verify refuse a stamped evidence whose hash belongs to another body.
Rejected: a placeholder detector (text match standing in for content); content checks inside `revisionsMatch` or `unitStatus` (the hash pin already voids a changed record; validating there serves only pre-leaf records, against 8a, and runs for every lane); delete the finalize preflight (only check on retained keep-set pages); a gate on write-satellite-batch (runs after the record is written).

Q2 writes outside the worker's own units: no new guard, no leaf.
- After Q1 a sibling overwrite costs a rerun of the hit units and never a false `complete`. A guard needs the worker's identity before its first call, which the harness does not give (Findings), and as a guarantee it must fail closed, blocking every worker. Q1's done-criteria (1) and (2) are the proof.
Rejected: per-dispatch Write/Edit scope plus an `assemble-page.ts` Bash allowlist (C: identity unresolved, argument-bound allowlist, two new flags, fail-closed misfire); a Bash write parser (never complete); post-batch diff (cannot attribute under parallel batches).
Recorded only: moving the evidence draft out of `evidence/` (no transcript shows it would have stopped #800).
Standing dissent C: a same-repo sibling overwrite is hard safety under 4a, and a valid-looking cross-unit assembly passes Q1.

Q3 reads outside the consumer repo (leaf `worker-file-read-scope`).
- Bound callers: a forked worker under a running skill dispatch, using `pretool-agent.ts` `runningDispatches` moved to a shared home both hooks import. Bound means `session_id` present and at least one running dispatch; no `session_id` or none running is unbound. `pretool-agent.ts` keeps its own refusals.
- `pretool-read.ts` registered for `Read|Grep|Glob`. The scope check runs first, before the empty-path exit; Grep and Glob with no `path` check the cwd. The business-read gate stays Read-only. For a bound caller the allowed set is: `repoRoot()` and `rootSpecDir()` after the leading-`/.spec/` mapping `pretool-read.ts` and `business-write-gate.ts` `toAbsolute` already use; lexical descendants of `<root>/.claude` and `<root>/node_modules` even when symlinked; other in-root paths canonicalized (`realpath` of the nearest existing ancestor) and refused when they resolve outside; and the caller's own session folders, `<dirname(transcript_path)>/<session_id>/` and the session folder holding `scratchpad_dir`.
- Read `file_path`; Grep and Glob `path`; a Glob `pattern` that is absolute or has any `..` segment.
- The dead `pretool-grep.ts` stub is deleted and `hook-runtime-overhead.test.ts`'s matcher assertion follows. `readHookStdinJson` stays (unparseable stdin still allows, `write-lane-reachability.test.ts`); the scope refusal does not sit behind the catch that allows on exception.
- Done (hook tests, no paid run): a bound worker's Read, Grep and Glob of a sibling repo path, another session's folder under `~/.claude/projects/`, an in-root symlink to a sibling, and a Glob pattern `seo/../../<sibling>/**` are refused naming the path; the root, `/.spec/...` paths (also with `TAMDOMA_TEST_SPEC_ROOT` outside the root), symlinked `.claude` and `node_modules`, its own `tool-results/` file and scratch are allowed; an unbound caller and the main session are unchanged; `business-read-guard.test.ts`, `client-voice-spine.test.ts` and `write-lane-reachability.test.ts` stay green.
Rejected: settings `blockReadsOutsideWorkingDirectories` (refuses nothing under the operator's `additionalDirectories`); a Bash sandbox in the shipped settings (breaks framework worktrees and reads; no consumer-only settings home); a Bash `../` tripwire (misses absolute paths and scripts, misfires); a provenance rule in `build-pools.ts` (copied entries carry live URLs; replay copies observations); prose in `SKILL.md` (the r2 handoff already said it and still shared topics); binding every caller with `agent_id` (breaks issue-workflow subagents and harness-handed paths).
- The Bash route of #856 stays open. Recorded in the chart Off route.

- Correction 2026-11-23 after the leaf review (A's pick, one batch; slots/leaves-review-B.md, -C.md):
  - Q1: the shared function returns which check failed, so `verify-network.ts` keeps its five finding codes and finalize its recovery groups (B,C); finalize's flat evidence walk and throwing parse are open for the plan (B,C); criterion 1 reads the manifest row, since sync names no unit (B).
  - Q3: bound also requires `agent_id`, since `runningDispatches` does not exclude the main session (B); a leading `~/` is expanded and a `~`-leading Glob pattern checked (C); the scratch session folder is the parent of `scratchpad_dir` only when its basename is `scratchpad` (C).
