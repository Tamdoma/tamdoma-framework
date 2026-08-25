# REBOOT RESTORE — tamdoma-framework

Captured live `2026-08-25T08:54Z` (local `10:54`, UTC+2). Control root `D:\Code\Tamdoma\tamdoma-framework`, branch `main`, HEAD `d0cfc541`.

Herdr session name `infra`. Socket `C:\Users\ijura\AppData\Roaming\herdr\sessions\infra\herdr.sock`. Workspace `wS`, `identity_cwd = D:\Code\Tamdoma\tamdoma-framework\`.

Everything below was read from the live system at capture. Facts that could not be verified are written `UNKNOWN`.

---

## 1. SUPERVISORS TO RE-ARM

Two supervisor trees belong to this repo. Both are **parent + self-respawned worker**. Arm only the parents. Both were `operator-shell-owned` and attributed to pane `wS:p6` (`ISSUE-MASTER`).

### 1.1 Issue-master watchdog — ARM THIS

| | |
| --- | --- |
| Parent pid | `112192` (launcher PPID `35220`, outside repo filter, **UNKNOWN** which shell) |
| Worker pid | `60440` — child of `112192`, argv suffix `__watchdog-worker` |
| Started | `2026-08-25 00:07:00` local / `2026-08-24T22:07:00.47Z` |
| Launched from | `D:\Code\Tamdoma\tamdoma-framework` |
| Lock holder | worker `60440`, recorded in `issues/run/issue-master/d1M/watchdog.lock/owner.json` |
| Role | Liveness polling, lane reconciliation, rotation, wake delivery |

Relaunch (parent only):

```bash
cd D:/Code/Tamdoma/tamdoma-framework && bun issues/.scripts/issue-master-watchdog.ts --operator-shell-owner
```

**Do not launch `__watchdog-worker`.** The parent respawns it and it is the lock holder.

### 1.2 Pair-orchestrator driver — ARM THIS

| | |
| --- | --- |
| Launch shell chain | `30504` → `113732` → `53464` (Git Bash), PPID of `30504` is `101404` = the `claude.exe` hosting pane `wS:p6` |
| Worker pid | `128924`, argv `__watch-worker`; its PPID `144484` was **already dead at capture** |
| Started | `2026-08-25 00:24:46` local |
| Launched from | `D:/Code/Tamdoma/tamdoma-framework` |
| Diagnostics run id | `20260824T222447319Z-0000144484` |
| Diagnostics path | `issues/run/pair-orchestrator/d1M/20260824T222447319Z-0000144484.jsonl` |
| Owner binding | `{"kind":"operator-shell-owned"}` |
| Role | Maps lifecycle `next_step` to a slot, dispatches, settles, proves postconditions |

Relaunch (parent only):

```bash
cd D:/Code/Tamdoma/tamdoma-framework && bun issues/.scripts/pair-orchestrator.ts watch --operator-shell-owner --pause-file "C:\Users\ijura\AppData\Roaming\herdr\plugins\config\tamdoma-issue-lifecycle\pause-f85997d005f3a5f02028df897b81b8a97c73af38a88239250b0e5f193f912c77.flag"
```

The pause-file literal above was verified in the live command line. Prefer re-deriving it rather than trusting the literal:

```bash
bun issues/.scripts/lifecycle.ts pause-flag-path "C:\Users\ijura\AppData\Roaming\herdr\plugins\config\tamdoma-issue-lifecycle"
```

**The pause flag did not exist at capture** — the driver was running unpaused. If it exists after reboot, the driver will idle silently; delete it to resume.

### 1.3 Workers the parents respawn — DO NOT ARM

| pid | Command | Parent |
| --- | --- | --- |
| `60440` | `issue-master-watchdog.ts --operator-shell-owner __watchdog-worker` | `112192` |
| `128924` | `pair-orchestrator.ts __watch-worker …` | `144484` (dead) |
| `33564` | `issue-master-liveness.ts reconcile-lanes --continuous` | `128924` |
| `185612`, `126156` | `lifecycle.ts phase series …` — transient per-poll children | `128924` |

Arming any of these directly double-arms a child and will contend for the watchdog lock.

### 1.4 Not a supervisor

The `ISSUE-MASTER` Claude pane itself (`claude.exe` pid `101404`, running since `2026-08-23T21:57:15Z`) hosts both supervisors as background tasks. Herdr restores the pane, not the background processes.

---

## 2. PANE MAP

From `%APPDATA%\herdr\sessions\infra\session.json`, workspace `wS`. `PUB #` is `public_pane_numbers`; `LIVE ID` is the public pane id Herdr served at capture. All 14 panes had cwd `D:\Code\Tamdoma\tamdoma-framework\`.

