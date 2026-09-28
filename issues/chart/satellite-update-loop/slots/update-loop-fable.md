# update-loop, blind view (Fable)

Chart satellite-update-loop, fork Q1. Cites checked in the working tree on 2026-09-26. C1 leaf paths are under `issues/open/satellite-network-simplify/`.

## Recommendation in one paragraph

Do not build an update loop. Run the C1 blueprint again. An update is `satellite-network-v2` re-entered on a live network after the publish cadence has written its suggestions, with every phase already required to be a rerun (resume is a rerun in C1). The cadence wrapper's existing `--apply` becomes the one place suggestions turn into inputs: it appends each idea to a durable per-site `09-maintenance/applied.json`. Plan reads that file for pages and links, content prep reads it for page edits, and the rest of the route needs nothing new: the batch lane already skips pages whose file exists, the renderer is deterministic so unchanged sites hash the same, the review is hash-bound, the gate is the same gate, and network deploy already skips a site whose current dist hash is deployed. "Scoped to one site" is a consequence of hashes, not a flag. Zero new phases, zero new skills, zero new manifests. The work is a set of small contract corrections in C1 leaves (G1 to G9 below) plus two changes in the live cadence skill.

## The loop, step by step

| # | Step | What runs | New? |
|---|---|---|---|
| 1 | Suggest | `/admin-satellite-publish-cadence` runs `write-satellite-publish-cadence` as today. It writes `09-maintenance/drip-suggestions.json` per live site. | no |
| 2 | Apply | The same wrapper's `--apply` (run-drip-cadence.ts:685-694 today writes only `drip_state`) also appends each emitted idea to `<site_root>/09-maintenance/applied.json` (append-only, keyed by `idea_id`) and the `drip_history` entry. This is the approval step, policy in Q2. | live-skill change |
| 3 | Re-enter | The orchestrator runs `enter-blueprint.ts satellite-network-v2` on the network (phase-advance brief criterion 10 allows re-entry once no handoff record is open). | no |
| 4 | init, research, plan | init is a no-op on the same config hash (plan-script design.md:124). Research must become a no-op when the frozen `00-network/` files exist (G3). Plan appends `applied.json` pages to the sitemap and links to the link plan after the seeded draw, never perturbing existing pages (G2). | contract fix |
| 5 | content-prep, writing | Prep writes a brief per sitemap page as today. A new page has no file, so `batch-lane.ts create` emits a worker for it (make-batch-handoffs.sh:104-105). A page named by an applied idea (refresh, internal link, outbound link, dilutor swap) gets `review_only: true` and its brief carries the idea. The worker edits the existing page in review mode with the same assemble, fix and anchor-judgment loop (G4). Nothing else is dispatched. | contract fix |
| 6 | finalize, verify | Unchanged. Manifest page entries record `applied_idea_ids`, which is the dedup key for the next cycle (G4). | contract fix |
| 7 | network-build | `dev-render-satellite run` renders every site. Unchanged sites give the same `dist_tree_hash` (satellite-build criterion 12). A site whose recorded `renderer_version` is older renders with that version from the tree (G6). Audit and network comparison rerun over all sites, which is right because a new page can collide with a peer. | contract fix |
| 8 | review-prep, review, verify | Prep captures and dispatches only sites whose review is not `fresh` against the current record, dist and capture (G5). One session per up to 10 changed sites (Q10 holds). The gate writes the envelope with every site's result and renders the pre-gate STATUS. | contract fix |
| 9 | human gate | `/admin-satellite-approve` with the renderer branch (satellite-review criterion 10). No caps, because no site needs a purchase (G7). Reject is `/admin-satellite-reject` per site, which halts it, exactly as on a fresh run. | contract fix |
| 10 | purchase | Every site's domain is ready, so the route completes without an approval and without a POST (G7). | contract fix |
| 11 | deploy | `run-network.ts` deploys only sites whose current dist hash is not the last completed deploy (blueprint-route criterion 10). Preflight accepts `live` for a redeploy and the transition is live, deploying, live (G1). Final STATUS renders. | contract fix |

