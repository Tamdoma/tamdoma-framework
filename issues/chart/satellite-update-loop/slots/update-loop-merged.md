# Update loop, merged (A, B, Fable)

Inputs: update-loop-A.md, update-loop-B.md, update-loop-fable.md. HEAD e12399723. C1 = issues/open/satellite-network-simplify/.

## Withdrawn by A
- (A) Automatic deploy when every gate passes. The chart destination names the operator gate and satellite-review design.md:55 says a model result never deploys a site alone (B F7, F Q3). A reopens neither lock.
- (A) Upgrade the renderer during maintenance. It amends Q16, and under the re-entry shape below it would restyle and redeploy every site after any renderer change (F Q4 C). The explicit `renderer_upgrade` intent in C1 stays the only upgrade path.
- (A) `renderSites(network, [site])` as the scope mechanism. B F4 shows prep, finalize, verify, review and deploy are all network-scoped, so a site list on render alone does not isolate anything.

## Q40 · Loop shape
- (F) Re-enter `satellite-network-v2` on the live network. Scope comes from hashes, not a flag: create skips pages whose file exists (make-batch-handoffs.sh:104-105), unchanged sites render to the same dist hash (satellite-build criterion 12), review is hash-bound, and deploy skips a site already at its current hash (blueprint-route criterion 10). No new phase, skill or manifest.
- (B) One-site maintenance entry with a validated update scope carried through prep, finalize, verify, render, capture, review, approval and deploy. Alternative O2: a short maintenance blueprint.
- A: F. It removes the scope-leak class (B R1) instead of guarding it, because there is no site filter that can pick a stale peer. B's R1 test (hash every peer tree and ledger record before and after) becomes F's acceptance test.
- (F) Gaps in C1 leaves that re-entry needs, all contract fixes:
  - G1 redeploy of a live site: preflight requires `domain_ready` (dev-cf-pages-deploy preflight/index.ts:105), site-state.ts:26 has no `live -> deploying` edge, and a failed redeploy returns to `domain_ready` (post-deploy/index.ts:221). B F5 and R5 find the same.
  - G2 plan has no maintenance input, and the seeded sitemap draw renames pages on any pool change. Fix: `applied.json` as a hashed plan input, new pages appended after the draw, and a `SITEMAP_DRIFT` halt if any existing slug or url_path changes.
  - G3 research reruns a WebSearch session and may rewrite frozen pools. Fix: preflight completes when valid frozen `00-network/` files exist.
  - G4 content prep cannot express an edit to an existing page. Fix: `review_only` units whose brief carries the idea, and `applied_idea_ids` on manifest page entries as the dedup key. (both) One writer, `write-satellite-batch`, with Q7's cap of 8 (B F2).
  - G5 review binding includes `built_at`, so every rebuild stales every review. Fix: bind to dist hash plus the record without `built_at`, and prep reviews only sites not `fresh`.
  - G7 purchase and approve assume a first run. Fix: purchase completes with no POST when every domain is ready, and approve takes caps only when a purchase is pending.
  - G8 cadence: reads a page inventory no v2 leaf writes, `new_article` has no page kind, and titles are not deduped across sites.
  - G9 deploy skips `handed_off` sites. (B Q5) Legacy 0.3.0 networks stay on their old path. (both) The loop admits v2 networks only.
- Risk R1 (A): fixture-network is already in implement, and G4 touches its manifest shape. The other gaps touch C1 leaves not yet started. Handoff must either amend those leaves before dispatch or add C7 leaves blocked by them.

## Q41 · Suggestion approval
- (A, F) Auto-apply. `--apply` appends every emitted idea to `<site_root>/09-maintenance/applied.json`. The cadence's caps, pools, bans and sibling rules are the bound (SKILL.md:71). The operator judges the rendered result at the gate.
- (B) The operator selects idea IDs, writing an immutable update request. That is two operator touches per cycle.
- A: auto-apply. B's stale-request and duplicate cases (R3) are covered by `applied_idea_ids` and the drift halt.
- Held (B vs F): dilutor candidates are `verified: false` (schema:203). (F) Pool membership is the verification, drop the field. (B) Unverified candidates must not be inserted just because they were selected. Operator sub-choice.

## Q42 · Human gate
- (both) Every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate invalidates approval (B D6). One operator command per cycle.

## Q43 · Pinned rebuild without an operator step
- (both) Manual checkout of the old release (satellite-build design.md:179) is not acceptable. (F) Snapshot consumers have no tags or worktrees to check out.
- (both) Tokens and images also restyle old sites if they regenerate from current code (B F3, F G6).
- (F) Ship every released renderer as `renderers/<version>/` in the skill tree and select by the recorded version. Tokens regenerate only when `persona.json` changed.
- (B) Resolve an immutable retained release and run its build in an isolated checkout. Alternative: cache the pinned build bundle at first deploy.
- A: F. It works on snapshot consumers and has no fetch or install step. Pitfall: a frozen renderer directory that imports shared current code is not really frozen. The freeze must cover everything that affects output bytes, proven by criterion 14's per-version fixture hashes.

## Q44 · Discarding a rejected update
- (F) Commit `seo/satellite-network/<network_id>/` after each deploy phase. Discard is a revert of the site root plus removing the idea from `applied.json`. No code.
- (B R4) A redeploy that fails after upload must leave the ledger `live` and keep the last successful receipt. (F P3) Same.
- A: F, plus B's receipt rule under G1.

## Deletes (F, A agrees)
- `admin-satellite-republish` for v2 ledgers. It is kept for 0.3.0 networks.
- The cadence page inventory file, its 30-day threshold and `--accept-stale-inventory`.
- Any checkout-the-release instruction.

## Rebuttal disposition (slots/update-loop-rebuttal-B.md)
- D1 accepted: Q40 keeps blueprint re-entry, but the run derives an affected-site set from the ideas applied in this cycle. Only those sites are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Hashes prove freshness, not authorization.
- D2 accepted: a shipped renderer version is its whole output-producing closure (templates, parser, token and image generators, assets), with retained fixture expectations per version and a test that changing current generators leaves an old pin's bytes unchanged. Asset invalidation uses every real input.
- D3 accepted: application is keyed by suggestion-run identity plus idea ID, bound to the source page hash, verified before the first edit. Applied and published evidence stay separate.
- D4 accepted: unchanged P1 results are reused, P2 comparisons touching a changed site are recomputed against the final captures, and compared capture hashes are recorded.
- D5 accepted: a failure after possible activation leaves the attempt pending reconciliation. Retry checks the real deployment.
- D6 accepted: one scripted discard command restores that site's artifacts from the recorded deployed revision, reconciles only that site's ledger entry and invalidates candidate gate evidence.
- D7 accepted: a dilutor idea resolves its source pages from current content and the judgment worker picks one replacement from the pool. Missing source or no choice rejects the idea.
