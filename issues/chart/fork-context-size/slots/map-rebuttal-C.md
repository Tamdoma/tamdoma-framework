# Rebuttal C: fork-context-size map

Slot C, 2026-10-04, Claude Code 2.1.289. Disagreements only. Read: map-merged.md, map-A.md, the fork section of map-B.md.

## 1. K1

### Position change: C withdraws O1 as the primary and now recommends O2

Two things changed since map-C.

- R1 The operator moved trimming to skill-model-rewrite. My O1 relied on trimming the two routes over 128,000 (map-C K3-O1). Without it, O1 leaves dev-build-astro `default` (207K), write-content `default` (137K) and mixed batches (M9, up to 267K) failing closed until another chart lands. That makes this chart depend on skill-model-rewrite, which the merged Split says it must not.
- R2 New probe p9 (T1, this session). One `context: fork` skill with ten `!` lines, project setting `bashOutputMaxChars: 30000`: eight lines printing 29,000 characters each and two printing nothing. The fork's first prompt was 232,440 characters, zero `<persisted-output>`, all eight pages present, in file order, and the body text after them intact. Each empty line became the text `(Bash completed with no output)`. Transcript: `~/.claude/projects/-tmp-claude-1000--home-ivan-Work-infra-tamdoma-framework-0b7c0781-d6e3-47f9-8d1b-eeb3a999c8a5-scratchpad-fcs-probe-c/fd006208-fbd3-4a9a-8a80-3d450c75ca3f/subagents/agent-a71806098f5e95340.jsonl`. This answers A's open probe P1 and A's "empty parts print nothing" assumption (map-A Q1b): they do not print nothing.

So O2 delivers 232K at the default ceiling with no setting. It is the only option on the table that meets "at any injected size" inside this chart.

### Against O1 (my former recommendation)

Strongest failure case: a consumer install without the setting, or on a Claude Code older than 2.1.261, or with a user or managed setting below 128,000. The injector guard reads the project file and passes, the host persists anyway, and the fork runs on a preview. Only the live check catches it, after the run. Second cost, raised by A (map-A Q1d): the setting widens every Bash result in every session, including the orchestrator's, to 128,000 characters. Third: G1 is still unknown, so shipping the setting to consumers is unproven.

O1 stays useful only as an optional local mitigation before the fix ships. It should not be a requirement.

### Against O3 (B)

Strongest failure case: a batch slot worker. Its contract is Read and Write only, two turns, reads limited to `work.items` (M14, `write-batch/SKILL.md:59`). A 115K dev-assemble bundle cannot be read in one Read call (the Read tool caps a result by tokens, and local transcripts already show sliced reads, map-C F26), so the worker needs several extra turns, each re-sending the growing context. O3 therefore rewrites all ten batch contracts and the two-turn rule, which L2 calls "the authoritative worker contracts, unchanged".

Other objections:
- R3 The gate needs per-fork state: which bundle belongs to which agent, which ranges were returned, when the snapshot expires. That is new hook machinery of the kind L4 deleted. B's own map lists the open questions (map-B Q2, Q3): partial slices, reads through other tools, denied reads.
- R4 Coverage tracking checks the form of model tool calls (offsets and limits). A mechanical check on exact call shapes will block real work when the Read tool changes its slicing.
- R5 It keeps the persisted file as the delivery path and guards it. O2 removes the persisted file from the path.
- R6 Cost: O3 delivers the same characters as O2 plus one turn per read. It is never cheaper.

### Conditions on O2 that the merged map does not state

- C1 Page by JavaScript string length, not bytes. The host compares characters (map-C F9). A byte count is safe but wastes room on non-ASCII text. Leave margin: p1 and p2 put the boundary between 29,900 and 30,100.
- C2 Unused pages must print a short fixed line, or the fork sees `(Bash completed with no output)` once per unused page (p9).
- C3 Fixed page count K sets a new ceiling of K times the page size. K = 10 at 28,000 gives 280,000, above the largest measured case (267K mixed write-batch). Overflow beyond K must still fail closed (K2). So "any size" is true only up to K pages, and the static test in K4 must assert headroom.
- C4 Each page reruns the injector. Pages are consistent only if the inputs do not change between runs (G4 applies to O2 too, not only O3). The window is one skill start. The live check should compare the delivered prompt to one fresh build.
- C5 The slot renderer must page the worker body plus context, and the rule "exactly one inject line" (`inject-context.ts:257`) becomes "exactly the K page lines".
- C6 Permissions are unproven for K commands that differ by a page argument under the framework's real permission mode (changelog 2.1.271: inline `!` commands follow default-mode rules in auto mode). p9 ran with `claude -p` in a scratch project. This needs one run inside the framework with its hooks.
- C7 L1 must be superseded by the operator in words. The spirit of L1 survives: every page line is the same strict call on bare `$ARGUMENTS`, with no guard and no `|| true`.

## 2. Merged findings that misstate my evidence

- M3 Add p9. The claim "per `!` command" is now proven for ten lines and 232K, not only two lines.
- M7 "16 skills" is A's count. Mine is 46 routes in 15 skills. A lists test-audit-journey-strategy, which did not exceed 30,000 characters in my run. A measured bytes and I measured characters, which may explain one route near the line. The number should be stated with its unit.
- M9 The single-type and mixed batch ranges are B's. Mine were write-batch 55-68K, dev-extract-batch 69K, dev-assemble-batch 115K, and 259K for a synthetic write-batch with all 16 unit types. Seven of my batch variants errored and are unmeasured (arch-template-build-batch, design-compose-batch, design-variant-batch).
- M10 "most likely came from the worker's Read" is my guess, not a finding. Label it as fog.
- K3-O1 (trim the two default routes) is attributed to me. I withdraw it here, since trimming is now out of scope.
- K5 becomes moot under O2. No setting is shipped.

## 3. Missing items

- N1 Fork: page count and page size (C3). It decides the real upper bound and the number of bun starts per invocation. Unmeasured: the added start latency of K injector runs.
- N2 Fork from A that the merge dropped: the dead `BEGIN INJECTED LIBRARIES` rule (M13) needs a decision, delete or replace (map-A Q6).
- N3 Fork from A that the merge dropped: handoff placement (map-A Q5). Under O2 the handoff sits whole in page 1 when it is under one page. An oversize handoff needs a stated rule.
- N4 Fog: permission behaviour of K page commands in the framework's permission mode (C6).
- N5 Fog: whether the host has a total first-prompt limit above 232K. p8 passed 200K and p9 passed 232K. Nothing larger was tested, and 267K is the largest measured need.
- N6 Lock detail missing from L5: context-trim K2-A already decided that "the batch wrapper's two-turn/allow-list rule changes" for design variant workers (`design-homepage-variants/forks/context-trim.md:26`). M14 should note that the two-turn rule is not uniform across batch workers.
- N7 Pitfall: full delivery of 207K is about 52k tokens per dev-build-astro fork start. O2 makes that cost real for the first time. This chart delivers it and skill-model-rewrite reduces it. The operator should accept that order in words.
