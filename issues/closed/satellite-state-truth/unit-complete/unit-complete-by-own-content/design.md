# Design: unit-complete-by-own-content

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### unit-outputs (forks/unit-outputs.md), heading `## Taken`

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

Exclusions: Q3 belongs to worker-file-read-scope. Q2 hands no leaf; its proof is criteria 1 and 2 here.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the placeholder-before-record case is the proven bug (fails before), in the existing unit-outcome tests; the after-record and cross-body cases are deliberate breaks. Seeds that put dummy evidence on satellite page units seed a computed valid file. A's read-only charting probe found `unit-outcome/rendered-review` evidence stamps that do not match their pages; no current consumer runs the new call sites on them, and if one does the stamps are computed (free), never re-recorded. No machinery.

## Leaf architecture

- The shared function returns which check failed, so `verify-network.ts` keeps its five finding codes (`evidence_missing`, `evidence_slug_mismatch`, `generation_missing`, `body_hash_mismatch` with its evidence/manifest detail, `anchor_judgment_body_mismatch`) and their `finding-records.ts` remedies, and finalize keeps sorting into `missingDrafts`, `assembleCommands` and `rewriteUnits`; `unit-outcomes.ts` reads only pass or fail (B,C).
- Owned surfaces: test seeds with dummy satellite page evidence; a new shared function in `.claude/skills/_shared/libraries` (beside the review parsers `unit-outcomes.ts` already imports), `_shared/scripts/unit-outcomes.ts` (`domainCheck`, the artifact set built for the attempt), `write-satellite-content/scripts/finalize-network.ts` (the `EVIDENCE_UNSTAMPED` predicate), `verify-network.ts` (inline evidence checks replaced), `finding-records.ts` (`generation_missing` remedy).
- Status consumers: `unitStatus` and `revisionsMatch` keep their rules; `revisionsMatch` rehashes every path in `artifact_revision`, so hashing `evidence_path` always makes any later byte change void the record. Phase gates (`advance-phase.ts` `unitsProvenComplete`) read unit status unchanged.
- The page body hash is `sha256(parseMarkdownDocument(page).body)`, as `verify-network.ts` computes it; the slug compared is the unit's slug, never the file basename.
- `finalize-network.ts` recovery groups (`rewriteUnits`, assemble commands) stay: a unit can turn pending after the phase gate.
- Excluded: validation inside `revisionsMatch` or `unitStatus` (A's pick, 8a); a write guard (Q2, no leaf); moving the evidence draft (recorded only).
- Open for the plan: `checkPage` runs no schema check today; name where a schema failure lands among the finding codes (B).
- Open for the plan: finalize's evidence walk is a flat `readdirSync(evidenceDir)` taking the slug from the file name and `readJsonFile` throws on malformed JSON; name what finalize passes as unit slug and page path, whether nested-slug folders (present in `unit-outcome/rendered-review`) are reached, and that a malformed evidence file lands in `EVIDENCE_UNSTAMPED`, not a crash (B,C).
- Open for the plan: how `domainCheck` identifies a write-satellite-batch page unit from the manifest unit (`unit_type`, `evidence_path` under `/04-content/evidence/`), and where `evaluateAttempt` gets the page path for the body hash.
