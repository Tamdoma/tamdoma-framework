<!-- verbatim copy; original: issues/chart/satellite-live-anchors/forks/signposts.md -->
# Signposts: satellite-live-anchors

Original for the door session opened 2026-12-12T01:20:38Z (charts satellite-live-anchors, lens-client-images, checker-false-reds). Copies in the other two charts.

## Question

This round sets the direction for the 3 new charts from tonight's pull: which record counts as the truth, where client material must show up, what happens to text checks that fail correct work, how a warning about live client data gets handled, and the chart order. The waiting charts (prime-indexer, consumer-tests, report-owner-sweep, local-landing-services) keep their waits and are not steered here. Still in force from your earlier words: remove causes before adding guards, test in the background, never delete reports on GitHub, do not refix what is fixed, run no full test suite while charting. Last session's picks (1a remove causes first, 3a keep settled rules unless their reason is gone) are shown as the proposed direction where they apply. The needs sheet holds 5 carried rows and no new one.

### 1 · On a live client site or a client review, which file counts as the truth?

A "record" is a file the framework writes for itself, like `link-plan.json` or `round-001/annotations.json`. Tonight two reports show a record that disagrees with what the client sees or sent: Good Gene's link plan says "Longevity Medicine" while three live homepages say other words (#1059), and a second Lens pull shrank the round's file to open comments only (#1061). Evidence: `network-plan.ts` copies the kept plan on an update run and changes only `url`; `finalize-network.ts` already writes the words actually published into `weave-manifest.json`; `connectors/pull.md` copies every pull over the round file.

Research: better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` update path and `.claude/skills/write-satellite-content/scripts/finalize-network.ts` weave manifest, read 2026-12-12 (B, C) · the published words already sit in a file the update run can reach · made 1a possible without new judging.

- **1a (recommended)** What the client sees or sent wins. The next run copies it into the record once, word for word, at its first step, and every later step reads the record. Removes both reports as one kind of fault. Costs one copy step per kind of record.
- **1b** The record wins and live pages follow it. No new step, and every network recorded before a fix gets its live words overwritten again.
- **1c** A model re-judges the words on each update run. Fresh words, and live link text changes with no one asking.

```
affects 4 decisions in 2 charts
1a  live page / client upload ──copy once──> record ──> every step
1b  record ──────────────────────────────> live page (overwritten)
1c  model judges anew ──> record ──> live page (changes each run)
```

How to choose: 1a is the safe one. Pick 1b only if live words were never set by hand.

Pitfalls avoided: 1a, a later step rewriting what the client already has live; 1b, two records of one fact drifting apart; 1c, keeping a stale record by copying it.

Steers: satellite-live-anchors anchor-words source and the unused fresh `client_links` judging; lens-client-images round snapshot and resolved-comment handling.

### 2 · When a client sends material, where must it become visible?

In #1061 the client attached 18 photos to "add photo" comments. The pull summary showed only the comment text and a CSS selector, and the agent never ran the built-site annotation step. Evidence: `integrations/lens/shared.ts` `formatTargetSummary` reads four fields, none an image; `target` is untyped; no skill reads `annotations.latest.md`.

Research: better-than-training · `integrations/lens/shared.ts` and `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`, read 2026-12-12 (B, C) · skill text did not reach this agent, the pull output did · made 2a the pick.

- **2a (recommended)** In the pull's own output that every reader sees: the command result and the summary line name each attached image. An agent that skips the skill still sees it.
- **2b** In each skill's text only. Small change, and it would not have changed this round.
- **2c** A new check that fails a round when an image comment has no image applied. Catches it late and adds a stop.

```
affects 3 decisions in 1 chart
2a  pull ──> result + summary: "2 client images" ──> any reader
2b  pull ──> summary (no images) ──> skill text ──> only skill readers
2c  pull ──> ... ──> round end check ──> STOP: image not applied
```

Pitfalls avoided: 2a, an off-route agent missing client uploads; 2b, a larger output change; 2c, guessing whether a comment needs its image.

Steers: lens-client-images summary shape, command result fields, and how much skill text changes.

### 3 · What happens to a blocking text check that fails correct work?

Two reports: the placeholder check fails any file containing "lorem ipsum", including the framework's own rule "no lorem ipsum" (#1060); the proper-noun check reads a list item as one sentence, so "Dr. Cavazos. He" looks like an unknown person (#1058). Evidence: `deliverable-verification.ts` bare `/lorem ipsum/i` with no test; `paragraph-splitter.ts` forces list items to one sentence and `proper-noun-core.ts` is its only caller.

Research: better-than-training · `.claude/hooks/infrastructure/deliverable-verification.ts` `findPlaceholderPattern`, `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`, read 2026-12-12 (A, B, C) · real filler is already caught elsewhere, and the list rule serves no other reader · shaped 3a. practitioner · Donella Meadows, Thinking in Systems (2008), ch. 5 "Rule Beating" (B) · a rule that punishes correct work teaches people to dodge it.

- **3a (recommended)** Cut the branch when something else already catches the real fault. Fix the reader when the check has one right answer and read the input wrong. No exemption lists.
- **3b** Narrow each pattern ("lorem ipsum dolor", one more name rule). Fast, and the next phrasing fails the same way.
- **3c** Turn such checks into notes for the reviewing model. Ends false reds, and loses the hard stop on an invented name.

```
affects 3 decisions in 1 chart
3a  bare "lorem ipsum" ──> removed (other checks catch filler)
    list item ──> split into sentences ──> name check passes
3b  pattern + exception + exception ... ──> next phrase fails
3c  check ──> note to reviewer ──> no stop
```

How to choose: 3a is safe when a named check already catches the real fault. Pick 3b only when nothing else does.

Pitfalls avoided: 3a, writers bending correct copy and full prep reruns; 3b, a growing exemption list; 3c, made-up people reaching a client page.

Steers: checker-false-reds lorem branch, list-item splitting, and whether the proper-noun gate stays blocking.

### 4 · How many tests may these fixes add?

You removed a lot of tests in the last days and do not want the framework bloated again. Checked: none of the four new reports is a removed or retired test; 201 test files went 2026-12-05 to 12-07, none covering these checks (C). `integrations/tests/lens.test.ts` still holds two helpers nothing calls (C).

Research: operator · this door's message 2026-12-12 · no new bloat · decided the frame. better-than-training · standing-design keep rule, read 2026-12-12 · a test joins only with a keep reason.

- **4a (recommended)** A cut adds no test. A fix keeps its red-before and green-after run as the record and adds at most one step to an existing kept test, only under the keep rule. Dead test helpers found on the way are deleted.
- **4b** One new test file per fix. Thorough, and the test count climbs again.

```
affects every decision in 3 charts
4a  fix ──> recorded run (red, then green) ──> 0 or 1 step in a kept file
4b  fix ──> new test file + fixtures ──> suite grows
```

Pitfalls avoided: 4a, the test count growing back; 4b, a fix with no lasting check.

Steers: every leaf's proof in all 3 charts.

### 5 · When a consultant warns, with low confidence, that a fix could break live client data, what happens?

Last time C warned that saved Good Gene evidence would fail the next update (X5). It was dropped as low confidence and became #1059. The design said "no code strips it, the field was never set", which was false.

Research: better-than-training · `issues/chart/satellite-client-links/slots/leaf-review-C.md` X5 and `issues/closed/satellite-client-links/client-link-texts/design.md`, read 2026-12-12 (C) · one look at a real network would have shown it.

- **5a (recommended)** Before dropping it, A makes one read-only look at a real client repo on this machine and records the path in the fork. Costs minutes.
- **5b** As before: A weighs it and may drop it. No extra reads.

```
affects 3 decisions in 3 charts
5a  warning ──> read real client files ──> keep or drop, path recorded
5b  warning ──> judged on paper ──> dropped ──> client hits it later
```

Pitfalls avoided: 5a, a fix built on an unchecked fact; 5b, extra reads.

Steers: leaf review in satellite-live-anchors, lens-client-images and checker-false-reds.

### 6 · Which chart goes first?

- **6a (recommended)** satellite-live-anchors, then lens-client-images, then checker-false-reds. The first blocks a client relink you are waiting on, the second is client trust before the next review, the third has a workaround.
- **6b** checker-false-reds first, since its changes are smallest and hit every local-business run. The relink waits longer.

```
affects 3 decisions in 3 charts
6a  satellite ──> lens ──> checker
6b  checker ──> satellite ──> lens
```

Pitfalls avoided: 6a, a waiting client staying blocked; 6b, repair rounds on every run meanwhile.

Steers: dispatch order of satellite-live-anchors, lens-client-images and checker-false-reds.

Reply `1a 2a 3a 4a 5a 6a`, or a numbered free-text answer.

Challenge check
A practitioner could say 1a adds a copy step a careful schema migration would avoid; the answer is that the copy is the migration, done once per run, exact, with one right answer. For 3a, cutting the lorem branch means a deliverable made of only "Lorem ipsum dolor sit amet" passes this hook; C names the handoff-schema check, the skills' own greps and the audit rules as what still catches it, which the chart must confirm. B prefers checker-false-reds first or alongside satellite (B 5a); A keeps the waiting client first.

## Findings

- B return: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-anchors/slots/signposts-research-B.md
- C return: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-anchors/slots/signposts-research-C.md
- Agreeing points: one fault class across the charts, record vs what the client sees (B, C); fix at the producer, not in skill text (B, C); cut or fix at the checker source, no exemptions (A, B, C); no removed test is involved (B, C). Differences: chart order (B: checker with satellite first; C: satellite, lens, checker). C adds the X5 drop (Q5) and the 04p plan that never landed (lens).

## Taken

A's picks under Full autopilot, 2026-12-12, not operator words: 1a 2a 3a 4a 5a 6a.

The session corrects records to match what clients see, puts client material in the output every reader gets, cuts or fixes false text checks at the source, adds almost no tests, and checks live client data before dropping a warning about it. It gives up speed on the checker chart. Traps avoided: 1a later steps rewriting live client work; 2a an off-route agent missing uploads; 3a writers bending correct copy; 4a the test count growing back; 5a fixes built on unchecked facts; 6a a waiting client staying blocked.

Recorded only, nothing dropped: #1011 (operator 2026-10-03: Shopify work goes to a future Shopify extension chart); #1042 (removing a shipped blueprint is the operator's, verify-signal 2026-12-10). C's note that other ticked plans may never have landed (04p) is a separate sweep, recorded for the operator.

## Needs

- N1 · pending, carried · `PRIMEINDEXER_API_KEY` in framework `.env`. Consumer: prime-indexer.
- N2 · pending, carried · One owned URL for a one-credit Prime Indexer test. Consumer: prime-indexer.
- N3 · pending, carried · Yes or no to stop shipping the framework's own tests and `hooks:verify` to clients. Consumer: consumer-tests. Checked 2026-12-12 per the operator's test note: the #1037 tests still exist on main (write-lane-reachability, blueprint-checkpoint-cadence, test-run-isolation, deferred-gates-enable, contracts-verify), so nothing was removed under it.
- N4 · pending, carried · Click "Allow" on Chrome's debugging prompt once (#936), run `/learn-issues` once (#650).
- N6 · late, carried · Yes or no to removing Monkey Indexer (deletes its files in every client). Consumer: prime-indexer.
- No new row for this session's three charts.
