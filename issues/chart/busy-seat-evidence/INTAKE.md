# Intake: busy-seat-evidence

## Scope
One destination: akrogon `skills/watch-issues` (SKILL.md Busy rule and `scripts/observe.ts`), so the watch's busy-seat judgment reads evidence it can actually get from a working seat. #116 and #117 are imported for provenance and are off route on existing decisions (see CHART.md).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#116
- GitHub: Tamdoma/tamdoma-framework#117
- GitHub: Tamdoma/tamdoma-framework#118
- Operator: chart-issues door 2026-10-02, "I pulled the new round of issues. We need to chart them out."

## Source: Tamdoma/tamdoma-framework#116
# akrogon: busy-seat stall notice only runs inside `akrogon next`, never fired for a 2h+ implement seat under watch-issues

Source: Tamdoma/tamdoma-framework#116
URL: https://github.com/Tamdoma/tamdoma-framework/issues/116

Unverified intake.

## Observation
Leaf `emdash-launch` (phase `implement`, seat A, pane `wA:pGB`) stayed busy from 10:44 UTC to at least 14:02 UTC (over 3h). The `observe.ts` line for it showed `notified=` empty on every watch fire, from `busy=0h04m` through `busy=2h39m`.

In akrogon source, `src/next.ts` defines `STALL_MS = 60 * 60 * 1000` and `observeBusy`, which shows one herdr notification (`Busy leaf: <repo>/<slug> seat A HhMMm`) and records `busy_notified`. Every call site of `observeBusy` is in the `next` path (`src/next.ts` lines 393, 451, 495, 560).

During the watch, `akrogon next` was never run for this leaf: it was busy, not waiting, and every other open leaf was blocked on it. Not verified: whether the notification would have fired had `next` run.

## Location
akrogon `src/next.ts` (`STALL_MS`, `observeBusy`); `/watch-issues` skill and its `scripts/observe.ts`; repo `framework`, leaf `emdash-launch`.

## Reproduction
Seen once. Steps as they happened: a leaf in `implement` with seat A busy for more than 60 minutes, all other open leaves blocked on it, and a watch that runs `observe.ts` each fire but only runs `akrogon next` for waiting, unblocked leaves.

## Expected behavior
Not provided.

## Urgency
A seat busy over 3h was not flagged by akrogon. Workaround: the operator noticed manually and steered the seat.

## Source: Tamdoma/tamdoma-framework#117
# implement-issue: no wall-time or attempt bound when a live-test criterion keeps failing (emdash-launch implement ran 3h+)

Source: Tamdoma/tamdoma-framework#117
URL: https://github.com/Tamdoma/tamdoma-framework/issues/117

Unverified intake.

## Observation
Leaf `emdash-launch` spent over 3h in `implement` (from 10:44 UTC), mostly on criterion C8, a live launch on a throwaway fixture site. The seat ran at least 5 cycles of recover gate, relaunch, `sleep 240-290`, tail log, with a code or test change between cycles. The 5th launch printed `LAUNCH_OK` at about 13:25 UTC.

Commits made during the cycles include `038daf2a9` (post-close proof posts setup/admin), `bc5f75614` (retry cold setup status before claim), `c1ddefdf9` (persist import receipt for first-boot check 1), and `e945e7614` and `1c29370ab` later.

The seat's own session log (`~/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-emdash-launch--/2026-10-01T10-40-07-084Z_01a0f70c-cfac-7437-a9a0-f4ec47260613.jsonl`) shows it diagnosing an HTTP 500 on `/` from the deployed fixture before setup was claimed, and a Playwright `goto` failure in `claimSetup`.

For comparison, from `issues/log.jsonl` most `implement` phases took 7 to 30 minutes, and the longest were 258, 152, 148, 136, 134 and 122 minutes.

In `implement-issue/SKILL.md` the stop conditions are: a human-only blocker (line 33), a test red on the base commit (line 38), and a credential absent from `.env` (line 50). Line 55 only requires the final report to record wall time for commands sized minutes, hours or unknown. No rule bounds repeated failing live attempts.

## Location
`implement-issue` skill (`SKILL.md`, `worker-protocol.md`); repo `framework`, leaf `emdash-launch`, plan criterion C8.