Cost per quarter on a 10-site network: one cadence session, one short research no-op session, one content session per changed site (cap 8 pages, Q7), one review session, plus scripts. About 12 subscription sessions, no API call.

## Answers to the fork's questions

**Which step writes the page.** The C1 content worker, `write-satellite-batch`. A new article is a create unit with a prep brief. Every other class is a review unit on the existing page whose brief carries the idea. No second writer, no per-site writer session.

**How the site rebuilds with its pinned renderer.** `renderSites` reads the site's build record and renders with the recorded version. The skill ships every renderer version it has released as a directory, and the current one is the newest (G6). Tokens and images follow one make-rule: regenerate only when their source changed (persona for tokens, slot plan for images, the image rule exists at satellite-build criterion 10). No checkout, no operator step, upgrade stays the explicit `renderer_upgrade` intent.

**Which C1 gates it reuses.** All of them, unchanged in meaning: content-verify's repairs envelope, the per-site audit and network comparison inside network-build, review-verify's hash-bound envelope and pre-gate STATUS, the human gate with the renderer approval branch, deploy preflight (`STALE_BUILD_DETECTED`, `MISSING_RECORDED_HASH`) and the audit TTL.

**Human gate per update or a bounded automatic path.** The gate, every cycle. The chart destination names "the operator gate", and satellite-review design.md:55 says a model result never deploys a site alone. The bounded part is before the gate: the cadence's caps and pools bound what gets applied, so the operator's only touch is one approve command per cycle (Q2, Q3).

**One site redeploys without touching others.** Hash identity. Unchanged sites render to the same dist hash, keep a fresh review, and are skipped by deploy. No site filter anywhere, so there is no way to deploy a stale peer by mistake.

**How suggestions get approved.** By policy at `--apply` (Q2): every emitted idea within caps is applied. The operator sees the rendered result at the gate. The cadence engine already enforces pools, bans, sibling exclusion and caps before writing (SKILL.md:71), which is the bound.

## What C1's leaves must expose (gaps with file:line)

**G1. Redeploy of a live site is impossible under v2.** Preflight requires `domain_ready` (dev-cf-pages-deploy subroutines/validation/preflight/index.ts:105). site-state.ts:26 has no `live -> deploying` edge, and republish's `live -> built` never reaches `domain_ready` because nothing in v2 writes `audited` (the legacy wrapper did, orchestrator-wrapper.ts:55-57). blueprint-route design.md:122-127 says run-network.ts deploys "each ready site" through the per-site code, which would halt on every live site. Fix in blueprint-route and satellite-build's preflight branch: a site with a completed deploy entry is a redeploy. Preflight accepts `live` when the current dist hash differs from the last deployed output hash, the transition is live, deploying, live, and a failed redeploy returns to `live` (post-deploy/index.ts:221 returns to `domain_ready`, wrong for a site still serving the old bytes). Add the `live -> deploying` edge in site-state.ts.

**G2. Plan has no maintenance input and no drift guard.** plan-script brief.md:30 and design.md:126 hash config, pools, citations and providers only. generate-sitemap.ts:264-269 and 353-386 draw every page from seeded pools, so any perturbation of the draw renames existing pages. Link allocation (brief.md:33) has no stability rule. Fix: `plan` reads `<site_root>/09-maintenance/applied.json` as an input in the hash. New pages append after the seeded draw with a slug derived from the title and a collision halt naming the idea. Dilutor swaps and outbound links apply to `dilutors.json` and `link-plan.json` for the named page only, and existing pages' link entries are preserved byte for byte. Plan compares its sitemap with the existing `03-ia/sitemap.json` and halts `SITEMAP_DRIFT` if any existing slug or `url_path` would change or vanish. That one halt is the guard against every URL-churn failure in this loop.

**G3. Research reruns a session.** research-pools brief.md:4 is one WebSearch session per network and brief.md:34 says there is no rerun rule. On re-entry it would spend a session and could rewrite frozen pools, which through G2 renames pages. Fix: the route's preflight script exits complete when the frozen `00-network/` pools and citations exist and validate. The fork still starts, runs the check, returns DONE.

