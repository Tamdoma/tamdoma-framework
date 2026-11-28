# Merged notes: review-binding Q1-Q4

Sources: A's own view (formed before reading), review-binding-B.md, review-binding-C.md.

## Q1. Home and writer

- Home (network file) `00-network/copy-review.json` beside `copy-evidence.json` and `copy-verdict.json`, keyed `<site>/<slug>` (A,B). Fits the Q4 marker (one file per network) and the verify records it mirrors. Discarded sites stay unread because the reader walks current `weave-manifest.json` pages (B P5).
- Home (per-site) `<site>/04-content/copy-review.json` (C). Aligns with per-site `weave-manifest.json`, `site-review.json`, `body-binding.ts` per-site iteration and `pruneSiteContent`.
- Rejected homes (A,B,C): the outcome store (page-status lock; update cycles void requests), the evidence file (writer-owned, `additionalProperties: false`, an unedited page needs a second writer), the `weave-manifest.json` row (upserted whole by assembly).
- Writer (seal script) (A,B): the review session runs a seal as the last step of the satellite lane's Exit; it computes hashes from disk with `pageBodySha256` and refuses unless `check` passes, the review log reads `DONE` with complete coverage, and every page in scope passes `checkPageEvidence`. No hook writes, so lock 2a holds. Effort mismatch: the seal has been written but the blocked dispatch stops the phase from closing (`advance-phase.ts` `pendingRefusals`), and the retry reviews the same fixed scope (Q3) (B).
- Writer (completion hook) (C): `skill-completion.ts` calls one library writer only on `verdict.outcome === 'passed'` after an in-process `compareLane`; a failed, halted or effort-mismatched review writes nothing. C reads lock 2a as satisfied because the hook holds only a call.
- Unedited pages in scope get an entry at their current hash; the entry means "read at this text" (A,B,C).
- One exported reader (A,B,C): returns the pages whose current body hash has no matching entry; imported by verify, build, approve, reject and the scope lister. B places it in `workspaces/seo/satellite-network/lib/` beside `body-binding.ts`; C places it in `_shared/libraries/` because skills and hooks can run without `.claude/workspaces/` (`gate-repairs.ts` comment).
- Earlier rejection (3a): "proves what the binding proves" is refuted by #868 (A,B,C); "self-written" is answered by a hash-from-disk seal (B) or by the hook writer (C); "new schema" stands as cost (B).

## Swap-repaired pages

- Fact (B,C): a swap repair assembles with `briefs/repairs/<slug>.json`; the review lane assembles with the page brief, so a swap-repaired page (no sentinel) fails (`no_natural_host`) or records a false refusal. `body-binding.ts` `pageUpdate` reads only the page brief (C). B: repair briefs are never deleted, so "prefer the repair brief" picks a stale one later; C: prep prunes repair briefs only for dropped slugs, and should also clear them when it rewrites a slug's page brief.
- Option (record) (B): `assemble-page.ts` records the brief it assembled with in the evidence (`generation.spec_path`, schema change); one exported function returns it; the review lane, the printed assemble commands and `body-binding.ts` use it; evidence without the field keeps the page brief.
- Option (prefer) (C): `effectiveBriefPath` prefers the repair brief when present; `prepare-briefs.ts` deletes a stale repair brief when it rewrites the page brief.
- Proof (B,C): a swap-repaired page, a body edit keeping link targets, assembly through the chosen brief prints `ASSEMBLY_OK`; red first with the page brief.

## Q2. Covered text

- Body only (A,B): the assembled `body_sha256` that assembly, `checkPageEvidence` and verify use. The satellite review never reads or edits meta descriptions; a meta-only repair would buy a review that reads nothing new (lock 6a: "the exact text it read").
- Body and meta description (C): meta descriptions reach the rendered HTML (`site-dist.ts`), verify emits `meta_description_*` repairs that change them without changing the body, and the lane adds a line making the reviewer check meta descriptions.
- Rejected (A,B,C): whole page file (provenance keys), session body file (second hash definition), chrome and home-display (site-level, own gates, not read by the review).
- Open (B): meta descriptions, chrome and home-display copy reach the build with no copy review in any walk; neither report names it.

## Q3. Scoped page selection

- Explicit `unit_ids` (A,B): the dispatcher fixes the scope from the reader's due list before the first attempt, so a retry after a blocked completion reviews the same pages; no `unit_ids` means the whole lane, as today. `record` accepts `--units`, stores the scope and a hash for every body; `check` reports a changed body outside the scope; the seal writes the scope only.
- Auto-due default with explicit override (C): no plumbing; but with a seal writer, a blocked first attempt seals its pages and the retry finds nothing due (B). C's rework case (re-review a fresh page) is covered by explicit ids or the whole-lane default.
- From C, adopted by A: satellite `--units` resolves `<site>/<slug>` against the site's `04-content` files and `weave-manifest.json`, never `_content-manifest.yaml` (C P2); a handoff `unit_ids` missing from the before record blocks (C P4).

## Q4. Walks in flight

- Marker (A,B): the rule applies to a network that holds `copy-review.json`; without it the reader returns "no record" (a distinct return value) and prints one line. The first review after the change creates it, a full-lane review seals every page, and from then a missing entry reads due. Lock 8a literally: walks already past content-review are not blocked; no migration code. Cost: deleting the file turns the check off (an operator act).
- Unconditional fail-closed (C): a missing record means every page is due, like `assertBodyBindings`; no bypass. Cost: every in-flight network re-entering the build pays a full review; a pre-change network's update cycle flags unaffected sites until reviewed.

## Proofs (A,B,C)

Deterministic tests, no session or paid run: seal or writer writes entries for edited and unedited pages in scope and nothing for failed reviews; the reader returns exactly a reassembled page; scoped `record`/`check`; swap reassembly; the Q4 no-record case.