## Reproduction
Seen once. A leaf whose plan has a live-deploy criterion, where the live run fails and is fixed and rerun repeatedly inside one implement pass.

## Expected behavior
Not provided.

## Urgency
Four other leaves were blocked on `emdash-launch` for the whole time (`emdash-fleet-backup`, `emdash-health-run`, `emdash-upgrade-route`, `emdash-offer-join`). Workaround: the operator interrupted the seat once at about 2h45m and sent it a wrap-up prompt.

## Source: Tamdoma/tamdoma-framework#118
# watch-issues: busy-seat check cannot read 80 lines while a seat is working, and judges from the screen only with no elapsed-time ceiling

Source: Tamdoma/tamdoma-framework#118
URL: https://github.com/Tamdoma/tamdoma-framework/issues/118

Unverified intake.

## Observation
The skill's Busy rule says to run `herdr agent read <pane> --lines 80` for every busy seat. While the seat is working that command fails with:
`{"error":{"code":"agent_not_idle","message":"cannot read 80 lines while wA:pGB is working: its alternate-screen history can only be captured by scrolling while idle. Wait and retry, or use --source visible"}}`
The fallback `--source visible` returned about 40 lines.

Judging from that screen, each cycle of `emdash-launch` showed a different edit or test, so the loop-evidence bar (same command or result three or more times, three or more consecutive errors, or an edit-undo cycle) was not met. Over about 3h the seat was judged "working normally" at every fire.

The seat's session log (pi agent jsonl under `~/.pi/agent/sessions/...emdash-launch--/`) contained the cause at 12:47 UTC (HTTP 500 on `/` before setup claim, then `claimSetup` Playwright failure) and was not consulted by the skill's procedure. The skill has no elapsed-time ceiling for a busy seat; the only action trigger is loop evidence on screen.

## Location
`/watch-issues` skill (`SKILL.md`, "Judge" Busy rule); herdr `agent read`; repo `framework`, leaf `emdash-launch`.

## Reproduction
Seen across about 12 fires of one watch. Steps: a seat is working for hours on a long live test, the watch fires every 20 minutes, `herdr agent read --lines 80` is refused, and the visible pane shows varied activity each time.

## Expected behavior
Not provided.

## Urgency
A long-running seat went unsteered for about 3h until the operator asked. Workaround: use `--source visible`, read the agent's session log manually, and the operator intervenes.

## Source: operator 2026-10-02
I pulled the new round of issues. We need to chart them out.

## Agent findings
- All three reports describe one incident: framework leaf `emdash-launch`, seat A (pi), implement from 10:44 to about 14:35 UTC on 2026-10-01 (session log first and last timestamps).
- #116 was already decided. akrogon `issues/chart/long-implement/forks/stall-notice.md` names "tamdoma-framework #116" and took 1a "no change" on 2026-10-01, foreclosing firing the stall notice from the watch. The notifier itself was retained in `issues/chart/stall-notifier-removal/` on 2026-09-18.
- #117 is delivered in part and locked in part. akrogon `proof-order` (commit 8e5e31b, merged 2026-10-01 18:25 UTC, after the incident) added cheap proof before slow runs and wait-on-exit instead of `sleep` polls, built from this same emdash-launch run. `seat-exit-rules` (merged 05:50 UTC, before the incident) ends a pass `failed` when a criterion cannot pass. A wall-time or attempt bound is off route under the operator lock "Any clock, watchdog, elapsed trigger or numeric size gate" (leaf-run-stalls) and "A repair-count cap" (long-implement proof-tail).
- #118's read defect reproduced 2026-10-02 with herdr 0.9.1: `herdr agent read wA:pCB --lines 80` on a working claude pane returned `{"error":{"code":"agent_not_idle",...}}` with exit 0. `--source visible` returned 35 lines. The Busy rule (`akrogon/skills/watch-issues/SKILL.md:40`) and the closer-look line (`:30`) both call `--lines 80`, so the rule's evidence read fails on every working seat it targets.
- #118's elapsed-time ceiling is off route under the same no-clock lock.
- The incident session log shows changing launch outcomes (PREFLIGHT_FAILED, RECOVERY_UNSAFE, CLAIM_REFUSED, GUARD_FAILED) ending in LAUNCH_OK at 13:27 UTC. Not verified that the loop bar would have fired even with the full log.
