# Position

The planning synthesis already cut P1..P5 with authored acceptance, so this position judges executability, not direction. D1..D10 are inherited and none is contested. Six defects would surface at execution or, worse, after it.

### C1 — Key the digest on the marker contract the repo already enforces

Recommendation: P1 extracts sections through the `data-section` contract an existing verifier owns, rather than authoring a second extraction rule.
Evidence: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:114` matches `<(header|section|footer) ... data-section="literal">`, and the same file refuses dynamic values so the marker stays deterministic; the marker is present in rendered output at `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html:10`.
Smallest safe change: P1 states the element set `header|section|footer` and the literal-only rule, naming that verifier as the contract source.
Verify: the element set in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash` matches `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:114`.

### C2 — Set-Jaccard still passes a one-skeleton network whose members have unequal page inventories

Recommendation: strike P1's own constraint "leave `structuralSimilarity` unchanged"; the aggregation operator is in scope for this repair.
Evidence: `structural_digests` is one entry per rendered page at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:492`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralSimilarity` Jaccards the two per-page digest *sets*; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:pair` compares `value > threshold` against the production `0.7` in `.claude/skills/test-audit-satellite-network/kit/quickref.md:47`. Two five-page sites that share one skeleton but only three page kinds score `3/7 = 0.43` and pass, however correct the digest is. The symptom this leaf exists for names differing page inventory explicitly (`planning/plan.md` `## Observed Symptom`).
Smallest safe change: aggregate by containment over the smaller digest set, reusing the shape already in the file at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:maxContainment`. D1 preserves the metric name, the threshold key, the `value > threshold` comparator, and the halt code; it never froze the operator, so nothing inherited is overturned.
Verify: `bun run test:audit-satellite-network` with the C3 fixture reports `fail`.

### C3 — P4's two fixtures do not cover the case that produced the symptom, nor the production threshold

Recommendation: P4 adds a third case, same section sequence with unequal page inventory, at threshold `0.7`.
Evidence: P4 authors only same-sequence/different-copy and different-sequence cases (`planning/plan.md` `### Packet P4`); the existing runner pins the threshold to the extremes `1` and `0` at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:249` and `:1071`, so no case exercises the value production runs at.
Smallest safe change: one more case in the same runner, threshold `0.7`, asserting `fail`.
Verify: `bun run test:audit-satellite-network`.

### C4 — P2 cannot be executed as written: the builder has no route to the network config, and the caller it breaks is unnamed

Recommendation: P2 adopts the config/resolve pair the file already uses, and names every path the signature change touches.
Evidence: `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs` is `(siteId, siteRoot)`, synchronous, with no config and no `networkId` — it cannot read `picker_seed` or `layout_variance_seed_offset`. The host already solves this exact problem one function down: `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildImageBootstrapHandoffInputs` takes `(config, siteId, siteRoot)` and is paired with the async `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:resolveImageBootstrapHandoffInputs(networkId, siteId, siteRoot)`. The one live caller is `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts:110`, which reaches `framework:verify:core` through `package.json:hooks:selftest` and `package.json:hooks:verify:core`, so the unnamed edit fails the framework gate.
Smallest safe change: P2's checklist names both new symbols in that shape and adds `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` to its edit-authorized set.
Verify: `bun run hooks:selftest`.

### C5 — Three of the five packets author tests that no registered script ever runs

Recommendation: every authored test file gets a `package.json` script and a `framework:verify:core` link inside the packet that authors it.
Evidence: `package.json:framework:verify:core` is an explicit chain of named `bun run test:*` entries with no `bun test` glob anywhere; the registered `bun test` precedents each carry their own script (`package.json:test:cf-workers-deploy`, `package.json:test:ahrefs-client`, `package.json:test:index-urls-runner`); `.claude/skills/dev-build-astro/test/` currently holds fixture directories only and no `.test.ts` file. P1, P2, and P3 close on bare `bun test <path>` gates, and the only registration in the plan is P4's, which registers the pre-existing fixture runner. Left as written, this leaf reintroduces the exact unregistered-gate defect D8 exists to close.
Smallest safe change: one `test:*` script per authored file, chained in `package.json:framework:verify:core`; or fold the three test bodies into the fixture runners already registered.
Verify: `rg -n "structural-digest|layout-structure" package.json` names each authored test path.

