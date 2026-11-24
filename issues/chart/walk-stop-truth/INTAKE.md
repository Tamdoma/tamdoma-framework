# Intake: walk-stop-truth

## Scope

A walk stops only for a true reason: every step records its own outcome (halt code included) on every exit, phase admission reads the same fact advance uses, a worker's shells and a halted dispatch's holds end with it, a review gate routes every recorded finding before it halts, the user phase admits its declared approval skill, and the path check refuses only a real traversal segment.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#801 (mirrored seed issues/seeds/801-satellite-network-v2-network-human-gate.md)
- GitHub: Tamdoma/tamdoma-framework#802 (mirrored seed issues/seeds/802-satellite-network-v2-completed-17-17.md)
- GitHub: Tamdoma/tamdoma-framework#836 (mirrored seed issues/seeds/836-handoff-path-check-rejects-astro-catch.md)
- GitHub: Tamdoma/tamdoma-framework#848 (mirrored seed issues/seeds/848-a-forked-test-audit-deliverable-run.md)
- GitHub: Tamdoma/tamdoma-framework#854 (mirrored seed issues/seeds/854-rendered-review-verify-writes-its-log.md)
- GitHub: Tamdoma/tamdoma-framework#858 (mirrored seed issues/seeds/858-network-build-worker-waits-with-a.md)
- GitHub: Tamdoma/tamdoma-framework#859 (mirrored seed issues/seeds/859-next-phase-dispatch-is-admitted-while.md)
- GitHub: Tamdoma/tamdoma-framework#862 (mirrored seed issues/seeds/862-rendered-review-verify-halts-on-photo.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#801

# satellite-network-v2 network-human-gate: UserPromptSubmit says to run admin-satellite-approve, but user-phase-gate blocks that Skill call, so the declared approval_skill cannot run

Source: Tamdoma/tamdoma-framework#801
URL: https://github.com/Tamdoma/tamdoma-framework/issues/801

Origin repo: MDConsultingNY/rejuvenations-boutique-medspa

Unverified intake.

## Observation

At `network-human-gate` the operator replied "approve". The UserPromptSubmit hook added: `Phase "network-human-gate" is approved only through admin-satellite-approve; run that skill to resolve this checkpoint — this response resolved nothing.`

The agent then called `Skill(admin-satellite-approve, "<network_id> --max-network-spend 150 --max-account-spend 15")`. The pretool hook refused it:

`[tamdoma][BLOCK][user-phase-gate] Phase "network-human-gate" is a user phase. Present the requirements to the operator, who supplies the inputs or asks you to fill them here in the main session, and wait for them to confirm completion. Do not spawn tasks or skills during this phase.`

The agent worked around it by running the skill's script directly in the main session: `bun .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts <network_id> --max-network-spend 150 --max-account-spend 15`. That resolved the gate and advanced to `per-site-domain-purchase`.

Release: cddfcc1156e954a901704b54b426ae5b0a132941.

## Location

