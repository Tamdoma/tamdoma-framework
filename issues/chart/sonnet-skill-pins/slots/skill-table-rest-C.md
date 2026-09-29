# Skill table, the rest: operator round C

Slot C, 2026-09-29. Covers every forked skill not already decided by T1, T2 and T4. Inline `lane: script` skills are excluded (they pick no model). Slots `meta-batch-slot-N` are excluded (batch-pool P1 decides them). Rules in force: Sonnet pins are medium or high only. A skill moves only after its own paired check passes on every route (D2), judged by Opus 5.5 high where no script decides (D3), and only if it is cheaper or faster per accepted result than its current Opus pin (D5). Batch workers move through slot groups (P1).

## 1. The one question, in plain words

For each group below: should we run the Sonnet test at all, and if yes, do we start at medium or high?

The test is not free. Each skill needs a paired run (Opus and Sonnet on the same frozen inputs) plus an Opus high judge. So a test only pays off when the skill either burns a lot of model tokens or runs many times per project. A skill that runs once per client, with a 2 KB prompt that just calls a script, costs cents on Opus and can never pay back its own test. Those skills should stay on Opus with no test, not because Sonnet would fail, but because there is nothing to save.

## 2. Groups

Weight below is a proxy: the size of the markdown kit the skill injects (SKILL.md plus subroutines and libraries, tests excluded). It is not measured tokens. Real receipts are still open (merged map Q-b). Batch workers show their parent's kit because the worker renders it.

### G1 Satellite operator buttons (18 skills)
admin-satellite-approve, -reject, -discard, -resume, -republish, -mark-handoff, -publish-cadence, -help, -status, admin-satellite-decommission, -decommission-abort, -decommission-stage2, admin-satellite-network-decommission, admin-activate-partner, admin-activate-workspace, admin-create-resume-state, cast-satellite-status-report, admin-satellite-help.

What they do: an operator types a command, the fork runs one script and reports. Kits are 1 to 5 KB (network-decommission is 42 KB but still script-driven). They run a few times per network, by hand.

D5 view: too few tokens and too rare. The paired test plus judge costs more than a year of running them on Opus.

Recommendation: no test. Stay Opus at current effort.

### G2 Deploy, domains, indexing (6 skills)
dev-cf-pages-deploy, dev-cf-workers-deploy, dev-cf-workers-setup, dev-cf-domain-purchase, dev-index-urls, dev-lens-connector.

What they do: talk to Cloudflare, GitHub, Monkey Indexer and Lens through scripts. Two of them spend money or push live (domain purchase, deploys). Kits 10 to 52 KB. They run once per site or per account.

D5 view: rare. Each run's model share is reading a script result and choosing the next subroutine. Nothing to save, and a wrong step is visible to the client.

Recommendation: no test now. Stay Opus medium. If receipts later show deploy runs are token-heavy, test dev-cf-workers-deploy and dev-cf-pages-deploy at medium with the replay check (D2 script-backed rule).

### G3 Satellite pipeline steps where a script does the work (6 skills)
dev-render-satellite, arch-plan-satellite-network, arch-differentiate-satellite-anatomy, design-bootstrap-image-slots, write-satellite-content, test-content-quality.

What they do: deterministic generators and gates. The model picks paths and arguments, the script writes the artifact. Two boundary items from the wave-1 check sit here: write-satellite-content (prep, finalize, verify phases, writes no copy) and design-bootstrap-image-slots (SVG assets, no model-emitted SVG).

D5 view: they run per network, sometimes per site, so they repeat. But the model's share per run is small. Four of them are pinned Opus low today, and D5 says they would be compared as Sonnet medium against Opus low. Sonnet medium thinks more than Opus low, and cache reads cost the same, so a saving is unlikely.

Recommendation: no test. Stay Opus. The boundary answer for write-satellite-content and design-bootstrap-image-slots is: not writing, not design, not worth a test.

### G4 Satellite steps where the model writes a JSON artifact per site (3 skills)
arch-define-entity (persona.json, Opus low), arch-discover-page-schema (JSON-LD map, Opus medium), write-satellite-publish-cadence (drip suggestions, Opus low).

What they do: the model authors a structured artifact from inputs, a script validates it. Repeated per site across a network. Clear spec plus a check exists, which is the blog's Sonnet fit rule (R1).

D5 view: worth testing because output is model-written and repeated. The two Opus low rows may still lose on cost (same reason as G3), and that is fine, D5 then keeps Opus.

Recommendation: test at medium. arch-discover-page-schema first, since it is Opus medium today and the fairest comparison.

### G5 Site build code (3 skills)
dev-extract-batch, dev-assemble-batch (pool-coupled, Opus medium), dev-build-astro parent (kit 569 KB, Opus medium).

What they do: extraction of page data into files, assembly of Astro pages from compositions, and the parent that analyzes mockups and converts sections into components. This is the biggest kit in the repo and runs per page.

