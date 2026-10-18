# Unit runtime

## Question
Does one systemd unit renderer quote ExecStart and start child bun through process.execPath, or set Environment=PATH?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- Both fixes sit in run-schedule-install.ts:57,79 (C systems rebuttal R6)
- process.execPath vs Environment=PATH (B,C) [map-merged](../slots/map-merged.md)

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md). B's rebuttal: none.

1. ExecStart: each argument quoted, with `\` as `\\`, `"` as `\"` and `%` as `%%`, behind the `:` prefix so `$` stays literal. WorkingDirectory: raw absolute path with `%` doubled, no quotes. Environment: the whole assignment quoted, `\`, `"` and `%` escaped (A,B).
2. Both units carry `Environment="PATH=..."` captured at install: Bun's directory first, then the install-time PATH. Install fails by name when bun, node, python3 or git does not resolve from that PATH. The children keep their spawns (A,B).
3. Install runs its local checks before enabling any timer (B).
4. A repo or fleet path containing a backslash is refused before install, naming the path, since Bun 1.4.3 cannot load scripts there (B P2, A).
5. The schedule-install procedure states that it is re-run after a runtime moves, before the old one is removed. No watcher (A,B).
6. Rejected: `process.execPath` for children only (A,B: misses node, python3, git), absolute paths at every spawn (A,B: more edits, Wrangler still needs node on PATH), a login shell in the unit (B).

## Proofs
- 2026-10-17, B (P1-P5 in [map B](../slots/forks-map-B.md)): disposable `fleet-b-*` user units and transient `systemd-run --user` services on systemd 262, current local user. Exact argv, cwd and PATH recovered under `repo space %q "quote" \slash ${FLEET_PROBE} #+`. A cleaned child (`env -i`) with the declared PATH launched Bun, Node, Python and Git through the real `childEnv`. The pinned Wrangler 4.143.1 launcher failed with exit 127 when only Node was removed. Units stopped, runtime links removed, scratch deleted. Limits: no fleet backup or health body, no provider call, no cold boot.