`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`; `.claude/hooks/userprompt/userprompt-controls.ts` (approval_skill message, ~166); `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`network-human-gate`: `skill: manual`, `checkpoint: true`, `approval_skill: admin-satellite-approve`, `actor: user`).

## Reproduction

Every satellite-network-v2 run that reaches `network-human-gate` and approves by prompt. Seen once here.

## Expected behavior

The phase's declared `approval_skill` can be invoked during its own user phase, as the UserPromptSubmit message instructs.

## Urgency

The documented approval path is blocked, so agents must bypass the skill and call its script, skipping the skill's fork, log and acceptance checks. Workaround: run `resolve-gate.ts` directly as above.

## Suspected cause

`user-phase-gate` blocks every Skill when the phase actor is `user`, with no exemption for the phase's `approval_skill`. `approval_skill` is carried through phase-actor.ts, hook-state-checkpoint.ts and userprompt-controls.ts but is not read by the rule.
Whose view: agent.
Files read: the rule file above (full), `grep approval_skill` over `.claude/hooks` and `.claude/workflow/scripts`, the blueprint phase entry.
Not inspected: whether rule order (checkpoint-gate at priority 11) is meant to admit the skill first.
Related reports: Tamdoma/tamdoma-framework#796 (open; approval word match, different defect), #515 (closed; bare Approve advanced without the skill, which likely led to approval_skill). Searched Tamdoma/tamdoma-framework, all states, "approval_skill user phase", "pretool-skill user phase", "user-phase-gate", limit 5-6.

## Source: Tamdoma/tamdoma-framework#802

# satellite-network-v2 completed 17/17 with 410 network files never committed; held_files keeps a root hold on the whole network folder from the first (halted) foundation-init dispatch

Source: Tamdoma/tamdoma-framework#802
URL: https://github.com/Tamdoma/tamdoma-framework/issues/802

Origin repo: MDConsultingNY/rejuvenations-boutique-medspa

Unverified intake.

## Observation

satellite-network-v2 for network `rejuvenations-nortonville-ky-2026-11` reached `phase: completed` (`current_phase_index: 17`, last commit `satellite-network-v2: network-deploy done (17/17)`). `git status` still showed 77 entries under `seo/satellite-network/<network_id>/`. Committing them by hand produced 410 files and 33,129 insertions. They included all five sites' `04-content` and `05-design-system`, `00-network` homepage-design files, `_content-manifest.yaml` and `unit-outcomes.json`.

There is no `foundation-init done` commit in history. All other phases have one.

After completion, `.spec/workspaces/seo/orchestrator/.hook-state.json` `held_files` still holds one entry:

```
"seo/satellite-network/rejuvenations-nortonville-ky-2026-11": {"kind": "root", "reason": "commit pending at phase close", "step": "foundation-init", "skill": "arch-plan-satellite-network", "commit_key": "dispatch:.spec/workspaces/seo/orchestrator/handoffs/foundation-init-rejuvenations-nortonville-ky-2026-11.json:1795174157076"}
```

That commit key names the first foundation-init handoff. That dispatch halted because `cf_hosting_pool` was empty. The rerun `foundation-init-...-r2.json` passed. Hook notices during later phases also listed "changed since baseline: untracked — 95 paths ... (step content-review)" and "dirty-tracked — 4 paths ... (step network-review-verify)" as held.

## Location

`.claude/hooks/infrastructure/hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords` / `stageDeletedDispatchFiles` (~818-871); step commits at phase close.

## Reproduction

Seen once. Shape: the first dispatch of foundation-init halts, a retry handoff passes, and the walk continues to completion.

## Expected behavior

Every file a passing step writes is committed by phase close. A halted attempt superseded by a passing retry leaves no hold that outlives the blueprint.

## Urgency

The work of a whole network can be left uncommitted and unpushed after the blueprint reports completion. Workaround: `bun .claude/hooks/scripts/held-files.ts`, then commit by hand.

## Suspected cause

When a phase closes, `deleteBlueprintPhaseRecords` deletes the phase's dispatch records and calls `stageDeletedDispatchFiles` with reason "commit pending at phase close". For a record whose outputs are unproven, that stages a `kind: root` hold on the declared root. The halted first foundation-init dispatch declared the whole network root, so a root hold on all of `seo/satellite-network/<network_id>` was staged, and nothing released it. Later step commits appear to have left out files under that root.
Whose view: agent.
Files read: hook-state-checkpoint.ts (818-880), `.hook-state.json` `held_files`, git log.
Not inspected: the step-commit code that consults `held_files`. Why content-review's 95 untracked paths were held separately.
Related reports: Tamdoma/tamdoma-framework#293 (closed; failed-attempt pages held forever, similar recurrence shape), #580 (closed; purchase records uncommitted), #699 (closed; held list size). Searched Tamdoma/tamdoma-framework, all states, "held", "commit pending phase close", "foundation-init held", limit 5-6.

## Source: Tamdoma/tamdoma-framework#836

# Handoff path check rejects Astro catch-all route files like [...home].astro as path traversal

Source: Tamdoma/tamdoma-framework#836
URL: https://github.com/Tamdoma/tamdoma-framework/issues/836

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, final-audit dispatch, 2026-11-22.

- A `test-audit-deliverable` handoff listed 363 `deliverable_paths`, the files changed in this walk.
- The pretool hook refused it (`handoff-schema-invalid`) on 10 entries, all Astro catch-all route files: `/website/src/pages/[...home].astro`, `[...industry].astro`, `[...location].astro`, `[...service_location2].astro` to `[...service_location6].astro` and similar.
- Message: "path traversal (..) not allowed". None of these paths leaves its folder. The three dots of Astro's rest-parameter syntax contain the substring `..`.
- The skill never started. Any handoff that names a dynamic Astro route file is refused the same way.

## Location

`.claude/hooks/infrastructure/path-security.ts:54-56`:

```ts
if (inputPath.includes('..')) {
  return `Invalid path for input ${key}: path traversal (..) not allowed`;
}
```

## Reproduction

1. Put `/website/src/pages/[...home].astro` in any path input of a handoff.
2. Dispatch it. The pretool hook refuses it.

Always, for every file of a dynamic Astro route.

## Expected behavior

Only a `..` path segment counts as traversal. Astro route file names that dev-build-astro itself generates pass.

## Urgency

Medium. It blocks audits, deploys and any skill handed the changed-file list of an Astro site with template routes. Workaround: replace the files with their folder (`/website/src/pages/`).

## Suspected cause

- Supported hypothesis (agent): a substring test stands in for a segment test. A check on the resolved path staying under the project root would remove the whole class.
- Files read: `path-security.ts`, the refusal text in the dispatch report.
- Not inspected: other callers of `validatePathSecurity`.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, queries "path traversal catch-all" and "path-security.ts", limit 5.

## Source: Tamdoma/tamdoma-framework#848

# A forked test-audit-deliverable run finished its review but wrote no log and no QA report, so the completion hook recorded a killed run

Source: Tamdoma/tamdoma-framework#848
URL: https://github.com/Tamdoma/tamdoma-framework/issues/848

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

Buffalo Exterminators, 2026-11-23, mini-blueprint 86f6ed0f. Two `test-audit-deliverable` runs were dispatched in parallel on Sonnet, each through its own handoff and log path:

- `239a9716-9751-419e-a4ff-041ce6936300` (audit-missed) wrote its log (`result: DONE`) and its QA report `qa-reports/2026-11-23-write-content-audit-missed.md`.
- `dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea` (audit-quality) forked, read about 940 changed values, and returned 10 findings (5 High) in its reply. It never created `outputs.log_path` or a QA report. Nothing under `.spec` names `dbdc902c` except the handoff JSON.

The completion hook reported:

```
Skill test-audit-deliverable blocked: NO_LOG — file: /.spec/workspaces/website/logs/testing/test-audit-deliverable/2026-11-23-dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea.md, field: outputs.log_path — killed run: no log on disk
```

The audit's findings survive only in the calling agent's chat output. The phase has no durable record, and the walk would need a paid rerun to get one.

## Location

- `.claude/skills/test-audit-deliverable/SKILL.md:179` (Step 0 names `handoff.outputs.log_path` as required)
- `.claude/hooks/posttool/skill-completion.ts:285-304` (the killed-run branch that fired)

## Reproduction

1. Dispatch two `test-audit-deliverable` handoffs at the same time, each with its own `outputs.log_path`, with objectives that end "Repair nothing" and do not say "write the log before replying".
2. One of the two forked runs returned findings with no log.

Frequency: 1 of 2 runs here. Not provided whether it repeats without the parallel run.

## Expected behavior

Every forked audit run writes `outputs.log_path` and its QA report before it returns, whether it runs alone or beside another run of the same skill.

## Urgency

Medium. A full audit's cost is spent and its record is lost, so a checkpoint decision rests on chat text. Workaround: put "You must write the log at outputs.log_path before replying" in the objective (the #731 workaround) and avoid two parallel runs of one skill.

## Suspected cause

- No supported hypothesis. The hook keys completion by the Skill call's own `args` path (`posttool-skill.ts:84`, `:105-108`), so it read the right handoff and correctly saw no log. The defect is in the forked worker skipping its log, as in #731. Whether the parallel run plays a part is not shown.
- Whose view: agent.
- Files read: `skill-completion.ts`, `posttool-skill.ts`, `test-audit-deliverable/SKILL.md`, the two handoffs, the one written log.
- Not inspected: the forked worker transcript for `dbdc902c`; it would show whether the worker tried to write the log and was refused.
- Related reports: Tamdoma/tamdoma-framework#731 (closed; write-content forked apply-change runs skipped their log in 3 of 6 runs, the same symptom in another skill, so its fix did not reach this skill). Searched Tamdoma/tamdoma-framework, all states, queries "NO_LOG killed run", "parallel same skill log" and "completion wrong handoff", limit 5.

## Source: Tamdoma/tamdoma-framework#854

# rendered-review-verify writes its log only on success, so an ordinary PHOTO_REPAIR_REQUIRED halt is recorded as "NO_LOG ... killed run"

Source: Tamdoma/tamdoma-framework#854
URL: https://github.com/Tamdoma/tamdoma-framework/issues/854

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

On network `gill-aesthetic-lodi-ca-2026-11`, the `network-review-verify` gate halted normally with `HALT: PHOTO_REPAIR_REQUIRED`. For r5, for example: `HALT: PHOTO_REPAIR_REQUIRED: home photos converge`, `change=site-1,site-10`. The worker reported the halt and that "It wrote no repairs envelope, no STATUS and no gate log". The completion hook recorded the dispatch as a crash:

```
Skill test-audit-satellite-network blocked: NO_LOG — file: .../2026-11-18-network-review-verify-gill-aesthetic-lodi-ca-2026-11-r1.md, field: outputs.log_path — killed run: no log on disk
```

The same notice is in the session transcript for r4. The log folder holds logs for r2, r3, r6 and r7 and none for r1, r4 and r5.

## Location

Blueprint `satellite-network-v2`, phase `network-review-verify`. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (log write after the STATUS render, around lines 1326-1352; `main` around 1369); `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (input description and process step 6).

