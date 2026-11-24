# unit-outputs proposed final shape (A's pick under full autopilot), 2026-11-23

Corrections against the merged notes are marked [corr].

## Q1 (#800) a unit is complete only by its own valid content (leaf `unit-complete-by-own-content`)

- One shared function in `_shared/libraries` holds the evidence-side checks `verify-network.ts` makes inline today: evidence parses against `page-evidence.schema.json`, `slug` equals the unit slug, `generation` present, `generation.body_sha256` and `anchor_judgments_body_sha256` equal the sha256 of the page body at the unit `path`.
- `unit-outcomes.ts` `domainCheck` calls it for write-satellite-batch page units (not `dilutor_choice`, `chrome`, `display`). A failing unit records `unresolved`; sync shows `pending`; the lane reissues it.
- The evaluator always adds the manifest unit's `evidence_path` to the hashed artifact set, whatever the worker's log lists.
- [corr] No validation in `revisionsMatch`: the hash pin on page and evidence already voids a record after any byte change; validating there serves only pre-leaf records (8a) and runs for every lane (B UB6, C conceded).
- `finalize-network.ts` `EVIDENCE_UNSTAMPED` keeps its code, place and recovery groups (`rewriteUnits` stays reachable: the phase gate does not stop later writes, B UB7, C) and calls the shared function instead of its presence test. `verify-network.ts` calls it in place of its inline checks.
- `finding-records.ts` `generation_missing` remedy says rerun `assemble-page.ts`, never add a stamp by hand.
- Seeds that put dummy evidence on satellite units seed a computed valid file. Charting probe (A, free): the shared check read-only over the recorded roots `hooks/tests/fixtures/unit-outcome/**`, `fixture-network`, `client-voice-spine`; a mismatch is fixed by computing the stamp, never a paid re-record.
- Done: (1) a placeholder written over a running batch's unit evidence before it records leaves that unit `pending` at sync naming the unit; (2) the same overwrite after recording reads `pending`; (3) untouched units stay `complete`; (4) finalize and verify refuse a stamped evidence whose hash belongs to another body.

## Q2 (#800) writes outside the worker's own units: no new guard

- [corr] A's pick: no write guard. After Q1 a sibling overwrite costs a rerun of the hit units and never a false `complete`. The guard C proposes needs the worker's identity before its first call: all forked skills declare `agent: general-purpose`, so `SubagentStart` `agent_type` names the slot, not the worker; `resolveDispatchByAgent` binds only at PostToolUse Skill; only an unproven transcript-flush route is left; and a guarantee must fail closed when identity is unresolved, blocking every worker (B UB4). The prior chart reached the same answer for the write window (`hook-guards/forks/hook-scope.md`, Taken 1a).
- Recorded only: moving the evidence draft out of `evidence/` (no transcript shows it would have stopped #800; B UB8, C).
- Standing dissent C: same-repo sibling overwrite is hard safety under 4a; a valid-looking cross-unit assembly passes Q1.
- No leaf.

## Q3 (#856) reads outside the consumer repo

[corr] B withdrew the settings-only route: the operator's user `permissions.additionalDirectories` holds `/home/ivan/Work`, which every client repo sits under, so `blockReadsOutsideWorkingDirectories` and the sandbox's working-directory reads refuse nothing there (verified by A). Two leaves, independent:

Leaf `worker-file-read-scope` (no paid proof).
- `pretool-read.ts` is registered for `Read|Grep|Glob`; for a worker caller (`agent_id` present) it refuses a target whose canonical path (`realpath` of nearest existing ancestor, as `validate-fork-scratch.ts` does) is outside the project root, except the worker's own scratch folder `validate-fork-scratch.ts` already admits. Read `file_path`; Grep and Glob `path` (default cwd) and an absolute or `..`-leading Glob `pattern`.
- The dead `pretool-grep.ts` stub is deleted and `hook-runtime-overhead.test.ts`'s matcher assertion follows.
- The refusal path does not sit behind the file's catch-all that allows on exception.
- Done: hook tests prove a worker Read, Grep and Glob of a sibling repo path and of `~/.claude/projects/` refused, a symlink inside the repo resolving to a sibling refused, the project root, its `.claude` and `node_modules` and the worker scratch allowed, and the main session unchanged.

Leaf `worker-bash-read-sandbox` (paid proof under a `by: standing` grant, N1).
- Shipped `.claude/settings.json` enables the Bash sandbox: `sandbox.enabled`, `failIfUnavailable: true`, `allowUnsandboxedCommands: false`, `filesystem.denyRead: ["~/"]` with `allowRead: ["."]` plus the home paths the probe shows `bun`, `gh` and `blepsis` need (documented prefixes only; `..` is undocumented, B UB2). Network egress stays open by whichever documented key the probe proves (`allowedDomains` `*` per C, or `WebFetch(domain:*)` per B).
- No Bash string tripwire (misses absolute paths and scripts, misfires on harmless commands, B UB2).
- Operator step named: `bubblewrap` and `socat` installed (present on this host).
- Done (paid, one forked-worker session in a scratch consumer under `/home/ivan/Work` with the operator's real user settings, CLI 2.1.330): `cat` and `ls` of a sibling repo and of `~/.claude/projects/` refused; `bun`, `gh`, one fetching script (`probe-source.ts`) and `blepsis launch` run. If any run fails, the leaf halts to the operator with the failing command; it does not ship a partial sandbox.
- Charting proof cut: N5 observed denied, so this proof runs inside the leaf.

Destination wording [corr]: "a worker reads only inside its own consumer repo and writes recorded as complete only its own valid unit content".
