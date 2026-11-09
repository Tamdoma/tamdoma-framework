# withdrawn-link-check: merged notes (A, B) 2026-11-08

Sources: slots/withdrawn-link-check-A.md, slots/withdrawn-link-check-B.md.

## Options

- Body check plus late network halt (A,B). After applyDilutorResolutions and updateFindings, verify-network compares current parsed page bodies (`bodyLinks`, exact URL, outside the generation-hash gate, regardless of manifest classification) of every configured site against the ledger's permanent `withdrawn_dilutors` set; peers are read without joining the writable affected set; planned pages not yet written are not evidence (B D1). A hit is covered only when this run emits the existing actionable repair for that (site, slug, withdrawn URL): `dilutor_choice_stale` or `dilutor_swap_pending` with matching replace_url, group membership and a healthy non-withdrawn replacement (B D2; A's "pending idea covers" narrowed). Uncovered hits halt `VERIFY_WITHDRAWN_DILUTOR_LINK` (name illustrative) with the DILUTOR_SITE_OVERLAP ordering: only when no other repair buckets remain, rows and remedy visible in output meanwhile (A,B). Remedy: `predeploy-dilutor-swap.ts <network_id> <url>` for never-deployed sites, publish cadence for deployed sites; deployed sites get no keeper exemption (B D4). Rejected (null) choices give no exemption (A,B).
- Generic per-page writer repair (rejected A,B): the writer has no authority to pick a replacement; deleting the link breaks the plan's dilutor requirement; loops.
- Immediate halt before apply/update repairs (rejected A,B): blocks the lane that removes the link.
- Exempt a site/URL when any pending idea exists (rejected B; A's draft narrowed): sibling pages, null choices, tainted lists, peers.
- Check saved dilutors.json or manifest placements (rejected B; A had included dilutors.json rows, withdrawn): metadata does not prove body content.
- Warn or waive (rejected A,B): signpost 6a.

## Evidence

- verify-network.ts has no reader of withdrawn_dilutors (A,B).
- applyDilutorResolutions runs before checkPage/updateFindings and synchronizes dilutors.json, manifest links and placements after applied swaps; null choices written rejected (A,B).
- updateFindings emits dilutor_choice_stale and dilutor_swap_pending; repair-links.md swap repairs use the recorded applied replacement (B).
- DILUTOR_SITE_OVERLAP halt waits for buckets.size === 0 and names the opener remedy (A,B).
- dead-url-withdrawals (#551) left verify unchanged and relied on predeploy reruns; withdrawals are permanent per network (B).
- #573: Kybella linked on 9 pages, nothing flagged (A,B).

## Pitfalls and removers

- Pending group masks a sibling page (B R1): coverage per (site, slug, URL) by an emitted repair.
- Null choice looks resolved (A,B): assessed after apply persisted rejection.
- Metadata clean, prose dirty (B R3): body targets outside the hash gate.
- Halt suppresses repair emission (A,B): overlap-style late ordering.
- Peer's pending idea suppresses the halt (B R5): only actionable affected coverage exempts.
- Choice targets a second withdrawn URL or needs a drain (B R6): no exemption; opener remedy.
- Rerun churn (A): read-only.

## Open questions

- Withdrawn URLs left in saved plans when all bodies are clean (B Q1): A proposes out of scope; the body is the output, and a later write is checked when it lands.
- Live served-site audit (B Q2): out of scope; local recorded content only.

## Where slots differ

None after A narrowed coverage and dropped the dilutors.json check.
