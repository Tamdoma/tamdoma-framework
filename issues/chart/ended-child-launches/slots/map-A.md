# Opening map (A) — 2026-11-08, ten issues #567-#576

Paths are relative to /home/ivan/Work/infra/tamdoma/framework. Repo facts were read in framework source today (Explore returns spot-checked at the cited lines).

## ended-child-launches (#567)

Reproduces. `.claude/hooks/scripts/recheck-completion.ts:328-331` refuses on `inspection.launches.length > 0` before it reads the terminal shape (332-335, `ended` -> `failed-terminal` at 359). The legacy path has the same order (464-485). `.claude/hooks/infrastructure/effort-evidence.ts:611-624` closes a Bash launch only with a `completed` task-notification placed before the terminal. A harness-ended child gets no such notice, so it can never close. The live path (`hook-state-tracking.ts` evaluateAgentStopBefore ~1795-1870) uses the same `inspectWorkerTranscript`. `suspended_stop` has one writer (`hook-state-tracking.ts:1929`) and no clearer. Delivered #466: issues/closed/pipeline-plumbing/ended-child-terminal. Its tests (`.claude/hooks/tests/pruned-child-replay.test.ts` ended-c1..c5) never combine `ended` with an open Bash launch.
Forks:
- F-E1 What an `ended` terminal means for its open launches. (a) An `ended` terminal closes the child's Bash launches, because the harness tears the child down with its tasks. Agent launches keep their own records. Invites: a surviving orphan shell writing after close, if the premise is false. (b) Keep refusing, and add an operator retire command that proves no process holds the task's output file. Invites: a manual step on every thrash, plus a new command surface. (c) Read the shell's output file or a process to prove it is dead. Invites: coupling to harness-internal paths.
- Proof need: whether Claude Code ends a subagent's background Bash when the subagent ends (harness-ended or not). The origin transcript is not on this machine. A free observation must come from local transcripts or docs. A real reproduction needs a model launch, which is a paid grant.
Pitfall: both the live and replay paths must change together (one predicate), or the live stop refuses while recheck passes.

## link-plan-drift (#572, #573, #574)

#572 reproduces. `write-satellite-content/scripts/verify-network.ts:2563` repairBrief sets `base.client_link = planRow.client_link`, copying the plan row verbatim, `body_link_planning` included. `prepare-briefs.ts:307-318` clientLinkFor projects four fields, and the schema (`page-brief.schema.json:52-74`, additionalProperties false) rejects extras. assemble-page.ts:307 emits `BRIEF_SCHEMA_INVALID`. Prep validates at prepare-briefs.ts:1092. Repair briefs are not validated at write. Earlier chart brief-plan-projection (handed off 2026-09-28) projected the prep path only.
#573 reproduces. `predeploy-dilutor-swap.ts:180` stores the whole pool as `candidate_urls`, and `dilutor-opener.ts:398-410` excludes every pending idea's full list from later pools. The minimum is one candidate per idea (dilutor-choice.md:19). verify-network.ts has no `withdraw` match. Only update-cycle.ts:39-47 writes `withdrawn_dilutors`. swap-candidate-drain (handed off 2026-11-05) made both openers subtract withdrawn URLs but not verify-network.
#574 reproduces. `arch-plan-satellite-network/scripts/network-plan.ts:1088-1096` reuses the recorded 04-content pair whenever a plan is recorded and no update run is open, never comparing it with `state.drawnSitemap.pages`. The reporter's patch keys reuse to slug equality.
Forks:
- F-L1 #574 reuse key. (a) Reuse only when the pair's pages equal the drawn sitemap (the reporter's patch, measured on a real network). (b) Always reallocate. Restamps generated_at and invites churn downstream. (c) Halt on mismatch. The operator then has no command that clears it, because a second rerun writes identical bytes.
- F-L2 #573 reservation. (a) An idea reserves only the candidates it needs (one, or k for k replacements). (b) Same-site ideas share one pool. Invites: cross-idea coupling in the opener. Also: verify-network flags a page still linking a withdrawn URL (halt per signpost 6a).
- F-L3 #572 projection. (a) One exported projection used by both writers, plus repair briefs validated with the same schema at write. (b) Strip the field in repairBrief only. This is the instance fix the class has already escaped once.
Proofs: none outside. All are repo-internal, using recorded fixtures (fixture-network spine).

## fork-tool-boundary (#568)

