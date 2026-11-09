# withdrawn-link-check

## Question

How does verify-network treat a page that still links a withdrawn dilutor (#573)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section link-plan-drift.

## Findings

Merged A/B notes: slots/withdrawn-link-check-merged.md; B rebuttal: slots/withdrawn-link-check-rebuttal-B.md (coverage per repair kind; suppress non-actionable update repairs; accepts both open-question dispositions).

- better-than-training · verify-network.ts reads no `withdrawn_dilutors` (A,B), read 2026-11-08.
- better-than-training · applyDilutorResolutions runs before checkPage/updateFindings, syncs dilutors.json, manifest links and placed_dilutor_urls after applied swaps, writes null choices rejected NO_REPLACEMENT_CHOSEN (A,B).
- better-than-training · updateFindings emits `dilutor_choice_stale` when resolveDilutorEntry returns no choice and `dilutor_swap_pending` for a healthy pending or regressed applied swap; neither tests candidates against withdrawals (B).
- better-than-training · DILUTOR_SITE_OVERLAP halt fires only when `buckets.size === 0` and prints the opener remedy (A,B).
- better-than-training · dead-url-withdrawals (#551) left verify unchanged; withdrawals are permanent per network (B).

### Base observation (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials.
- result: .claude/skills/write-satellite-content/test/verify-network.test.ts (144 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

## Taken

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: after applyDilutorResolutions and updateFindings, verify-network compares the current parsed bodies (`bodyLinks`, exact URL, outside the generation-hash gate, whatever the manifest calls the link) of every configured site's written pages against the ledger's `withdrawn_dilutors`; peers are read without joining the writable affected set; unwritten planned pages are not evidence. A hit on (site, slug, URL) is covered only when this run emits an actionable existing repair for it: `dilutor_choice_stale` with a nonempty, withdrawal-free candidate list and the page in the idea's group, or `dilutor_swap_pending` with a healthy, non-withdrawn selected replacement. Choice or swap repairs that cannot act (empty or tainted list, withdrawn selected replacement) are not emitted; their rows join the uncovered set. Uncovered hits halt with a named code (for example `VERIFY_WITHDRAWN_DILUTOR_LINK`) listing URL, site, pages and remedy, ordered like DILUTOR_SITE_OVERLAP (only when no other repair buckets remain; rows shown in output meanwhile). Remedy: `predeploy-dilutor-swap.ts <network_id> <url>` for never-deployed sites, publish cadence for deployed sites; no deployed-keeper exemption. Rejected (null) choices give no exemption.

Binding avoidance mechanisms: per-page coverage by an emitted repair, never a pending status elsewhere; assessment after rejections persist; body targets, not metadata; peers read-only; late ordering so the halt never suppresses actionable repairs; non-actionable repairs suppressed so the halt can fire; read-only check.

Reason: the owner of acceptance enforces the permanent withdrawal (signposts 1a, 6a) using the existing swap lane and opener as remedy (4a).

Rejected: generic writer repair (no authority to pick a replacement, loops); immediate halt (blocks the fixing lane); site-level exemption for any pending idea; metadata-only check; warn or waive.

Off route: withdrawn URLs left only in saved plans with clean bodies; live served-site audits (both B Q1/Q2, accepted by B).

Standing dissent: none.

Drawing:

```text
apply resolutions -> update findings -> scan bodies vs withdrawn set
   hit covered by emitted actionable repair? -> repair runs
   uncovered and no other buckets           -> halt + opener remedy
```