**G4. Content prep cannot express an edit to an existing page.** content-batch design.md:100-116 defines the manifest without `review_only`, brief.md:24 lists brief fields without maintenance ideas, and criterion 1's "per-mode reads" are not written out. inject-context.ts:211 skips create-brief injection for `review_only` units, so the review mode must read the brief through `reads.review: [path, spec_path]`, the pattern satellite-review design.md:96 already uses. fixture-network design.md:130-136 manifest page entries need `applied_idea_ids` (written by finalize from page evidence) so prep emits a review unit only for ideas not yet applied. Refresh, internal link, outbound authority link and dilutor swap all reduce to "edit this page per these items, then re-judge every anchor", which is the existing repair loop shape.

**G5. Every rebuild stales every review.** satellite-review design.md:120 binds `build_record_hash` to the record bytes, which include `built_at` (satellite-build design.md:111). satellite-build design.md:124 already judges determinism on the record without `built_at`. Fix: bind to `dist_tree_hash` plus the record without `built_at`. Then amend satellite-review design.md:71 ("every prep run reviews every site afresh") to "prep emits a unit for a site unless its review is `fresh`", and prep skips capture for a site whose capture manifest records the current dist hash. The rule at :71 was written against stale reviews left from an earlier build. A fresh review is hash-proven against this build, so the intent holds. Partial re-review already exists for repairs (criterion 9), and P2 is symmetric, so judging the changed site against its peers' current captures covers each pair.

**G6. The pin is not automatable as written.** satellite-build design.md:179: "The current tree holds one renderer. Running a pinned release means checking out that release." Consumers receive the framework as a snapshot (admin-factory-update), so tags and worktrees are not available to them, and the operator said the updater must not ask them to do anything. Fix: `dev-render-satellite` keeps every released renderer as `renderers/<version>/` (templates, CSS, variant modules, markdown pipeline), `renderSites` picks by the recorded version, and `RENDERER_VERSION_MISMATCH` remains only for a version the tree does not ship. A version bump freezes the previous directory. Criterion 14 already records fixture hashes per version, so each shipped version stays proven. Production sequence step 1 (design.md:158) regenerates tokens every run, which restyles old sites whenever design-tokens changes. Apply the image make-rule: regenerate `tokens.yaml` only when `persona.json` changed.

**G7. Purchase and approval assume a first run.** blueprint-route design.md:101 halts the whole purchase run on a missing approval "before any registration POST", and :105 has approval take caps as arguments. On an update no POST is needed. Fix: purchase completes with no approval when every site's domain is ready, and approve requires caps only when some site's domain is not ready. Terminal rule :129 is fine as is.

**G8. The cadence skill needs three changes.** (a) run-drip-cadence.ts:625-628 requires a per-site page inventory fresh within 30 days, and no v2 leaf produces one (grep over the C1 tree finds none). Read `03-ia/sitemap.json` and `04-content/weave-manifest.json` instead and delete the inventory file, the freshness threshold and `--accept-stale-inventory`. (b) `new_article` (drip-suggestions.schema.json:128-139) carries no `kind`. Emit a `PageKind` from `CANONICAL_PAGE_KINDS` (content-weaver-contract.ts:8-22) so plan can map JSON-LD and prep can pick the `targeted/page-kind-*` subroutine. (c) The engine runs per site with no cross-site title dedup. Ten sites getting the same seasonal checklist title fail the network comparison at build. Dedup new-article titles across the run.

**G9. Handed-off sites.** blueprint-route design.md:123 deploys each ready site in config order. A handed-off site's dist can change through a renderer or token change and would be redeployed under someone else's ownership. Rule: render everything, deploy skips `handed_off`, and the terminal rule counts it as complete.

Noted, not in this loop: init refuses a changed config (plan-script design.md:124), so adding a site or an override to a live network is a separate chart.

## Strongest alternative