Reproduces structurally. `.claude/settings.json` PreToolUse matchers are Write, Edit, Skill, Read and Bash, with no `mcp__` matcher. No code denies `mcp__claude-in-chrome__*` (grep). Tier 4 is prose only (`.claude/workflow/orchestrator.md:72`, `.claude/docs/browser-default.md:43-46`), and browser-default.md:71-73 carves out an interactive agent's harness browser with "no stop, prompt, gate or marker". `arch-discover-providers/subroutines/discovery/search-providers.md:16` requires a `google.com/maps/...` URL but names no fetch path. Earlier charts: browser-core-path (2026-10-04, framework ignores claude-in-chrome) and bash-capabilities (2026-10-07, removed Bash PreToolUse enforcement).
Forks:
- F-T1 Enforcement point. (a) One PreToolUse hook matching `mcp__claude-in-chrome__.*` (and the other personal-browser MCP servers) that denies when the call comes from a framework dispatch (agent_id resolves to a skill dispatch). The operator's own interactive use stays allowed. (b) Enforce each fork's `allowed-tools` generically for every tool. Invites: a broad deny surface that every skill author must keep exact, the kind bash-capabilities removed. (c) Rely on Claude Code's own allowed-tools semantics. Needs proof of what the harness does (the docs say allowed-tools grants without prompting, not that it restricts).
- F-T2 Maps facts path. (a) search-providers names connectors/browser-automation (Tier 1) for Maps profile reads. (b) Accept WebSearch-only URLs and allow null. This changes the PROVIDERS_GBP_INVALID halt. (c) Halt and ask the operator.
Proof needs: a PreToolUse hook sees MCP tool calls and their agent_id inside a fork. Free observation: hook input logs (`.claude/hooks` logger) from a real session, or the Claude Code hooks docs. Tier 1 connector reaches Google Maps: a free local run of the connector against one Maps URL.

## astro-output-gates (#569, #570)

#569 partly reproduces. The only raw-img denial is `dev-build-astro/scripts/lib/architecture/structure-checks.js:39-71` checkInlineHtmlInPages, scoped to `src/pages/**/*.astro`. Components are unscanned. SKILL.md:482 names verify-astro-architecture.js, and prohibitions.md:124 and 178 claim auto-enforcement. Built HTML: verify-first-paint.js checks first-paint only. Earlier chart website-page-weight (kit OptimizedImage, first-paint guard, Lighthouse floor).
#570 reproduces. No producer of `/og-image.jpg` (grep). The kit layout defaults to it (`kit/pattern-layout-template.astro:38,48,87,96`). The emdash layout emits only when set (`kit/emdash/pattern-emdash-layout.astro:81,90`). The og_card slot exists (design-bootstrap-image-slots slot-planner.ts:118, helper prompt 1200x630 PNG/JPG), and generate-og-card-template.mjs writes only an SVG. No dist gate on og:image or twitter:image. post-build-gate.md checks only 404 absence. kit-canonical-url (2026-09-29) gated canonical, og:url and twitter:url.
Forks:
- F-A1 #569 check surface. (a) Extend the existing scan to components and layouts (source .astro), so raw `<img>` on a local raster fails and remote or SVG is exempt per the image contract. (b) A dist check: every built `<img>` pointing at a local raster must be an optimized output (`/_astro/` or the publisher candidates). Catches later edits and markdown images too. (c) Narrow the table to the pages-only scan (1b-style). Rejected by signpost 1a, because unoptimized LCP ships to clients.
- F-A2 #570. (a) A dist gate on every built HTML page: og:image and twitter:image present, absolute, equal, PNG/JPG, pointing at an existing dist file of 1200x630 (or at least 600x315). Plus the og_card slot's bytes published as `/og-image.jpg` by the existing media publisher. (b) The gate only, with the producer left to each site. Invites: the gate halts every site that lacks a card, with no producer to fix it.
Proofs: internal. Sharp or the existing image tooling reads dimensions (check installed deps).

## shopify-go-live-email (#571)