## Reproduction

1. Reach `network-review-verify` with a variety finding whose `homepage_photos.call` is converged.
2. Dispatch `test-audit-satellite-network` with route `rendered-review-verify`.
3. The script exits 1 with the halt and `outputs.log_path` does not exist.

Frequency: NO_LOG notice seen for r1 and r4. No log on disk for r1, r4 or r5.

## Expected behavior

A gate halt is recorded as that halt, with its code, and not as a killed run.

## Urgency

Moderate. The halt reason exists only in the worker's reply and no durable record of a failed gate round remains. The notice points the orchestrator at a crash. No workaround used: the orchestrator followed the halt text in the worker's reply.

## Suspected cause

The script writes `outputs.log_path` only after the envelope and STATUS succeed. A thrown halt reaches `main().catch`, which prints it and exits 1. The phase file says the script writes the log and "the worker writes no second log", so on a halt nothing writes it. `prepare-rendered-review.ts` in the same folder carries a comment that it writes the dispatch log on every exit.

Whose view: agent.

Files read: the files under Location, the session transcript notices, the log folder. `verify-rendered-review.ts` and `rendered-review-verify.md` were read on this repo's `main` at 093980a491389ecea929508622a8f7195a79c978, which still writes the log only on success.

Not inspected: the completion hook's classification code, and the full `prepare-rendered-review.ts` exit paths. A later log write by the worker would disprove it.

