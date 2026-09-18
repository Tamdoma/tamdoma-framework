# Round 1, pass 2 (merged A+B, presented to operator once B's rebuttal lands)

Settles every open fork across the seven charts written today so leaves can be drafted in one handoff. Recommendations come from both maps; attribution marks where A and B differ.

### Q1 · #16: close as already fixed, or open a leaf for the residual live-root decoy test and the narrow root guard?
Research: better-than-training · HEAD test file, git 9247e844a/95338dd3f, closed leaf selftest-spec-safety/fixture-isolation · 2026-09-18 · destructive site gone (both).
- A (recommended, both): close at intake, reporter re-vendors. Leaf only on a HEAD reproducer.
- B: open a leaf now for the decoy test and a whole-tree guard. Cost: work without a demonstrated defect.
Pitfalls: root resolution is cached, so an env override alone would not prove isolation (B).

### Q2 · #17: keep static and ajax modes with one owner each, or AJAX only?
Research: better-than-training · Botpoison SDK 1.0.0 source (B), Formspark AJAX docs (both) · native submit after challenge cannot be cancelled.
- A (recommended, both): two modes, one owner each, validator rejects mixed markup, no schema change.
- B: AJAX only. Cost: retires a working mode and the redirect UX some sites want.
Pitfalls: `X-Formspark-Status` is not browser evidence; define evidence per transport.

### Q3 · #17: what makes a protected form "validated"?
Research: better-than-training · form-integration.md:78-108 no-live-probe rule (both).
- A (recommended, both): deterministic browser tests (one outbound request, no navigation in AJAX mode, restored UI on failure), delivery unverified.
- B: authorized live submission. Cost: sends real mail to a customer inbox; needs endpoint and recipient named by you.
Pitfalls: a 200 response is not inbox arrival.

### Q4 · #18/#20: derive built-in variables from references, or add a second declaration?
Research: practitioner artifact · GTM4WP maintainers' export 2026-08-10 (B); better-than-training · GTM API tag reference (B).
- A (recommended, both): derive from references with one symbol table (user, built-in, intrinsic like `_event`), reject unresolved.
- B: `builtin_variables_required` in desired state. Cost: no producer exists; two sources of truth.
Pitfalls: key is `builtInVariable`, not #18's `builtinVariable`.

### Q5 · #18/#20: schema-directed export at the one boundary, or string normalization?
Research: same sources as Q4; write-deliverables.md:79-100 is the single boundary (both).
- A (recommended, both): schema-directed serializer, source contracts fixed at the source (`oncePerLoad`, `needed`, `arg0` variable + `arg1` literal), real-export fixture, disposable-workspace import as release evidence, Merge instruction in the guide.
- B: uppercase every `type` and map names post hoc. Cost: corrupts template ids and parameter values.
Pitfalls: serializer/verifier agreement is not importability; require a real import preview.

### Q6 · #20: naming convention advisory or an import gate?
Research: practitioner · Julius Fedorovicius, Analytics Mania (B); better-than-training · Google Merge/Overwrite guide (B).
- A (recommended, both): advisory in generation, stable names on re-import.
- B: regex gate with rename. Cost: Merge keys on names, renames create duplicates.
Pitfalls: none beyond the duplicate risk.

### Q7 · #19: gate on public readiness with one resolved target, or keep the workstation resolver?
Research: better-than-training · Node TLS docs, Cloudflare proxy-status docs, domain-readiness.ts:127-169 (both).
- A (recommended, both): resolve public A/AAAA once, connect by address with servername and Host, full certificate verification, four distinct outcomes (dns, connect, cert, http), local resolver reported separately.
- B: keep hostname connect, only stop swallowing errors. Cost: route fetch still depends on local DNS.
Pitfalls: Cloudflare API record content is configuration, never the probe target; `rejectUnauthorized:false` must go.

