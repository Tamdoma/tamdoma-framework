# Position

Codex agrees with the planning brief's core direction: this should be a new sibling skill, generated through `meta-create-skill`, that owns only per-site link planning artifacts and leaves prose insertion, audit enforcement, browser-core internals, and cross-site orchestration to their existing owners. The issue is not a `write-content` extension. The existing `write-content` skill is a broad production copywriter with unit execution for business pages, while this leaf is a deterministic artifact planner with live authority verification, network-level anchor accounting, and downstream refusal coordination. Folding that into `write-content` would couple PBN-only constraints to a stable writing surface.

The new skill should stay named `write-network-link-plan`. It says what the artifact does, fits the existing `write-*` production-skill naming family, and avoids the ambiguity of `write-link-payload`, which could mean either planning links or placing links in Markdown. The deliverable boundary should remain strict:

- `04-content/dilutors.json` records two verified non-niche local-authority outbound targets per page.
- `04-content/link-plan.json` records the client link plan for footer, body, and an empty per-page `cross_links` hook for later orchestrator population.
- `content-weaver` consumes and places links, and may record refusal when the planned body link has no natural sentence.
- `pbn-quality-audit` verifies that the final built network honored the link plan, dilutor count, non-niche filter, and anchor distribution tolerance.

The plan should be tightened in four places before synthesis.

First, fallback authority pools must be treated as candidate pools, not trusted output. The brief says the fallback pool is "pre-verified", but the acceptance criteria require live-verified dilutors. Those two ideas only coexist if pool URLs are re-verified during every invocation before they are emitted. `last_verified` is useful curation metadata, not a substitute for the current `browser-core` check.

Second, anchor distribution should be quota/deficit based rather than weighted-random based. A gap-adjusted weighted pick can drift on small per-site samples. With roughly 14 client links per 10-page site and about 140 links across a 10-site network, a few unlucky weighted choices can exceed the 5pp audit tolerance. The skill should compute the current site's planned client-link count, compare `network_anchor_used_so_far` against target counts, allocate anchor-type quotas for the site's links using largest-remainder or deficit ordering, then deterministically shuffle those assigned types onto individual links. This preserves seed determinism and gives the audit a stronger guarantee than probabilistic steering.

Third, body-link count should be based on the total site page count, then selected from the eligible page set. If the target is `round(body_link_rate_per_site * total_pages)` and `home`, `about`, or `contact` are excluded, a normal 10-page site still gets about 4 body links as intended. If the skill instead computes `round(rate * eligible_pages)`, excluding 3 low-fit pages quietly reduces the site to about 3 body links, which misses the stated "~40% of pages" invariant.

Fourth, dilutor sourcing should be a per-site authority allocation pipeline rather than independent search for every page. The skill can still emit two per-page dilutors, but it should over-source and verify a site-level candidate set from the geography query templates, then allocate unique pairs across pages where possible. This reduces WebSearch/browser-core cost, makes duplicate control explicit, and better defends the outbound-gravity footprint than repeatedly discovering the same city/chamber/library URLs page by page. Per-page fallback should only run after the site-level pool cannot supply enough verified candidates.

# Recommended Direction

Proceed with a new generated sibling skill at `.claude/skills/write-network-link-plan/`, using `meta-create-skill` as the scaffolding owner and direct post-generation enrichment for data, schemas, process docs, examples, and tests.

The synthesized planning brief should preserve these decisions:

- Sibling skill, not a `write-content` subroutine.
- Skill-local `dilutor-queries.json` and `authority-pools/<geo>.json`.
- Live verification through the global `browser-core` unified adapter.
- No edits to `browser-core`, `write-content`, `content-weaver`, or `pbn-quality-audit` in this leaf.
- A one-way planning contract from this skill to `content-weaver`, with refusal handled by the orchestrator and audited downstream.
- Cross-linking deferred to the orchestrator through an empty per-page `cross_links` array.

The synthesized brief should adjust these implementation decisions:

- Treat curated authority pools as fallback candidate sources that must pass the same live verification and niche filter as fresh WebSearch candidates.
- Replace the weighted anchor sampler with deterministic deficit/quota allocation for each site's planned client links, followed by seeded shuffle.
- Add either `network_anchor_target_totals` or `planned_network_client_link_total` to the implementation contract if the orchestrator can provide it. If not, document the greedy deficit allocator explicitly and let `pbn-quality-audit` remain the final halt gate.
- Compute body-link target count from `sitemap.pages.length`, then choose that many pages from the eligible set; halt with a structured `INSUFFICIENT_BODY_LINK_PAGES` error if exclusions make the target impossible.
- Build a verified per-site authority pool first, then allocate per-page dilutor pairs with duplicate avoidance before using fallback pools.
- Put `cross_links: []` inside each `link-plan.json` page record, not only at top level, because cross-link targets attach to pages.

# Risks