Related reports: Tamdoma/tamdoma-framework#848 (open; same "killed run" notice from test-audit-deliverable, where the worker finished its review but skipped its log, a different mechanism); Tamdoma/tamdoma-framework#731 (closed; write-content workers skipping their log). Searched Tamdoma/tamdoma-framework, all states, "NO_LOG halt", "killed run no log", "PHOTO_REPAIR_REQUIRED", limit 6, plus the account's own reports since 2026-11-16, limit 60.

## Source: Tamdoma/tamdoma-framework#858

# network-build worker waits with a background pgrep loop that matches its own command line, so the shell never ends and the finished build cannot close

Source: Tamdoma/tamdoma-framework#858
URL: https://github.com/Tamdoma/tamdoma-framework/issues/858

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11` (release 9c8aae0f4, 2026-11-18), the `dev-render-satellite` network-build r2 worker ran `run-sites.ts`. About 3 minutes in, it started this as a background shell:

`until ! pgrep -f "run-sites.ts --network everis-milpitas" >/dev/null; do sleep 5; done; cat <output file>`

The build finished and the worker handed back DONE at 00:46:52Z. The loop kept running because the pattern matches the loop's own command line. The phase stayed at `network-build`, and `recheck-completion.ts --step network-build` printed `unresolved: background shell bhdvg797j still running`. After TaskStop on that shell at 00:49:01Z, the completion closed and the phase advanced.

## Location

- `.claude/skills/dev-render-satellite/subroutines/phases/run.md`
- `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

