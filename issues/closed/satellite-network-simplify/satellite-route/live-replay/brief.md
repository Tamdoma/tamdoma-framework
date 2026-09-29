# Brief: live-replay

## What
(F) One labelled live run of the fixture network on the subscription. A checked-in run script creates a disposable consumer from one committed HEAD and drives the v2 route from `foundation-init` to a pending `network-human-gate`. Research, prose and rendered review are real sessions launched through `claude -p`. (B) After `content-finalize` the script plants one page fault. The real content gate must name that page, one repair batch must fix it, and the run then continues through build, audit, rendered review and the review gate to the pending human gate.

A checker validates the receipt against the C1 invariants only. (F) A minimal Playwright spec opens the rendered sites and STATUS.html and keeps its trace. C2 and C3 behaviour is proven by their own leaves' receipts from the same HEAD, which this leaf reuses.

## Why
- The chart requires "one combined C1/C2/C3 same-HEAD acceptance" before full-network rollout, and process-shape asks for "one labelled live replay before switching". The fixture network runs on recorded outputs, so nothing else proves the route with real sessions.
- (B) Component tests alone do not prove that a satellite finding flows through the real C3 envelope, repair worker, regeneration and current-build review at one HEAD. One planted fault closes that path.
- (F) The lease, stale-completion, scratch and slot-overlap demonstrations are the named proofs of phase-advance, session-lease, dispatch-scratch and batch-lane-trace. Repeating them here adds a second proof of each.
- (F) Rendered review capture runs through browser-core, which leaves no Playwright trace of the user-visible pages. The standing design requires one for user-visible flows.

## Done-criteria
1. (both) `.claude/workflow/scripts/run-satellite-live-replay.ts` refuses a dirty tree, creates the disposable consumer from the committed HEAD, and seeds the fixture network config (fixture-network design.md, "Leaf architecture"). It launches every session through batch-lane-trace's shared launcher. The consumer env has no `ANTHROPIC_API_KEY`, and its bun preload traps `fetch` to `api.anthropic.com` and logs any hit. These steps are the exported functions of `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (design.md), and the script calls them.
2. (both) The run stops with `network-human-gate` pending. (B) The completed phase events equal the v2 manifest's prefix through that pending gate (blueprint-route design.md, "Phase list"), and the repair round's repeated dispatches are checked separately (criterion 3). The receipt shows no domain purchase or deploy event.
3. (B) Fault and repair: after `content-finalize`, the script applies one documented byte mutation to one page and records its before and after hashes. `content-verify` writes a repairs envelope naming only that page. One repair batch holds only that page. The verify rerun accepts with `repairs: []`, and the run continues to the pending gate. (B) The receipt shows, under `content-verify`, the ordered failed gate, one-page repair, finalize and accepted gate dispatches.
4. (F) The receipt binds each record to session, tool-use and agent identities, transcripts, handoffs, logs and gate artifacts, and records the consumer's source revision. (B) It is `TraceReceipt<SatelliteReplayExtension>` from batch-lane-trace's session-trace module (design.md), not a second format, and the checker takes identity and tier checks from that module.
5. (F) `.claude/workflow/scripts/check-satellite-live-replay.ts` exits 0 only when every invariant in design.md holds.
6. Checker negatives each exit non-zero:
   - a trap hit or an API key in any session env
   - a batch holding two sites or more than 8 pages
   - an executed phase past the pending gate, or any purchase or deploy event
   - a missing site type or a hvac-only geography
   - an Astro marker or an anonymizer summary in new-route output
   - a build-record dist hash that differs from the audited bytes
   - a site with no fresh `review_results` entry, or two entries for one site
   - (B) a repair naming a second page, or a verify rerun that did not accept
   - a worker off its pinned model or effort
   - a revision differing from the recorded HEAD
   - (B) consumer `package.json` or `bun.lock` bytes differing from HEAD
   - (B) completed phase events out of manifest order, or a repair round missing its failed gate, finalize or accepted gate
   - a Playwright run with a failed spec or no retained trace
7. (F) Browser E2E: `npm run test:e2e:satellite-live-replay` in the consumer runs `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` with headless Chromium, trace on and no video. It serves each site through satellite-build's static server (satellite-build design.md, "Static HTTP server"). Per site it opens home, one depth-2 page and a missing path. It opens STATUS.html. It exits 0 and each trace is kept in the evidence directory.
8. (B) The implementation report lists the batch-lane-trace, phase-advance, session-lease and dispatch-scratch receipts or test runs at the same HEAD. A component receipt from another revision fails the acceptance.
9. The run command and the evidence location `.temp/satellite-live-replay/<revision>/` (gitignored, .gitignore:4) are committed in the runbook's new-route section before the run, (B) with the E2E package script and its pinned dependency. The consumer installs with a frozen lockfile and no manifest rewrite. The run happens once at that revision with no source edit after. The receipt is labelled `live`. The recorded fixture outputs are not overwritten.
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
- A logged-in Claude Code subscription on the machine running the replay. No API key and no env value.
