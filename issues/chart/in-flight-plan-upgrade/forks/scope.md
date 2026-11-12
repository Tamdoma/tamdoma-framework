# Scope: what this chart delivers

## Question

Q1. What does this chart deliver, now that the lock the intake blamed does not apply to never-deployed sites?

- 1a One supported "replan before first deploy" route, built on the existing plan run. First a free proof on a copied fixture shows which first-build cases fail today: a site with a predeploy repair cycle, a domain change after planning, content already written. The chart then fixes only the failures the proof shows and states what must be redone after a replan. No converter code.
- 1b A converter step, as the working statement says: one transform per old shape to the current shape, with a plan version marker.
- 1c Close the chart with the finding recorded and no work. Open reports stay their own reports.

Q2. The operator's words are "a live network stays as it is". Where does live start?

- 2a Whole network. Once any site of a network was deployed, or a deploy has started, this route never replans any site of that network.
- 2b Per site. A deployed site is never touched. Its never-deployed siblings in the same network can still be replanned, with the deployed sites as fixed reservations.
- 2c Earlier. An approved site is never replanned, deployed or not.

Q3. Two open reports touch this ground: #592 (a planned site's domain is changed and old hosts stay in its schema file) and #583 (the planner picks each site's topics at random, and the planned network cannot be replanned onto a better pick). What happens to them?

- 3a #592 becomes work of this chart. #583 stays its own report and is added to the end of this session's chart list.
- 3b #592 becomes work of this chart. #583 stays an open report, not charted this session.
- 3c Both become work of this chart.
- 3d Neither. Both stay open reports, not charted here.