D5 view: the best remaining saving after writing. Token-heavy and repeated. The blog puts "well-specified agentic coding" at Sonnet medium and "long-horizon agentic coding" at Opus (R1, R3).

Recommendation: test dev-extract-batch and dev-assemble-batch at medium, through the Sonnet medium slot group that T1 and T2 already create. Keep dev-build-astro parent on Opus for this round. Its component conversion is the long-horizon part. Revisit at high only after both workers pass.

### G6 Bounded SEO drafting (2 skills)
test-meta-tag-batch, test-schema-batch (pool-coupled, Opus medium).

What they do: write title tags, meta descriptions and schema recommendations, one page or template per unit, with mechanical validation after.

D5 view: repeated per page, short outputs, cached kit. Saving per unit is small but the count is high. Clear spec plus a check.

Recommendation: test at medium, in the same slot group.

### G7 Checkers that cross-reference artifacts (2 skills)
test-verify (kit 59 KB, Opus medium), test-check-batch (pool-coupled, Opus medium, parent test-audit-deliverable).

What they do: narrow, handoff-driven checks of one output against another. Not open judgment, but a fluent false pass is the failure mode here (merged K3).

D5 view: test-verify runs after most phases, so it repeats. test-check-batch runs per check category.

Recommendation: test at medium, but the paired check must use seeded defects: known-broken inputs that the skill must catch. Without seeded defects a false pass looks like a pass. If the operator does not want to build the seeded set now, no test, stay Opus.

### G8 Client documents (3 skills)
write-draft-pitch-copy, cast-draft-changelog, dev-create-pitch (all Opus medium).

What they do: pitch deck copy and narration scripts, client update notes, and the pitch presentation builder. These are the two boundary items the wave-1 check moved out of T1. They are not website copy, but they are exactly what the vendor names as Sonnet's document strength: "polished documents, slides" (R2).

D5 view: output-heavy per run. Pitch work is rare (per pitch). Changelogs recur per session. Plausible saving on both.

Recommendation: test at medium, after T1. Same escalation as T3: fail at medium, try high, else stay Opus.

### G9 Architecture and research (7 skills)
arch-create-ia (Opus high), arch-create-wireframe (Opus high), arch-template-build-batch (pool-coupled, Opus medium), arch-design-landing-wireframe (Opus medium), arch-create-analytics-config (Opus medium), arch-discover-providers (web research), write-network-link-plan.

What they do: decide site structure, section order, tracking plans, provider dossiers and link graphs. The wireframe boundary item sits here.

Wireframe answer: a wireframe is a section list for each page template, "the single structural authority for content writing, design, and development" (arch-create-wireframe description). It is structure, not visual design. The operator's "designing, except mockups" does not cover it. The parent is pinned Opus high, which says the repo already treats it as hard. arch-template-build-batch is the repeated part (one wireframe per template type from the parent's kit), so it is the only row here with a D5 case.

Recommendation: keep the parents on Opus, no test. Test arch-template-build-batch at medium only after G5 and G6 workers pass, because a wrong section list breaks every later phase. arch-design-landing-wireframe stays Opus (landing pages are Opus per answer 2a). arch-create-analytics-config runs once per site, no test. arch-discover-providers and write-network-link-plan need web sourcing judgment and stay Opus.

### G10 Judgment audits (7 skills)
test-audit-deliverable, test-audit-technical-seo (Opus high), test-audit-journey-strategy (Opus high), test-audit-backlink-portfolio, test-audit-satellite-network, test-audit-design-impeccable, test-rendered-satellite-batch (pool-coupled).

What they do: decide whether work is good. The last two look at rendered pages.

D5 view: test-rendered-satellite-batch repeats per site, so it has a token case, but it reads images and Sonnet's image tier costs more tokens (R5). The rest are gates on quality, where the bar is no quality loss and the judge would be Opus high grading Opus high's peer.

Recommendation: no test. Stay Opus. Audits are the check the other trials rely on.

### G11 Framework meta skills (5 skills)
meta-create-blueprint, meta-create-extension, meta-create-skill, meta-update-skill-subroutines, admin-design-mini-blueprint (Opus high).

D5 view: rare, framework-internal, errors spread to every project.

Recommendation: no test. Stay Opus.

## 3. Options and recommendation

- O1 Test every group at medium. Most tests cannot pay back (G1, G2, G3, G11). Rejected.
- O2 Test only where tokens are heavy or runs repeat, medium first. Recommended. That is G4, G5 workers, G6, G7 with seeded defects, G8, and arch-template-build-batch from G9 later.
- O3 Start heavy code work (G5) at high instead of medium. The blog says medium for well-specified agentic coding and to move up only when it fails (R3). T3 already gives the escalation. Rejected as a start pin.
- O4 Test nothing beyond T1 and T2. Leaves the site build, the biggest token sink after writing, on Opus with no evidence either way. Rejected.