### Q8 · #19: what proves public propagation?
Research: better-than-training · existing DoH resolver list domain-readiness.ts:54-58 (both); model-knowledge for quorum, no practitioner source found.
- A (recommended, both): small explicit resolver set, per-resolver outcomes recorded, bounded address attempts, quorum you name (default: all listed resolvers agree on at least one address family).
- B: one designated resolver. Cost: a single stale cache blocks or passes wrongly.
Pitfalls: do not require every anycast address worldwide from one workstation. Say whether IPv6 must also pass.

### Q9 · #21: MPA-only generation, or MPA default with an SPA opt-in?
Research: better-than-training · Astro view-transitions guide, v6 upgrade guide (`<ViewTransitions />` removed), GA4 SPA docs · 2026-09-18 (both).
- A (recommended, both): MPA-only. Router removed from template, checks, mockup expectations, guides and analytics defaults together; init on document readiness; CSS `@view-transition` optional.
- B: keep an opt-in. Cost: two tested init and analytics lifecycles.
Pitfalls: ban the router, not every `astro:transitions` helper; decorative CSS is not a pass condition.

### Q9b · #21: consumer audit as a read-only inventory leaf, and which repos?
Research: better-than-training · A's ~/Work sweep (one router hit: Igor Zujic; flexadur, Stopsol, Reliable Clinical Experts clean).
- A (recommended, both): inventory leaf in this repo listing router, Astro version and GA4 history-measurement per site, over a repo list you give.
- B: operator step outside the framework. Cost: no recorded evidence.
Pitfalls: a leaf cannot edit consumers.

### Q10 · Astro: recorded tested baseline (7.3.3 today) or floating npm latest?
Research: better-than-training · npm registry, v6/v7 upgrade guides against kit usage · 2026-09-18 (both).
- A (recommended, both): recorded baseline with integrations and lockfile, refreshed by explicit decision.
- B: floating latest. Cost: "no regression" becomes unrepeatable.
Pitfalls: Node 22.12 in every build environment; Rust compiler rejects unclosed tags, so build the materialized kit rather than regex it.

### Q11 · Astro: new builds only, or also migrate existing consumers, which ones?
Research: better-than-training · consumer versions (5.0 to 6.4.7) (A); environment-check.md:84-111 has no version migration (B).
- A (recommended, both): framework targets the baseline; named consumers migrate through an explicit compatibility transaction tested from a 5.x and a 6.4.7 origin.
- B: all consumers. Cost: untestable without an inventory.
Pitfalls: MPA switch is an intentional behavior change, not "unchanged".

### Q12 · Docs: context7 curl as the only lookup, or context7 plus kept official MCP specialists?
Research: better-than-training · context7 endpoints measured, _principles.md "curl over MCP", svelte-docs MCP broken on Linux (A); context7 API guide, Svelte remote MCP, Astro build-with-ai docs (B).
- A (A recommends): context7 curl only, MCP entries retired. One transport that works in forked workers and hooks.
- B (B recommends): context7 plus Astro MCP kept and Svelte moved to mcp.svelte.dev/mcp. Cost of A: one index, no specialist coverage.
Pitfalls: MCP availability inside forked workers is unmeasured either way.

### Q13 · Docs: halt when required evidence is missing, or continue from memory with a warning?
Research: better-than-training · context7.md HALT table vs fetch-docs.md:180-197 continue (both).
- A (recommended, both): required migration/API evidence halts; supplementary excerpts non-blocking; one return contract; `CONTEXT7_API_KEY` supported by name.
- B: always non-blocking. Cost: fails exactly when the model lacks the knowledge.
Pitfalls: cache key must include version and have a named writer, or stay in memory.

### Q14 · Docs: lookup trigger is version drift, a per-skill topic list, or both, and which placements first?
Research: better-than-training · candidate placements S1-S6 (B); model-knowledge for the trigger, no source prescribes placement.
- A (recommended, both): both. Version gate at environment-check plus a short topic list per skill. First adoption: dev-build-astro setup/config/content, plugin-dependency-setup, analytics fetch-docs moved before desired state, cf-workers config generation.
- B: uncertainty only. Cost: not actionable by a worker.
Pitfalls: pass package and installed version in every query; no refetch per component.

Reply `1-A 2-A ... 14-A`, or numbered free text. Q8 and Q9b need names from you (quorum, repo list).
