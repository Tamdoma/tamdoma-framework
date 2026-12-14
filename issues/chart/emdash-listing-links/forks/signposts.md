# Signposts: emdash-listing-links

Verbatim copy; the original is issues/chart/update-dropped-paths/forks/signposts.md.


Original of the 2026-12-14 door session's signposts, covering update-dropped-paths (#1065) and emdash-listing-links (#1064). Full autopilot: A's decision record, no printed round. The latest earlier record (issues/chart/reachable-lessons/forks/signposts.md, picks 1a 2a 3a 4a) was read as proposed answers.

## Question

Q1. Which chart goes first?
- 1a. update-dropped-paths first. Reason: a fresh consumer's documented check fails today; the cause sits in one updater function. Cost: #1064 waits a little.
- 1b. emdash-listing-links first. Reason: #936's services section just landed (B E1), so every new local conversion loses it. Cost: #1065 waits; its map is the smaller one.

Q2. When a report shows a silent loss, how far does the fix go?
- 2a. Fix at the cause: the loss cannot happen (paths removed, links and groups carried), preferring the change that removes code or a special case. Cost: may be larger for #1064 (EmDash forbids nested repeaters, B E10).
- 2b. Turn the silent loss into a loud stop or a listed line, smallest change. Cost: the operator still fixes each case by hand.
- 2c. Record the loss only. Cost: the loss stays silent.

Q3. How far may the framework updater reach into a consumer's tree?
- 3a. It removes paths that are framework dev-only by the release's own definition (`RELEASE_DROPS`), each shown as a `remove:` line in `--check` first; any other unowned file stays untouched. Cost: one more rule in the updater.
- 3b. It only lists such paths; the operator deletes. Cost: every consumer repeats a hand step (the intake's workaround).
- 3c. Neither: change only the install docs so new consumers never start with dev paths. Cost: existing consumers keep the leftovers and the failing check.

Q4. What proves the fixes?
- 4a. Steps in kept tests and the in-memory pipelines B already ran (`planUpdate`, `mapSectionsToSchema → buildPageEntry → blockToSectionProps`); no new test file unless no kept test reaches the boundary; no full suite while charting. Cost: no real-browser render proof for #1064.
- 4b. Add a local EmDash boot and render, and a real consumer clone and update, as leaf done-criteria. Cost: slow runs and CPU the operator objected to.

## Findings

Research: slots/signposts-research-B.md (skipped relabelling, one return; B t69q, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-29-56-234Z_a23dedbe-47a2-4d45-a812-9ccf61d9890f.jsonl, collected 2026-12-14T18:34Z (return file time)) and A's reads.

- (B U1, U3; A read `planUpdate` retired loop) Never-shipped paths are kept silently by design: only a previously shipped path with other bytes is `unresolved-retired`. The keep is right for real consumer files, wrong for dev paths that came from cloning main.
- (B U2; A) The release still ships `hooks:typecheck` and `tsconfig.hooks.json` includes `.claude/scoreboard/**`; on main `bench-parallel.ts` imports a fixture the release drops.
- (A) getting-started.md Install clones `main`, the dev repo, then runs `/admin-factory-update`; so every new consumer starts with dev-only paths.
- (B U4) The updater can run from a partial copy on handover; a new import outside the scripts folder can break there.
- (B E2) The in-memory EmDash conversion of a `child-listing` services section keeps only heading and metadata: names, links, groups and featured lines are all lost, not only links.
- (B E3) Whether the converted page ships broken or a compare check stops it is unverified.
- (B E4, E5) `child-listing` is shared by several components; the text-only carve-out was restored deliberately (f226dcbc1e); block order and stored schema compatibility matter after first render.
- (B E10) EmDash 1.0.1 forbids nested repeaters and treats removed or newly required fields as breaking.
- Standing dissent: none.

## Taken

A's picks under Full autopilot, 2026-12-14, not operator words: 1a 2a 3a 4a.

1a by speed (standing value: the smaller map first; the charts are independent). 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?" and "fix root causes"; where the cause cannot be removed in a small change, the fork may take the loud stop and must say why. 3a by evidence: `RELEASE_DROPS` is the framework's own definition of dev-only, so removing those paths cannot touch a consumer-written file outside them, and `--check` shows it first; 3c alone leaves existing consumers broken. 4a by the operator's standing "what's the problem? Why is my CPU burning?" and "Make the tests small but meaningful". Rejected: 1b (the bigger map first for no ordering gain), 2b as a default (the hand step stays), 2c (silent loss), 3b (a hand step per consumer), 3c alone (existing consumers), 4b (slow live runs).

The session fixes both losses at their cause with the fewest new parts, lets the updater remove only release-defined dev paths after showing them, and proves with kept tests and in-memory pipelines. It gives up a real-browser render proof for #1064 and some speed on #1064. Traps avoided: 1a the small fix idling behind the large one; 2a a guard stacked on a silent loss; 3a consumer files deleted by a name guess, and every consumer repeating a hand step; 4a slow, CPU-heavy proofs.

Nothing dropped.

## Needs

- none foreseen: both charts are framework code changes with free local proofs (a scratch git clone for #1065, in-memory conversion for #1064). A late find is handled under the late-find rule.
