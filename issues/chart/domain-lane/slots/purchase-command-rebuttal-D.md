# Rebuttal, purchase-command, slot D

Disagreements only. Read 2026-11-12.

- R1 (Q1 pitfall, wrong as written). "Any shape not recorded only ever halts" must not apply to the POST reply. A halt on an unreadable POST body happens after the paid call was sent. The rule should be: an unrecorded shape never yields success and never leads to a POST. After a POST, a body the parser cannot read is followed by status reads, exactly like a 202 or a network error. Evidence: tier 1, Cloudflare OpenAPI `openapi.yaml` create-registration description ("Poll the URL in `links.self`", do not re-submit), read 2026-11-12. The POST 201 and 202 bodies are recorded nowhere (merged Q1 evidence), so under the merged wording every real purchase would halt right after paying.

- R2 (Q1, consequence of R1). The status `succeeded` reply is also not recorded raw, only derived fields. If the free status GET on an owned name (N2) is not run before handoff, the lane cannot recognize its own success. That GET is a hard precondition of the leaf, not an optional proof. Evidence: tier 2, cosmediclasermd `site-2/08-domain/purchase_log.json` `registration_response.attempts` holds 4 keys only, read 2026-11-12.

- R3 (Q3 lock, A,B). A run-long network lock needs new code. The existing ledger lock gives up after 20 attempts with 50 ms steps, about 10 seconds in total, and a single purchase takes 10 to 30 seconds. A lock held across the run also needs a stale-lock rule, or a crash after a paid call blocks the rerun that signpost 7a requires. Evidence: tier 2, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:183-199` (as quoted by my reader agent, not opened by me), 2026-11-12. I keep "no lock". If A takes the lock, the stale rule is part of the pick.

- R4 (Q3, missing). "Sum over the approval's sites' logs" (my own wording) is too narrow once a site is renamed and reapproved, as in #606. Sum over every purchase log in the network that is not `failed`. That also covers B's reapproval point without a new mechanism. Open edge: the purchase log path is per site, so a second purchase for a renamed site overwrites the first log and its spend. Rare, and it only matters when a bought name is replaced. Name it in the leaf, do not build for it.

- R5 (Q5 resolver, "owned by chart deploy-lane"). Ownership is fine, but it is a real dependency for this command, not only a note. The zone step calls `adoptExistingZone`, which uses the system resolver, and one of ten real runs halted there for 3 minutes. Until deploy-lane lands, the command's halt at that step must be resumable with no POST (it is, under 5a) and the leaf's proof must not depend on local DNS. Evidence: tier 2, cosmediclasermd run log `2026-11-07-site-2.md:56`, read 2026-11-12.

- R6 (Q5 holds check). I side with B against C. The succeeded reply carries `context.registration.status` and no hold field (tier 1, OpenAPI status examples, read 2026-11-12). Record that status in the purchase log and add no hold check until Cloudflare documents one.

- R7 (Q5 zone create, B). The sandbox creates no DNS zones (merged, B's source), so an explicit-create branch could only be proven by a real purchase where the zone is absent. In ten real purchases the zone was there on first read. A branch that cannot be proven without spending money and has never been needed should not ship.

- R8 (Q6, "the leaf re-checks first"). The leaf cannot do that check. Network ledgers are gitignored in every consumer repo but one, and none exist in the local clones, so a leaf worker sees the same empty result we did. The only source is the operator. Put it as one question in the needs rows ("is any 0.3.0 network still waiting on a domain purchase?") and delete on "no" or on silence under autopilot. Evidence: tier 2, `.gitignore` of ankle-and-foot-surgery-llc, metro-pain-centers and two others via `gh api`, 2026-11-12.

- R9 (Open questions, mis-attributed). "Needs its own write permission (B,D)": I did not find or claim that. My note said the schema states neither cost nor token for the sandbox. Tag it (B) only.

- R10 (Open questions, sandbox, missing consequence). If B's source holds (no charges, no real domains), the sandbox removes most of R1 and R2: POST 201 and 202 bodies and the `failed` and `action_required` shapes can be recorded without a purchase. It needs an operator yes and a token with that permission, so it belongs in N2. One limit: it requires full contact data, so it does not prove the real path's default-contact behavior.