| Tab name | Internal pane | PUB # | LIVE ID | Agent | Session id |
| --- | --- | --- | --- | --- | --- |
| `ISSUE-MASTER` | 247 | 6 | `wS:p6` | claude | `42e2768a-0ea3-4f0e-b9b1-d42e2ecb4cb7` |
| `MERGER` | 277 | 23 | `wS:pQ` | claude | `f4855cb5-0d57-4664-ab41-8d130fe33547` |
| `satellite-layout-uniformity` | 344 | 26 | `wS:pT` | claude | `b64ec011-fde0-41e3-a63a-58af779c7107` |
| `satellite-layout-uniformity` | 349 | 31 | `wS:pZ` | pi | `01a0354f-1bc0-7dd6-abfb-b1e442929057` |
| `mobile-render-verification` | 345 | 27 | `wS:pV` | claude | `574b6e03-5f9a-4358-b215-87c5ec0e7072` |
| `mobile-render-verification` | 350 | 32 | `wS:p0` | pi | `01a0354f-16be-7220-a57b-e1003eb5d24d` |
| `design-tokens-path` | 346 | 28 | `wS:pW` | claude | `30601a9b-5527-492b-96fc-de2159aaa0b5` |
| `design-tokens-path` | 348 | 30 | `wS:pY` | pi | `01a0354f-1323-746c-81a6-b90837cc18b6` |
| `client-link-scope` | 347 | 29 | `wS:pX` | claude | `3a291b86-92e0-4728-8ba0-8519f57ed894` |
| `client-link-scope` | 351 | 33 | `wS:p11` | pi | `01a0354f-1b97-7e42-8646-a2ff25a8ad50` |
| `research-artifact-reachability` | 352 | 34 | `wS:p12` | claude | `dd8a99d2-580e-4c1b-b73a-16d8447fe0c7` |
| `research-artifact-reachability` | 353 | 35 | `wS:p13` | pi | `01a0354f-5ee9-7401-9f46-a37241cb6d40` |
| `lossy-annotation-summary` | 354 | 36 | `wS:p14` | claude | `009c17a3-2115-4640-b224-edda36388960` |
| `lossy-annotation-summary` | 355 | 37 | `wS:p15` | pi | `01a0354f-658c-7c2f-a8dc-419c1d3d8a93` |

`public_tab_numbers` at capture: `6, 17, 20, 21, 22, 23, 24, 25` — in tab order `ISSUE-MASTER, MERGER, satellite-layout-uniformity, mobile-render-verification, design-tokens-path, client-link-scope, research-artifact-reachability, lossy-annotation-summary`.

Every lane tab holds exactly one claude pane (slot A, strategist, `claude-opus-5`, effort `medium`) and one pi pane (slot B, implementer, `openai-codex/gpt-5.6-luna`, effort `max`).

**Note the LIVE ID column is not derivable from PUB #** (`PUB 23` served as `wS:pQ`, `PUB 33` as `wS:p11`). After restore, re-resolve by tab name and agent kind, never by arithmetic on the number.

---

## 3. CONFIG DRIFT CHECK

Every config in this repo that names a pane, checked against section 2.

