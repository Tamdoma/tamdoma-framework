# Scope and split

## Question

Q1. Which of the ten destinations does this handoff carry, and how is the work split into charts and issues?

### Carries

- Operator words: least work to fix the most without breaking anything else (INTAKE.md operator source).
- Purchase needs a Cloudflare Registrar Read token for its read-only proof; credential lookup is the operator's (need).

## Findings

See ../slots/map-merged.md Destinations and ranks.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: two charts. This chart carries seven issues under one epic: dispatch-close (#513, #514), network-deploy (#509, #511), live-redeploy (#517), gate-owner (#515), site-identity (#512, #518), evidence-provenance (#519), lighthouse-repeat (#520). #506, #507 and #508 move to their own chart, renderer-purchase-lane, because their read-only Cloudflare proof needs an operator-supplied token and would otherwise hold this whole handoff. #510 and #516 go Off route this pass.

Reason: the seven issues are code-only, need no outside call except one local Lighthouse run, and together drain the stuck-record stock and reopen the last two phases of every satellite walk. #510 is a finite legacy stock (only networks planned before #462; nothing refills it). #516 is one report on another blueprint with a workaround (defer to one full content loop). Both need their own design of a frozen-plan release valve, which carries the highest break risk here: outcome-store identity (LESSONS 2026-10-18) and draw seeds (site-draws.ts:682).

Rejected: all ten in this handoff (B, C), because it would tie seven small fixes to two large designs. Top five only, because live-redeploy, site-identity and evidence-provenance are each one small leaf.

Standing dissent: B wants #510 and #516 kept as concrete separate handoffs, not dropped (map-rebuttal-B.md). C wants them on this chart, sequenced last, so one release valve is designed with #518 (map-rebuttal-C.md). Both stay open as seeds for the next door. C ranks dispatch-close below purchase, gate and deploy for break risk. Order does not matter here because the leaves run in parallel.

Correction 2026-11-01, A's pick under autopilot: site-identity (#512, #518) moves to its own chart, site-identity. The satellite fixture network draws every persona fresh inside test:satellite-fixture-network, which runs in the cheap check on every merge (package.json:208; fixture README :47). Its committed recordings carry the drawn names: sites/site-1/04-content/chrome.json, the built dist, and the paid homepage-chain recording transcript. So the working_title default changes fixture names and forces re-recording, which may include paid model runs that need an operator grant. Kept here, that grant would hold all six other issues. This chart now carries six issues: dispatch-close, network-deploy, live-redeploy, gate-owner, evidence-provenance, lighthouse-repeat. The site-identity fork's picks and corrections carry to that chart as its starting record.
