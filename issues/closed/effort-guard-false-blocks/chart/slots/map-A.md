# Map A: effort-guard-false-blocks

Code cited at origin/main d0e9191a4. Reporters ran release 44612466e.

## Root cause

One problem class covers all three guard items: effort evidence is read from the session transcript file, and a read that finds nothing yet is turned into a block.

- Claude Code hooks docs, common input fields, read 2026-09-27 (https://code.claude.com/docs/en/hooks): "The transcript file is written asynchronously and may lag the in-memory conversation, so it may not yet include the current turn's most recent messages when a hook fires." So the ordering the guard needs is not promised. #67/#71 timings (entry stamped 3 s before the block) fit this.
- Pre-dispatch: `pretool-skill.ts:240` calls `findRunningVersion`, which polls up to 3 s for the current `tool_use` entry (`transcript-host.ts:65-79`). Not found gives `null` and `effort-guard.ts:129-130` blocks `host-version-unknown`. The original design chose this on purpose ("Earlier entries ... are never used as a substitute", effort-dispatch-guard design.md:124-128).
- Post-run fork evidence: `effort-evidence.ts:259-283` marks a fork `incomplete-transcript` when the last child entry is not `end_turn` yet. `unverified` writes an `effort_failures` entry, and the verification-gate rule blocks every later Skill spawn until reconcile clears it (design.md:87, 101-102). Origin already added a wait on the early-stop path after 44612466 (9381facec, `posttool-skill.ts:158-170`), which is another poll on the same lagging file.
- Reconcile re-flag of an old dispatch with a truncated transcript: same class. A dispatch whose evidence can never complete stays a global block.
- Not verified: whether 2.1.281 changed write order versus 2.1.280. The changelog for 2.1.281-2.1.283 has no transcript or hook-order entry. The local host is 2.1.280 and the reporters' transcripts are not on this machine.

## What the version check protects

Y2-A in the opus-effort-tiers chart: block dispatch below 2.1.280, the Opus 5.5 minimum. Post-run evidence already records `version` and `model` per assistant entry and classifies a host below the floor as `mismatch` (`effort-guard.ts:158-162`). The hook payload also carries `effort.level` at PreToolUse (hooks docs, same table). So the pre-dispatch version read duplicates a post-run check that works, and it is the only part that depends on unwritten data.

## Forks

F1 · Where does the running-version check live?
- A (recommended) Remove the pre-dispatch version read. Keep the floor in post-run evidence, where the entries exist. Deletes `findRunningVersion` from the dispatch path and the whole `host-version-unknown` reason. Cost: a host below 2.1.280 runs one dispatch before its mismatch blocks the next.
- B Read the version from a source present at PreToolUse (parent process binary path under `~/.local/share/claude/versions/<v>`). Keeps the pre-check but is Linux and install-method specific.
- C Fall back to the latest versioned entry in this session. Reopens the resumed-session hole the design closed.
Pitfalls: `claude --version` reports the installed binary, not the running one. Removing the check also removes `transcript-host.ts` use in `effort-preflight.ts:56`.

F2 · Should missing effort evidence block unrelated dispatches?
- A (recommended) Only a confirmed `mismatch` blocks other dispatches. `unverified` still holds that dispatch's own progression (deferred_progressions) until reconcile verifies it, so it is never a pass.
- B Keep the global block and add longer waits. Keeps the class and adds latency to every forked run.
Pitfalls: the N3-A lock says missing evidence is never a pass. A keeps that. Only the global spawn block (design.md:101-102, a B addition) changes.

F3 · Who owns #85?
- A (recommended) The anonymizer chart owns #85. This chart delivers its three hook items, and the anonymizer chart records them as delivered here. One completion owner per report.
- B This chart owns #85 whole. It then has to carry the anonymizer work too.

## Off route

- `logs/dev/` log_path rejection (#85): a write-hook agent-name rule (`validate-spec-path.ts:620`, `skill-naming.ts:62`), not the effort guard. Belongs with the anonymizer chart or its own small item.
- #85 anonymizer items 1-5.
- Model pins, effort table, slot pool pins (other opus-effort-tiers leaves).

## Sources

- better-than-training · Claude Code hooks docs, common input fields, read 2026-09-27 · transcript lags hooks; `effort.level` present at PreToolUse.
- better-than-training · Claude Code CHANGELOG 2.1.280-2.1.283, read 2026-09-27 · no transcript ordering change noted.
- practitioner · searched for guards that read the live transcript inside PreToolUse. Nothing stronger than the docs found.
