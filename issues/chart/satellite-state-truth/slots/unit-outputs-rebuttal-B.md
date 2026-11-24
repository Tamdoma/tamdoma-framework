# unit-outputs: slot B rebuttal

Code re-read 2026-11-23 at HEAD cd021adb3d. No tests run. Docs: `code.claude.com/docs/en/settings-reference` and `sandboxing`, fetched today.

## UB1. Point 4: my settings-only route is void on this operator's machine. I withdraw "no hook code" for the file tools

- `/home/ivan/.claude/settings.json` `permissions.additionalDirectories` lists `/home/ivan/Work`.
- The settings reference says directories from "`additionalDirectories` in your user or managed settings count" as working directories for `blockReadsOutsideWorkingDirectories`.
- The #856 consumer path in the brief is `/home/ivan/Work/personal/MDConsultingNY/<client>`. Every sibling client sits inside a working directory, so the block refuses nothing there.
- Under the block, sandboxed commands keep read access to the same working directories.

Consequence: the merged line "B: settings only ... No hook code" would ship a boundary that does not hold where the incident happened.

Corrected view:

- File tools: C's repo-scope check in `pretool-read.ts`, registered for `Read|Grep|Glob`, is the route. It compares against the project root, which user settings cannot widen. It must stop failing open on an exception (the last `catch` in `pretool-read.ts`).
- Bash: the sandbox needs an explicit `denyRead` on the parent. The block key adds nothing on this host.
- The charting proof must run with the operator's real user settings, in a consumer under `/home/ivan/Work`.

## UB2. Point 4: two parts of C's mechanism I can show are weak

- `denyRead: [".."]`. The documented prefixes are `/`, `~/`, `//` and "`./` or no prefix: relative to the project root". No entry or example uses `..`. If the probe shows it does not resolve, there is no documented way to name the parent in a shipped file.
- The Bash `../` tripwire. A worker can read a sibling by absolute path, by `cd ..`, or by a script, and the string also appears in harmless commands. It misses the route and can misfire (signpost 4a). The sandbox covers Bash at OS level. Drop the tripwire.

## UB3. Point 5: the network cost decides whether Bash is covered at all

The docs give no filesystem-only switch. The only documented allow-all is a bare `*` in a `WebFetch(domain:...)` rule, and they are silent on `-p` runs and forks. Chromium inside bubblewrap needs its own probe. If the probes fail, the leaf says the Bash route stays open. It does not add the tripwire.

## UB4. Point 2: an allowlist answers my parsing objection, but three things remain

Deny-by-default is complete for commands. I concede that. Still:

1. Identity. All twelve forked skills declare `agent: general-purpose` (`meta-batch-slot-*/SKILL.md`, `write-satellite-batch/SKILL.md`), so C's `SubagentStart` `agent_type` fallback cannot tell a satellite writer from any other fork. The harness-level skill is the slot, not the worker. `resolveDispatchByAgent` binds the agent only in PostToolUse Skill (`posttool-skill.ts`, the forked-receipt branch), which can land after a background worker's first call. Only the transcript probe is left, with no fallback.
2. Arguments. `assemble-page.ts <spec> <body>` accepts any spec. Finalize prints the same form for other units (`finalize-network.ts`, `assembleCommands`). An allowlist of the command form lets a worker assemble a sibling's unit. It must also check both paths against the dispatch's `work.items`.
3. Misfire. To be a guarantee it must fail closed when identity is unresolved, which blocks every worker. Every harmless call outside the list (`ls`, `wc`) becomes a paid retry.

Consequence: the guard is identity resolution, a per-unit write scope, an argument-bound allowlist and two new flags.

## UB5. Point 1: after Q1 the overwrite is a spend question

Q1 removes the false `complete`. What is left is the rerun of the hit units (nine of 103 in #800). UB4's guard has a fail-closed misfire that can cost more than the reruns it saves. Record it with the Q1 done-criterion.

## UB6. Point 6: keep validation at record time

- Under the agreed shape the evaluator always hashes `evidence_path`, and the page at the unit `path` is already hashed. The stamp is compared to the page body (`verify-network.ts`, `bodyHash = sha256(doc.body)`), so any byte change after recording voids the record through `revisionsMatch`.
- Validation inside `revisionsMatch` adds only records made before the leaf lands. That is migration, against 8a.
- It also runs on every `readOutcomes` call for all lanes, and it can flip a reviewed page to `pending` between a review's body edit and its restamp (`supersedeReviewedArtifacts`).

## UB7. Point 7

- R4 stands, confirmed today: `finding-records.ts` `generation_missing` remedy reads "add `{source: 'session', session_id, tool_use_id, body_sha256}` bound to the assembled body". Under the shared check a hand-added stamp with the right hash passes. The remedy must say rerun assembly.
- I withdraw the `rewriteUnits` question. `advance-phase.ts` (`unitsProvenComplete`) gates leaving the batch phase, not later writes. A unit can turn pending after the gate, so the group is reachable. Keep it.

## UB8. Point 3: record the draft move

Without the b9 transcript I cannot show it would have stopped #800. Record it.
