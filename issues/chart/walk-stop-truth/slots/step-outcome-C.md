# Fork notes: walk-stop-truth / step-outcome (Slot C)

Read date: 2026-11-23 (repo HEAD, Buffalo transcript, `rejuvenations-boutique-medspa`).

## Q1 (#854, #848) — Step outcome record on halt/error and missing-log wording

**Loop/stock:** *Duplicate truth (unowned outcome -> observer guesses).* `verify-rendered-review.ts` and `prepare-rendered-review.ts` hand-write logs on success only; `skill-completion.ts` classifies any missing log as `NO_LOG ... killed run: no log on disk`, conflating clean gate halts (#854), finished workers skipping their log (#848), and dead processes.

**Pick:**
1. **Single writer on every script exit (Signpost 3a):** Add optional `halt_code?: string` to `LogFacts`/`LogFactsWrite` in `.claude/hooks/infrastructure/log-facts.ts` (contradicting `result: DONE`). Delete the two hand-written frontmatter writers (`verify-rendered-review.ts`, `prepare-rendered-review.ts`); call `writeLogFacts` on success and `catch` (`GateHalt`/`PrepHalt` -> `outcome: 'FAILED'` + `halt_code`). In `skill-completion.ts`, surface `FAILED` + `halt_code` as the halt instead of burying it behind `LOG_RESULT_FAILED`.
2. **Factual `NO_LOG` wording:** Replace `killed run: no log on disk` in `skill-completion.ts` with `returned without writing log` (keeping `killed run:` only for dead-session closes in `hook-state-tracking.ts:1661`). Decouple `recheck-completion.ts:225` `replayKind` from `startsWith('killed run:')`. Add no workflow hook or per-objective prose reminder for #848 (4a; past mistake #4).
- **Reason:** Seven Cloudflare scripts already use `writeLogFacts` on success + `catch` (`purchase-domains.ts:571-595`). Buffalo's transcript proves `dbdc902c` hit zero hook refusals and stopped cleanly (`end_turn`), writing `"no QA report file is written"`. The completer cannot fabricate a missing audit log; it must report the observed fact.
- **Cost:** Small `log-facts.ts` field, 2 script migrations, 1 precedence fix, `NO_LOG` wording updates.

**Rejected:**
- *Completer synthesizes log from stdout/handback:* Violates 1a/3a (observer fabricates owner record).
- *Hook forcing workers to write `outputs.log_path` before stopping:* Violates 4a; risks retry loops on halts.
- *Objective prose reminder (#731 workaround):* Past mistake #4; leaves script halts (#854) broken.
- *`result: FAILED` without `halt_code`:* `skill-completion.ts:329-330,426` lets `LOG_RESULT_FAILED` outrank `HALT`, hiding `PHOTO_REPAIR_REQUIRED`.

**Evidence (2026-11-23):**
- `better-than-training`: `log-facts.ts:30,71-78,452-488`; `dev-cf-domain-purchase/scripts/purchase-domains.ts:571-595`, `check-domains.ts:104-129`; `test-audit-satellite-network/scripts/verify-rendered-review.ts:1327-1375`, `prepare-rendered-review.ts:787-835,96-103`; `skill-completion.ts:291-310,329-333,426-429,963-969`; `recheck-completion.ts:225`.
- `practitioner`: Buffalo `3b1c7061-.../subagents/agent-a23035b7bcd8a3646.jsonl` (`dbdc902c`: 238 lines, 66 KB prompt with `Step 0`/`outputs.log_path`/`reporting/qa-report`, Bash-only, 0 errors, 0 `Write`, 0 `SubagentHandback` mentions, `end_turn` `"no QA report file is written"`) vs `agent-a28c8ed76519f0c8e.jsonl` (`239a9716`: 131 lines, 4 `SubagentHandback` mentions, wrote report+log at line 124).

**Pitfalls & removals:**
- *Breaking `recheck-completion.ts:225` on no-log replay:* **Option part** — match structured outcome/both prefixes; **done-criterion** — recheck closes a `NO_LOG` dispatch after log lands.
- *Unparseable handoff crashes before `log_path` is known:* **Option part** — extract `outputs.log_path` best-effort before validation; skip log write if unreadable.
- *Other raw JSON/text log writers (`audit-core.ts`, `teardown-core.ts`, `run-delete-worker.ts`):* **Charting probe** — grepped; explicitly scope in or defer.

**Questions not asked:** Why did `239a9716` get `SubagentHandback` (4 mentions) while parallel sibling `dbdc902c` got 0? Does same-skill parallel forking drop `SubagentHandback` on the second worker?

**Leaf & deps:** **L1 (`step-outcome-record`)**. Depends on: **none**.

---

## Q2 (#862) — Collect-and-route order in `verify-rendered-review.ts`

**Loop/stock:** *Late-sensor serial masking (rework amplification).* `satellite-network-v2` runs `network-photo-gate (9) -> network-homepage-design (10) -> network-build (11) -> review-prep (12) -> network-rendered-review (13) -> network-review-verify (14)`. Throwing on the first photo failure (`:648`) before home-photo convergence (`:1116`) and `mergeVarietyFindings` (`:1140`) discarded already-paid findings across 4 serial rebuild+review rounds in `vein-center-clifton-nj-2026-11`.

**Pick:** Collect every finding across all sites and `variety-findings.json` (entry/broken photo, home-photo convergence, `page_content`, `design`, `same_design`), run `mergeVarietyFindings` to write `design-review-request.json` and `homepage-design-blocked.json`, write **no** `repairs.json` envelope and **no** `acceptance`, then halt **once** combining all halting classes (`PHOTO_REPAIR_REQUIRED` with entry/broken + convergence lines, plus `PAGE_CONTENT_REPAIR_REQUIRED`) and listing written design requests. Delete/update the 2 assertions pinning the old order (`run-fixtures.ts:6660,6742`, 5a).
- **Reason:** Rewinding to phase 9 walks through phase 10 before phase 11 rebuild, so routing design requests before halting fixes both in one rebuild. Removes two premature fail-fast throws (`LESSONS.md:113`).
- **Cost:** Updates `rendered-review-verify.md` and 2 assertions from `57872ac966`.

**Rejected:**
- *Keep `57872ac966` order:* Preserves 4-round masking; `57872ac966` copied prior throw-before-merge order, not a downstream invariant.
- *Write `repairs.json` on photo halt:* Unsafe — `repairs.json` feeds batch-lane/approval; absence preserves the stop before `network-human-gate`.

**Evidence (2026-11-23):**
- `better-than-training`: `verify-rendered-review.ts:631-652,1088-1121,1140-1202,1262-1303`; `git show 57872ac966` (2026-11-19); `test/run-fixtures.ts:6635-6667,6726-6751`; `satellite-network-v2.md:50-75`; `design-satellite-homepage/scripts/design-prep.ts:655`; `learnings/LESSONS.md:113`.

**Pitfalls & removals:**
- *Converged home photo triggers an imagery-only `same_design` pair and writes `homepage-design-blocked.json` or burns `DESIGN_REPAIR_ALLOWANCE`:* **Option part** — always write per-site `design` findings, and defer blocked-row writes for sites also named in a halting photo-convergence group; **done-criterion** — fixture with simultaneous photo fail + convergence + `design` finding emits both photo lines, writes `design-review-request.json`, leaves `repairs.json` and `acceptance` absent.
- *Missing/stale `variety-findings.json` on a photo-failing site:* **Option part** — still route per-site `design` findings before reporting both halts.

**Questions not asked:** Does `rewindChecked` preserve `design-review-request.json` when rewinding to phase 9? (Code prunes hook-state only — pin in done-criterion.)

**Leaf & deps:** **L2 (`review-verify-collect-all`)**. Depends on: **none** (shared file with L1 is file overlap, not a dependency).

---

## Q3 (#859) — Next-phase admission vs pre-entry completions

**Loop/stock:** *Duplicate truth (split-brain phase gate).* Progression (`posttool-core.ts:401-428`) advances `state.md` on phase close and refuses completions outside the current slot or with `opened_at <= phase_entered_at`. Admission (`validate-phase-sequence.ts:304-360,667-682`) bypasses `state.md` via any DONE log on disk, admitting phase N+1 while phase N is open. The run passes without advancing, then `recheck-completion.ts:699` refuses with the lie `completion already passed`.

**Pick:**
1. **Single admission fact (1a):** `state.md`'s current slot (`phase`/`current_phase_index`/`phase_entered_at` via `computePhaseSlots`). **Delete `currentPhaseDoneLogPath` and `phase-sequence-done-log`** in `validate-phase-sequence.ts:304-360,592-599,667-682` (~75 lines removed).
2. **Keep pre-entry completions refused:** Preserve `checkedProgression`'s slot + `opened_at > enteredAt` guard (`posttool-core.ts:414-415`). Split `recheck-completion.ts:699` `eligibility` so `phase !== phaseNow` reports `phase '<phase>' is not current ('<phaseNow>')`. Return `'refused'` from `processProgression` so `skill-completion.ts` never marks a stale-rejected run `passed`.
3. **Prune obsolete tests (5a):** Delete `phase-sequence-done-log` allow tests (`validate-phase-sequence.test.ts:401-760`); keep one proof that next-slot dispatch blocks despite a DONE log while same-slot parallel phases, backward revisions, and `skipped_phases` admit.
- **Reason:** Deletes the pre-progression shortcut (`4910a88ad9`), stopping wasted runs at admission without weakening stale-completion safety.
- **Cost:** Net code deletion (~75 lines + obsolete tests).

**Rejected:**
- *Allow `recheck-completion` to advance on a pre-entry passed completion:* Breaks `opened_at > phase_entered_at` (`LESSONS.md:118`), letting prior-visit runs advance rewound phases while preserving duplicate admission truth.
- *Keep DONE-log shortcut when no dispatch is open:* Keeps two truths and races with `parallelizable`/`repairs_with` closes.

**Evidence (2026-11-23):**
- `better-than-training`: `validate-phase-sequence.ts:304-360,567-600,667-706`; `git show 4910a88ad9` (2026-09-12); `posttool-core.ts:401-428`; `recheck-completion.ts:697-701`; `validate-phase-sequence.test.ts:401-760`; `learnings/LESSONS.md:118`.

**Pitfalls & removals:**
- *Breaking `computePhaseSlots` parallel slots or backward revisions:* **Done-criterion** — test `requestedSlotIndex === expectedSlotIndex`, `<`, and explicit `skipped_phases` admit while `expectedSlotIndex + 1` with a DONE log blocks.
- *Fixture spines relying on DONE-log shortcut (`schema-spine/scripts/capture.ts:441`):* **Charting probe** — grep and advance `state.md` in any affected fixture.

**Questions not asked:** Should `skill-completion.ts:471` emit `PROGRESSION_BLOCKED` whenever `checkedProgression` returns `'refused'`? Yes (included above).

**Leaf & deps:** **L3 (`phase-admission-truth`)**. Depends on: **none**.

---

## Q4 (#858) — Worker background shells at terminal stop

**Loop/stock:** *Orphaned resource / silent-stall loop.* `lifecycle-posttool.ts:58-59` records `backgroundTaskId`, and `evaluateAgentStopOnMap` (`hook-state-tracking.ts:1918-1924`) suspends (`shell-running`) while `background_tasks` lists it `running`. `events-p10.jsonl:1-3` proves `background_tasks` has **no OS PID** (only `{id, type, status, description, command}`), and `subagentstop-skill.ts:142` queues suspension notices **only** for `child-not-terminal`, never `shell-running`. A worker handing back DONE with a self-matching `pgrep -f` shell dies while the phase stalls silently.

**Pick:**
1. **Charting probe first:** Check whether (a) `PreToolUse:SubagentHandback` carries `background_tasks`, (b) `SubagentStop` `{ decision: "block" }` wakes a worker after `SubagentHandback`, and (c) forked workers with restricted `allowed-tools` can call `TaskStop`.
2. **Worker closes its own shells before finishing:**
   - If (a)+(c): block `SubagentHandback` in `PreToolUse` while any own `launched_shells` is `running`, naming `id` and `command` so the live worker runs `TaskStop` or awaits it.
   - Else if (b)+(c): `SubagentStop` blocks **only** when `entry.handback !== undefined` and `shell-running` fires (leaving mid-run waits like `p10` suspended).
   - Else: queue a `shell-running` notice in `subagentstop-skill.ts` naming `id`, `command`, `TaskStop`, and `replayCommand`; extend `posttool-taskstop-skill.ts` so `TaskStop` on a `launched_shells` id clears it and re-evaluates completion.
3. **Remove trigger:** One sentence in `dev-render-satellite/subroutines/phases/run.md`: run `run-sites.ts` foreground (or await host notification); never spawn a `pgrep` wait loop.
- **Reason:** Hooks lack PIDs and cannot safely `pkill` host shells (`pkill -f` shares #858's self-match bug). Worker-owned closure ensures real processes finish before close and stray wait shells end cleanly.
- **Cost:** 1 host probe + small hook gate/notice + 1 line in `run.md`.

**Rejected:**
- *Ignore `shell-running` once `entry.handback` exists:* Lets real background processes (`run-sites.ts`, servers) escape phase close and mutate `dist/` downstream.
- *Kill shells from `hook-state-tracking.ts` at stop:* No PID in `background_tasks`; string-based `pkill` is unsafe.
- *Prose-only fix in `run.md`:* Past mistake #4; leaves all other skills silently wedged.

**Evidence (2026-11-23):**
- `better-than-training`: `tests/fixtures/fork-terminal-stop/events-p10.jsonl:1-8`; `fork-terminal-stop.test.ts:513-530`; `hook-state-tracking.ts:1918-1924`; `subagentstop-skill.ts:129-156`; `posttool-taskstop-skill.ts:145-177`; `dev-render-satellite/subroutines/phases/run.md:1-47`.

**Pitfalls & removals:**
- *Breaking legitimate mid-run waits (`p10`):* **Option part** — block only at `SubagentHandback` / when `entry.handback !== undefined`; **done-criterion** — `p10` stays `suspended` mid-run and `completed` after shell exits.
- *Worker wakes on block without `TaskStop`:* **Charting probe (c)** routes to fallback notice + `posttool-taskstop-skill.ts`.

**Questions not asked:** Do forked workers with explicit `allowed-tools` receive `TaskStop`? (In probe (c).)

**Leaf & deps:** **L4 (`worker-shell-closure`)**. Depends on: **none**.

---

## Q5 (#802) — Uncommitted passing-step outputs and lingering holds

**Loop/stock:** *Uncommitted-file stock + untracked-baseline hold cascade.* Files omitted at step N stay untracked; when a later wider-root step edits them, `classifyFrozen` (`step-baseline.ts:328-329`) holds them as `changed since baseline: untracked`. Meanwhile `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts:1024`) stages `kind: root` holds for halted retries, and `readLiveHeldFiles` (`step-commit.ts:712-713`) keeps a root hold alive while *any* file under it is dirty.

**Established causes (intake hypothesis disproved: `commitStepOutputs` never reads `held_files`; phases 2–17 all committed):**
1. **`actor: system` skips commits:** `satellite-network-v2.md:13-17` marks `foundation-init` `actor: system`; `skill-completion.ts:923-926` returns `null` for `actor === 'system'`. Passing r2 never froze/committed `00-network/persona-seeds.json` -> no `foundation-init done (1/17)` commit.
2. **Blocked/unfrozen dispatches stage `kind: root` holds:** `hook-state-checkpoint.ts:1021-1026` calls `stageDeletedDispatchFiles` for every closing-phase record, including halted r1 (`blocked`, `frozen: undefined`), staging the `kind: root` hold on `seo/satellite-network/<id>`.
3. **Narrow `work.items` `output_path` + ad-hoc prep omit ~400 files:** `resolveStepOutputs` (`step-baseline.ts:64-87`) returns *only* `work.items[].output_path || path`:
   - `design-prep.ts:374` names `site-design/manifest.json` -> `a8ffd47fd0` committed 1 file, leaving ~34 sibling files/site (`fonts/**`, `chrome.html`, `logo.svg`; ~170 files) untracked.
   - `write-satellite-batch` names `pages/<slug>.md` -> `386881a284` committed only `pages/*.md`, leaving `bodies/`, `evidence/`, `weave-manifest.json` (~175 files) untracked; phase 7 (`content-review`) edited 95 of them -> held `changed since baseline: untracked`.
   - Ad-hoc scripts outside Skill handoffs (`design-prep.ts` 15 `00-network/` files, `unit-outcomes.json`, `batch-lane` manifests) sit outside every dispatch baseline (unlike `content-prep`, phase 4, which committed all 116 files in `61ff01ee4b`).

**Unestablished residual & smallest probe:** Origin of the 4 `dirty-tracked` paths held in `network-review-verify` and why `network-deploy-readiness.json` / `08-review/logs/*` stayed uncommitted is unproven from commit lists. **Smallest probe:** 1 `gh api` query on commits touching `_content-manifest.yaml` and `network-deploy-readiness.json` + local grep of `dev-cf-pages-deploy` `deliverable_dir` (zero paid runs).

**Pick:**
1. **Commit `actor: system` phases:** In `skill-completion.ts:923-926`, skip only `actor === 'user'` (and `manual`/`internal`).
2. **Skip blocked/committed records in `deleteBlueprintPhaseRecords`:** In `hook-state-checkpoint.ts:1021-1026`, skip `stageDeletedDispatchFiles` when `completion_outcome === 'blocked'` or `state.step_commits?.includes(commitKey)`.
3. **Declare complete unit/phase roots (1a):** Cover `site-design/` for `design-prep` units; list per-unit literal `bodies/` and `evidence/` paths for `write-satellite-batch` (keeping same-site parallel batches disjoint); run `design-prep` via a declared handoff (like `content-prep`) or let `advance-phase.ts` commit phase-owned helpers clean since entry.
- **Reason:** Closes all three real leaks at source while keeping scoped step-commit ownership.
- **Cost:** 2 hook edits (`skill-completion.ts`, `hook-state-checkpoint.ts`) + output-root declarations.

**Rejected:**
- *Clear `held_files` in `commitStepOutputs`/completion:* Treats symptom; `held_files` never blocked commits.
- *Blind `git add <network_root>` at phase close:* Breaks scoped ownership (commits unrelated manual edits/failed residue).
- *Change only `foundation-init` to `actor: agent`:* Past mistake #3 (instance fix instead of shared rule).

**Evidence (2026-11-23):**
- `better-than-training`: `step-commit.ts:441-598,712-713`; `satellite-network-v2.md:13-17`; `skill-completion.ts:914-928`; `hook-state-checkpoint.ts:971-993,1021-1027`; `step-baseline.ts:64-87,326-333`; `design-prep.ts:370-377`; `write-satellite-batch/SKILL.md:74,89`.
- `practitioner`: `gh api repos/MDConsultingNY/rejuvenations-boutique-medspa/commits` (`244e687741`, `a8ffd47fd0`, `386881a284`, `61ff01ee4b`, `961c7ab6af`..`ed97b9f894`).

**Pitfalls & removals:**
- *Widening `write-satellite-batch` roots to `<site>/04-content` triggers `overlap_roots` holds (`hook-state-tracking.ts:386-399`):* **Option part** — per-unit literal paths (`pages/`, `bodies/`, `evidence/`); **done-criterion** — parallel same-site batches commit all 3 files/unit with zero overlap holds.
- *Changing `design-prep.ts` `unit.path` breaks `unit-outcomes`/`batch-lane`:* **Option part** — keep `unit.path` as `manifest.json` and carry `output_dir` for `resolveStepOutputs`; **done-criterion** — integration test commits `manifest.json`, `chrome.html`, `logo.svg`, `fonts/*`.
- *Unestablished 4 `dirty-tracked` paths & `network-deploy-readiness.json`:* **Charting probe** above before L5 plan.

**Questions not asked:** Should hook-written `unit-outcomes.json` (`skill-completion.ts:285`) live under `.spec/` so runtime bookkeeping never pollutes deliverable commits?

**Leaf & deps:** **L5 (`step-commit-completeness`)**. Depends on: **none**.