1. **Anchor drift risk if weighted sampling remains the core algorithm.** The stated network tolerance is 5pp, so the planner should avoid probabilistic drift where a deterministic allocation can satisfy the same intent with less audit risk.

2. **Fallback trust risk if `authority-pools/<geo>.json` bypasses live verification.** A curated URL can go stale, redirect into a niche page, or return a soft error. Emitted dilutors must all pass the current invocation's verification path.

3. **Silent under-delivery risk in body-link selection.** Computing 40% against eligible pages instead of all pages can make the link plan look valid while delivering fewer body links than the network footprint model expects.

4. **Schema ownership ambiguity around `cross_links`.** The brief says both "per page" and shows a possible top-level field. The page record should own `cross_links` so the orchestrator can post-populate links without guessing which page a cross-link belongs to.

5. **Live network flakiness risk.** This skill is the only batch-02 content leaf with live network access. Its errors need to be specific and structured: `BROWSER_CORE_UNAVAILABLE`, `DILUTOR_CANDIDATE_VERIFY_FAILED`, `INSUFFICIENT_AUTHORITIES`, and `INSUFFICIENT_BODY_LINK_PAGES` are more useful than generic "failed to generate link plan" output.

6. **Overreach risk into downstream leaves.** The planner should not mutate content, relocate links after weaver refusal, or enforce audit policy. It should emit a deterministic plan and enough metadata for the next owners to do their jobs.

# Simpler Alternative

The simplest acceptable alternative is a single whole-skill `write-network-link-plan` without partitioned subroutines: one `SKILL.md`, one `process.md`, skill-local data files, schemas, examples, and a small test harness. That would reduce scaffolding complexity.

I do not recommend that alternative for this leaf because the work has genuine independent procedures: discovery, browser verification, page selection, anchor allocation, and validation. Those map cleanly to `discovery/`, `connectors/`, `prep/`, and `validation/` partitions already recognized by the local skill-shape contract. A partitioned skill also keeps `SKILL.md` as an overview-and-dispatch surface instead of stuffing live verification and allocation procedures into one long entrypoint.

# Checklist

- [ ] Keep the issue as a new sibling skill named `write-network-link-plan`.
- [ ] Generate the skill folder, `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md` through `meta-create-skill`.
- [ ] Direct-author enrichment files after generation: query templates, authority pools, schemas, process doc, anchor algorithm doc, niche filter doc, examples, and harness.
- [ ] Verify `.claude/skills/write-network-link-plan/` does not already exist before generation.
- [ ] Assert global `browser-core` is installed and callable before any live candidate verification.
- [ ] Invoke `browser-core` through the unified adapter only; do not edit the global skill.
- [ ] Treat fresh WebSearch candidates and fallback-pool candidates as the same validation class before emission.
- [ ] Apply the niche filter to URL, title, and H1 for every emitted dilutor.
- [ ] Re-verify fallback-pool URLs during the current invocation; never trust `last_verified` as current proof.
- [ ] Build a site-level verified authority candidate pool and allocate per-page pairs with duplicate avoidance where possible.
- [ ] Halt with structured `INSUFFICIENT_AUTHORITIES` when neither fresh candidates nor fallback candidates can supply two verified dilutors per page.
- [ ] Compute footer links for every page.
- [ ] Compute body-link target count from total site page count, then select from eligible pages.
- [ ] Halt with structured `INSUFFICIENT_BODY_LINK_PAGES` if exclusions make the configured body-link count impossible.
- [ ] Allocate anchor types with deterministic deficit/quota logic instead of independent weighted picks.
- [ ] Derive branded anchors from `persona.business_name`.
- [ ] Require exact-match anchor text source in the input contract, such as `client_primary_keyword` or a configured exact-match pool.
- [ ] Record both `anchor_type` and `anchor_text` for every client link.
- [ ] Put `cross_links: []` on each page record in `link-plan.json`.
- [ ] Keep actual Markdown insertion entirely out of this skill.
- [ ] Keep body-link refusal handling as a downstream `content-weaver` plus orchestrator protocol.
- [ ] Validate `dilutors.json` and `link-plan.json` against draft 2020-12 schemas.
- [ ] Include reference examples that prove every page has exactly two verified dilutors.
- [ ] Include a fixture or mocked harness that proves niche-keyword rejection and deterministic anchor allocation.
- [ ] Run the framework verification commands required by the implementation plan after generation and enrichment.

## Rebuttal Addendum

Claude's independent position validates the main planning direction: sibling skill, `meta-create-skill` scaffolding, skill-local enrichment files, browser-core live verification, network-level anchor steering, skill-owned body-link eligibility, and the two-leaf content-weaver refusal protocol. There is no meaningful disagreement on the issue's outer boundary. The synthesis should preserve that shared center.

The remaining disagreements are implementation-contract details, and they matter because this leaf feeds a hard audit gate.

