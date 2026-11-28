# Chart: workers-deploy

## Destination

Workers deploy and setup scripts write a dispatch log completion resolves with no agent edit and no failed action leaves a DONE log (#794, framework `workers-dispatch-log/dispatch-log-facts`); bring_up sets the build variables a site declares on its Builds triggers before the first build (#787, `bring-up-build-env/trigger-build-variables`, drafted and held on needs row N3).

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks (verbatim copy; original in issues/chart/verify-red-tests/forks/signposts.md)
- [decision-794](forks/decision-794.md): seed decision #794, taken (operator decision, Ivan Juras, 2026-11-20)
- [lock-corrections](forks/lock-corrections.md): A's picks 1a 2a 3a with dated corrections
- [build-variables](forks/build-variables.md): A's picks 1a 2a 3a with dated corrections
- [n3-proof](forks/n3-proof.md): A's pick 1a (hold #787 on N3)

## Open forks

none

## Fog

## Off route

- SKILL.md wording, the agent reply format (`DONE\nLog: <path>`) and the error-file shape: decision-794 Not in scope.
- `teardown-core.ts` and `generate-persona.ts`: decision-794 Not in scope. `teardown-core.ts` `writeFrameworkLog` does write a bare DONE log file (forks/lock-corrections.md Q3); recorded only.
- Join-mode `build_env`, setup's `writePrepHandoff`, the EmDash lane's prep builders and relaxing `SITE_ENV_FOREIGN_KEY`: forks/build-variables.md Taken.

## Pending steps

none

## Mode record

- mode 2026-11-21T00:37:53Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b9a5eab9-5401-432e-ac52-3915c068c6a7.jsonl: handover 2026-11-21T00:37:53Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/door-reset.log: handed workers-deploy, framework-update-legacy, seo-audit-lane, analytics-tags, live-site-audit (dist-checker-truth: 4 leaves handed off 2026-11-21; composition-contracts held assembly-finalize re-records still wait on needs row N1); consultants B fw-slot-b codex gpt-6.2-astra high (t2tv), D fw-slot-d claude claude-fable-5-2 high (t2tw), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`
- mode 2026-11-21T00:38:49Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9eabf031-6526-4233-bed9-5e8024f265bf.jsonl: continue autopilot (handover 2026-11-21T00:37:53Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`
- consultant: B fw-slot-b codex gpt-6.2-astra high (t2tv); D fw-slot-d claude claude-fable-5-2 high (t2tw); C fw-slot-c agy gemini-4-neon-high high dropped 2026-11-20 for the rest of the session.
- signposts: A — original in issues/chart/verify-red-tests/forks/signposts.md
- consultant: restarted on chart entry 2026-11-21: B t2ty (from t2tv), D t2tz (from t2tw).
- route: lifecycle
- handed off: workers-dispatch-log/dispatch-log-facts (#794); `akrogon status` 2026-11-21 shows it at plan.synthesis
- wait: needs row N3 (Cloudflare: credential names and account of the deploy identity, a trigger the operator names, and a grant for one probe-secret PATCH, its per-key DELETE and an absence GET), status pending — next: on approval, run the probe, record it in forks/n3-proof.md and the leaf's `proofs` and `grants`, then write slots/leaf-drafts/bring-up-build-env/ to issues/open/bring-up-build-env/
- recorded only: destination seed checks 2026-11-21T00:54:53Z and 01:12:32Z: only #787 and #794 match; #650 mentions log-facts but is unrelated
- recorded only: `teardown-core.ts` bare DONE log file (D wanted a seed; autopilot files nothing new)
- pick against recommendation: none
- friction: decision-794 Taken carries no "seed decision from ..." trailer line; left as imported (A never edits a decision's Taken)
- friction: framework main moved 32dda55826 to 23bfdb55d0 during charting; no owned file differs
- friction: the draft design first held an empty decision copy (section extractor stopped at the decision's own `##` heading); caught by B F1 and D W1 before handoff

Handed off 2026-11-21
- 2026-11-25 re-entry (A t1xr, report-owner-sweep N2): probe ran on A's pick offer-test-hub preview trigger (forks/n3-proof.md). C restarted as t3xb (devin/swe-2-1-max hit its rate limit; operator switched C to openai/gpt-6.2-sol in pi); leaf review slots/trigger-vars-review-C.md F1-F6 applied to the draft with slot tags. Held: N3 locked "an operator-named trigger"; the operator's words gave the credentials, not the trigger, so the handoff waits on the operator confirming offer-test-hub (C F5).