A second manifest `satellite-network-update.md` with rows 3 to 14 of v2 and a first row that runs the cadence. It avoids G3 and the init no-op, and the cadence becomes a phase with a checkpoint record. Cost: a second phase table, a second Phase Contracts table, a second runbook section, `test-satellite-network-blueprint.ts` coverage for both, and two manifests that drift. It still needs G1, G2, G4 to G9. Re-entry is fewer parts and gives one path that the fixture already exercises, run twice in one test.

A weaker alternative is an `admin-satellite-update` fork that does everything for one site. It cannot dispatch the content or review sessions (a fork cannot call sibling skills, skill-shape-contract.md:59-69), so it would end up as a third writer. Do not build it.

## Pitfalls

- P1. Seeded redraw. One changed pool entry, seed or page-mix bound renames every page of a site. G2's `SITEMAP_DRIFT` halt is the guard. Test it with a pool edit on the fixture.
- P2. `built_at` in the review binding (G5) silently turns every update into a full 10-site re-review. Test: rebuild an unchanged fixture site and assert its review stays fresh.
- P3. A redeploy that fails after `wrangler deploy` started must leave the ledger `live`, because the old bytes still serve.
- P4. Cross-site duplicate titles from the cadence fail the network comparison late, after content sessions were spent (G8c).
- P5. A `refresh_without_rewrite` edit changes the body, so its anchor judgments go stale by design and the worker must re-judge. The repair loop already does this. Do not add a per-paragraph shortcut.
- P6. A rejected site stays halted with edited spec files. The next cycle rebuilds the same edit. Discard needs git (Q5).
- P7. `dilutor_refresh` candidates are `verified: const false` (schema :203). If applied automatically, the only verification is pool membership. Either accept that or leave the class as suggestion-only (Q2).
- P8. The audit TTL (`audit_evidence_ttl_days`) starts at network-build. A slow content phase cannot expire it, since build runs after content, but a slow review can.

## Operator questions

This round settles the loop shape and the two policy choices that decide how much the operator touches per cycle.

### Q1 · Is the update loop the v2 blueprint run again, or its own route?

Every phase in C1 must already survive a rerun (resume is a rerun). Re-entering v2 on a live network turns that into the update loop with no new manifest, phase or skill. The gaps G1 to G9 are contract corrections inside C1 leaves.

Research: better-than-training · phase-advance brief.md:27 (enter-blueprint re-entry), make-batch-handoffs.sh:104-105 (existing outputs skipped), blueprint-route criterion 10 (deploy skips current hash), read 2026-09-26 · the three idempotence points the loop needs exist in the handed-off contracts · it made re-entry the default rather than a new route.

- **A (recommended)** Re-enter `satellite-network-v2`. One path, fixture-tested twice, zero new parts. Needs G3.
- **B** Second manifest `satellite-network-update.md`. Explicit, but two phase tables to keep aligned and the same gaps.

Pitfalls: research must be a proven no-op before the first live update, or it rewrites pools and renames pages.

### Q2 · Are suggestions applied automatically within caps, or does the operator pick them?

The cadence already validates every idea against caps, pools, bans and sibling rules before writing (SKILL.md:71). `--apply` is the existing switch that makes a run count.

