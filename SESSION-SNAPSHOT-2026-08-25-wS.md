# Session Snapshot — tamdoma-framework (Herdr workspace labelled `ISSUE-MASTER` host)

Captured `2026-08-25T08:47Z`. Control root `D:\Code\Tamdoma\tamdoma-framework`, branch `main`, HEAD `d0cfc541`.

**Purpose.** Restore situational awareness after a restart. Every pane here is identified by **tab label + slot role + runtime**, never by pane/tab/session id, because those are minted fresh on restart. Re-resolve live ids with `herdr tab list --workspace <ws>` and `herdr pane list --workspace <ws>`, matching on the tab labels below.

**Do not trust this file as current state.** It is a point-in-time capture. On resume, fresh-read `bun issues/.scripts/issue-master-liveness.ts brief` first and treat any disagreement as this file being stale.

---

## 1. Tab inventory

Eight tabs. Two are control tabs with one pane each; six are issue lanes with exactly two panes each.

| Tab label | Panes | Role |
| --- | --- | --- |
| `ISSUE-MASTER` | 1 | Control pane. Claude. Hosts the watchdog and pair-driver as in-pane background processes. |
| `MERGER` | 1 | Merge execution pane. Claude. Idle at capture. |
| `satellite-layout-uniformity` | 2 | Issue lane |
| `mobile-render-verification` | 2 | Issue lane |
| `design-tokens-path` | 2 | Issue lane |
| `client-link-scope` | 2 | Issue lane |
| `research-artifact-reachability` | 2 | Issue lane |
| `lossy-annotation-summary` | 2 | Issue lane |

Tab numbers at capture were 6, 17, 20, 21, 22, 23, 24, 25 in that order. Treat as a hint only.

### Lane pane composition — identical for all six lanes

Every issue tab holds exactly one of each:

- **Slot A — strategist.** Runtime `claude`, launch model `claude-opus-5`, launch effort `medium`.
- **Slot B — implementer.** Runtime `pi`, launch model `openai-codex/gpt-5.6-luna`, launch effort `max`, resolved model `gpt-5.6-luna`.

All panes run with cwd = control root `D:\Code\Tamdoma\tamdoma-framework`, **not** their worktree.

Slot A of `design-tokens-path` was `bootstrap_pending: true` at capture (no resolved `model` key yet); the other five slot A records were fully bound.

---

## 2. Lifecycle board at capture

| Full slug | Phase | Next step | Slot A | Slot B | Queue / anomaly |
| --- | --- | --- | --- | --- | --- |
| `satellite-producer-contracts/client-link-scope` | `D-merge` | `merge.park` | idle | done | queued behind `satellite-render-fidelity/mobile-render-verification` |
| `satellite-producer-contracts/lossy-annotation-summary` | `D-merge` | `merge.park` | done | done | — |
| `satellite-producer-contracts/design-tokens-path` | `C-ready` | `check.review` | working | idle | — |
| `satellite-producer-contracts/research-artifact-reachability` | `C-fix` | `block.resolve` | idle | idle | **anomaly = parked** |
| `satellite-render-fidelity/mobile-render-verification` | `I-ready` | `implementation.execute` | idle | idle | queued behind `satellite-producer-contracts/design-tokens-path` |
| `satellite-render-fidelity/satellite-layout-uniformity` | `I-ready` | `implementation.execute` | idle | idle | queued behind `satellite-producer-contracts/design-tokens-path` |

The two `queued behind` rows are the WIP footprint guard working as designed, not stalls.

---

## 3. Merger inbox — needs the operator

**Two lanes sit at `D-merge` awaiting merge release.** Merge release is operator-owned and was not granted in this session.

- `satellite-producer-contracts/client-link-scope`
- `satellite-producer-contracts/lossy-annotation-summary`

The driver is holding both with a `merge-release` failure class, and the `lossy-annotation-summary` hold had repeated **160** times by capture. That repeat count is the driver correctly refusing to self-authorize, not a defect.

---

## 4. Open block — `research-artifact-reachability`

Parked on block `6c7162c5`, opened `2026-08-25T07:02:59Z` from `repair.execute`, route `pre-existing-quality-failure`:

