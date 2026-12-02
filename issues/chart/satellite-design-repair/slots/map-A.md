# Map, slot A — satellite-design-repair

Main 01b06a57e2, read 2026-12-01.

## #950 record-design-step needs --network

Reproduced: `env -u DESIGN_LOG_PATH bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff x.json --step repair --site site-3 --revision 2` → "no log destination…", exit 2. SKILL.md `## Phase lane` step 4 omits `--network`.

Facts:
- Every handoff design-prep writes carries `inputs.network_id` (`design-prep.ts` plan handoff, `siteHandoff`, `emitDisplayCopyHandoff`). The script already reads the handoff file path but not its content for routing.
- `DESIGN_LOG_PATH` is set by no framework file; only two tests use it (`design-satellite-homepage/test/design-step-log.test.ts`, `hooks/tests/record-design-step-timing.test.ts`).
- Both programmatic callers (`record-homepage-chain.ts` `recordStep`, `run-satellite-live-replay.ts` `recordDesignStep`) pass `--network` and each re-derive `--site` (handoff `work.items[0].unit_id`), `--revision` (site package manifest revision, else handoff id tail) and, in live-replay, `--step` (`inputs.repair` present → repair). Two copies of the same derivation outside the script, a third done by hand by the orchestrator in step 4.

Fork F950 — what does the script take as input?
- O1 network only: read `inputs.network_id` from the handoff; drop `--network` and `DESIGN_LOG_PATH`. Smallest. Leaves site/revision/step derivation copied in two callers plus the orchestrator.
- O2 handoff only (A's lean): `record-design-step.ts --handoff <path>`; script derives network, site, revision, step from the handoff and the site's package manifest; callers drop their derivation copies; SKILL step 4 shrinks to one arg. Removes three copies (signpost 5a "a script finds what it needs from its own inputs"). Cost: step derivation must cover plan (route network-plan), display-copy (skill write-satellite-content), design vs repair (`inputs.repair`). Risk: revision for a dispatch whose package write failed — today callers fall back to the handoff id tail; the script would need the same rule once.
- O3 doc fix (add `--network` to step 4): rejected by 5a (patch the wrong copy).
Pitfall: tests need a log location without the env var. Under O1/O2 the log goes under `networkArtifactRoot(network_id)`; tests already use `TAMDOMA_TEST_SPEC_ROOT` — check `resolveInRepo` honors a test root, else the tests write fixture networks under a temp repo root. Open for plan.
Pitfall: `design-prep.ts --root <artifact_root>` (ledger-free test posture) writes networks outside the repo path; a log keyed only on network_id lands in the wrong root there. Check whether any `--root` run calls record-design-step (the two callers use real consumer roots).

## #951 post-launch scoped repair blocked

Reproduced by reading (no fixture run yet): `design-prep.ts` D6 blocks when `pkg.repairs_used >= DESIGN_REPAIR_ALLOWANCE` (1, `_shared/libraries/homepage-design.ts`). The package `cycle` advances only on a redesign/create (`unit.cycle = currentCycle(pkg)+1` when `repair === null`). `republish.ts` touches only the ledger's `update_cycles`. So `repairs_used` is a stock with one inflow (each repair) and one outflow (a full redesign). After a pre-launch repair the stock is full for the life of the package; every later walk inherits a closed gate. The only drain is the most expensive action (redesign + full rendered review). Existing test `design-prep.test.ts` "a review request after the one cycle repair reports blocked, whatever the revision" pins the current behavior.

Second reader of the same rule: `verify-rendered-review.ts` `mergeVarietyFindings` `holdsAllowance` (`repairs_used < DESIGN_REPAIR_ALLOWANCE`) decides which pair member gets a request and writes blocked rows. Any fix that changes one reader and not the other splits the rule (standing design: writer and checker share one rule definition).

Purpose of the bound: the balancing loop that stops reviewer → repair → reviewer churn inside one walk (cost and convergence). Target: at most one automated repair per site per review round.

Fork F951 — where does the allowance drain?
- O1 per walk: the allowance is scoped to (package cycle, update cycle). A repair spent in an earlier update cycle (or the first walk) does not count in a new one. Needs a stamp of which walk spent it: e.g. the repair spec and manifest carry the ledger `cycle_id` (null for the first walk) beside `repairs_used`, and one shared predicate in `homepage-design.ts` reads it for both readers. Fixes operator and automated post-launch requests alike (new content in an update cycle can raise SITE_PACKAGE_TEXT_REPEAT too). Cost: one manifest field through spec → worker → `site-design.ts` parse; the renderer hash already nulls `repairs_used`, the new field must be nulled too.
- O2 operator channel exempt: an operator-named repair (extend `00-network/homepage-design-request.json`, today redesign-only, with a repair scope) bypasses the allowance and leaves `repairs_used` unchanged; automated requests stay bounded. Cost: a second operator mode in prep; does not cover automated post-launch findings, which stay permanently blocked.
- O3 republish resets the package: `republish.ts` writes `repairs_used: 0` / bumps `cycle`. Rejected: a second writer of the design package outside its owner; the deploy lane then owns design bookkeeping.
- O4 raise the allowance: rejected, moves the cliff.
Pitfalls: the stamp source must be the open ledger cycle at prep time (`openCycleSite`), never the wall clock; `--root` runs have no ledger → treat as one walk. The existing pinning test changes meaning (4a: product contract over old test): it stays true within one walk and gains a new-walk case. Blocked rows already written for the old revision in `homepage-design-blocked.json` must not hold the gate after the repair (see #610 chart for the gate).
Question to settle: does an update cycle that never touches design (republish for content only) still give the reviewer a fresh repair? Under O1 yes, bounded at one per walk.

## Split

Two independent leaves, one per report, same destination, no order: different files (record-design-step + its callers vs design-prep + homepage-design lib + verify-rendered-review), each closes its own report.
