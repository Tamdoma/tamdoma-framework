# Duplicate row

## Question

Presented to the operator on 2026-11-11 by A (door t3k) as printed below. The question changes what gets refused, so A does not answer it under autopilot. No reply is on record yet.

This round settles what the directions check does when the plan file lists one site twice. I am not answering it myself. It changes what gets refused, and you decide every such change. The chart waits for your reply and nothing is built before it.

### 1 · When the plan file has two rows for one site, what should the check do?

The directions file is the network's design plan. A model writes it, one row per site, saying how that site's homepage should look. A script checks the file before any site is designed. Today a site that appears twice passes the check. The next step uses the later row and ignores the earlier one. The used row is checked, and no wrong design was found reaching a site. But the ignored row still counts in some checks, so it can get a good plan refused, and the check's own answer mixes the two rows. No real file with a repeat was found. The likely cause is a model that fixes a row by adding a new one and leaves the old one. Checked in `check-homepage-directions.ts` and `design-prep.ts` by running both.

Research: better-than-training · the check and the prep script, read and run by A and B on 2026-11-11 · two rows pass, the later row is used, an unused row can fail a plan that passes without it · this made the choice "refuse, allow, or leave" and ruled out a bigger redesign. practitioner · Google's Tricorder paper (2015), as cited in the check-retirement decision, not re-read · a blocking check should almost never block good work · this is why the cost of 1a is stated in the option.

- **1a (recommended)** Refuse the file, name the site and ask for one row. Reason: the file then means one thing, and every check and the next step read the same row. About three lines in the existing check. No new check, no new instruction text, free to prove. Cost: a file whose later row would have worked is sent back once for a fix.
- **1b** Make "the later row wins" the rule. The check drops earlier rows first. Nothing new is refused. Cost: a row added by mistake replaces a good one without a word, and the writer's rule text changes.
- **1c** Change nothing and close #596 as noted. Free. Cost: an ignored row can still get a good plan refused, and the file can still hold two answers for one site.

How to choose: 1a if a plan file should never hold two answers for one site. 1b if fewer refusals matter most. 1c if this is too small to touch.

Pitfalls avoided: A fix that only compares row counts would miss a repeat next to a missing site, so the work order states the result per site. The message tells the fixer which site and that one row must remain, and the fixer picks the row by judgment. Other problems in the same file are still listed in the same refusal. A network still being built that holds a repeat goes back to the plan step once. Live networks are not touched.

Reply `directions 1a`, or free text. The word `directions` tells this round apart from the waiting em-dash round.

Challenge check
B agrees with 1a and objects to one of A's reasons: a model can honestly add a corrected row and leave the old one, and 1a then blocks a plan that would have worked. That is the cost stated under 1a. B also notes that nobody measured how often a model writes a repeat, so the gain is a file that means one thing and not a proven saving. A practitioner could say 1c is right for a gap with no recorded incident.

Draft the slots answered blind (same option codes):

Q1. What should the directions check do with two rows for one site?

- 1a Refuse it. In the existing coverage block of `validateHomepageDirections`, a repeated `site_id` becomes a violation that names the site and asks for one complete row. The array shape, the CLI, the gate and rule 1 of `network-plan.md` stay as they are.
- 1b Make "the last row wins" the rule. The validator drops earlier rows for a site before any check and returns one row per site. Rule 1 of `network-plan.md` is rewritten to say a later row replaces an earlier one.
- 1c Change nothing. #596 is closed as recorded: no site is harmed today, the last row is used and it is fully checked.

Q1 changes what gets refused (1a) or what the writer rule says (1b), so it is the operator's and A does not answer it under autopilot.

### Carries

- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes and a live network stays as it is. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks (issues/chart/agent-latitude/forks/check-retirement.md `## Taken`). A rule that does not earn its place is deleted with its check and its instruction text.
- writer-checker-rule-source forks/check-reduction.md `## Taken`, binding avoidance: a further proposed change to what blocks goes to the operator by name. No keep-test checker, registry or comment format is added.
- Map (slots/map-merged.md): M1 to M15, options O1 to O7, pitfalls P1 to P4. An object keyed by `site_id` was rejected by both slots and is in CHART.md Off route.
- Locks kept by every option here: satellite-homepage-design variety-gate (a network direction plan before the site workers), directions-variety-axes (lockup and pinning spread), kind-arrangement-spread (arrangements per page kind).
- Operator corrections: none.

## Findings

Exchange 2026-11-11: slots/duplicate-row-A.md and slots/duplicate-row-B.md (blind), slots/duplicate-row-merged.md, slots/duplicate-row-rebuttal-B.md. Map: slots/map-merged.md.