From another worker wait on a build with `pgrep -f` on a string that is part of the wait command. Seen once. Later build handoffs carried a hand-written warning.

## Expected behavior

A network build that finished and handed back DONE closes its phase without the operator finding and stopping a leftover wait shell.

## Urgency

Medium. The blueprint stalls with no visible cause until someone reads the recheck output. Workaround: TaskStop the named shell, then rerun recheck-completion.

## Suspected cause

The build runs for minutes, and a search of dev-render-satellite's SKILL.md, subroutines and kit at upstream main 093980a491 for background, timeout, foreground and pgrep finds no guidance on waiting for `run-sites.ts`, so the worker invents its own wait. Completion waits for open background shells, so one that can never end holds the phase.
Whose view: agent.
Files read: run.md and search hits from upstream ref 093980a491; the header of the installed recheck-completion.ts (installed copy, not verified against upstream); the worker transcript.
Not inspected or would disprove: the open-shell logic in the completion hooks.
Related reports: Tamdoma/tamdoma-framework#514 (closed, record kept ended background shells as running), #534 (closed, dispatch killed mid-run by a session restart), #567 (closed, harness-ended child left a Bash open), #803 (open, build hang from missing node_modules). In this case the shell really was still running. Searched Tamdoma/tamdoma-framework for "run-sites wait", "pgrep", "background wait", "build hung", "stuck phase background shell", "still running shell", all states, limit 5-6.

## Source: Tamdoma/tamdoma-framework#859

# Next-phase dispatch is admitted while the current phase is still open, then completes as passed without advancing, so the phase has to be run a second time

Source: Tamdoma/tamdoma-framework#859
URL: https://github.com/Tamdoma/tamdoma-framework/issues/859

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11` (release 9c8aae0f4, 2026-11-18), the state file said `phase: network-build` (index 10) because the build's completion was still held by a background shell. The worker had already handed back DONE. The orchestrator dispatched `review-prep` r2 at 00:46:57Z, in the same message as its phase check. The Skill call was admitted. The run captured all 5 sites, exited 0 and was reported as "passed" at 00:48:34Z. The phase was still `network-build`.

When the build completion closed, the phase moved to `review-prep`. `recheck-completion.ts --step review-prep` then refused with `completion already passed`, so the passed r2 run could not advance the phase. The same work was dispatched again as r3.

## Location

- `.claude/hooks/validation/validate-phase-sequence.ts` (about lines 664-692, DONE log evidence)
- `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

Hold a phase open after its worker wrote a DONE log (for example with a leftover background shell), dispatch the next phase, let it pass, then close the first phase. Seen once.

## Expected behavior

A dispatch for the next phase is either refused while the current phase is open, or its passed completion still advances the phase once the earlier phase closes.

## Urgency

Low to medium. One full extra capture run, and nothing tells the operator why the phase did not move. Workaround: dispatch the phase again under a new handoff id.