### 3.1 Pair records — all 12 targets MATCH

| Config | Slot A target | Slot B target | Verdict |
| --- | --- | --- | --- |
| `…/01p-design-tokens-path/pair.yaml` | `wS:pW` | `wS:pY` | both present |
| `…/02p-client-link-scope/pair.yaml` | `wS:pX` | `wS:p11` | both present |
| `…/03p-research-artifact-reachability/pair.yaml` | `wS:p12` | `wS:p13` | both present |
| `…/04p-lossy-annotation-summary/pair.yaml` | `wS:p14` | `wS:p15` | both present |
| `…/01p-satellite-layout-uniformity/pair.yaml` | `wS:pT` | `wS:pZ` | both present |
| `…/02p-mobile-render-verification/pair.yaml` | `wS:pV` | `wS:p0` | both present |

**No pane-id drift at capture.**

### 3.2 The real drift risk is `session_id`, not `pane_id`

Each `pair.yaml` also pins a `session_id` per slot. At capture every one matched section 2. Existing recorded debt (`pair-yaml-session-id-goes-stale-and-wedges-lane`) is that nothing reconciles these against Herdr, and a stale value silently wedges the lane as `owned-pending` forever. **After restore, verify all 12 session ids against live Herdr before arming the driver.** Correct any mismatch with the driver stopped.

### 3.3 Watchdog locks

| File | Targets | Verdict |
| --- | --- | --- |
| `issues/run/issue-master/d1M/watchdog.lock/owner.json` | `wS:p6`, pid `60440`, `operator-shell-owned` | pane present; **pid will be stale after reboot** |
| `issues/run/issue-master/d0o/watchdog.lock/owner.json` | `wJ:p17`, pid `2740`, started `2026-08-12` | **MISMATCH — workspace `wJ` is not this workspace and pane `wJ:p17` is absent from section 2.** Already-dead foreign lock. Do not reclaim it as part of this repo's restore. |
| `issues/run/issue-master/d1M/watchdog.lock.handover/` | empty directory | no pending handover |

`issues/run/issue-master/d1M/liveness.json` records lane `wS` selecting pane `wS:p6` — present and correct.

`issues/run/issue-master/d0o/liveness.json` describes workspace `wJ` (pane `wJ:p17`, last activity `2026-08-12`). Foreign and stale; ignore.

---

## 4. IN-FLIGHT WORK

Board at capture. Driver coverage 3, outcomes 6. Lane health `degraded` (single reason `session-registry-recognition-mismatch`), `transport=latched-deadman`, `last wake: none`.

| Full slug | Phase | Next durable step | Worktree | Branch | Dirty |
| --- | --- | --- | --- | --- | --- |
| `satellite-producer-contracts/client-link-scope` | `D-merge` | `merge.park` — **awaiting operator merge release** | `issues/worktrees/client-link-scope` | `worktree-client-link-scope` @ `f64426c1` | 1 |
| `satellite-producer-contracts/lossy-annotation-summary` | `D-merge` | `merge.park` — **awaiting operator merge release** | `issues/worktrees/lossy-annotation-summary` | `worktree-lossy-annotation-summary` @ `8025a0dd` | 1 |
| `satellite-producer-contracts/design-tokens-path` | `C-ready` | `repair.execute` | `issues/worktrees/design-tokens-path` | `worktree-design-tokens-path` @ `70a7def9` | 1 |
| `satellite-producer-contracts/research-artifact-reachability` | `C-fix` | `block.resolve` — **parked, open block** | `issues/worktrees/research-artifact-reachability` | `worktree-research-artifact-reachability` @ `739946f0` | 6 (staged) |
| `satellite-render-fidelity/mobile-render-verification` | `I-ready` | `implementation.execute` | `issues/worktrees/mobile-render-verification` | `worktree-mobile-render-verification` @ `59c30202` | 17 (2 untracked) |
| `satellite-render-fidelity/satellite-layout-uniformity` | `I-ready` | `implementation.execute` | `issues/worktrees/satellite-layout-uniformity` | `worktree-satellite-layout-uniformity` @ `594d47ce` | 0 |