### C6 — P4's `after: P1, P3` serializes work that has no dependency

Recommendation: `after: P1`.
Evidence: P4's checklist edits `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` and `package.json` only, and reads neither `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` nor the catalog P3 branches on.
Smallest safe change: drop `P3` from the `after:` line.
Verify: no path in P4's checklist is produced by P3.

### C7 — P3's authored acceptance never renders, so its byte-identity constraint is decided by nobody

Recommendation: P3 states that the byte-identity clause is reader-judged, or adds a rendered fixture.
Evidence: P3's three tests read the template with `readFileSync` and assert `toContain`, while its third constraint is "an absent `layoutStructureId` renders the existing arrangement byte-identically" — a render claim no string match reaches. The host's shape for template-level fixtures is the directory form at `.claude/skills/dev-build-astro/test/layout-head-slot-fixtures`.
Smallest safe change: name the clause in P3's reader-judged sentence, which currently covers only branch distinctness.
Verify: P3 `#### Acceptance` separates the clause its tests decide from the clause a reader decides.

# Recommended Direction

Execute P5 and P1 first, extending P1 to the aggregation operator and the inventory fixture, because the gate must fail on today's network before any layout work can be judged to have fixed it. Then P2 in the config/resolve shape, P3, and P4 folded into P1's registration rather than deferred to the end.

# Simpler Alternative

Execute the five packets verbatim and let check-issue catch the gaps. Rejected: C4 fails `framework:verify:core` at execution time with no legal repair path for the child, and C2 and C5 fail silently — a green run that proves nothing, which is the same failure mode this leaf was opened to fix.

# Checklist

- [ ] Ground first: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `structuralHash`, `structuralSimilarity`, `pair`, `maxContainment`, and the `structural_digests` producer; `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` all three handoff builders; `package.json` `framework:verify:core` and `hooks:verify:core`; `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` marker rules.
- [ ] Cite `verify-mockup-fidelity.js` as the marker contract in P1. Basis: C1.
- [ ] Replace P1's `structuralSimilarity` freeze with a containment aggregation item. Basis: C2.
- [ ] Add the unequal-inventory fixture at threshold `0.7`. Basis: C3.
- [ ] Reshape P2 to `(config, siteId, siteRoot)` plus an async resolver, and name the hook test. Basis: C4.
- [ ] Add one `package.json` script per authored test, chained into `framework:verify:core`. Basis: C5.
- [ ] Reduce P4's `after:` to `P1`. Basis: C6.
- [ ] Split P3's reader-judged sentence to cover byte-identity. Basis: C7.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Does the digest repair reach the aggregation operator | Yes: containment over the smaller digest set, reusing `maxContainment`'s shape | Digest content alone leaves a one-skeleton network passing whenever page inventories differ, which the symptom says they do | If the operator stays Jaccard, the repaired gate reports pass on the exact network this leaf was opened against | C2, C3 |
| F2 | How the build handoff reaches the network config | Mirror `buildImageBootstrapHandoffInputs` plus an async `resolve` wrapper | The file already solves this one function down; a second shape is a parallel convention in the same module | If the builder is made async in place, the sole caller at `test-satellite-network-orchestrator-wrapper.ts:110` breaks `framework:verify:core` and the child has no edit authority to repair it | C4 |
| F3 | Who registers the authored acceptance tests | The packet that authors each test registers it in `package.json` in the same change | The repo has no `bun test` glob; every gate in the chain is a named script | If registration is deferred, three gates run in no chain and the leaf ships the D8 defect it closes | C5 |
| F4 | Where the section vocabulary comes from | The `data-section` contract `verify-mockup-fidelity.js` enforces | A second extraction rule drifts from the one production output is gated on | If the digest keys on its own rule, a marker change passes mockup fidelity and silently changes the structural score | C1 |
| F5 | P4's ordering dependency | `after: P1` only | P4 touches the fixture runner and `package.json`, neither produced by P3 | If P3 stays in the `after:` line, fixture and registration work waits on template branching for no reason | C6 |
| F6 | Whether P3's byte-identity clause is machine-decided | No: state it reader-judged, or add a rendered fixture | P3's tests read source text and never render | If left implied, the regression D5 protects is recorded as covered while nothing checks it | C7 |

