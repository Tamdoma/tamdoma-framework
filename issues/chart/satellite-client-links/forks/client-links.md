# How a site's client link gets its text, and how it changes later

## Question

1. #1018: how does each site's client link text come to differ across the network, and who decides it?
2. #1048: what is the supported way to change a client link (its target page first, #1018's text second) after the network is planned, including when it is live?

### Carries

- Signposts 1a (fix the step that makes it, remove guard code), 3a (keep a settled rule unless its reason does not apply), forks/signposts.md.
- Operator, 2026-12-10: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."
- Standing rule: a script decides only what has one right answer; wording, sameness and fit are a model's choice, recorded with its reason. No count, share or text match decides.
- Session map point 5: one home for slugify (#1049, settled, no question); #1048 a recorded target change the update cycle accepts, url only.
- #1049 is not a question here.

## Findings

Notes: slots/client-links-A.md, -B.md, -C.md; merged slots/client-links-merged.md; rebuttals slots/client-links-rebuttal-B.md, -C.md.

Question 1. Tier better-than-training: `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `anchorText`, main dbd03702d5, read 2026-12-10: branded is the client name, partial_match is the niche, identical across a network. `effectiveClientAnchor` lets only the page writer change a partial_match text, one site in view. It moved the choice to a step that sees every site. Practitioner search run 2026-12-10 ("branded anchor text repeated across private blog network footprint vary anchor text practitioner Matt Diggity anchor ratios case study"): no usable first-hand source on repeated brand texts.

Question 2. Tier better-than-training: `network-plan.ts` `planSites` `derived()` and `checkDrift`. An update run already keeps the deployed persona (`keptPersonas`) and dilutors (`preservedDilutors`) and re-derives only the link plan. The rest of the trace (A, B, C agree): footer needs nothing more; on home and rank sites `prepare-briefs.ts` emits no unit for an idea-less entry, `finalize-network.ts` `manifestEntry` prefers the saved brief's old link, `verify-network.ts` `authoredClientLinkFindings` compares only the host, and the build audit then refuses `link_target_mismatch`.

The test "an update replan halts PLAN_DRIFT on a snapshot-covered link-plan whose recorded anchor differs" (cfdcf0d8b5, 2026-11-18) pins the halt 2a removes. Its comment calls it a consequence, not a decision; no operator decision on it was found under issues/chart/state-field-bugs.

Recorded only: on a footer site an appended page has no planned link while the audit expects one on every route (`link-payload-core.ts` `planned_link_missing`). C, low confidence; A read the code the same way, not run.

## Charting proofs

- Free, 2026-12-10, scratch clone of dbd03702d5, no credentials. A probe test appended to `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`: plan three sites, publish snapshots, open a cycle for all three, set `client_target_url` on each, rerun. Command: `env -u CLAUDECODE bun test --timeout=30000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'PROBE retarget'`. Result: `HALT: PLAN_DRIFT: site-1: 04-content/link-plan.json: home: page entry changed or missing`; 1 pass, 274 ms. Shows #1048's halt and that the existing test helpers reach it. Limits: says nothing about the steps after the planner. Cleanup: scratch clone, deleted after the handoff.
- Free, 2026-12-10, same clone: `slugify('Dr Jane Exampler Smiths, Foot and Ankle Specialist of Springfield')` from `lib/pool-paths.ts` printed `dr-jane-exampler-smiths-foot-and-ankle-specialist-`. Shows #1049. Limits: the two copies were read, not run.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a.

1a. Reason: signpost 1a, and the operator's "less code": the dilutor-fit judgment already sees the whole network, a fresh plan already requires its file and an update run already skips it. Branded text is the model's choice and always contains the client's real name; partial_match text is the model's choice; each with a reason. Naked stays the bare domain. Rank sites keep the client's name. The writer override (`effectiveClientAnchor`, `client_anchor_text`, `draftTextBySlug`) is deleted. Rejected: 1b (new file, gives a script-only step a writing job), 1c (finds it late; a text match would decide), a phrase pool, a config field.

2a. Reason: signpost 1a: an update run keeps the recorded link plan, as it already keeps the persona and dilutors, and sets only the target URL. The recorded plan is the deployed snapshot's, or the site's own saved file when it was never deployed, the same choice the update-input check makes. So no link is re-derived on an update run, no anchor is assigned, and the link-plan branch of `checkDrift` goes. `PLAN_NETWORK_LIVE` unchanged. A different origin is still refused. Link text on a live site is not carried. Rejected: 2b (a new idea kind in five files for a value the config holds), 2c (the 1a texts would make every live network halt), `--refresh` (rewrites copy to move a URL), a script rewriting live pages (breaks body hashes and judgments).

2a lands before 1a: without it, 1a's texts would halt every live network's next update.

Standing dissent: B would vary rank text too, with `client_name` stored on the link plan. C holds that brand name plus a place is a keyword link, so the recorded anchor mix means less.

#1049, no question: cut first, then trim, in one home (`lib/pool-paths.ts` `slugify`), the two copies deleted.