- F1 (A,B) better-than-training, `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` `validateHomepageDirections`, read and run 2026-11-11 at `46f03ccc3a`: two different rows for one configured site return `valid: true` with two rows. The first returned row carries its own direction, lockup and pinning with the last row's ideas and arrangements. Changed the question: the gap is in the returned value too, not only in coverage.
- F2 (A,B) better-than-training, `scripts/design-prep.ts` (the `directionBySiteId` Map and the spec fields read from it), read 2026-11-11, and B's run of the real prep script on a scratch copy in /tmp (deleted): the last row wins, one handoff per config site. Changed the question: no wrong design reaches a site, so "leave it" is a real option.
- F3 (B) better-than-training, pure three-site case 2026-11-11: an unused earlier row pushes a lockup count over the cap and the file is refused, and the same plan passes without that row. Changed the question: the gap also causes refusals of good plans.
- F4 (A,B) better-than-training, `test/homepage-directions.test.ts` (B ran it, 25 pass) and the chain fixture: no case holds a repeat, the chain plan is hand-written, no recording replays a repeat. 1a turns nothing red and needs nothing paid.
- F5 (A,B) No real file with a repeat found on this machine (three copies of one fixture, three git revisions of it). Client project files were not here. How often a model writes a repeat is unmeasured.
- F6 operator, check-retirement Taken 1.3 and 2 (agent-latitude, 2026-10-16) and check-reduction Taken (writer-checker-rule-source, 2026-11-11): the operator decides each change to what blocks, and a blocking check states its outcome and one accepted variation where it already lives.
- F7 practitioner, Tricorder (ICSE 2015) as cited in check-retirement, not re-read (A only, B offers none).

- F8 (A) better-than-training, charting proofs 2026-11-13 at `7f6b9be9a4`, bun 1.4.4, local, no credential, nothing to clean but a scratch probe. (1) Pure `validateHomepageDirections` over the committed chain fixture plan (`.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json`, config and sitemap kinds derived from the plan): valid with 2 rows, valid reversed, and with one extra row for its first site `valid: true` with 3 rows for 2 sites. The gap still holds after `design-prep.ts` changed since `46f03ccc3a`. Limits: no CLI or prep run, sitemap kinds derived. (2) `bun test --isolate` of `homepage-directions.test.ts` and `design-prep.test.ts`: 87 pass. The existing prep case with a kinds violation writes only `network-plan.json` and carries the violation into `inputs.directions_violations` and the plan spec's `violations`, so the leaf reuses that path unchanged. Limits: the carried violation is not a repeat. `design-prep.ts` still builds `directionBySiteId` from the validated list (last row wins) and validates the stored file on every run before site handoffs.
- F9 (A,C,D) better-than-training, 2026-11-13 at `7f6b9be9a4`, bun 1.4.4, local, read-only: `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <chain>/design-plan/homepage-directions.json <chain>/seed/control/satellite-network-config.json <chain>/seed/sites` (`<chain>` = `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain`) exits 0 with no output. The spine case "the widened directions fixture is committed, labelled hand-written, and passes the real check" in `homepage-chain-spine.test.ts` already runs this (D). Limits: no prep run.

Leaf shape if the operator picks 1a (A,B unless tagged):

- L1 In the coverage block of `validateHomepageDirections`, a repeated `site_id` adds a violation that names the site and asks for exactly one complete row. Collected with the other violations, no early return. (B, rebuttal R2) one line for each occurrence after the first, by filling the existing `directionIds` Set while walking the entries. No second Set, no count table, no row positions, and the leaf does not fix a number of lines.
- L2 Results the leaf shows: two otherwise valid rows for one site are refused by the CLI (exit 1) and by prep (plan-only handoff with the same line in `directions_violations` and in the spec's `violations`). No successful return holds two rows for one site. Any row order with one row per site passes, the committed chain plan included. Other violations in the same file are still listed. (B) a repeat together with a missing site reports both. (B) once the repeat is replaced by one row, the next prep run goes on to the site work.
- L3 (B) No test pins the whole English sentence. It shows the line names the site and the one-row remedy, and that the CLI line and the handoff line match.
- L4 (B, A agrees) Repair: the worker picks one complete intended plan for the named site by judgment and leaves other sites alone. It is not told to keep the last row. No new instruction text, rule 1 and Repair mode in `network-plan.md` already cover it.
- L5 The keep statement (outcome prevented: a site's plan picked by row order, a mixed returned row, an unused row bending the spread counts; accepted variation: any row order with one complete row per site). A: in the `description` of the gate `homepage-directions-valid` in `verification-gates.json`. B's notes put it in a short comment beside the coverage block. B's rebuttal does not hold the point. One place only, no registry, no comment format, no presence check.
- L6 (B) The leaf reports dispatch inputs only. It does not claim a model repairs in one attempt and does not claim no client run was ever affected.

Standing disagreement (B, rebuttal R1): A's reason "a second row is never valid work, so the refusal cannot block honest output" is not B's. A model can honestly append a correction, and 1a then blocks a usable plan until repair. The round states this as 1a's cost and under the challenge check.

## Taken

Operator's answer, 2026-11-13T12:14:55Z, in door t3k, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`. "c3 1a" = `directions 1a` (re-presented that day in plain words; consultants B, C, D blind-picked 1a). Refuse a repeated `site_id` in the existing coverage block of `validateHomepageDirections`, naming the site. Added from C's blind check: the message says to delete one row, not only which site.
