# Default mechanics (corrections to the carried lock)

## Question

Q1. How exactly does the preview choose a site's name among override, recorded name, working_title and draw, and when does init or plan refuse?

### Carries

- Lock: issues/chart/satellite-walk-unblock/forks/site-identity.md Taken and Correction 2026-11-01 (A's picks): default to working_title only without a recorded persona; default lives in previewSiteDraws; init refuses a failing title before config_hash is recorded; a ledger initialized before the change keeps the drawn name for a failing title with a plan log reason.

## Findings

Merged notes: ../slots/map-merged.md Fork 2 and Fork 3; rebuttals ../slots/map-rebuttal-B.md items 2-3, ../slots/map-rebuttal-C.md Fork 2.

- Folding the title into business_name_override breaks every planned network: site-draws.ts:548-557, network-plan.ts:688-690 and generate-persona.ts:321 halt when an override differs from the recorded name (A,B,C).
- Kept names load today only in update mode with a snapshot (site-draws.ts:503,511,532); a pre-cycle replan calls the generator again (network-plan.ts:585,670,897), so the default would rename an already-planned network (B).
- Plan refuses clashing configured names (site-draws.ts:749-768; businessNamesClash generate-persona.ts:586-598), and a refusal after init is a dead end (init.ts:141-146) (A,B; C as a question). "Site-1 Fixture" clashes with "Site-2 Fixture" (B, direct probe).
- Reservation: allocateBusinessName checks only supplied reservations (generate-persona.ts:703-707); overrides are pre-reserved for that reason (site-draws.ts:641-643) (B). Reserving a title a site will not hold can exhaust a small pool for no holder (C).
- Fallback: an old ledger initialized but never planned can hold a failing title with no persona, and its config cannot change (init.ts:144, network-plan.ts:539) (B). A site added in an update cycle bypasses init's check, so a silent fallback there recreates #512 (C). Cycle count alone misclassifies an old site redrawn in update mode without a snapshot (C); a recorded persona file covers that site.
- Tests running init or plan with lowercase titles: init.test.ts:38, network-plan.test.ts:60, one-client-link-e2e-runner.ts:137, appended-page-records-e2e.test.ts base config (A,B,C). Legacy-draw proofs at network-plan.test.ts:2155,2193,2211 must still exercise a draw (B).

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Name order per site, in previewSiteDraws:
1. business_name_override when set (today's rule, unchanged).
2. The recorded persona name when the site has a persona file under its artifact root or a snapshot, in any mode, including pre-cycle replans (B).
3. working_title, carried as its own EffectiveSite field, when it passes the persona name rule and clashes with no reserved name.
4. Otherwise a draw, allowed only when the config cannot change: a ledger with no update cycles, which after this change can only be a pre-change ledger. The preview result carries the reason and network-plan writes it to the plan log. A site whose config can change (an open update cycle) fails instead, naming the site, the title and the rule (C).

Reservation: titles that step 3 will use are reserved before any draw, with overrides and recorded names; titles of sites that keep a recorded name or fall back are not reserved (B and C combined).

Init: on the fresh path, before any write, init refuses a site with no override whose working_title fails the persona name rule or clashes (businessNamesClash) with another site's title or override, naming both sites and the rule. One rule definition: reuse BUSINESS_NAME_PATTERN and businessNamesClash, no copied regex. The existing-ledger branch is untouched.

Ledger-less preview consumers (build-pools.ts:824, dilutor-fit.ts:111) treat a title refusal as the refusal it is, not a pool failure (C).

Tests: give the init- and plan-running fixtures valid, distinct titles; keep the legacy-draw proofs drawing; restrict pools-test C4 to drawn names; update network-plan.test.ts:959's expectation.

Rejected: folding into override (halts planned networks); C's recorded-persona-only fallback (strands never-planned old ledgers, B); A's cycle-only key without step 2 (misclassifies old sites, C); allocation-time-only reservation (an earlier draw can take a later title, B); plan-time-only clash refusal (dead end).

Standing dissent: none recorded yet; the final-shape check follows.

Correction 2026-11-01 after the focused check (../slots/final-check-B.md item 2, ../slots/final-check-C.md D1-D2), A's pick under autopilot:
- Init compares fixed names only: each no-override site's working_title against every other site's fixed name, where a site's fixed name is its override when set, otherwise its title. An overridden site's title is never compared or reserved. This is the same set the preview reserves (B, C).
- Step 4 applies only when a ledger exists. A ledger-less preview (build-pools.ts:767-782,820-843; dilutor-fit.ts:111-146) draws for a failing or clashing title as today, so pool and fit stages never halt on a name; init stays the one refusal point for fresh networks (C). With a ledger: no update cycle, draw with a plan-log reason; open update cycle, fail naming the site, the title and the rule.
