# Intake: review-prep-contract

## Scope

Destination: satellite audit review-prep and post-audit runs follow their own mode contract and produce literal, checkable deliverable paths.

- #359 review-prep inventory entries hold globs, so deliverable verification refuses and the parked digest deadlocks
- #363 review-prep and post-audit validate inputs of other modes, crash with EISDIR and never write the log

## Provenance

- GitHub: Tamdoma/tamdoma-framework#359
- GitHub: Tamdoma/tamdoma-framework#363
- Operator: 2026-10-22 door message

## Source: Tamdoma/tamdoma-framework#359

# test-audit-satellite-network review-prep ends VERIFICATION_FAILED (field obligation) on every run although all outputs exist, because the log inventory lists site-*/08-review/capture/manifest.json as a glob

Source: Tamdoma/tamdoma-framework#359
URL: https://github.com/Tamdoma/tamdoma-framework/issues/359

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

`test-audit-satellite-network` review-prep (route `rendered-review-prep`) ended with this verdict on two runs in a row: `VERIFICATION_FAILED — file: seo/satellite-network/<network>/site-*/08-review/capture/manifest.json, field: obligation`. Both times `prepare-rendered-review.ts` exited 0 (`units=10 handoffs=1`), and all 10 `site-N/08-review/capture/manifest.json` files exist. Both times the worker's log frontmatter `inventory` had one glob entry, `seo/satellite-network/<network>/site-*/08-review/capture/manifest.json`, where it should have listed 10 literal paths.

Each rerun also opens a new batch round with the same units (`08-review/handoffs/rendered-review-r1-b1.json` and `rendered-review-r2-b1.json` differ only in id and log_path).

After the block, the workflow deadlocks:
- The open checker complaint makes verification-gate refuse every skill except a rerun with the same skill and phase. `admin-create-resume-state` was refused: `Checker complaint checker:deliverable-verification:... is unresolved for phase review-prep. Re-run its skill to resolve it.`
- The operator edited the parked review-prep handoff (`user_confirmation.proceed: false`) to tell the worker to list literal paths. The resume-dispatch gate then refused the rerun: `predicate=parked_handoff_digest message=parked handoff digest does not match resume-state artifact`.
- So the only permitted move is rerunning the unchanged handoff, which has repeated the glob both times.

## Location

Blueprint `satellite-network-v2`, phase `review-prep`, skill `test-audit-satellite-network`, route `rendered-review-prep`. Hooks: deliverable-verification, verification-gate, resume-dispatch.

## Reproduction

1. Park the seo workspace in `awaiting_operator_resume` with an armed_gate review-prep handoff, and dispatch review-prep on a 10-site network.
2. The worker writes the per-site capture manifests to `inventory` as one `site-*` glob. The hook blocks with VERIFICATION_FAILED, field obligation. This happened 2 of 2 times.
3. Try `admin-create-resume-state`. It is refused by verification-gate.
4. Edit the parked handoff and rerun review-prep. It is refused by resume-dispatch `parked_handoff_digest`.

## Expected behavior

Not provided by the reporter. At minimum, a review-prep run whose output files all exist should not be blocked by how it wrote its inventory, and an operator should have a path to change the parked handoff after a block.

## Urgency

The review-prep phase can't advance without operator intervention, and every retry leaves an unused batch round behind. A possible workaround is not tried yet: record the complaint as `good enough` with `.claude/workflow/scripts/record-residue-acceptance.ts`, then refresh resume-state and rerun with the edited handoff.

## Suspected cause

Main condition: `obligationSatisfied` in `.claude/hooks/infrastructure/deliverable-verification.ts:238` checks each inventory entry with `fs.existsSync` and does no glob expansion. Nothing tells the worker that entries must be literal. The log-facts contract (`.claude/hooks/infrastructure/log-facts.ts:462`) only says inventory is a "string list of dynamic output paths", and `.claude/skills/_shared/subroutines/logging/execution-log.md:41` doesn't say it either. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:18` describes the output as `<site_root>/08-review/capture/manifest.json ... per site`, which invites a pattern.