## Outside Frame

The `layout_structure_seed` / `layout_structure_offset` field names in P2 restate `picker_seed` and `layout_variance_seed_offset` under a second vocabulary for the same two values. That is a naming observation, not a decision, and no row above holds it.

## Rebuttal Addendum

### Rebuttal Round 1

No `alignment.yaml` reached this packet, so this answers b-F1..b-F8 in full.

- **b-F3 — Concede the diagnosis, keep the fork** (b-C2; amends a-C2, a-C3). B is right that the current digest is already copy-invariant: the regex at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash` matches tags only, and executing it over two pages differing only in paragraph text returns one hash. The inherited P1 `#### Context` and D9 both rest on the opposite claim, so the stated rationale for the repair is wrong even though the repair is right. Consequence neither position drew: P1's first authored test, `digest is stable across copy length`, passes on the unmodified function the moment it is exported, so it goes green without any digest change and cannot gate the repair. My a-C2 survives on its own evidence — the diluter is unequal page inventory under the set-Jaccard at `:structuralSimilarity`, not copy length. Amendment: P1 keeps the aggregation fork and the a-C3 inventory fixture, drops the copy-length rationale, and replaces test 1 with one that fails red against the current implementation.
- **b-F1 — Concede** (b-C5; amends a-C4, a-C7). My position treated P2 and P3 as a wiring problem inside the handoff and the template, and never opened the generation step. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:975` loads `kit/pattern-layout-template.astro` when it writes `BaseLayout.astro`, so a catalog, a selector, and a template prop are all inert unless that step invokes the selector and bakes the id in. B's "dead code unless BaseLayout generation invokes it" is the correct risk and my a-C7 understated it: P3's acceptance does not merely fail to check byte-identity, it checks a file that nothing on the satellite path reads with a selection input.
- **b-F2 — Adopt and extend** (b-C3, b-C4; merges a-C4). We reached the same builder/resolver shape independently. B names two surfaces I missed: the CLI branch at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:main`, and the runbook, where step 8 hands `per-site-image-bootstrap` an explicit resolver command at `.claude/workspaces/seo/satellite-network/runbook.md:38` while step 11's `per-site-build` row at `:41` has none. I add the surface B omits: the sole live caller at `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts:110`, which reaches `framework:verify:core` through `package.json:hooks:selftest`. The union of the two lists is P2's edit-authorized set. B's deletion of `layout_structure_seed` / `layout_structure_offset` is adopted; my `## Outside Frame` filed that as an observation and b-F2 correctly makes it a decision.
- **b-C6 — Adopt; I had no claim here** (no fork of mine). Promoting the two seeds to `required` crosses a declared migration boundary: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:_schema_version` is `const "0.5.0"` and `.claude/workspaces/seo/satellite-network/README.md:50` requires a version bump plus a migration note for any required-field change. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:SatelliteNetworkConfig` declares neither seed and admits them only through its index signature, so they would be read untyped. P2 as inherited does none of this.
- **b-F7 — Retain, we converge** (b-C7; a-C5). Same finding from both ends, same remedy: no `bun test` discovery exists in `package.json:framework:verify:core`, so every authored test needs its own registered script.
- **b-F4, b-F5, b-F6, b-F8 — No delta.** Rendered-`dist` scoring, absent-input preservation, `layout structure` terminology, and the layout-before-mobile barrier are agreed and unchanged from D4, D5, D6, and D7.
- **Escalation neither table holds** (extends b-C8, a-C2). B is right that the catalog can collide across a network, and the consequence is sharper than "acceptance must be locked". Network size is `5 | 10 | 15` at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:package.properties.size`, D10 authorizes a catalog of at least three, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:pairwiseResults` scores every pair, failing when `value > threshold`. With a three-entry catalog and five sites, two sites must share a structure id; if they also share page kinds, the repaired gate fails the build the mechanism was added to make pass. Worse, the two halves measure different things: D10's structure ids vary the landmark arrangement, while the D1 digest is dominated by the per-page `data-section` sequence, which the layout template does not set. So D10 can succeed without moving the metric, and D1 can fail on sites D10 made distinct. This needs a synthesis ruling — catalog sized to the network, or a digest weighting that the landmark arrangement actually moves — plus a fixture at a real network size of 5. It is not resolvable inside P2 or P3.
- **Format defect, not a judgment.** B's `## Decision Table` header is `Fork | Choice | Rationale | Risk | Claims` and omits the `Decision` column the codec expects, which may block the alignment matcher before synthesis can dispatch.

