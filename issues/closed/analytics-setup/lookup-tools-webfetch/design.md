# Design: lookup-tools-webfetch

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From analytics-setup chart fork docs-identity (Documentation library identity), Taken

Operator 2026-10-06: Round 20 "1a | 2 - label honestly  then do a normal web search instead | 3a |", Round 20b "1a - unban WebFetch, there's no point in having it banned. Use that one too | 2 - the helpers should have access to everything necessary |".

Reason (operator): the agent judges which docs are right, versions stay honest, a missing version triggers a normal web search, and every agent doing lookups has the tools it needs.

- Identity (1a): the calling agent builds subject identity from the consuming project (package name, exact installed or planned version, repository + directory, homepage) or, for GTM/GA4/Clarity, publisher + product + API revision. It picks among Context7 candidates and records a one-line identity and topic reason. Scripts check function only: subject facts present or explicitly unavailable, fetched = picked, nonempty content, provenance, version label not contradicting the source. No ID table. Remove context7.md:53 first-result rule, :59 nearest-lower fallback and :342 first-20-lines sign-in heuristic. whole-skill-default.md:225,228 resolves the consumer's installed Astro, planned baseline only when not installed.
- Version (2): content for another release keeps its real label and is marked not proof for the requested version. Unversioned content keeps an unversioned label. Whenever the requested version or API revision is not established, the agent runs a normal web search (versioned docs, release notes, changelog, API reference for the revision actually called, e.g. GA4 Admin v1beta at ga4-admin-api.md:90). Web results pass the same identity judgment, record final URL and served version. Nothing exact leaves the honest label, and version questions go to installed code or a functional proof.
- Wrong match (3a): rejected candidates go to lookup diagnostics with a reason, never evidence. The same web-search step runs (replaces context7.md:60,215 primary-URL-only-when-unversioned path). Nothing acceptable gives DOCS_UNAVAILABLE with cause. Work continues under the nonblocking docs contract, and unresolved functional questions return to their owner.
- Evidence tables (all callers: fetch-docs.md:85,124, environment-check.md:50, plugin-dependency-setup.md:93, component-build.md:148, whole-skill-default.md:225, dev-cf-workers-deploy SKILL.md:238, dev-assemble-batch SKILL.md:84): accepted, consulted content only, with subject, source identity, final URL, requested vs served version, fetch time, reason. Excerpts stay out of deliverables and logs (fetch-docs.md:115).
- WebFetch unbanned (20b 1a): orchestrator.md:67-73 and browser-default.md:19,20,36,98-100 state the document-fetch choice (WebFetch, honest plain HTTP or connectors/browser-automation, agent picks), DOM interaction, screenshots and rendered-state checks stay on the connector. default-browser-policy.ts drops the WebFetch-only instruction check (:248,263) and keeps scanTextFile (:240), negation/historical handling (:233,236) and MCP registry checks (:407). Tests: default-browser-policy.test.ts:53,65 (WebFetch now clean, other assertions kept), fixtures webfetch-prescription.md becomes an allowed case, webfetch-guidance.md:1 stale prohibition removed, scan-snapshot.json:26,32 records removed. browser-path-policy.test.ts:84 and browser-policy-hooks.test.ts unchanged. Personal-browser MCP, UA spoofing and direct engine bans stay.
- Tools (20b 2): WebSearch and WebFetch declared in arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy, dev-assemble-batch, meta-batch-slot-1..10 and the generator make-batch-slots.sh:24. _template/SKILL.md:141 and orchestrator/parallel.md:306 updated.
- Worker identity: resolved subject facts (installed vs planned, exact version or API revision, package/publisher links, unavailable metadata) travel in the batch handoff (batch-size-fit.ts:35,67,75, batch-lane.ts:158 for creation and repair) and are rendered by context-build.ts:240,248. Missing facts return the question to the owner.
- Worker turns: one parallel read stage, only the lookup rounds the question needs, one write stage, no verification reread. Research ends at sufficient accepted evidence or a reported failure. Log records 2 + lookup rounds. Edits dev-assemble-batch SKILL.md:55,59,61,84 and orchestrator/parallel.md:82,308.
- Pending pre-handoff proof: real Context7 search plus context retrieval with the leaf's auth mode, one WebSearch and one WebFetch of a docs page from a lookup skill and from a batch slot. If authenticated Context7 is chosen, the operator names the CONTEXT7_API_KEY holder.

Foreclosed: pinned library ID table (1b); script-only identity rules; first-result and nearest-lower selection; compatibility claims from another release (2b); blocking work on missing docs (3b); keeping WebFetch banned; workers without lookup tools; fixed lookup-turn cap.

### From the operator's 2026-10-06 handoff answer

Operator 2026-10-06 verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."

- O3a: Context7 runs anonymous. No CONTEXT7_API_KEY input.
- A1: the pre-handoff GTM proof was declined, so issue cta-click-tracking (#149: cta-click-coverage, gtm-managed-reconcile) is held until the live GTM test. This issue carries #148 and #150 only.

### Scope of these decisions in this leaf
- From docs-identity: WebFetch unbanned (20b 1a), tools (20b 2), worker identity transport, worker turns. Excluded to docs-source-identity: identity selection (1a), version labels and the web-search step (2), wrong matches (3a) and evidence tables.
- Context7 auth mode is anonymous (operator 2026-10-06, O3a). This leaf does not call Context7.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or secrets. Outside calls are WebSearch and WebFetch from Claude Code sessions, read-only.
- Criterion 3 is a real outside call, because tool permission and host behavior are under test and no smaller test proves them. The pre-handoff proof in readiness.yaml (passed 2026-10-06) covers a main session and a background subagent only. The arch-create-analytics-config session and the batch slot with its skill `allowed-tools` are met by the leaf's own run through `launchSkillSession`. (B)
- Policy changes are proven in the hooks tests at the scanner boundary. default-browser-policy.test.ts:53,65 changes its WebFetch expectation, other assertions are kept, fixture webfetch-prescription.md becomes an allowed case, webfetch-guidance.md:1's stale prohibition is removed, and scan-snapshot.json:26,32 records are removed. browser-path-policy.test.ts:84 and browser-policy-hooks.test.ts are unchanged.
- The batch handoff change is a chain input to workers. Batch-size-fit and context rendering run real in the hooks tests on hand-written handoffs.

## Leaf architecture
Owned surfaces:
- `.claude/workflow/orchestrator.md:67-73`, `.claude/docs/browser-default.md:19,20,36,98-100`.
- `.claude/hooks/infrastructure/default-browser-policy.ts` (:233,236,240,248,263,407) and its tests and fixtures under `.claude/hooks/tests/`.
- Skill frontmatter: arch-create-analytics-config SKILL.md (:15,20), dev-build-astro SKILL.md:9, dev-cf-workers-deploy SKILL.md:12, dev-assemble-batch SKILL.md:9, meta-batch-slot-1..10, `_shared/scripts/make-batch-slots.sh:24`, `_template/SKILL.md:141`.
- `_shared/scripts/batch-size-fit.ts` (:35,67,75), `batch-lane.ts:158`, `context-build.ts` (:240,248), dev-assemble-batch SKILL.md (:55,59,61,84), `workflow/orchestrator/parallel.md` (:82,306,308).

Interfaces:
- Batch handoff field: `subject_identity: { name, installed | planned, version | api_revision, links, unavailable: string[] }` per lookup subject.

Exclusions: Context7 selection and evidence tables, bash-capabilities Bash hook removal (file overlap in browser-policy.ts only).

Dependencies: none.