Two scratch worktrees, not lanes: `satellite-layout-uniformity-packet-p1` and `-p2`, both branch `packet-scratch/…` at `5cacc6ff`, dirty 5 and 8.

### What each pane was mid-doing when capture ran

- `design-tokens-path` — slot A (`wS:pW`, claude) **working**; slot B (`wS:pY`, pi) idle. The only actively-executing pair. Driver also reported a `command-transport` failure on its `check.review` dispatch.
- `client-link-scope` — slot A (`wS:pX`) idle, slot B (`wS:p11`) done. Work finished; parked at the merge gate.
- `lossy-annotation-summary` — both slots done. Work finished; parked at the merge gate.
- `research-artifact-reachability` — both slots (`wS:p12`, `wS:p13`) idle, lane parked on its block.
- `mobile-render-verification`, `satellite-layout-uniformity` — all four panes idle, both queued behind `design-tokens-path` on the WIP footprint guard. Queued is the guard working, not a stall.
- `MERGER` (`wS:pQ`) — idle, no merge in progress.

---

## 5. UNCOMMITTED WORK

### 5.1 Main tree — 6449 entries. Safe to leave.

`staged: 0`, `unstaged tracked: 103`, `untracked: 6466`.

By area:

| Area | Count | Nature |
| --- | --- | --- |
| `issues/run/pair-orchestrator` | 6336 | Driver diagnostics `.jsonl`. Churn, regenerated. |
| `issues/run/quality`, `session`, `lifecycle`, `task-recovery`, `issue-master`, others | ~70 | Runtime state, rewritten each poll. |
| `issues/.scripts` | 20 | **Real work** — prior sessions' local payload fixes (registration budget, watchdog runtime, rotation). |
| `issues/open` | 14 | Lane artifacts — plans, run-status, token ledgers, pair records. |
| `.claude` | 10 | Skill/doc edits. |
| `issues/continuity/debt.yaml` | 1 | Debt rows. |
| `SESSION-SNAPSHOT-2026-08-25-wS.md` | 1 | Untracked snapshot written earlier today. |
| `nul` | 1 | Windows artifact, untracked, harmless. |

Deleted-but-uncommitted: `issues/run/issue-master/d1M/operator-clear.json` (deliberately consumed today) and many old `issues/run/pair-orchestrator/*.jsonl`.

**Safe to leave as-is.** Nothing here is at risk from a reboot — it is on disk on `main`, not in an index that a merge will discard. The `issues/.scripts` edits are the only entries worth a deliberate commit decision later; they are unrelated to the reboot.

### 5.2 Worktrees

| Worktree | Entries | Safe to leave? |
| --- | --- | --- |
| `client-link-scope` | 1 — `implementation/plan.md`, status `MM` (staged **and** unstaged) | Yes |
| `design-tokens-path` | 1 — `implementation/plan.md` | Yes |
| `lossy-annotation-summary` | 1 — `implementation/plan.md` | Yes |
| `satellite-layout-uniformity` | 0 | Yes — clean |
| `research-artifact-reachability` | 6, **all staged in the index** — incl. added `.dependency-cruiser-known-violations.json`, `.dependency-cruiser-softened-edge-census.json`, and edits to `issues/.scripts/quality/maintainer-gate.ts`, `issues/config.yaml` | Yes, but see below |
| `mobile-render-verification` | 17, incl. **2 untracked** | **No — see below** |
| `…-packet-p1` | 5, incl. 1 untracked (`test/structural-digest.test.ts`) | Scratch; low value |
| `…-packet-p2` | 8, all tracked | Scratch; low value |

**Two things that are not merely churn:**

`mobile-render-verification` holds two untracked files that are real deliverables:

```
?? .claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts
?? .claude/skills/test-audit-satellite-network/subroutines/validation/check-mobile-render.md
```