Contributing condition: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` only lets a same-skill, same-phase rerun through, and `predicateParkedHandoffDigest` in `.claude/hooks/validation/freshness-predicates.ts:278` refuses a changed parked handoff. Together they leave no allowed path that changes what the worker is told.

Whose view: agent and reporter.
Files read: the files named above, plus `.claude/skills/admin-create-resume-state/SKILL.md` and `.claude/workflow/orchestrator/compact-boundary-resume.md`. All are installed framework copies in the consumer repo, not the upstream source.
Not inspected: how other multi-site skills write their inventory, and whether residue acceptance actually clears both gates.
Related reports: #345 (prepare-rendered-review.ts cuts batch paths at a space, a different defect in the same phase) and #338 (VERIFICATION_FAILED from a missing candidate file, a different cause). Searched Tamdoma/tamdoma-framework, all states, for "inventory glob", "obligation glob", "inventory wildcard", "VERIFICATION_FAILED obligation" and "log-facts inventory" (limit 8 each), plus the filing account's issues since 2026-10-19 (limit 20). None of them cover this.

## Source: Tamdoma/tamdoma-framework#363

# test-audit-satellite-network review-prep (rendered-review-prep route): SKILL.md Step 1 preflight.ts crashes EISDIR and Step 3 post-audit.ts overwrites the phase log with {"status":"post-audit-ok"}

Source: Tamdoma/tamdoma-framework#363
URL: https://github.com/Tamdoma/tamdoma-framework/issues/363

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

`test-audit-satellite-network` SKILL.md Process tells every invocation to run `scripts/preflight.ts` (Step 1) and `scripts/post-audit.ts` (Step 3), and the `validation/preflight` catalog row says "Every audit invocation". The satellite-network-v2 `review-prep` phase (route `rendered-review-prep`) handoff carries only `inputs.network_id`, with no `mode` and no `network_config_path`. On that handoff:

1. `bun .claude/skills/test-audit-satellite-network/scripts/preflight.ts <handoff>` crashes with `EISDIR: illegal operation on a directory, read` from `readJson` (`audit-io.ts:32`), exit 1, instead of a `MISSING_INPUTS` halt.
2. `bun .claude/skills/test-audit-satellite-network/scripts/post-audit.ts <handoff>` exits 0 with no output and overwrites `handoff.outputs.log_path` (the phase execution log with frontmatter `result` and `inventory`) with `{"status": "post-audit-ok"}`.

In the observed run the worker skipped both scripts, citing the dispatch contract, and the phase passed. Item 2 was reproduced by hand afterwards and the log was restored from the worker transcript.

## Location

- `.claude/skills/test-audit-satellite-network/SKILL.md` (Process Steps 1 and 3, subroutine catalog row `validation/preflight`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts:67-70` (`readConfig`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1622-1630` (`postAudit`, `validatePostAudit`)
- Blueprint `satellite-network-v2`, phase `review-prep`, route `rendered-review-prep`

## Reproduction

1. Use a review-prep handoff as the blueprint produces it: `{"skill": "test-audit-satellite-network", "phase": "review-prep", "route": "rendered-review-prep", "inputs": {"network_id": "<id>"}, "outputs": {"log_path": "<log>"}}`.
2. Run `preflight.ts <handoff>`: EISDIR crash, every time.
3. Write the phase log, then run `post-audit.ts <handoff>`: the log is replaced by `{"status": "post-audit-ok"}`, every time.

## Expected behavior

Not provided by the reporter beyond: a worker following SKILL.md on this route should not crash on an unclear error or destroy its own execution log.

## Urgency

A worker that follows SKILL.md literally on review-prep either halts on an unexplained EISDIR crash or wipes its log, which the deliverable-verification hook then reads. Workaround: skip `preflight.ts` and `post-audit.ts` on the `rendered-review-prep` route and run only the route subroutine.

## Suspected cause

Supported hypothesis. Main condition: SKILL.md Process Steps 1 and 3 are unconditional, while `_shared/common-boilerplate.md#dispatch-contract` says a resolved route runs only its route entries, so the two contracts disagree for `rendered-review-prep` (and likely `rendered-review-verify`). Contributing conditions: `readConfig` passes the undefined `network_config_path` to `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts:178`), which resolves to the repo root, so `existsSync` passes and `readFileSync` hits a directory. `validatePostAudit` only checks `mode: per-site` and `network-comparison`, so with no mode it validates nothing, and `postAudit` then `writeJson`s to `outputs.log_path`.

Whose view: both (reporter observation, agent read the code and reproduced).

Files read: `SKILL.md`, `subroutines/phases/rendered-review-prep.md`, `scripts/preflight.ts`, `scripts/post-audit.ts`, `scripts/audit-core.ts` (`runCli`, `preflight`, `postAudit`), `scripts/audit-io.ts` (`readConfig`), `_shared/common-boilerplate.md` (dispatch contract), `_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`), blueprint `satellite-network-v2.md`. These are the consumer's installed copy of framework release 3551dd16, not the destination source.

Not inspected: the `rendered-review-verify` route (same skill, likely same exposure, not run). Whether the inject-context rendering for this route shows Process Steps 1 and 3 to the worker.

Related reports: Tamdoma/tamdoma-framework#90 (closed, same post-audit log overwrite on per-site runs; this report is the same write on a route with no mode, plus the preflight crash), #359 (open, review-prep VERIFICATION_FAILED from a glob inventory, different cause), #345 (closed, prepare-rendered-review.ts path cut at a space, different cause). Searched Tamdoma/tamdoma-framework, states all: "preflight EISDIR", "preflight rendered-review", "test-audit-satellite-network preflight", "post-audit rendered-review", "network_config_path preflight", "post-audit log_path" (limit 8-10 each), plus the filing account's reports since 2026-10-19 (limit 20).

## Source: operator 2026-10-22 door message

/chart-issues Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot.

## Agent findings

Base: main `6a8e5a85b`. Maps and rebuttal: `issues/chart/hook-evidence-integrity/slots/map-merged.md`, `map-B.md`, `map-rebuttal-B.md`.

- #363: `test-audit-satellite-network/SKILL.md:108-126` Steps 1 and 3 should apply only to the modes they validate. `audit-io.ts:67-70` `readConfig` should refuse a missing `network_config_path` with `MISSING_INPUTS`, because `repo-paths/index.ts:117-122` maps a falsy input to the repo root and causes EISDIR. `audit-core.ts:1599-1602` post-audit never writes `outputs.log_path`. (A,B)
- #359: `prepare-rendered-review.ts` should print its concrete produced paths for the log inventory. The refusal at `deliverable-verification.ts:238`/`:248` should name the literal-path rule when an entry holds a glob character, and the `log-facts.ts` and `execution-log.md` contracts state entries are literal. (A,B)
- #359 deadlock: no new re-arm route. A corrected producer lets the same authorized handoff rerun, which `verification-gate-failure.ts:61` permits, and `freshness-predicates.ts:287` keeps rejecting unauthorized parked-handoff changes. (A,B after rebuttal B6)
- The "rerun repeats all work" part of #359 is stale on main, and #363's claim about `common-boilerplate.md:80-92` is overstated. (A,B)