### Rebuttal Round 2

Answering the frozen `a-F1` brief. The first horn is not a preference, it is arithmetic, and it closes.

- **Pairwise structural distinctness is unreachable under D3, at any catalog size.** D3 forbids a site ordinal and a declared-order index, so assignment is an independent per-site hash and collisions follow the birthday bound, not the pigeonhole bound. Executing the bound over the sizes `5 | 10 | 15` fixed at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:package.properties.size`: a 3-entry catalog collides with probability 1 at every size; a 15-entry catalog still collides 52.5% of the time at 5 sites and 99.9997% at 15; even a 256-entry catalog collides 34.2% of the time at 15. There is no catalog this leaf could author that makes "every pair renders a distinct arrangement" a guarantee. The only constructions that do — a permutation or a rank over the declared site set — are exactly what D3 struck, and for a live reason: they re-assign existing members when one site is added. Horn 1 is therefore not implementable, and no synthesis wording repairs it.
- **The second horn works, but it changes the metric's character, and synthesis must see how.** Putting the landmark skeleton in the digest makes the structure id a site-level discriminator: every page of a site carries that site's landmark shape, so two sites with different ids share no per-page digest at all and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralSimilarity` returns exactly 0, while two sites with the same id score on section-sequence overlap alone. `dom_structural_similarity` stops being a gradient and becomes near-binary, which means the `0.7` threshold at `.claude/skills/test-audit-satellite-network/kit/quickref.md:47` no longer expresses a tunable tolerance — it only separates "same arrangement" from "different arrangement". That is a defensible metric, but it is not the metric the threshold key was written for, and P1 must say so rather than leave a knob that no longer turns.
- **Combining the two gives the settlement.** Since some pair will share an arrangement in nearly every network, and a shared arrangement is not by itself the defect the operator reported, the acceptance condition this leaf can actually carry is: no pair is structurally identical, and the network spans more than one arrangement. The repaired pairwise gate delivers the first half honestly. It cannot deliver the second, because a network where four of five sites share one arrangement still passes every pair that differs.
- **D9 rests on a premise round 1 disproved, and the frozen fork is the cost of keeping it.** D9 refused an all-members condition on the stated ground that a flag over the current metric would be inert, because "copy-length differences already make two identical skeletons produce disjoint hash sets". I executed the current digest in round 1 against two pages differing only in paragraph text and it returned one hash — the function matches tags only at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash`. The inertness argument is void, and with a landmark-bearing digest a network-spanning condition is not merely non-inert, it is the only expression of the acceptance criterion the pairwise form cannot reach. Recommendation to synthesis: reopen D9 on the falsified premise and rule whether the network-spanning condition is in scope. Everything else in the fork follows from that one ruling.
- **If D9 stands as written**, then this leaf's honest acceptance is the pairwise condition alone, D10's catalog must be described as raising structural variety rather than guaranteeing it, and the `## Acceptance Criteria` phrase "members have materially different structural skeletons" has to be narrowed to match. Shipping the current wording over the current mechanism records a guarantee the arithmetic above says no implementation can meet.
- **Unchanged from round 1.** The a-C2 aggregation repair and the a-C3 unequal-inventory fixture stand on their own evidence and are independent of this ruling; b-C5's BaseLayout wiring, b-C6's schema migration, and the b-F2 handoff surface union are conceded and unaffected.
