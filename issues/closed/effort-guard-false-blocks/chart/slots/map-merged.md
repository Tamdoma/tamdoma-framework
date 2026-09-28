# Map merged: effort-guard-false-blocks

Code at origin/main d0e9191a4. Attribution: (A), (B), (C) or combinations.

## Root cause (A,B,C)

One class: the hooks treat "not yet written to the transcript file" as a failure. Claude Code's hooks docs (read 2026-09-27) say the transcript is written asynchronously and may not include the current turn when a hook fires.

- #67/#71: `pretool-skill.ts:240` → `transcript-host.ts:58-60,71-78` polls 3 s for this call's own tool_use entry → `effort-guard.ts:129-130` blocks. (A,B,C)
- Measured on host 2.1.280: a Bash tool grepped its own transcript for its own nonce while running and found 0 entries, while the file mtime (14:50:01Z) was earlier than the entry's own `timestamp` (14:50:47Z). After return the entry was present. `timestamp` is message time, not write time. So the entry for the call being gated is not on disk during PreToolUse, and the reporters' 3 s gaps match the poll budget. (C)
- Same class, one call later: the inline-interval close at `pretool-skill.ts:109-116` also waits 3 s for this call's own entry, so every inline completion reconciles one Skill call late and pays 3 s. (C)
- #85 sync fork: `effort-evidence.ts:268-281` marks `incomplete-transcript` when the child's last entry is not `end_turn`. The 5 s wait added after the reporters' release (9381facec, `effort-evidence.ts:392-409`) still ends in `unverified`. `skill-completion.ts:252-260` writes `effort_failures`, and `verification-gate-failure.ts:49-66` blocks every later Skill spawn. (A,B,C)
- #85 reconcile re-flag: `effort-evidence-reconcile.ts:210-214` targets every latest-`unverified` record, not outstanding obligations. A truncated transcript stays unverified and `:133-142` recreates the failure after a manual clear. (B,C)
- #85 `logs/dev/`: `validate-spec-path.ts:288,616-622` rejects a category that is not canonical. `dev` is a skill prefix mapped to `development`. No skill or doc on origin tells anyone to write `logs/dev/`. The rule works; the handoff author was wrong. The producer is not identified. (B,C)

## What the version floor protects (A,B,C)

Opus 5.5 needs host 2.1.280 (model-config docs). A stale session after `claude update` would not run `claude-opus-5-5`. Post-run evidence already compares model and version on every assistant entry (`effort-guard.ts:157-165`) and classifies that as `mismatch`. The pre-dispatch check only saves one wasted run. (A,B,C)

A version source exists without the transcript: `CLAUDE_CODE_EXECPATH`, `CLAUDE_PID` (`/proc/<pid>/exe`), `AI_AGENT=claude-code_2-1-280_agent`. None are documented. Only `CLAUDECODE` is. (C) `/proc` is Linux-only and an in-place update can make the binary path report the new version for an old process. (A,C)

## Proposed forks

### evidence-timing (Q1, Q2 together)

Q1 · Remove the pre-dispatch host-version check?
- Recommended (A,B,C): remove `host-version-unknown` and `host-version-below-floor` from `evaluateDispatch`, delete `transcript-host.ts` from the dispatch path, keep `HOST_VERSION_FLOOR` in `classifyEvidence`. Preflight reports the installed version only (`effort-preflight.ts:56` loses the running-version read). Drop the 3 s own-entry wait in the inline-interval close too. (C, A agrees)
- Alternative: read the version from undocumented env vars. (C lists, nobody recommends)
- Rejected: accept the latest versioned entry. Reopens the resumed-session hole and keeps the poll. (A,C)
- Pitfall: reverses opus-effort-tiers Y2-A. Needs the operator to retake it. (A,B,C)

Q2 · What does `unverified` evidence block?
- Recommended (A,C): `unverified` holds only its own dispatch's progression (deferred) and writes no `effort_failures` entry. Only `mismatch` writes one and blocks later Skill spawns. Reconcile upgrades pending records and never recreates a failure, so the re-flag bug disappears.
- (B) goes further: a confirmed `mismatch` also affects only its own result, not unrelated work.
- (B) adds: reconcile acts only on current obligations. A settled or cleared dispatch cannot come back.
- Rejected: longer waits. Chases the lag. Hook timeout is 8 s. (A,B,C)
- Pitfall: the N3-A lock says missing evidence is never a pass. It still is not a pass for its own progression. (A,B,C)

### report-scope (next round)

Q1 · Who owns #85? (A) The anonymizer chart owns it, and this chart's leaf is recorded there as delivering the three hook items. One completion owner per report.
Q2 · `logs/dev/`: keep the rule, no alias. (A,B,C) The handoff source gets fixed where it is found. (B,C) Off route here (A).

## Off route (A,B,C)

#85 anonymizer items 1-5, skill pins and slot pools, the generator, session-lease and phase-advance code, the local checkout's drift.