## Suspected cause

`validate-phase-sequence.ts` admits the next slot when a DONE log exists for the current phase ("Next slot allowed: DONE log exists for current phase"), while phase advancement waits for that phase's completion record. The next phase's completion then settles as passed against a state that is still one phase behind, and a settled completion is not replayed. The orchestrator dispatching before reading its own phase check contributed.
Whose view: agent.
Files read: validate-phase-sequence.ts (search hits) from upstream ref 093980a491; the header of the installed recheck-completion.ts (installed copy, not verified against upstream); the session transcript.
Not inspected or would disprove: the completion code that decides whether a passed step advances, and the admission record for this dispatch (the admission branch is inferred from the code).
Related reports: Tamdoma/tamdoma-framework#680 (closed, next phase refused after accepting a residue), #765 (closed, superseded network-deploy attempt); different mechanisms. The shell that held the build is reported separately as the network-build pgrep wait. Searched Tamdoma/tamdoma-framework for "phase advance", "phase mismatch dispatch", "handoff phase", "skill dispatched before", "review-prep phase", all states, limit 5-6.

## Source: Tamdoma/tamdoma-framework#862

# rendered-review-verify halts on photo findings before writing design requests, so phone-header defects found in review round 1 were not routed until round 5

Source: Tamdoma/tamdoma-framework#862
URL: https://github.com/Tamdoma/tamdoma-framework/issues/862

Origin repo: MDConsultingNY/vein-center-doctor

Unverified intake.

## Observation

On network `vein-center-clifton-nj-2026-11`, the round-1 rendered-review log already listed `design` findings, including header toggles overflowing at 360px on several sites. The gate halted `PHOTO_REPAIR_REQUIRED` after each of rounds 1 to 4: one off-topic photo, then home photos converging on sites 2/3/5/7, then 2/3, then 4/5. Each halt wrote no repairs and no design requests. Rounds 2 to 5 listed the same kind of header findings again. Only after round 5, with the photo halts clear, did the gate write design requests for 7 sites. Those repairs then needed another rebuild and review.

## Location

Blueprint `satellite-network-v2`, phase `network-review-verify`. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (`mergeReviewFindings` near line 640, home-photo halt near line 1117, design-request merge after it).

## Reproduction

1. Have a rendered review with both a failing photo verdict or converged home photos, and `design` findings.
2. Run `network-review-verify`.
3. It halts on the photo. The design findings produce no request.

Frequency: 4 halts in a row on this network.

## Expected behavior

Findings already recorded by a review are reported or routed together, so one repair round can address them.

## Urgency

Moderate. Each photo halt cost new photos, a rebuild, review-prep (about 3 minutes) and two review batches while the known design defects waited. No workaround used.

## Suspected cause

Supported hypothesis: `mergeReviewFindings` throws `PHOTO_REPAIR_REQUIRED` at the first failed site with a photo failure, and the converged-home-photo check throws before the design-request merge. The phase file documents that ordering ("runs ... before any merge or design write"), so it is designed, and its cost is that design findings stay unrouted. The entry-photo halt also precedes the convergence check, so the two photo problem types cannot be reported in one run. Contributing: the convergence pairs in rounds 3 and 4 (2/3, 4/5) involved replacement photos the agent chose.

Whose view: agent.

Files read (installed consumer copies of cddfcc1, not the destination source): `verify-rendered-review.ts` in part, `subroutines/phases/rendered-review-verify.md`, and the rendered-review logs for rounds 1 to 5.

Not inspected or would disprove: whether a photo change can invalidate a design finding often enough to justify the order.

Related reports: Tamdoma/tamdoma-framework#854 (same halt, but about the missing log), #715 (closed, origin of the home-photo check). Searched Tamdoma/tamdoma-framework for own reports since 2026-11-21 (limit 50) and by keyword "PHOTO_REPAIR_REQUIRED", "rendered-review-verify halts", "design findings photo", "home photo converge", "review rounds masked", all states, limit 6.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