> The repository-scope quality gate remains red on a recorded framework verification run outside the repair delta. Repair acceptance cannot proceed until the full gate is green or the pre-existing failure is resolved.

An earlier block on the same lane (`4066c493`, opened 03:45Z) was released on `house-rule-debt` at 06:09Z. This is the second occurrence. The driver additionally holds this lane on `block-cap-hold` (repeat 16), which per the driver contract **waits on an operator release and never self-clears**:

```
bun issues/.scripts/pair-orchestrator.ts block-cap release series satellite-producer-contracts research-artifact-reachability --scope once
```

---

## 5. Worktrees

All present and attached at capture:

| Worktree directory | Branch |
| --- | --- |
| `issues/worktrees/client-link-scope` | `worktree-client-link-scope` |
| `issues/worktrees/design-tokens-path` | `worktree-design-tokens-path` |
| `issues/worktrees/lossy-annotation-summary` | `worktree-lossy-annotation-summary` |
| `issues/worktrees/mobile-render-verification` | `worktree-mobile-render-verification` |
| `issues/worktrees/research-artifact-reachability` | `worktree-research-artifact-reachability` |
| `issues/worktrees/satellite-layout-uniformity` | `worktree-satellite-layout-uniformity` |
| `issues/worktrees/satellite-layout-uniformity-packet-p1` | `packet-scratch/satellite-layout-uniformity-packet-p1` |
| `issues/worktrees/satellite-layout-uniformity-packet-p2` | `packet-scratch/satellite-layout-uniformity-packet-p2` |

The two `packet-scratch` worktrees shared one commit and are scratch, not lanes.

---

## 6. Supervision processes

Both ran **inside the `ISSUE-MASTER` pane** as session-owned background processes, not in tabs or panes of their own. They do not survive a restart of that pane and must be relaunched.

- **Watchdog** — live at capture.
- **Pair-orchestrator driver** — live at capture, coverage 3, outcomes 6.

Lane health at capture was `degraded`, single reason `session-registry-recognition-mismatch`, and `last wake: none` for the life of the workspace. Transport read `latched-deadman`.

---

## 7. Known defects that affect restart

Two were filed to FIXER during this session and are **not fixed in code**:

1. **`resume-redelivery-loop` (urgent).** After an operator `/clear` of the issue-master pane, rotation re-delivers `/issue-master Read the latest handoff …` into that pane indefinitely — six deliveries in ~15 minutes at capture, each burning a full session cycle, all queued into the pane's input queue. **This will recur on the next clear.** To break it, consume the one-shot marker; there is no operator command, so call the internal function:

   ```
   bun -e 'const m=await import("./issues/.scripts/issue-master/operator-clear-marker.ts"); m.clearOperatorClearMarker(process.cwd(), "<workspaceId>")'
   ```

   Then press Escape in the pane to drop any already-queued duplicates.

2. **`stale-session-declaration` (normal).** The session registry records the outgoing session id on a clear and never reconciles it. Consequences: lane health pinned `degraded` with that single reason, and the Stop-hook supervision path silently disabled for the session (its caller-selection requires declared id == live id). Expect both symptoms again after restart; neither blocks lane work.

Longer-standing debt is tracked in `issues/continuity/debt.yaml` — read it rather than duplicating here.

---

## 8. Resume procedure

1. Read `issues/continuity/delegations.yaml`, `issues/continuity/debt.yaml`, and the highest-numbered root `HANDOFF-YYYY-MM-DD-sessionN.md`.
2. `bun issues/.scripts/issue-master-liveness.ts brief` — treat as authoritative over this file.
3. Re-resolve tab and pane ids by **label** via `herdr tab list` / `herdr pane list`. Confirm each lane tab still has one claude and one pi pane; a lane missing its pi pane needs a pair repair, not a kick.
4. Relaunch watchdog and pair-driver if absent — they die with the issue-master pane.
5. Check the merger inbox first: two lanes were waiting on operator merge release and that is the only thing blocking them.
6. If `/issue-master` prompts start arriving repeatedly on their own, that is defect 1 above, not the operator.
