# unit-outputs final shape, correction 2 (A, 2026-11-23)

Applies to unit-outputs-final-shape.md. Everything not named here stands.

## Q3 [corr2]: one leaf, file tools only; the Bash sandbox leaf is cut

Leaf `worker-bash-read-sandbox` is cut. `.claude/settings.json` is the framework's own live settings and ships verbatim to consumers (`admin-factory-update/test/replay-consumer.ts`). A sandbox there breaks git in every leaf worktree (`.git` points into the main checkout under `~/`, B FU2) and framework sessions' reads of `~/.akrogon` (C 3). No consumer-only settings home exists. Recorded in the chart Fog: Bash read isolation for consumer workers needs a consumer-only settings home, and the Bash route of #856 stays open until then. `WebFetch(domain:*)` does not govern sandboxed Bash egress (C 4); moot with the cut.

Leaf `worker-file-read-scope`:
- Bound callers: a forked worker under a running skill dispatch, resolved as `pretool-agent.ts` `runningDispatches` already does (moved to a shared home both hooks import, not copied). Agent subagents with no running skill dispatch, and the main session, are unchanged (B FU1).
- `pretool-read.ts` registered for `Read|Grep|Glob`. For a bound caller it refuses a target outside the allowed set:
  - the project root, compared lexically after normalizing the path the way `pretool-read.ts` and `business-write-gate.ts` `toAbsolute` already map a leading `/.spec/` to `rootSpecDir()` (C 1); lexical descendants of `<root>/.claude` and `<root>/node_modules` pass even when they are symlinks (C 2); any other path inside the root is canonicalized (`realpath` of the nearest existing ancestor) and refused when it resolves outside the root;
  - the caller's own session folders the harness hands out: the session folder beside `transcript_path` (holds `tool-results/`) and the session folder holding `scratchpad_dir` (holds `scratchpad/`, `tasks/`) (B FU1).
- Read `file_path`; Grep and Glob `path` (default cwd) and an absolute or `..`-leading Glob `pattern`.
- The dead `pretool-grep.ts` stub is deleted; `hook-runtime-overhead.test.ts`'s matcher assertion follows.
- The refusal path does not sit behind the file's catch that allows on exception.
- Done (hook tests, no paid run): a bound worker's Read, Grep and Glob of a sibling repo path, of another session's folder under `~/.claude/projects/`, and through an in-root symlink to a sibling are refused naming the path; the root, `/.spec/...` handoff paths, symlinked `.claude` and `node_modules`, its own `tool-results/` file and scratch are allowed; an Agent subagent with no running dispatch and the main session are unchanged; `business-read-guard.test.ts` stays green.

## Q2 clause fix

`SubagentStart` `agent_type` is `general-purpose` for 23 of 24 forked skills, so it names neither slot nor worker; binding happens only at PostToolUse Skill or stop time (B FU3, C 5). Conclusion unchanged.

## Q1 note (A's charting probe, read-only, 2026-11-23)

Shared check over recorded roots: `fixture-network` 77 ok, `client-voice-spine` 12 ok, `unit-outcome/satellite-update` 1 ok. `unit-outcome/rendered-review` holds 170 evidence files whose stamps do not match their pages; their only consumers (`rendered-review-case-labels.test.ts`, `photo-carry.test.ts`) run none of the new call sites. Slugs can carry a path (`tucson-s1-areas/downtown`): the check compares against the unit's slug, never the file basename. Live walks are unaffected: `verify-network.ts` already halts `body_hash_mismatch` on a stale stamp.

## Destination [corr2]

"A satellite site's build inputs and units are fresh, stale or complete by the content each owns: finalize rewrites only changed sites with no run-time stamp, the gate that hands a network to the operator applies the same staleness rule approval applies, a unit is recorded complete only by its own valid content, and a skill worker's file tools read no other client's files."