Untracked files survive a reboot on disk, so they are not lost by rebooting. They *are* lost at merge if that lane finalizes without staging them. This is the same failure class already recorded against `lossy-annotation-summary`. Stage them before that lane reaches `D-merge`.

`research-artifact-reachability` carries its whole delta **staged in the index**. A reboot does not clear a git index, so this is safe. Do not run `git reset` in that worktree during recovery.

---

## 6. OPEN OPERATOR QUESTIONS

### 6.1 Blocking — needs a human decision

1. **Two lanes waiting on merge release.** `satellite-producer-contracts/client-link-scope` and `satellite-producer-contracts/lossy-annotation-summary` both sit at `D-merge` / `merge.park` in the merger inbox. Merge release is operator-owned and was **not** granted in this session. The driver holds both with `merge-release` (repeat 32 and 192 respectively) — that repeat count is the guard correctly refusing to self-authorize, not a fault. Nothing advances these until an operator releases.

2. **`research-artifact-reachability` is parked on an open block.** Block `6c7162c5`, opened `2026-08-25T07:02:59Z` from slot `b`, route `pre-existing-quality-failure`:

   > The repository-scope quality gate remains red on a recorded framework verification run outside the repair delta. Repair acceptance cannot proceed until the full gate is green or the pre-existing failure is resolved.

   This is the second occurrence; the first (`4066c493`, opened 03:45Z) was released on `house-rule-debt` at 06:09Z. The lane additionally carries a `block-cap-hold` (repeat 32) which **never self-clears and requires an explicit release**:

   ```bash
   bun issues/.scripts/pair-orchestrator.ts block-cap release series satellite-producer-contracts research-artifact-reachability --scope once
   ```

### 6.2 Open but not blocking

3. **`design-tokens-path` `command-transport` failure** on its `check.review` dispatch. At capture slot A was genuinely working, so this is most likely the known false-negative pattern (driver waits `--until working` on a 10s window and gives up before the pane flips). Verify the pane is working before treating it as real; do not re-dispatch on this warning alone.

4. **Two FIXER seeds filed today, unprocessed**, both in `tamdoma-issue-lifecycle`:
   - `issues/open/fixer/urgent--20260825T071856785Z--wS--wS_p6--resume-redelivery-loop.md`
   - `issues/open/fixer/normal--20260825T071943770Z--wS--wS_p6--stale-session-declaration.md`

5. **`resume-redelivery-loop` will recur on the next `/clear` of the issue-master pane.** Code is unfixed. Symptom: `/issue-master Read the latest handoff …` arrives repeatedly on its own and floods the pane input queue. Break it with:

   ```bash
   bun -e 'const m=await import("./issues/.scripts/issue-master/operator-clear-marker.ts"); m.clearOperatorClearMarker(process.cwd(), "wS")'
   ```

   then press Escape in the pane to drop already-queued duplicates.

6. **Expect lane health `degraded` after restore**, single reason `session-registry-recognition-mismatch`, plus a silently disabled Stop-hook supervision path. That is `stale-session-declaration`, filed and unfixed. It does not block lane work.

### 6.3 Authorization grants — current state verified

The `client-link-scope` `block-cap-release` armed at `06:51:08Z` was **consumed** at `06:51:13Z` (`dispatched repair.execute`). The `lossy-annotation-summary` phase-scoped grant **expired** at `07:25:47Z` when the phase moved to `C-ready`. A phase-scoped grant on `satellite-render-fidelity/satellite-layout-uniformity` (`I-ready`, granted `06:09:03Z`) had no recorded expiry at capture. No grant is currently armed for `research-artifact-reachability`.

---

## 7. RESTART ORDER

Execute in order. Do not skip a verification.

**Step 0 — Confirm Herdr restored the workspace.**

```bash
herdr tab list --workspace wS
herdr pane list --workspace wS
```

