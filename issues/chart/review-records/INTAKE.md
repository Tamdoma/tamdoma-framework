# Intake: review-records

## Scope

Each satellite review fact (review envelope path, repair count, finding kinds, phase outcome and assigned account per site) is derived once, so the writer, gate log, parser, approval step and STATUS.html agree, and the review-records tests pass on main.

Split by A at the opening map, 2026-11-12 (slots/map-merged.md, split round 1a): Tamdoma/tamdoma-framework#616 (photo verdict reuse) moved whole, with its verbatim source, to issues/chart/photo-verdict/INTAKE.md, because it waits on needs row N4 and this chart must not.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#611
- GitHub: Tamdoma/tamdoma-framework#589
- GitHub: Tamdoma/tamdoma-framework#610
- GitHub: Tamdoma/tamdoma-framework#614
- GitHub: Tamdoma/tamdoma-framework#615
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#611

# parseSiteReviewValue rejects every 'assignment' finding kind: 23 satellite-review-records tests red on base

Source: Tamdoma/tamdoma-framework#611
URL: https://github.com/Tamdoma/tamdoma-framework/issues/611

Origin repo: Tamdoma/tamdoma-framework

## Observation

`bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` fails 23 of 42 tests on base SHA 9844951c892c14fa96bb97c34b779f97b15747b6 (the replan-walk leaf's `AKROGON_BASE`, current `origin/main` tip at the time), and identically on head 8249e15a2616e065f5bd1687e3a2913024f0d05e whose diff does not touch the parser or its kind list.

Every failing test feeds `parseSiteReviewValue` a finding with `kind: "assignment"`. The parser halts `SITE_REVIEW_INVALID: findings[0].kind: unknown kind "assignment"` at `.claude/skills/_shared/libraries/satellite-review-records.ts:387` (the `parseFinding` kind check) before reaching the assertion each test sets up — including the negative tests that expect `findings[0].profile` refusals.

## Suspected cause

`parseFinding`'s kind whitelist in `satellite-review-records.ts` does not include `assignment`, while `satellite-review-records.test.ts` (~L174-213) and the review flow it encodes treat `assignment` as a first-class judged finding kind carrying a `profile`. Either the kind list lost `assignment`, or the tests encode a kind the parser never admitted. Suspected, not confirmed.

## Command and scope

`bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` run at the repo root of the framework checkout. Failing file: `.claude/skills/_shared/libraries/satellite-review-records.test.ts`; failing code path: `.claude/skills/_shared/libraries/satellite-review-records.ts` `parseFinding`.

## Result

- Base run at 9844951c89: 19 pass / 23 fail.
- Head run at 8249e15a (same command, leaf diff present): 19 pass / 23 fail — identical failure set.
- Retry on the leaf head: red, same 23 tests (run via `akrogon run-check --name walk-review-records`, exit 1).
- Kept logs: `/home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-walk-review-records-1794427477518-2758827.log` (head run); base run output confirmed by detached-HEAD checkout at 9844951c89.

Filed by implement-issue leaf `replan-walk` (child of `predeploy-replan`) as a base red outside `checks`, per the lifecycle known-red filing rule. Unverified intake.

## Source: Tamdoma/tamdoma-framework#589

# network-review-verify writes repairs.json under 08-review/_variant-review/ when the handoff has no outputs.report_dir, and admin-satellite-approve halts SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID

Source: Tamdoma/tamdoma-framework#589
URL: https://github.com/Tamdoma/tamdoma-framework/issues/589

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

On network `younger-you-sacramento-2026-11`, a `network-review-verify` (test-verify) handoff without `outputs.report_dir` wrote its review envelope (`repairs.json`) under `seo/satellite-network/<network>/08-review/_variant-review/`. `admin-satellite-approve` then failed in `resolve-gate.ts` with `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID`, because it reads the envelope from `08-review/repairs.json`.

## Location

- Writer: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (~line 953) writes `repairs.json` into `gateRunDir(gateHandoff)`.
- Path derivation: `.claude/skills/_shared/scripts/gate-repairs.ts` `gateRunDir` (~lines 247-262): `outputs.run_dir`, else `outputs.report_dir`, else `<outputs.deliverable_dir>/_variant-review`, else `dirname(log_path)/<id>`.
- Reader: `.claude/skills/_shared/libraries/satellite-review-records.ts` `reviewEnvelopePath` (line 144-145) is fixed at `<networkRoot>/08-review/repairs.json`, used by `parseReviewEnvelope` and called from `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `envelopeForApproval`.
- Docs: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` line 18 says `outputs.report_dir` "should name <network_root>/08-review". `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (rows for `satellite-v2-rendered-review-verify-handoff` and `satellite-v2-verify-gate-status`) does not mention `report_dir`.

## Reproduction

1. Run a satellite-network-v2 `network-review-verify` gate with a handoff whose `outputs` has no `report_dir` and no `run_dir` (a `deliverable_dir` is set).
2. Run `/admin-satellite-approve`.
3. It halts `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID`. Seen once, on this network.

## Expected behavior

The envelope the verify gate writes is the one the approval step reads, whatever the handoff `outputs` contain.

## Urgency

Blocks approval at the network-human-gate. Workaround: copy the envelope from `08-review/_variant-review/repairs.json` to `08-review/repairs.json`, and set `outputs.report_dir: seo/satellite-network/<id>/08-review` in later verify handoffs.

## Suspected cause

Supported hypothesis (agent, from the reporter's statement and file reads): the writer and the reader derive the envelope location independently. The writer follows the handoff `outputs` fallback chain, and the reader hardcodes `08-review/repairs.json`. The two agree only when the handoff sets `report_dir` (or `run_dir`) to `<network_root>/08-review`. The subroutine doc says `report_dir` "should" be set, and the blueprint handoff rows do not mention it, so an orchestrator that omits it gets the `_variant-review` fallback with no warning.

Files read: the five paths above, in the consumer copy. These are not the destination source. The handoff the orchestrator actually wrote on this network was not inspected here.

Not inspected: whether a handoff-schema hook or template is meant to require `report_dir`. A case that would disprove this: a handoff that set `report_dir` to `08-review` and still wrote elsewhere.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 30), "report_dir review envelope" (limit 10, empty), "_variant-review" and "network-review-verify" (limit 10, no same-mechanism report; #341 and #545 are closed, different defects in closing the same phase).

## Source: Tamdoma/tamdoma-framework#610

# network-review-verify gate log stamps "repairs":0 and result DONE while the repairs envelope holds design-blocked rows that hold the gate

Source: Tamdoma/tamdoma-framework#610
URL: https://github.com/Tamdoma/tamdoma-framework/issues/610

Origin repo: MDConsultingNY/ankle-and-foot-surgery-llc

Unverified intake.

## Observation

On network `ankle-foot-elk-grove-il-2026-11`, gate run `review-verify-ankle-foot-elk-grove-il-2026-11-r4` (2026-11-10) wrote `08-review/repairs.json` with 3 `repairs` entries (`judgment: design-blocked`, `producer: operator`: site-8 menu fade, site-6/site-10 same design). It also wrote `00-network/homepage-design-blocked.json` with 3 rows. The gate log at `.spec/workspaces/seo/logs/testing/test-audit-satellite-network/2026-11-10-review-verify-ankle-foot-elk-grove-il-2026-11-r4.md` ends:

```
result: DONE
coverage: complete
---
{"status":"completed","gate":"network-review-verify","gate_handoff_id":"review-verify-ankle-foot-elk-grove-il-2026-11-r4","repairs":0}
```

The worker flagged the mismatch itself: "Anyone reading the log alone could think the gate passed." `advance-phase` would refuse the gate while the envelope held those rows.

## Location

`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`:
- line 1120: the envelope gets `repairs: [...repairs, ...designRepairs]`
- line 1208: the log stamp writes `repairs: repairs.length`, which leaves out `designRepairs`

## Reproduction

1. Run `network-review-verify` on a network where a `same_design` pair or a failed site `design` finding has no design repair left (`repairs_used >= DESIGN_REPAIR_ALLOWANCE`).
2. The envelope `repairs` list is non-empty with `design-blocked` rows.
3. The gate log stamp reads `"repairs":0` with `result: DONE`.

Seen once in this network. Any gate whose only repairs are design rows will show the same.

## Expected behavior

The log stamp counts every envelope repair, or otherwise shows that the gate is held, so the log and the envelope agree.

## Urgency

Low to medium. An operator or agent reading only the log treats a held gate as passed. Workaround: read `08-review/repairs.json` directly.

## Suspected cause

Agent view: the stamp is computed from the local `repairs` array before `designRepairs` (the design-request and design-blocked rows from the variety and design-finding merge) are appended into the envelope.

Files read: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (lines 1110-1125, 1195-1212), `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (merge and gate hold, steps 4-5).

Not inspected: whether the hook that closes the gate reads the stamp or the envelope.

Related reports:
- Tamdoma/tamdoma-framework#545 and #341 (closed): other mismatches between the gate log and the gate result, different causes.
- Searched Tamdoma/tamdoma-framework, all states, queries "design-blocked", "operator repairs stamp", "repairs 0 envelope", "repairs stamp", limit 4.

## Source: Tamdoma/tamdoma-framework#614

# cast-satellite-status-report shows a stale halt when a later network-wide run (site_id null) completed the phase: the #92 fix only compares entries with the site's own site_id

Source: Tamdoma/tamdoma-framework#614
URL: https://github.com/Tamdoma/tamdoma-framework/issues/614

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

On network `new-beauty-st-johns-fl-2026-11` (`satellite-network-v2`, 15 sites), the pre-gate and later STATUS.html showed site-15 with "Resolve halt reason" and an old error. The ledger `halt_reason` was null and every later phase passed.

The ledger `phase_log` for `network-plan` holds two entries:

- `{"site_id":"site-15","status":"failed","at":"2026-11-10T13:14:01.961Z"}` (INSUFFICIENT_AUTHORITIES)
- `{"site_id":null,"status":"completed","at":"2026-11-10T13:25:55.746Z"}` (network-wide rerun)

## Location

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` `gatherSite`, line 223: `ledger.phase_log.filter((entry) => entry.site_id === site.site_id)`
- Rendered through `verify-rendered-review.ts` (`runPerNetwork`) at `network-review-verify`, and through `dev-cf-pages-deploy` `run-network.ts`

## Reproduction

1. Put a failed per-site entry and a later completed entry with `site_id: null` for the same phase in a ledger.
2. Render STATUS.html. The site shows the old error and "Resolve halt reason".

Seen once, on site-15.

## Expected behavior

A later network-wide completion of a phase replaces an earlier per-site failure of that phase, so the report shows no halt.

## Urgency

Low to medium. The page the operator reads at the human gate shows a halt that does not exist. Workaround: check the ledger `halt_reason` by hand. A local patch that also counts `site_id === null` entries passes `test/run-fixtures.ts`, but it makes `framework:update` stop on a local edit.

## Suspected cause

Supported hypothesis: the #92 fix takes the latest entry per site and phase, but only among entries whose `site_id` equals the site's. Network-wide reruns log `site_id: null`, so they never supersede a per-site failure.
Whose view: agent.
Files read: `gather-network-state.ts` lines 215-245 and 327-329 (`nextAction`), and the ledger `phase_log`.
Not inspected: whether other phases log network-wide entries with `site_id: null` that should not clear site failures.
Related reports: Tamdoma/tamdoma-framework#92 (closed; fixed the first-failure-wins case, this is the remaining network-wide case). Searches: "gather-network-state" and "status report account" (state all, limit 8), plus the filing account's issues from the last two days. None cover this case.

## Source: Tamdoma/tamdoma-framework#615

# Pre-gate STATUS.html shows no assigned Cloudflare account per site, though satellite-network-v2 says it does, so the operator approves domain@account pairs the page never shows

Source: Tamdoma/tamdoma-framework#615
URL: https://github.com/Tamdoma/tamdoma-framework/issues/615

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

At `network-human-gate` for `new-beauty-st-johns-fl-2026-11` (`satellite-network-v2`, 15 sites on 15 Cloudflare accounts), the pre-gate STATUS.html showed each site's planned domain but no hosting account. `/admin-satellite-approve` then recorded `purchase_approval` with a site-to-domain@account pair per site. The operator approved pairs that the page did not show.

## Location

- Blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md` line 119: "`network-review-verify` writes the pre-gate STATUS as part of its gate run, including each site's planned domain name and assigned account."
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` line 239: an account appears only in `deploy_summary`, read from `09-deploy/deploy_log.json`, so it is absent before deploy.
- `verify-rendered-review.ts` renders the pre-gate page through `runPerNetwork`.

## Reproduction

1. Reach `network-human-gate` on any network with `infrastructure.cf_hosting_pool` or `per_site_overrides` hosting labels.
2. Open STATUS.html. No per-site account is shown.

Seen on every site of this network.

## Expected behavior

The pre-gate STATUS shows each site's assigned account next to its planned domain, as the blueprint states.

## Urgency

Medium. The operator cannot check the billing account per domain on the approval page. Workaround: read the config's hosting pool or the ledger `purchase_approval` by hand.

## Suspected cause

Supported hypothesis: the status gatherer has no field for the planned or assigned account. It derives an account only from the deploy log.
Whose view: agent.
Files read: `gather-network-state.ts` (`SiteState` fields, `gatherSite`), blueprint lines 117-120, `verify-rendered-review.ts` lines 8 and 68-69.
Not inspected: `render-site-table.ts` and `render-per-site-card.ts` beyond a grep for "account", which found no match.
Related reports: none found. Searches: "status report account" and "gather-network-state" (state all, limit 8), plus the filing account's issues from the last two days.

## Agent findings

Opening map, 2026-11-12, HEAD 07d7438ba6 (slots/map-merged.md, A,B,C,D): every report is still true at HEAD. #611's cause is the reverse of the report's guess: dcf95e7bf8 removed `assignment` and `p2` on purpose and the test file, which no script runs, was not updated. #589 has four readers and three derivations of one path. #610 harms only log readers; the phase close reads the envelope. #614 is also wrong for targeted reruns, because network-plan logs a `site_id: null` completion for a subset. #615 extends to deployed sites: STATUS reads deploy-log fields that the deploy contract does not write.
