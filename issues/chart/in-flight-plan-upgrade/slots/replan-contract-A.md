# A notes, fork replan-contract (blind, written before reading B)

Evidence tier is better-than-training (inspected code, 2026-11-11) unless marked. "Explore" marks a line read by a fact-gathering subagent and not re-read by A.

## Q1. What happens to work already made

Pick: 1a, in its smallest form. The existing walk already redoes only changed units. The one new thing is a list of what the replan changes, shown before the plan files are replaced. The operator's go is running the replan for real. No new gate inside the walk.

Reason:
- Content prep already works per unit. A site outside any cycle gets one unit and one brief per sitemap page (`prepare-briefs.ts:845-857`, A read). The brief embeds title, links and persona (`prepare-briefs.ts:286-309, 1056-1060`, Explore). A unit is finished only while its recorded input revision matches the brief bytes (`unit-outcomes.ts:324-333, 632-649, 700-721`, Explore). So a page whose brief changed is written again, and a page whose brief is unchanged is kept.
- Pages dropped from the sitemap are deleted by `pruneSiteContent` (`prepare-briefs.ts:919-927`, A read).
- Later steps follow from the bodies. The photo step halts `PHOTO_BODY_CHANGED` when an inline-placed page's body changed (runbook `## Rework`, A read). The saved homepage design goes stale when its render inputs change (`homepage-design.ts:249-276`, Explore). The build renders every site each run, no skip found (`render-sites.ts:592`, Explore, low confidence). Review records key on the build hash (`satellite-review-records.ts:87-103`, Explore).
- No list of what a replan changed exists today (Explore found no code that compares two plan runs). The phase log records hashes only.
- No stop exists between the plan step and paid writing. `network-human-gate` is the only checkpoint (blueprint line 115, A read). Entry arms a gate only when the entered phase is a manual checkpoint (`hook-state-checkpoint.ts:219-228`, A read), and `network-plan` is not one.
- A replan replaces plan files in place and a never-deployed site has no snapshot to return to. So the list must come before the rename, not after. `planSites` already stages every file before renaming (map result), which is where a preview can stop.

Cost: one preview mode on the plan run (stage, compare with the files on disk, print per site, rename nothing) and one line in the runbook. No new blocking check. What it guards: a replan that rewrites a whole network when a small fix was expected, and an unintended change to a name or persona. Nothing existing catches that before money is spent.

Rejected:
- 1b: same walk, no list first. It ranks well on run time. It loses because the old plan and old bodies are overwritten with nothing to return to, and the operator learns the size of the redo from the bill.
- 1c: throws away paid pages whose inputs did not change. The unit check already tells changed from unchanged.
- 1d: the steps already redo changed units on their own. 1d would mean switching that off.

Pitfalls and what removes each:
- A changed body under an inline photo halts the photo step. This is existing behaviour. The route's "what is redone" statement names it.
- A plan change that does not reach a brief (schema file, image slot plan) is picked up only at build or photo time. Build always re-renders. The reader of `slot-plan.json` after the plan step was not found (Explore, low confidence). The free proof must show a changed slot plan reaching the built site.
- The preview's page list is derived from plan files, the real redo list from briefs. They can differ. The preview states plan changes (pages added, dropped, changed, persona changed) and says a persona change redoes every page of that site.

## Q2. What a replan may change

Pick: 2a.

Reason:
- Draws are seeded from the ledger's config hash, no clock or random source in the persona path (`site-draws.ts:601`, `generate-persona.ts:543-552`, Explore).
- The business name is already kept: a site that is replanned takes the name its recorded persona holds, in every mode (`site-draws.ts:704-718`, A read).
- The link plan pair keeps its recorded bytes when the fresh result is equal apart from time stamps (`network-plan.ts:1090-1097`, A read).
- The domain is not drawn. The planner reads it from config (`domain-purchase-core.ts:701-709`, Explore). Purchase reads the ledger (`purchase-approval.ts:77-84`, Explore). A replan writes neither.
- So with unchanged inputs nothing moves, and with a fix only what the fix touches moves. That is the operator's binding: a network still being built receives fixes.

Cost: none beyond Q1's list, which shows any moved name or persona.

Rejected:
- 2b: freezes the persona. A persona fix then never reaches an in-flight network, which is what this chart exists for. The name is already kept by existing code.
- 2c: adding only missing fields is the converter the operator foreclosed (scope 1b), and blocks every fix to an existing value.

Pitfalls:
- A pool edit can move a site's persona cell or identity (Explore, low confidence). The preview list shows it before anything is written.
- Byte-identical rerun on unchanged inputs is claimed from code and three tests (`one-client-link-e2e-runner.ts:477-488`, Explore), not from a probe by A.

## Q3. Early link repairs on a never-deployed site

Pick: 3a.

Facts:
- All repair records live in the ledger: withdrawn links (`withdrawn_dilutors`), and ideas with outcome pending, applied (with the chosen URL) or rejected (`lib/update-cycle.ts:3-47`, Explore).
- The plan run is an "update run" when the ledger holds any cycle at all (`network-plan.ts:712`, A read). Then only open sites of the last cycle are planned (`update-cycle.ts:135-139`, Explore). So one early repair on one site stops the replan of every other site in the network. 3c is wider than its wording.
- Applying chosen replacements again already exists: `applyDilutorSwaps` runs in the plan run on top of the derived link plan and skips a swap that is already present (`network-plan.ts:1207`, `link-allocator.ts:395-413`, Explore).
- The planner has no handling of withdrawn links (grep "withdrawn" in `network-plan.ts`: no hit, A). The subtraction lives in the repair opener's context load (`predeploy-dilutor-swap.ts:62`, A read).
- A `baseline: 'none'` cycle cannot be discarded: discard halts `UPDATE_BASELINE_MISSING` (`discard-update.ts:67-68`, A read). It closes only by deploy.
- Content prep treats a cycle site with ideas as idea-driven and does not emit whole-sitemap units (`prepare-briefs.ts:839-857`, A read).

Reason: the recorded choices cost judgment and model calls, the code that applies them again exists, and a withdrawn link must stay out or the broken link returns.

Cost, the main code change of the chart:
- "First build" is decided by "never deployed" (the scope fork's test), not by "no cycle exists", in the plan run and in content prep.
- The fresh pick subtracts withdrawn links, reusing the opener's subtraction.
- A chosen replacement that no longer fits (its page is gone, the link is no longer allowed) stops the replan naming it. `DILUTOR_SWAP_SOURCE_MISSING` already covers the missing-source case.

Rejected:
- 3b: needs a new ledger change that turns applied ideas back to pending, and pays for each choice again. More machinery than 3a.
- 3c: one early repair makes the whole network unreplannable. That removes the chart's outcome for any network that had a repair.

Pitfalls:
- Pending ideas after a full rebuild: the page they point at may be gone. The existing idea resolution rejects with a reason. Not probed.
- B's probe used made-up cycle rows. The free proof before handoff needs a real opener run.

## Questions the fork does not ask

- Once replan works, should early repair on a never-deployed site stop opening cycles and use replan instead? That would remove the special case, but it reopens the earlier lock on predeploy repair. Not for this fork.
- The Q1 list: is one free preview enough, or does the operator want it stored as a file per replan?
