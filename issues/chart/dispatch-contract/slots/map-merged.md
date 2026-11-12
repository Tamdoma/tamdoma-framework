# Opening map, merged: dispatch-contract

Merged by A, 2026-11-12, from map-A.md, map-B.md, map-C.md, map-D.md (HEAD d8314d882d; C cites aeb0b7f825). Tags name the slots that wrote the line.

## Verified at HEAD

- #585 true (A,B,C,D). `typed-entry.ts` `main` refuses every handoff skill; the registry never reads `user-invocable`. Three skills declare `user-invocable: true` with `argument-kind: handoff`: admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector (A,B,C,D). Only the first is advertised to the operator, by admin-select-extensions and asserted by `extension-selection-flow.test.ts` (D). The other ~68 handoff skills omit the key, so the host menu offers them and the hook refuses them (A,D). The refusal is deliberate: a typed command skips PreToolUse, so no dispatch record or declared-output window opens and the log write fails (D,B; `issues/chart/dispatch-records/forks/typed-skill-entry.md`, A's autopilot pick 2026-10-17, host probe on Claude Code 2.1.302: no hook can rewrite a typed command into a Skill call). The planner's Step 0 needs handoff JSON, so removing the refusal alone fixes nothing (B,C).
- #586 true for the 7 inline positional skills; the report's `admin-mini-blueprint` is a consumer-local edit (A,B,C,D). B reproduced it in scratch on the real hook. Cause: `getSkillEffortPin` returns null for non-fork skills, so `posttool-skill.ts` skips deferral and calls `completeDispatch(null, …)` at launch (A,B,C,D). Origin (A): commit e00fd7e461, 2026-09-29, removed `effort` from the 7 inline positional skills and from dev-build-redirects; the deferral was keyed on the pin, so every inline skill now completes at launch. The two inline handoff skills (dev-build-emdash, dev-build-redirects) have a dispatch record and also complete at launch, which closes their declared-output window before their work (A, by reading `completeDispatchResult`; not yet run). No test checks the stdout of the recordless case (C,D).
- #594 true (A,B,C,D). Dispatch checks `outputs.log_path` with security, prefix and parent-dir only; write time checks registered category, date-prefixed filename and exact skill folder. Probes: wrong category and undated paths pass dispatch and fail both write judges (A,B). The resolver copies caller outputs and suggests none, and returns `missing_fields: []` for an undated path (B). The framework teaches the bad path: `halt.md` STEP 3 names `/.spec/admin/logs/admin-add-business-records/` (A,D); eight log-path wordings exist (D); `pretool-skill.ts` creates the bad folder at dispatch (D). The category set and log regexes are copied in several files (C,D). Same class as LESSONS 2026-09-19 (A,B,C).
- #580 mechanism true; the 10-site case cannot be re-read (A,B,C,D): the Soris checkout here has no seo tree (B,C,D). `stampOverlapRoots` only adds roots; frozen files under them become `hold`; every later commit replays the same frozen list; holds go only to stderr (A,B,C,D). Phase advance deletes the dispatch records and the next baseline absorbs a held file as old dirt, so a hold of any reason disappears silently (D,C,B). Checkpoint commits only the latest completed record; advance-phase aggregates all (B). Overlap holds are an operator decision: `issues/chart/phase-lifecycle/forks/step-commit-ownership.md` Taken, operator 2026-10-12, "overlapping files hold; unproven files never committed" (B,C,D). Sequential dispatches never overlap, so the 10 were open together or some never got `completed_at`; unknown (D). A network-wide root also holds site-local files (B, fixture).

## Mechanisms

- Three reports share one shape: a fact about a skill has no single producer and each hook decides from its own stand-in (A,C,D): who may type it (#585), when it is complete (#586), where its log goes (#594). B counts four separate mechanisms sharing a pattern.
- #580 is a different mechanism: a hold has no exit and no owner after its dispatch ends (A,B,C,D).

## Forks and picks

- #585 typed entry. Options: a thin positional operator entry that drafts the handoff and dispatches the unchanged forked worker through the Skill tool (B); the planner itself becomes positional and forked and returns the plan in its reply (D); hide it and tell the operator to ask the agent (A fallback, C O2, D O3); the hook synthesizes a handoff or hands the text to the agent (A first pick, C O1), which the 2026-10-17 host probe rules out. Rename and `user-invocable: false` on the other two skills remove typed entries: needs sheet (A,B,C,D). An alias gives a short name without a rename (D).
- #586 completion. Positional launch with no record produces no completion (A,B,C,D); predicate differs: inline (A), real invocation facts not launch text (B), no record (C), no record and no declared `output-type` (D). Keep killed-run and recovery callers of `completeDispatchResult(null)` (B,C). Key the deferral on inline rather than on the pin (A), which would also cover the inline handoff skills.
- #594 log path. One registry derivation fills `outputs.log_path` (A,B,C,D), and dispatch runs the existing write judges on it (A,C,D; B: needs N4). Open: caller overrides, `.temp/` proof logs, which date (local vs UTC, C), execution workspace not frontmatter `workspace:` (B,C,D). N4 already names the resolver fill; the dispatch check is a further change to what blocks (B,C,D).
- #580 holds. Durable, complete hold report at phase close that survives record deletion, for every hold reason (A,B,C,D). Commit after the overlap ends: B rejects (violates the 2026-10-12 operator decision, cannot prove authorship); C picks it as release; D picks a group commit only with operator approval and real evidence; A picked release plus report. Single-writer shared files for domain purchase belong in domain-lane (D,B).

## Pitfalls

- Path rules drift again unless dispatch calls the write-time functions themselves; a test builds the path for every skill and feeds it to both judges (A,C,D).
- A hold report kept only on dispatch records dies at phase advance; it must be written before deletion and read after restart (B,C,D).
- A completion change must keep early stops, denied launches, lost receipts and slot release exactly once (B; lost-completion-replay and pipeline-plumbing Taken).
- `user-invocable: false` hides a skill from the menu but does not stop the Skill tool (D, vendor docs from memory; re-read before a leaf relies on it).

## Split

All four slots propose one leaf per report with no real dependencies, except: #585's entry consumes #594's filled log path (B,C); D splits #594 into producer and dispatch check, and #580 into report and group commit.

## Outside operations

None for #586, #594, #580 (A,B,C,D). #585's entry: the 2026-10-17 probe proves the typed hook behavior; a fresh model-backed host run is not approved (A,B).

## Redundant

Duplicate output-path checks (`outputOverlayError`, `validateOutputPaths`) and copied category sets and log regexes (A,C,D); hand-written log paths in halt.md, batching.md, handoff-schema.md (A,C,D); the recordless positional call into completion (A,B,C,D); the fixture-only pinned inline positional deferral (A); latest-only checkpoint commit sourcing (B).
