# Chart: lens-client-images

## Destination

Every Lens pull names each comment's client-uploaded images in its command result and its summary, the built-site step applies those images from the site's own media files, and a round's saved file keeps every comment the client sent in that round, open or resolved, while only open comments are worked.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks, session direction (copy; original in satellite-live-anchors)
- [client image output](forks/client-image-output.md): one function feeds a `clientImages` result list and a `- Client images (N):` markdown line
- [built-site images](forks/built-site-images.md): apply-site Step 1 names the fields; images copied into project media, placement the model's recorded choice
- [round record](forks/round-record.md): open and resolved calls with a project-stamp check and 500-row failure; readers act on open comments only

## Open forks

## Fog

## Off route

- Lens API paging past 500 comments: a change in the Lens repo (Tamdoma/lens), not this destination; until then a full page fails the pull (round-record cost).
- `connectors/resolve.md` pre-upgrade recovery: unchanged, its saved snapshots predate this change (round-record item 5).

## Pending steps

none

## Mode record

- mode 2026-12-12T01:20:38Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-12 (switch-on)`; signposts: A); handed every report of the 2026-12-12T01:18:50Z pull, A's reading: new charts satellite-live-anchors (#1059), lens-client-images (#1061), checker-false-reds (#1058, #1060); the waiting charts prime-indexer (#1013, #1053), consumer-tests (#1037), report-owner-sweep (#650) and local-landing-services (#936) keep their waits; #1011 and #1042 recorded only (see ## Autopilot); consultants B fw-slot-b-t4vv (agy gemini-4-neon high), C fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; watcher w-framework t1xw
- mode 2026-12-12T01:40:31Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl: handover 2026-12-12T01:40:31Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-client-images/door-reset.log: handed lens-client-images (#1061), checker-false-reds (#1058, #1060), then the waiting charts prime-indexer, consumer-tests, report-owner-sweep, local-landing-services; consultants B t61s fw-slot-b-t4vv (agy gemini-4-neon high), C t61t fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-anchors/forks/signposts.md; instructions operator, this door 2026-12-12, scope the whole handed list, verbatim switch-on: "Check all the issues that I just pulled but remember where we stopped. Consolidate and discuss with the subagents, please. Full autopilot mode. Run akrogon next after each handoff. For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view. Full autopilot, I'm going to sleep."; operator, earlier door 2026-12-10, scope every chart: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: after each handoff run akrogon next, then tell the watcher with hc send t1xw; the shared opening map for all three charts is issues/chart/satellite-live-anchors/slots/map-{A,B,C}.md (lens and checker sections); satellite-live-anchors handed off 2026-12-12 (update-keeps-live-anchors, update-skips-link-word-fit), its pass-end line must say Good Gene's working tree is restored with discard-update.ts and the relink rerun after landing (client-side), and C's note that other ticked plans may never have landed (lens 04p) is a separate sweep for the operator; #1011 and #1042 recorded only; waiting charts prime-indexer (N1, N2, N6), consumer-tests (N3, the #1037 tests still exist on main, checked 2026-12-12), report-owner-sweep and local-landing-services (N4) keep their waits; Lens API source (/home/ivan/Work/infra/tamdoma/lens/workers/api/src/annotationFilters.ts) filters by status only when given (read, not observed live); client repos are not on this machine, read-only looks go through gh api (Good Gene network files sit under seo/satellite-network/ on GitHub; .spec is gitignored in korvat and drc-360-wellness)
- mode 2026-12-12T01:41:00Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ebeba600-8eee-4b81-94d3-12fc2894fa45.jsonl: continue full autopilot (handover 2026-12-12T01:40:31Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-12 (switch-on)`
- signposts: A, session original issues/chart/satellite-live-anchors/forks/signposts.md
- route: lifecycle
- consultant: B t61y fw-slot-b-t4vv (agy gemini-4-neon high), C t61z fw-slot-c-t4vv (claude claude-fable-5-2 medium), restarted on entry 2026-12-12T01:44Z; C reported once without its return file, nudged once, then returned; none lost
- friction: B's rebuttal and C's checks each found a reader or race A's merged notes missed (coverage rules, batch ids, 500-row cap, reopen race); three exchanges before the shape held
- handed off: lens-pull-shows-client-images, lens-round-keeps-all-comments (issues/open/lens-client-images, source #1061), parallel; B's dissent: run them serially or as one leaf since both edit pull.ts, shared.ts, the lens pull test case and apply-site Step 1
- usage: USAGE.md, chart lens-client-images - operator wait 16.1 min, operator turns 1; A=54063, C=24492, B=unmeasured output (outcome partial)
- recorded only: #1011 stays with the operator's 2026-10-03 routing of headless Shopify work to a future Shopify extension chart (no such chart exists; starting it is the operator's); #1042 stays with the operator, who alone can remove a shipped blueprint (verify-signal 2026-12-10); old flaky-test rows in `akrogon flaky` are all from November, outside the handed list

## Left open

- none

Handed off 2026-12-12
