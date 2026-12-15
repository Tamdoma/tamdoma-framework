# Submitting URLs to Prime Indexer

## Question

1. Does Prime Indexer replace Monkey Indexer, or sit beside it?
2. How does the operator see and approve the cost before credits are spent, in the satellite blueprint and in the website blueprints?
3. What stops the same URL from being paid for twice, after a lost reply and on a later run of the same network or site?

### Carries

- Lock: [seed decision #1053](seed-1053.md), whole. Prime Indexer is used by the satellite-network blueprint and the website blueprints; the local setup in #1053 is the reference.
- Signposts 1a (make it right at the step, remove guard code), 2a, 3a, 4a. Operator: less code, remove redundant code first.
- N5 of 2026-12-03 (operator, pending): deleting shipped files reaches every client. A never answers it.
- N1 (key) and N2 (one-URL test) are pending; nothing can be proven against a signed-in account yet.
- Leaf network-url-list is merged (b78b98b7f9): a network deploy that ends DONE writes `seo/satellite-network/<network_id>/indexable-urls.csv`.

## Findings

Consultant returns: ../slots/submit-A.md, submit-B.md, submit-C.md, submit-merged.md, submit-rebuttal-B.md, submit-rebuttal-C.md. Read on main 833d2601be to 6cb68672d0, 2026-12-10, tier better-than-training.

- `run-index-urls.ts` has no place for a second provider; about 800 lines belong to Monkey Indexer (A,B,C).
- A blueprint checkpoint fires after its skill, so today's website stop comes after the spend (B,C).
- `seo/blueprints/live-site-audit.md` already does free step, `approval_required` stop, paid step, with one skill, two routes and a `scope:` on each phase (C; B agrees). Without `scope:` the dispatch is refused as `checkpoint-ambiguous` (B,C).
- STOP at a checkpoint blocks every skill until RESUME (`checkpoint-gate.ts` header, A), so it cannot stand for "don't index".
- Running the quote again drops the operator's prompt stamp, so "don't index" takes a second message (B).
- `run-network.ts` rewrites the whole URL list on each DONE deploy and does not deduplicate (B,C).
- `verifyDeployedSitemap` in dev-cf-workers-deploy `deploy-core.ts` already reads a live sitemap, flat or split, and checks its host (A).
- `dev-cf-domain-purchase` writes its log before it pays (A,B).
- Pinned lists a phase after network-deploy touches: blueprint-walk spec, v2-parallel, v2-bindings, blueprint-checkpoint-cadence, manual-phase-close, hook-state tests, run-satellite-update-replay.ts, check-satellite-live-replay.ts (B,C).

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a. Signpost 1a decided them. Built only after N1, N2 and N6.

1a. Prime Indexer replaces Monkey Indexer. The Monkey files go once the operator says yes to N6. #1013 ends with them; the new script still prints one result naming the request and the error when the connection fails. Rejected 1b, two services.

2a. All four blueprints get `url-indexing-quote` (free, `checkpoint: true`, `approval_required: true`, `scope: quote`) and then `url-indexing` (paid, `scope: submit`). In satellite-network-v2 both follow `network-deploy`. The quote shows new pages, already paid pages, cost and balance, and stops when the balance is too low. "Don't index" is an input that gives a quote with no pages; submitting no pages ends DONE with no call. Rejected 2b, a number the agent passes on.

3a. One record per network or site holds batches in three states: quoted, sent, confirmed with the project id. The quote writes the quoted batches from the page list, deduplicated, minus confirmed pages. Submit reads only quoted batches, marks each sent before its POST and confirmed after. A POST is never retried. A sent batch found later stops the run, shows both balances, and one small command records the operator's answer, charged or not charged. Each batch of up to 500 is its own project. Direct Mode takes the operator's list as given, shows which pages were paid before, and asks in chat. Rejected 3b, refusing any second run.

Google only, no Bing, no drip. The script reads the sitemap, not the agent. One leaf.

```
2a  price ──> STOP, yes? ──> pay
2b  agent asks ──> agent passes a number ──> pay
```

A's reading of seed decision #1053: "refine" lets the Bing and drip options of the local helper go. The other reading: keep every option.

Dissent: B would split into two leaves, keep Bing and drip with the record keyed per engine, recheck cost and balance before paying, and use STOP to decline. C would let a network enter at the quote phase without a redeploy; A leaves it out, Direct Mode covers it.

Correction 2026-12-13T08:35:30Z, operator words (N6) verbatim: "n6 - no, make it an option still. We can choose between the two". Monkey Indexer is not removed; it stays an option beside Prime Indexer, and the operator chooses between the two. Any part of 1a, 2a or 3a that removes or replaces Monkey Indexer is reshaped by the next A.

Correction 2026-12-13 (A, under the N6 correction): 1a is superseded by [provider-choice.md](provider-choice.md) `## Taken`. 2a's "don't index" input becomes `indexer: prime | monkey | none`. 3a applies to both providers; its resolution command may also record a confirmed subset of a mixed Monkey batch.