First, Claude's fallback-pool language still risks treating curated pool entries as "pre-verified" output. I agree the pool should exist and should be skill-local, but the emitted `dilutors.json` invariant is stronger: every dilutor is live-verified for the current build. A pool entry's `last_verified` value is curation history only. Pool candidates must go through the same current `browser-core` verification and niche filter as WebSearch candidates before emission.

Second, Claude's gap-steered weighted-pick sampler is directionally right but too probabilistic for a 5pp network tolerance. A deterministic deficit/quota allocator gives the same network-level steering without sample drift. The skill can compute the current site's planned client-link count, derive target counts from the configured distribution and known prior counts, allocate the site's anchor-type quota by largest remainder or deficit order, then seed-shuffle the assigned anchor types across footer/body link slots. That approach preserves Claude's network-level model while giving Leaf 9 a tighter audit target.

Third, Claude keeps the body-link target as `round(body_link_rate_per_site * len(eligible))`. I think synthesis should instead compute the target from total site pages and then choose from the eligible set. The user intent says "~40% of pages" and the planning brief's examples repeatedly describe a 10-page site producing about 4 body links. If the default exclusions remove `home`, `about`, and `contact`, eligible-based math quietly lowers a 10-page site from 4 body links to 3. Exclusions should say where body links may land, not reduce the configured volume unless the eligible set is genuinely too small; in that case the skill should halt with `INSUFFICIENT_BODY_LINK_PAGES` or emit a review-blocking error.

Fourth, Claude's per-page WebSearch pipeline is correct in shape but likely too wasteful and duplicate-prone. The planner should source and verify a site-level authority candidate pool first, then allocate two dilutors per page with duplicate avoidance where possible. This still produces per-page dilutor records, still sources fresh candidates per build, and still supports page-seeded allocation, but it reduces repeated browser work and makes footprint diversity a first-class part of the contract.

Fifth, I would not adopt Claude's "accept fewer body links and continue" mitigation after content-weaver refusal loops exhaust. Continuing may be acceptable only if the downstream audit records a hard, operator-visible failure or explicit approval gate. The issue's outcome says every network ships with the configured link plan, so silently proceeding with under-delivered body links turns the refusal protocol into success-shaped error handling. Prefer: capped re-invocation, then structured `BODY_LINK_TARGET_UNSATISFIED` surfaced to the orchestrator/audit for halt or explicit operator approval.

Sixth, Claude says the skill must "accept and emit network state." Accepting `network_anchor_used_so_far` is required. Emitting this skill's site-level anchor counts is also useful, but this skill should not own or mutate the canonical network state. The orchestrator remains the state owner and should fold the emitted per-site summary into the next invocation.

Finally, Claude's creation-path correction is binding and should be normalized through the checklist. Any remaining phrasing like "Author `SKILL.md`" should mean "compose the handoff fields and verify/generated scaffold, then direct-author enrichment files," not hand-write the generated skill entrypoint.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal resolves nearly all of the material forks in Codex's favor, and the synthesis should treat those concessions as settled rather than reopening them: fallback pool entries are candidates that must be live-verified, anchor allocation should be deterministic quota/deficit rather than weighted random, body-link count should be based on total pages, dilutor sourcing should build a site-level verified pool before page allocation, `cross_links` belongs on each page record, and exact-match anchors need an explicit input pool.

Two details still need tightening before synthesis.

First, I do not agree with Claude's proposed "soft-warning" outcome after content-weaver re-invocation exhaustion. A bounded retry budget is right, but shipping fewer configured body links should not be treated as an ordinary successful network build. The planner can emit the plan, the weaver can record refusal, and the orchestrator can stop after a cap; after that, the state should be `BODY_LINK_TARGET_UNSATISFIED` and the audit or operator gate should decide whether to halt or explicitly accept the deviation. If the framework allows a quiet continue path here, it weakens the same invariant this issue exists to protect.

Second, the `planned_network_client_link_total` should be an orchestrator-provided input, not just an optional improvement. Leaf 17 already owns the network sitemap manifest and per-site loop, so it is the natural owner of the total planned footer plus body link count before this skill runs for the first site. The greedy deficit allocator is useful as a documented fallback for Direct Mode tests or partial fixtures, but the production blueprint path should provide the total. That keeps the anchor allocator deterministic and makes the audit result predictable instead of merely corrective.

Claude's browser-core preflight ordering preservation is correct and should be adopted: the skill should prove the unified adapter is callable before consuming WebSearch quota. The re-invocation cap is also correct as a loop bound, but the exhaustion result must stay review-blocking unless an explicit operator approval says otherwise.

## Addendum Log

- 2026-05-05: Wrote Codex independent planning position from `planning/plan.md` and local repo context. Did not read `planning/claude.md`.
- 2026-05-05: Wrote Codex rebuttal addendum after reading `planning/plan.md`, Codex's position, and Claude's independent position only.
- 2026-05-05: Wrote Codex rebuttal-of-rebuttal addendum after the user explicitly requested a deeper debate round.
