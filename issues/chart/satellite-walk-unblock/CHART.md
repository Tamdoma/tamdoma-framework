# Chart: satellite walks close and deploy without hand edits

## Destination

A satellite-network-v2 walk on the framework closes every phase whose work finished, dispatches and closes network-deploy, redeploys a changed live site through an update cycle, keeps network-human-gate for its owning skill, stops asking workers for ids they cannot know, and passes a satellite page when one of up to three Lighthouse runs meets every floor.

Route: lifecycle

## Forks taken

- [Scope and split](forks/scope-split.md): six issues here; #506-#508 to chart renderer-purchase-lane; #512, #518 to chart site-identity; #510 and #516 off route (A's pick, corrected).
- [Dispatch close](forks/dispatch-close.md): trailing hook attachments ignored for terminal; a later terminal stop in ledger order supersedes the suspended snapshot (A's pick).
- [Deploy route and log](forks/deploy-route-log.md): a per-network subroutine and route; one log-facts writer for every deploy script log (A's pick).
- [Live redeploy](forks/live-redeploy.md): republish opens an edit-only update cycle entry and the site stays live; no 09-deploy rename before upload (A's pick, corrected after check).
- [Gate owner](forks/gate-owner.md): a blueprint phase field names the approving skill; the hook checks it before consuming the gate (A's pick).
- [Evidence provenance](forks/evidence-provenance.md): ids become optional and are no longer requested (A's pick).
- [Lighthouse repeat](forks/lighthouse-repeat.md): satellite audit reruns a page up to three times, and the page passes when one run meets every floor; the website gate is unchanged (A's pick, corrected after check).

## Open forks

none

## Fog

## Off route

- #512 and #518 moved to chart site-identity, with forks/site-identity.md as its starting record (fixture re-record cost).

- #510 (pre-#462 networks cannot redraw or rebalance): finite legacy stock, design of a frozen-plan release valve, left open for the next door. B and C dissent (forks/scope-split.md).
- #516 (write-content unit add or retire after content closes): one report, workaround exists, needs a per-unit outcome identity design with outcome-store risk. Left open for the next door. B and C dissent.
- Bounding .hook-state.json size or lock hold time: no measured trace; the repaired replay drains stuck records without it.
- A replace-domain command for already-planned networks (#518 existing stock): finite stock with a recorded workaround.

## Pending steps

none

## Mode record

- mode 2026-11-01T05:55:35Z wA:pMT 4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80: on handed: all new issues (#506-#520, issues/seeds pulled 2026-11-01); consultants B codex wA:p1PH, C pi wA:p1PJ

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane wA:pMT"
- consultant: B codex wA:p1PH and C pi wA:p1PJ, restarted fresh in their existing panes (no loss)
- route: lifecycle
- handed off: transcript-hook-trailers, suspended-stop-supersede, network-deploy-route, deploy-log-facts, republish-update-cycle, gate-approval-skill, optional-evidence-ids, satellite-lighthouse-repeat (issues/open/satellite-walk-unblock, akrogon status valid)
- consultant: leaf writing reviewed by B and C, with two focused rechecks (slots/leaf-review-*.md, slots/leaf-recheck-*.md)
- recorded only: flaky verify tests listed by akrogon flaky (outside the handed list); seeds #510 and #516 kept open (off route)
- friction: peer-restart.ts refused both existing consultant panes because herdr had relaunched them with resume/--session argv; A ran the script's own stop and start steps with empty argv in the same panes
- friction: the opening map asked every fork question, so the blind maps served as fork notes and one rebuttal per peer covered all forks
- friction: credential lookup for the Cloudflare proof was refused by the harness; the token is an operator need for chart renderer-purchase-lane
- usage: chart satellite-walk-unblock - operator wait 43.4 min, operator turns 1; A=108053, C=63978, B=37382 output (USAGE.md)
- pick against recommendation: none (picks against single consultants are recorded in each fork)

Handed off 2026-11-01