Research: better-than-training · Decap CMS editorial workflow docs (https://decapcms.org/docs/editorial-workflows/, read 2026-09-26) · the review step sits once, before publish, on the rendered entry · it supports one operator touch at the gate rather than two per cycle.

- **A (recommended)** `--apply` appends every emitted idea to `applied.json`. The operator judges the rendered result at the gate, one command per cycle. Dilutor swaps included, pool membership is the verification and the `verified: false` field is dropped.
- **B** The wrapper prints the bundle and takes idea ids to apply. Two operator touches per cycle and a new prompt in a positional skill.
- **C** As A, but dilutor swaps stay suggestion-only until the operator names them. Slightly safer links, one more thing to remember.

Pitfalls: with A, a junk new-article title costs one content session before the gate rejects it. Caps at cadence-defaults.json (4 to 8 articles per site per quarter) bound that cost.

### Q3 · Does every update cycle pass the human gate?

The chart destination names the operator gate and satellite-review design.md:55 forbids a model result deploying alone.

Research: better-than-training · satellite-review design.md:55 and criterion 10, read 2026-09-26 · the renderer approval is already hash-bound per site · nothing new is needed to reuse it.

- **A (recommended)** Yes. One `/admin-satellite-approve` per cycle, no caps argument when no purchase is pending (G7).
- **B** Auto-approve cycles that changed only link-class items. Breaks the standing design line and needs a class-aware gate.

Pitfalls: none beyond the review TTL (P8).

### Q4 · How does a pinned rebuild run without an operator step?

Q16 locks the pin. C1 makes the pinned release a manual checkout (satellite-build design.md:179), which snapshot consumers cannot do.

Research: better-than-training · Netlify Hugo docs (https://docs.netlify.com/build/frameworks/framework-setup-guides/hugo/, read 2026-09-26) · the generator version is pinned per site and per deploy context, and version drift is the most common build failure · it confirmed per-site pinning resolved by the platform, not the operator.

- **A (recommended)** Ship every released renderer version in the skill tree and select by the recorded version. Tokens regenerate only when persona changed. No checkout, no prompt.
- **B** Git tag per version and a scratch worktree. Not available to snapshot consumers, needs a dependency install per rebuild.
- **C** Always upgrade and re-review. Violates Q16 and restyles every site on each framework update.

Pitfalls: with A, design-tokens and the image bootstrap are outside the pin, so their make-rules are what keep old sites stable. A token generator change still applies when a persona changes.

### Q5 · How is a rejected or bad update discarded?

Reject halts the site and keeps its edited spec files. The next cycle would rebuild the same edit.

Research: better-than-training · Decap CMS docs (above) · every publish is a commit and rollback is a revert · it made git the discard path instead of a snapshot mechanism.

- **A (recommended)** The runbook says: commit `seo/satellite-network/<network_id>/` after each completed deploy phase. Discard is a revert of the site root plus removing the idea from `applied.json`. No code.
- **B** A per-cycle archive like decommission stage 1. A second copy of every site per quarter and a restore command.

Pitfalls: with A, a consumer that does not track `seo/` has no discard path. State that in the runbook.

Reply `1-A 2-A 3-A 4-A 5-A`, or numbered free text.

Challenge check: a practitioner could say re-rendering all N sites per update is waste. It is a few minutes of script time, it is what proves the network comparison, and site-scoping would add the one flag that can deploy a stale peer. The second challenge is Q2 A applying prose ideas nobody read. The caps bound the cost and the gate reads the rendered page with evidence, which is more than a title list gives.

## Precedent

- Static-site generator pinning: Netlify Hugo docs, `HUGO_VERSION` per site and per context (https://docs.netlify.com/build/frameworks/framework-setup-guides/hugo/). Tier better-than-training. Supports Q4.
- Static-site editorial workflow: Decap CMS, draft, in review, ready, publish equals merge, rollback equals revert (https://decapcms.org/docs/editorial-workflows/). Tier better-than-training. Supports Q2, Q3, Q5.
- Scheduled publishing and content refresh cadence: the cadence defaults already cite Google Search Central documentation (cadence-defaults.json `source_urls`). Tier better-than-training.
- SEO satellite or PBN maintenance practice: I found no practitioner source meeting the bar. The search returned vendor blogs and listicles on refresh cadence, none with a named team and a stated track record. Stated as none found.

## Delete or do not build

- No new skill, phase, manifest, per-site scoping flag, update-specific gate or suggestion approval UI.
- `admin-satellite-republish` for 0.4.0 ledgers. Its `live -> built` path cannot reach deploy under v2 (G1) and the hash rule makes it pointless: differing bytes deploy, identical bytes need no deploy. Keep it for 0.3.0 networks until retirement.
- The per-site page inventory file, its freshness threshold and `--accept-stale-inventory` (G8a).
- `verified: false` on dilutor candidates (Q2 A).
- Snapshot or archive per update cycle (Q5 B).
- Any "checkout the pinned release" instruction (G6).
