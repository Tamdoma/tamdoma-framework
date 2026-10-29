# Merged map: satellite-sameness

HEAD 1e5d75957, 2026-10-28. Tier better-than-training (inspected repo code) unless marked operator (intake). All six defects are present on HEAD (A,B,C).

## System view

- Network-wide goal, per-site producers or a contract that forces sameness: QA draws (#462), contact fields (#469), writer framing (#464) (A,B,C).
- State outlives its producer: copy_repairs rows (#465), 04-content files after re-plan (#468) (A,B,C).
- A sensor reading the wrong surface: anchor target from HTML source, not the rendered page (#463) (A,B,C).

## Decisions with picks

D1 #462 QA draws (A,B,C)
- Pick: reserve question slugs and slugified topic and geo-scope values in the existing draw channel (site-draws.ts previewSiteDraws and peerDrawState, generate-sitemap.ts GenerateInput/buildPages), across read-only peers and config order. build-pools.ts expectedFiles sums QA need per shared pool file the way page_records already sums; search-pools-citations.md names the summed need; network-plan.test.ts writeSizedPools sizes for the sum (C). Too-small pools halt at research with need/have, never shrink or rename (A,B,C).
- Rejected: post-hoc cross-site title check (C), rewrite titles later (B): content cannot repair plan-owned titles.
- Pitfall: the same geo scope in two geography files ("Cook County" in Oak Lawn and Des Plaines pools) must collide by slugified value (A,B).

D2 #463 anchor target
- Pick: the browser chooses the target. Inside captureAnchor, at the final viewport, the first `h2[id]` that passes `checkVisibility` becomes the fragment target, then the existing fresh fragment navigation runs (A,B,C on browser choice; location in captureAnchor C, A). firstHeadingId stays as the job gate (C).
- All h2 hidden: measure the planned target and fail truthfully, no new measured shape (A,C). (B): an explicit absent-anchor case.
- Rejected: waive hidden targets in review (A,B,C): a missing element and a hidden one emit the same shape (C).
- Pitfall: scrollIntoView instead of fragment navigation drops the behavior under test; a visible target under a pinned header must still fail (B).

D3 #464 process talk
- Pick: one rule stated once and carried by the writer brief, repair brief and verify judge: copy talks to the reader about the topic and never describes the page, its inputs or the writer's method; an unbacked point is left out, not narrated. Replace quickref.md's gap sentence ("Write it as what the author did ... or as something the reader should check or ask") (A,B,C). Self-reference stays legal on about, thank-you, disclaimer and chrome surfaces (C). No phrase regex or denylist (A,B,C).
- Judge: name repeated heading and framing shapes as findings; narrow the heading exemption to conventional interface labels, in cross-site-copy-rule.md, verify.md and the floor's exempt set in verify-network.ts (B,C,A).
- New (A): single-page process talk mid-body is a per-page writing defect, and the existing content-review phase (write-review-copy, satellite-network-v2.md blueprint, lanes/satellite) already reads every passage against the writer brief ("did the writer miss what the brief asked for") and edits in place. A writer-brief rule therefore reaches whole bodies through that editor without widening the judge evidence. (B) proposed widening collectCopyEvidence to whole bodies, at higher token cost.
- Thank-you: keep the true no-delivery fact, site's own wording (C,A). (B): remove the mandate, keep only "never claim delivery".
- Proof: (A) deterministic only: one rule text carried by writer brief, repair brief and judge (agreement), narrowed exemption tested in the floor; model compliance stated unproven, observed at the next network's content-review. (B,C) a recorded judge case pair (acceptable / unacceptable) from a fresh model run; this needs a paid-launch grant, which under autopilot waits for the operator.

D4 #465 copy_repairs rows
- Pick (A,B): remove the per-page lifetime limit: delete checkCopyRepairLimit and recordCopyRepairs and the verify.md sentence. The common round bound already caps repairs (_shared/common-boilerplate.md: at most 2 repair rounds per check per artifact, identical finding ends early). Existing rows stay inert; the schema keeps the optional field so old ledgers validate. The limit was an autopilot A pick (chart satellite-copy-variety, fork copy-check, 2026-10-26), not operator words.
- (C) pick: a `satellite-ledger-cli.ts` clear subcommand with a phase-log record. Rejected by A: keeps the hand step and every future detector fix re-creates stale rows.
- Rejected (A,B,C): detector-version field (old rows untouched, migration), finding-text matching (judge prose varies).

D5 #468 stale content
- Pick (A,B,C): content-prep removes bodies, pages, evidence, briefs and briefs/repairs for every slug outside the slug set prep writes briefs for (sitemap plus update-cycle slugs) (C keep-set, B partial-update caveat), before the writing round; finalize-network.ts slugOrder drops the `extras` append.
- Finding (B,C): the renderer already refuses orphan pages (site-dist.ts collectSources, CONTENT_ORPHANED), so stale pages block the build rather than ship.
- Pitfall: never delete on a same-request resume; validate inputs before removal; distinguish page briefs from choice briefs (B).

D6 #469 contact fields
- Pick (A,B,C): the site's drawn `contact_pair.field_profile` (satellite-vocabulary.ts CONTACT_FIELD_PROFILES, drawn disjoint in site-draws.ts and network-plan.ts, carried on the sitemap contact page) becomes the field contract; checkContactForm checks the template form against it; designer rule text changes with it (agreement test). Extend the catalog for split first/last names, full name, phone or not, and name/email required or optional. Ship through a new renderer version and freeze; do not edit old bundles (A,B,C).
- (A,B): draw distinct profiles, not only distinct profile+layout pairs: two layouts of one profile share the field set.
- Rejected: drop the name check only (A,B,C as fallback by C): nothing then keeps designers from converging.
- Limit: a finite catalog caps distinct forms per network (C: today 16 pairs).

## Leaf split (A,B,C)

Six parallel leaves, no blocked-by: qa-disjoint-draws (#462), anchor-visible-target (#463), reader-focused-copy (#464), copy-repair-limit (#465), content-prune-replan (#468), contact-form-profiles (#469). One completion owner for all six sources.
- (C) release order note: #462 re-plans drop slugs, so #468 matters more once #462 lands. Not a code dependency; recorded only.
- (B) #463 proof: the existing page-measure / satellite-site-capture browser tests are the real boundary (the product is the CDP measurement itself).