Reshaped 2026-11-11 after the exchange: the first version (3a #592 joins and #583 stays its own report, 3b both join, 3c neither) did not say whether the session charts #583. Both slots picked "#592 joins, #583 separate" on the first version. The session's chart list is the operator's, so the round asks 3a against 3b.

### Carries

- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. Cheap paid tests are allowed with approval per call. This repo only. Every win found is charted (7b). A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks.
- Binding, operator 2026-11-10 (split answer 2b): a network still being built must be able to receive fixes. A live network's recorded plan is never rewritten.
- Needs: N1 paid proof budget USD 15 for the whole session, each paid call named to the operator first. About USD 2.30 to 4 of it is committed to writer-checker-rule-source.
- Earlier locks: frozen personas, identities and allocations of served networks stay (satellite-plan-fit, replan). Maintenance on a recorded network reads the recorded pages (recorded-plan-fit). A no-cycle replan binds the pages it will emit and re-derives the link plan pair (link-plan-drift). Configs stay byte-identical, hashes and seeds hold (satellite-config-evolution). No auto-repin of renderer versions (site-package-check).
- Lessons: stored plan values are drift-locked, fix at the consumer (2026-10-29). Staged pool bytes drift sibling draws (2026-10-24).
- Related fork paths: none in this chart yet. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/scope-A.md, slots/scope-B.md, slots/scope-merged.md, slots/scope-rebuttal-B.md. A and B picked 1a, 2a and "#592 joins, #583 separate" independently.

Research, all tier better-than-training unless marked (inspected code, closed leaf contracts and one free local probe, 2026-11-11):

- Q1. `network-plan.ts` `checkDrift` is called only when the site has a deployed snapshot (`planSites`, `state.snapshot !== null`, A read). A plan rerun with no update cycle stages and renames all seven plan files of every site (A read). B's free scratch probe on a copy of `test/fixture-network/homepage-chain/seed` (no init, no hosting call, no model call, temp folders deleted): a domain changed in the ledger keeps the old host in schema.json after a replan. A never-deployed site with a `baseline: 'none'` cycle does not refresh a changed dilutor title, and the same site without the cycle does. A written home page is byte-identical after every replan. Limits: synthetic eligibility and cycle rows, anchor mix set to all branded in the copy, no real swap opener, writer, render or review. Operator-named reports (unverified intake): #583 network paused before content-prep, #592 three sites repaired by hand. What it changed: the working statement's converter became option 1b and the existing plan rerun became the base of 1a.
- Q2. The blueprint deploys every site in one phase, `network-deploy` (`blueprints/satellite-network-v2.md`, A and B read). `runNetworkDeploy` deploys sites one after another, successful sites stay deployed when others fail or are not ready, and the run reports `NETWORK_INCOMPLETE` (B read). How often a network stays partly deployed is unknown, no production logs are in this repo. "Was deployed" today is a completed `09-deploy` entry or a snapshot (`deployed-set.ts` `deployedSiteIds`), and a pending deploy file exists before activation (`deploy-core.ts`, B read). What it changed: A moved from per site to whole network.
- Q3. Both reports are open on GitHub and in no leaf `sources` or chart intake (A, grep and `gh issue view`). `writeSiteDomain` changes the ledger domain, `effectiveSite` gives the planner the config domain, `siteUrlFor` prefers the ledger domain and `fillSchemaPayload` does not rebase existing schema URLs (B read). #583's cause is in `generate-sitemap.ts` `seedDigest` and `jointSelection`, which take no theme input (report text, B map). What it changed: the options were reshaped so the operator chooses whether the session charts #583.

Rebuttal (B), four points, all accepted:

- R1. B did not call partial deployment rare. Its frequency is unknown. B's reason for 2a is the network-level boundary and shared planning inputs. The "rare state" wording is A's alone.
- R2. The partly deployed interval is not shown to be short, and `NETWORK_INCOMPLETE` is the error the run throws, not a stored state.
- R3. Adding per-site reach later would change 2a's whole-network rule. It needs the operator's scope decision reopened. A withdraws "without undoing 2a".
- R4. B rejects "neither report joins" because 1a already includes the domain case, so a separate #592 would be overlapping work with no clear owner. Not because the route would lack a failing case.

Avoidance mechanisms of the recommended options, binding once taken:

- The first leaf's proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm before each changed arm.
- "Was this network deployed" reuses `deployedSiteIds` plus the pending deploy file. Invalid evidence is an error, never "not deployed".
- The route refuses the whole network with every site's bytes unchanged when any site was deployed or a deploy attempt is unresolved.
- #592 closes only on proof that covers the rendered output, not the plan file alone.

## Taken

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3a |"

The round was shown twice. The operator asked for the simpler version ("elid") and answered that one. Both versions carried the same options.

- Q1: 1a. One supported way to replan a network before it first goes live, built on the existing plan run. A free test first shows which first-build cases fail today, and only those are fixed. The route states what must be redone after a replan. No converter. Foreclosed: 1b (converter per old shape with a plan version marker), 1c (close with no work).
- Q2: 2a. Whole network. Once any site of a network was deployed, or a deploy attempt is unresolved, this route replans no site of that network. Foreclosed: 2b (per site), 2c (approval as the cutoff). Adding per-site reach later needs this decision reopened by the operator.
- Q3: 3a. #592 becomes work of this chart. #583 stays its own report and is added to the end of the session's chart list as topic-theme-fit (signposts original, 2026-11-11). Foreclosed: 3b (#583 not charted this session), 3c (both here), 3d (neither).

Reason: none stated beyond the picks. They match both slots' recommendations.

Binding from the chosen options:

- The first leaf's proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm before each changed arm.
- "Was this network deployed" reuses `deployedSiteIds` plus the pending deploy file. Invalid evidence is an error, never "not deployed".
- The route refuses the whole network, with every site's bytes unchanged, when any site was deployed or a deploy attempt is unresolved.
- #592 closes only on proof that covers the built page, not the plan file alone.

Drawings of the chosen options, as shown:

```text
1a
old plan
   |
run the plan step again
   |
new plan + "redo these
pages" list
```

```text
2a
[live] [site2] [site3]
nothing changes
```