Expect 8 tabs and 14 panes. Confirm each of the 6 lane tabs still has one `claude` and one `pi` pane. A lane missing its pi pane needs a pair repair, not a kick. If public ids differ from section 2, that is expected — match by **tab name**.

**Step 1 — Confirm no supervisor survived.**

```powershell
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*tamdoma-framework*' } | Select-Object ProcessId,CommandLine | Format-List
```

Expect no `issue-master-watchdog.ts` and no `pair-orchestrator.ts`. If either is present, a supervisor survived — **stop and investigate rather than arming a second one.**

**Step 2 — Reclaim the watchdog lock. Prove it, do not assume it.**

```bash
cat issues/run/issue-master/d1M/watchdog.lock/owner.json
```

It will name pid `60440` from before the reboot. That pid is stale, but **prove it is gone rather than trusting the reboot**:

```powershell
Get-Process -Id 60440 -ErrorAction SilentlyContinue
```

No output means dead. Only then let the watchdog reclaim. **Do not delete the lock directory by hand** — start the watchdog (step 3) and let it perform its own reclaim; then confirm `owner.json` carries a *new* pid and a `startedAt` after the reboot. If `owner.json` still shows `60440` after the watchdog starts, the reclaim did not happen and the watchdog is not really supervising.

Ignore `issues/run/issue-master/d0o/watchdog.lock/` entirely — foreign workspace `wJ`, dead since `2026-08-12`.

**Step 3 — Arm the watchdog first.**

```bash
cd D:/Code/Tamdoma/tamdoma-framework && bun issues/.scripts/issue-master-watchdog.ts --operator-shell-owner
```

Confirm it came up:

```bash
bun issues/.scripts/issue-master-liveness.ts brief
```

`Watchdog: live` must appear, and `owner.json` must show a fresh pid per step 2. Lane health will read `degraded` for the known session-mismatch reason — that alone is not a failure.

**Step 4 — Before arming the driver, verify pair records.**

For all six `pair.yaml` files, check both slots' `pane_id` **and** `session_id` against live Herdr (section 3.2). Repair any mismatch **with the driver stopped**; an unpaused driver reading a stale session will misread a working pane and can clear it.

Also confirm the pause flag is absent, or the driver will idle silently:

```bash
ls "C:/Users/ijura/AppData/Roaming/herdr/plugins/config/tamdoma-issue-lifecycle/pause-f85997d005f3a5f02028df897b81b8a97c73af38a88239250b0e5f193f912c77.flag"
```

Expect "No such file".

**Step 5 — Arm the pair-orchestrator driver.**

```bash
cd D:/Code/Tamdoma/tamdoma-framework && bun issues/.scripts/pair-orchestrator.ts watch --operator-shell-owner --pause-file "C:\Users\ijura\AppData\Roaming\herdr\plugins\config\tamdoma-issue-lifecycle\pause-f85997d005f3a5f02028df897b81b8a97c73af38a88239250b0e5f193f912c77.flag"
```

Confirm it came up:

```bash
bun issues/.scripts/issue-master-liveness.ts brief
```

`Driver: live` must appear with a **new** pid and a **new** `run=` id (not `20260824T222447319Z-0000144484`). A new diagnostics `.jsonl` should begin under `issues/run/pair-orchestrator/d1M/`. Tail it to confirm the driver is emitting decisions rather than sitting silent.

**Step 6 — Re-verify the board against section 4.**

```bash
bun issues/.scripts/issue-master-liveness.ts brief
```

Expect the same six lanes and phases. Treat any disagreement as this file being stale, not the board being wrong.

**Step 7 — Do not auto-resolve the standing holds.**

The two `D-merge` lanes and the `research-artifact-reachability` block-cap are section 6 items awaiting an operator. A fresh agent should surface them, not clear them.

**Step 8 — If `/issue-master` prompts start arriving unprompted**, that is `resume-redelivery-loop` (section 6.5), not the operator. Break it with the command there before doing anything else; each iteration costs a full session cycle.
