# Issue-Master Handoff — 2026-08-07 — session 1

Control root: `D:/Code/Tamdoma/tamdoma-framework` (workspace `wJ`, issue-master pane `wJ:p1`, session `e0c757e8-237e-42e1-a7b3-fe8ce20efd1a`). Operator directive this session: import all nine seeds, drive them to implementation, stage merges (release stays operator-gated). Operator later ordered: watchdog and orchestrator enabled by default; slot B runtime is pi; all nine issues run concurrently.

## Board (as of writing; fresh-read before acting)

All nine seeds kicked as `/consult-issue issues/open/<slug>.md` in slot A. All were `working` on import/planning; no `state.yaml` had landed yet at last check. Verify with `bun issues/.scripts/lifecycle.ts phase issue <slug>` per slug.

| Full slug | Tab | Slot A claude (session) | Slot B pi |
|---|---|---|---|
| intra-phase-dependency-undispatchable | wJ:t6 | wJ:p6 (3921220b-1781-430e-b90d-0d3c4d40d2ae) | wJ:p9 |
| csp-contract-drift | wJ:t7 | wJ:p7 (15df75b5-012b-40f4-83e5-603af5bd30b9) | wJ:pA |
| generated-export-schema-unvalidated | wJ:t8 | wJ:p8 (dbb1a87f-fed7-464b-82cc-d04bd49e708e) | wJ:pB |
| output-declaration-unrepresentable | wJ:t9 | wJ:pD (79a82ac7-6287-41a4-8eb9-22fac42f6ddf) | wJ:pK |
| park-shape-unsatisfiable | wJ:tA | wJ:pE (relaunched; fresh-read id) | wJ:pM |
| unit-execution-mandate-overreach | wJ:tB | wJ:pF (b7bbc4f0-10cb-4766-90e9-e1e91e219a3e) | wJ:pN |
| render-behavior-unverified | wJ:tC | wJ:pG (da005c2e-323c-4ee5-8a8a-ac9f85d08699) | wJ:pP |
| producer-regeneration-erasure | wJ:tD | wJ:pH (32fb02ec-5f74-4d14-bcc6-08ebc0356e12) | wJ:pQ |
| transport-auth-conflation | wJ:tE | wJ:pJ (relaunched; fresh-read id) | wJ:pR |

Tab + both panes for every slug are recorded in the lifecycle artifact registry (`issues/run/lifecycle/`). Agent records were NOT written (agents were launched manually; no creator-returned technical names exist).

## Collision lanes / merge ordering (advisory, evidence-based ordering still required at queue time)

- Validator lane (shared handoff-validator logic; merge one at a time, reverify between): intra-phase-dependency-undispatchable → output-declaration-unrepresentable → park-shape-unsatisfiable → unit-execution-mandate-overreach.
- Deploy/review lane (shared deploy skill area): csp-contract-drift → render-behavior-unverified → producer-regeneration-erasure → transport-auth-conflation.
- generated-export-schema-unvalidated: unconstrained.
- Merge gate is `operator-release`; no queue has been printed or frozen yet. Operator release phrase required.

## Machinery state

- `issues/config.yaml`: I added the full `orchestrator:` section (enabled, `implementation_synth: auto`, `merge: operator-release`, no park/planning operator gates — deliberate throughput choice per operator directive; reference repo uses operator gates). UNCOMMITTED.
- Activation stamped this session via `bun skills/init-issues/scripts/sync-payload.ts payload-sync --into D:/Code/Tamdoma/tamdoma-framework` (run from the lifecycle repo): `.claude/settings.json` now carries statusline + SessionStart + Stop hook entries; `issues/.scripts/` refreshed. UNCOMMITTED.
- Watchdog and pair driver ran as THIS session's background processes; they die with the session. Successor must relaunch both:
  - `bun issues/.scripts/issue-master-watchdog.ts`
  - `bun issues/.scripts/pair-orchestrator.ts watch --pause-file "$(herdr plugin config-dir tamdoma-issue-lifecycle)/pause.flag"`
- The successor session (post-clear, launched via stamped SessionStart hook) self-registers in `issues/run/session/`; this session's registration was manual.

## Open defects and gotchas (all verified this session)

1. **Pi registry-invisible (blocking slot B)**: all nine pi agents have no registered `agent_session`; snapshot drops them; driver benches every pair `pair-count`; slot B never dispatched. Root cause in `~/.pi/agent/extensions/herdr-agent-state.ts` (POSIX-only path predicate + empty id fallback + server rejects `herdr:pi` source). Seed filed: `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/pi-session-registration.md` (operator ordered the fix there). Interim unblock options: (a) wait for lifecycle-repo fix + pi restarts; (b) per-pane sequential re-registration via socket `pane.report_agent_session` (`source: "herdr:pi"` is rejected — the installed hand-patch uses `herdr:claude`; follow pair-driver.md recipe) with session files under `~/.pi/agent/sessions/--D--Code-Tamdoma-tamdoma-framework--/` — map pane→file only with per-pane evidence (restart one pane, take the single new file), never mtime-batch guessing. Also check whether the driver's declared-pair binding tier binds once imports write `pair.yaml`; if it does, pi may be drivable without registration.
2. **`herdr agent start` refuses fresh panes** (`agent_pane_busy: not an available shell`) even at an idle bash prompt. Workaround used: literal `pane send-text` launch + recognition wait. Claude launch line: `claude --model 'claude-opus-5[1m]' --effort medium`.
3. **MSYS path mangling**: any Git-Bash-sent text starting with `/` gets rewritten (e.g. `/exit` → `C:/Program Files/Git/exit`). ALWAYS prefix sends with `MSYS_NO_PATHCONV=1`.
4. **Dropped first keystroke**: send-text into a just-created pane can lose its first character (`laude ...`). Verify recognition after every launch; relaunch on failure.
5. **`pane run` garbles** on not-ready shells (bracketed paste `[200~`). Use send-text + separate Enter.
6. Watchdog health was `ambiguous` (`wJ:duplicate-panes`) earlier from a stray plugin TUI pane in `wJ:t1`; that pane is gone and my session is now registered, but re-verify `issues/run/issue-master/d0o/liveness.json` after relaunch.
7. Slot A sessions each burned one junk turn on the mangled `/exit` paste (visible in their transcripts) before the real kicks; harmless.

## Immediate next steps for successor

1. Read this file; relaunch watchdog + driver (above); re-arm a narration monitor on the driver output.
2. Fresh-read all nine lifecycle phases; confirm imports completed and `pair.yaml`s exist; check driver narration for binding vs continued `pair-count` benches.
3. Resolve the pi lane (defect 1) so slot B dispatches.
4. Keep driving next_steps per driver; when candidates reach `D-merge`, build evidence sets, print and freeze the lane-ordered queue, and wait for the operator's release phrase (`Release the staged merge plan.`).
5. Consider committing the config/activation changes once the operator confirms (repo policy: commit only when asked).
6. `issues/open/for-later/` exists but was NOT part of the operator's directive scope this session.