Order under O2: G5 workers and G6 first (same slot group as T1 and T2, largest volume), then G8 and G4, then G7 once the seeded set exists, then arch-template-build-batch.

Skills with no test under O2, and why:
- Too rare and too small: all of G1, G2, G11, arch-create-analytics-config.
- Script does the work: all of G3.
- Judgment is the product: G10, arch-create-ia, arch-create-wireframe, arch-design-landing-wireframe, arch-discover-providers, write-network-link-plan.
- Long-horizon code: dev-build-astro parent, for now.

## 4. Research

| Ref | Tier | Claim | Source | Read |
|---|---|---|---|---|
| R1 | T1 vendor blog | "Sonnet 5.5 fits best when the task has a clear spec and a way to check the result." Sonnet column: "Well-defined agent tasks you run repeatedly: investigation, review, drafting". Opus column: "Complex work requiring careful judgment, including long-horizon agentic coding". | https://claude.dev/blog/building-with-claude-sonnet-5-5/ | 2026-09-28 |
| R2 | T1 vendor blog | Document strength: "polished documents, slides and spreadsheets ... where an eye for design helps". | same | 2026-09-28 |
| R3 | T1 vendor blog | "For agentic coding and multistep tool use, start with medium for well-specified tasks and move to high for harder or longer ones." Claude Code default for Sonnet 5.5 is medium. | same | 2026-09-28 |
| R4 | T1 vendor doc | Sonnet $2/$10 vs Opus $4/$20 per million tokens. Cache read $0.20 on both. Kits are cached, so the saving is on uncached input and output only. | https://platform.claude.com/docs/en/about-claude/pricing | 2026-09-28 |
| R5 | T1 vendor blog | Sonnet 5.5 uses the high-resolution image tier, about 2.5x tokens on a 2000x1500 image vs older Sonnets. No Opus figure. | blog, images section | 2026-09-28 |
| R6 | T2 repo | Kit sizes per skill (markdown bytes, tests excluded), used as the weight proxy above. dev-build-astro 569 KB, write-content 406 KB, test-audit-backlink-portfolio 417 KB, test-audit-technical-seo 245 KB, most admin-satellite-* under 5 KB. | `.claude/skills/*/` measured today | 2026-09-29 |
| R7 | T2 repo lock | D5: six Opus low skills are compared as Sonnet medium against Opus low. | forks/destination-and-gate.md Taken | 2026-09-29 |
| R8 | T2 repo lock | P1: a batch worker moves alone via slot groups 6-10 (Sonnet medium) and 11-15 (Sonnet high). | forks/batch-pool.md Taken | 2026-09-29 |

## 5. Pitfalls

- P1 Opus low rows. Sonnet medium against Opus low will usually cost more tokens, because medium thinks and low barely does. D5 will keep Opus on most of them. Expect that, and do not read it as Sonnet failing quality.
- P2 Judge cost. Every test spends an Opus high judge run. For G1 and G2 the judge alone costs more than the skill's yearly Opus spend. That is why "no test" is the right answer there.
- P3 False passes in checkers (G7). A checker that says "pass" on broken input looks fine in a paired record. Only seeded defects catch it.
- P4 Image tokens (G10). Rendered reviews read screenshots. Sonnet's image tier can cost more per image than Opus, which flips the D5 sign. Record image tokens if any capture-reading skill is ever tested.
- P5 Refusal fallback. The blog says server-side fallback can retry some declines on Sonnet 5, so the model that ran may differ from the pin. Deploy and credential skills (G2) are the likeliest to trip a cyber classifier. Another reason to leave G2 alone.
- P6 Slot groups. G5, G6, G7 batch rows and arch-template-build-batch need the Sonnet medium group (slots 6-10). T1 and T2 create it first, so these rows must wait for that group to exist, not build their own.
- P7 Proxy weight. Kit size is not tokens. A skill with a small kit can still write a lot (G4, G8). Receipts (merged Q-b) should replace the proxy before the second wave is ordered.
- P8 Escalation cost. Each "fail at medium, try high" doubles the test. Order the heavy rows first so the escalations that matter happen early.

## 6. Answers I recommend

- Test at medium: G4 (arch-define-entity, arch-discover-page-schema, write-satellite-publish-cadence), G5 workers (dev-extract-batch, dev-assemble-batch), G6 (test-meta-tag-batch, test-schema-batch), G7 with seeded defects (test-verify, test-check-batch), G8 (write-draft-pitch-copy, cast-draft-changelog, dev-create-pitch), and arch-template-build-batch after G5 and G6 pass.
- No test, stay Opus: G1, G2, G3, G9 parents and planners, G10, G11, dev-build-astro parent.
- Boundary items: pitch copy and changelog are documents, test at medium (G8). write-satellite-content and design-bootstrap-image-slots are script steps, no test (G3). Wireframes are structure, not design. Parent stays Opus, the batch worker gets a late medium test (G9).
- No high start pin anywhere. High is only the T3 escalation after a medium fail.