Outside framework source. The blueprint lives only in consumer Tamdoma/flexadur. The operator decided on 2026-10-03 (headless-shopify-search/forks/delivery-owner.md) that headless Shopify blueprint work belongs to a future Shopify extension chart. shopify-launch-steps (#532) closed 2026-11-03 with no framework leaf, as input to that future chart. No such extension chart or open item exists.
Fork:
- F-S1 Owner. (a) Same as #532: no framework leaf, recorded as input to the future Shopify extension chart, chart Closed, issue closed with that pointer. (b) Write a framework checklist anyway. Contradicts the operator's 2026-10-03 decision, so it is the operator's call, not A's. (c) File into the consumer repo flexadur. That repo is not registered.
The urgent part (owner not notified, developer receiving customer PII) is already fixed by hand per the seed. Under autopilot, closing #571 on GitHub is a close the chart records as delivered/duplicate-routed. Shopify-launch-steps waited for the operator's "1a" before closing #532.

## cross-network-design (#575)

Reproduces structurally. `design-satellite-homepage/scripts/design-prep.ts:415` passes only `config.client?.industry`. `units/network-plan.md:36-37` (rules 3-4) asks for industry-derived ideas, distinct within one network. check-site-design.ts and check-homepage-directions.ts take one network root. No seed or randomness input to direction choice (grep). Each client is its own consumer repo, so cross-network memory needs cross-repo state, which signpost 3a forbids.
Forks:
- F-C1 Diversity source without shared state. (a) A per-network seeded draw: design-prep derives a seed from network_id and draws constraint axes from large committed catalogs (font families, base hue band, direction vocabulary exclusions), and the network-plan spec carries them as required constraints. Different networks land in different regions without memory. (b) A local cross-network registry (machine-local file of used fonts and palettes). Forbidden by 3a and invites drift across machines. (c) Extend the overused-font list (Bodoni Moda, Jost...). An instance fix that moves the convergence to the next fonts.
- Proof: model-judged writer output. A done-criterion needs a recorded network-plan run. A fresh call changes the prompt (model-facing input changed), so it needs a paid grant, or the criterion is narrowed to the deterministic part (constraints drawn and checked by check-homepage-directions).
Pitfall: the checker must verify the writer obeyed the drawn constraints (writer and checker share one rule).

## photo-sourcing-lane (#576)

Reproduces. photo-gate.md offers done, skip and keep only. The placement lane (photo-gate.md:46-55) says "inspect each candidate photo next to its page" and "leave unusable photos out", but it does not require viewing the image against the page topic. Canned placements (`--placements`, "agent-authored or recorded") bypass the lane, which is what the #576 run did. Rendered review (test-rendered-satellite-batch/SKILL.md) has no photo judgment.
Forks (signpost 2a: relevance first, generation separate):
- F-P1 Relevance. (a) The placement lane must open each photo (Read the image), state what it shows, and exclude one that does not show the page's subject. The reason is recorded per file, and every done reply's placements come from that lane. (b) Add a photo-topic judgment to rendered review. Later, and a full rebuild per miss. (c) Both.
- F-P2 Generation lane. (a) Off route for now, with the operator's codex sequence recorded as a documented manual step. (b) An optional `--source generate` route calling `codex exec` image_generation per page, behind a per-run operator opt-in (3a). Needs a codex login proof and a paid grant.
Proof needs for P2b: `codex exec` with image_generation on this machine's login (a paid model launch, grant needed).

## Systemic problems

- S1 Declared rule, no enforcer: #568 (allowed-tools and Tier 4 prose), #569 (table owner lacks the check, prohibitions.md claims auto), #570 (kit default card with no producer, library rules with no gate), #573 (withdrawn_dilutors written, never read by verify-network), #576 (placement lane's "unusable" rule has no relevance test, and canned placements skip the lane). Remove at the named owner (signposts 1a, 5a).
- S2 Derived artifact copied or reused instead of re-derived from current inputs: #572 (repair writer copies the plan row, prep projects), #574 (recorded pair reused, keyed only to "plan recorded"), #573 (a pending idea freezes the whole pool). The earlier fixes brief-plan-projection, recorded-plan-fit and swap-candidate-drain each fixed one writer path, and these are the paths they missed. Remove by one derivation per artifact, used by every writer, with reuse keyed to its inputs.
- S3 Uniqueness scoped to one network: #575 (and #564, already charted). Remove by a per-network seeded spread, not shared memory.
- S4 Terminal proof order: #567. A valid terminal shape is never reached because an earlier gate assumes every terminal can close its launches.
- S5 Owner outside framework: #571.

## Split

Seven charts as created. link-plan-drift: one issue with three parallel leaves (repair-brief projection, swap reservation plus withdrawn check, recorded-pair reuse key). astro-output-gates: two parallel leaves. The others are one leaf each, except photo-sourcing-lane (relevance leaf only, unless P2b). No cross-chart dependency.
