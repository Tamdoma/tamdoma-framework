# Merged: provider-choice-notes-1

Skipped relabelling (one consultant return). Seat B, address t67c, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T08-39-32-499Z_d28baaf6-0fa7-43f0-9b20-00a88f30d910.jsonl, returned 2026-12-13T08:42Z. A's note: slots/provider-choice-notes-1-A.md. B's note: slots/provider-choice-notes-1-B.md. Tags are seat letters.

## Q1. Where the choice lives

- P1 [A,B] The quote stores the provider on each quoted batch in the one record; the paid step reads it from the batch, never from the agent. Switching means a new quote and approval, which replaces unsent quoted batches. Cost: one stored field.
- P2 [B] One input replaces the existing "don't index" input: `indexer: prime | monkey | none`. Cost: zero extra inputs. [A] had a separate required `indexer: prime | monkey` beside "don't index" (one more input).
- P3 [A,B] Rejected: a per-client default or a setting read at payment (a source that changes after approval); pricing both and letting the reply name one (agent carries the value, 2b).
- P4 [B] Rejected: key presence decides (cannot express intent when both keys exist); separate provider phase pairs (duplicate stop).
- P5 [B] Pitfall: an empty or invalid sitemap is not consent to skip; it halts as today (`index-from-sitemap.md:14-17`).
- P6 [B] Direct Mode uses the same choice.

## Q2. Monkey through the same path

- P7 [A,B] Yes, one quote, stop and record for both providers. Each provider gives balance (Prime GET /balance; Monkey GET /me credits.available) and send-one-batch (Prime POST /projects up to 500 → projectId; Monkey POST /submit up to 50 → tracking_ids). Confirmed under either provider counts as paid.
- P8 [A,B] Remove Monkey's POST retry: `shouldRetry` (monkey-indexer-rest.ts:167) applies to every method; a mock with persistent 500 makes three POSTs [B, offline probe]. `index-urls-runner.test.ts:104-166` expects POST retries; change those expectations, not the test count [B].
- P9 [A] Remove `halt.remaining_urls` and `index-from-sitemap.md` step 10's count check; the record's states replace them. [B] Remove SKILL.md:92's invitation to replay the current batch.
- P10 [B] Monkey keeps pacing before marking sent and reads fresh /me limits on resume.
- P11 [B] Mixed batch: confirm only an unambiguous accepted subset; ambiguous URLs stay sent. The existing resolution command may record a confirmed subset rather than one charged/not-charged answer per batch. Today `run-index-urls.ts:171-214` drops accepted details when rejected is nonzero.
- P12 [B] A later quote, even for the other provider, resolves sent batches against their original provider first.
- P13 [A] Prime's `recentTransactions` description names the project (observed 2026-12-13), so a sent Prime batch with a unique project name could be settled from the free balance read, with no operator answer. Monkey still needs the command.

## Q3. #1013

- P14 [A,B] One transport boundary around fetch (and, [B], the body read) turns a throw into the same typed halt naming method, path and redacted cause; the runner prints its one JSON line, exit 1. GETs retry, POSTs never. Same boundary for Prime. An interrupted POST leaves the batch sent.
- P15 [B] Remove the health preflight: /me already checks reachability, auth, credits and limits (−1 call, −1 halt branch). Repurpose the health-failure test to throw through main.
- P16 [A,B] Rejected: a catch-all in main (hides the request, treats a lost POST as a crash).

## Q4. Monkey live proof

- P17 [A,B] The brief names Monkey GET /me and POST /submit; both need a live observation with the framework key. Needs: `MONKEY_INDEXER_API_KEY` in the framework .env and permission for one owned URL to Monkey (about one credit).
- P18 [B] Prove the array payload with one URL and drop the single-URL object branch (monkey-indexer-rest.ts:248-250).
- P19 [B] Without proof, keep the Monkey part pending, not silently reduced to Prime only. [A] Cut the Monkey live part to a waiting step and hand Prime off alone.
- P20 [A,B] Rejected: calling the Monkey calls "unchanged" to skip proof; keyless 401 or fixtures as proof.

## A's leaning

Q1: P1 with P2 (one input). Q2: P7-P12 plus P13 for Prime. Q3: P14 with P15. Q4: P17, P18; ask the two needs now as late rows and wait; cut only if the operator declines (P19 [B]), since the chart already waits on the Prime paid proof.

## Not carried

- [A] separate `indexer` input beside "don't index": duplicate of P2's single input, one more moving part.
- [A] cut Monkey before asking (P19 [A]): the chart already waits on the Prime proof, so asking costs no time; cutting first drops an operator-wanted option.

## Open questions

- Will the operator supply the Monkey key and a one-URL Monkey proof? (operator-only need)

## Differences

- P13: B did not address it.
- P19: settled toward B in A's leaning.

## Rebuttal: provider-choice-rebuttal-1 (2026-12-13)

Skipped relabelling (one consultant). Seat B, address t67c, same session as above, returned 2026-12-13T08:47Z. File: slots/provider-choice-rebuttal-1-B.md.

- B against P13 (A's point): the observed transaction holds a transaction id and free text, not the project id or URL list; a name match does not prove which URLs were charged and a missing entry does not prove no charge. Show the entry as evidence on the existing operator decision. Outcome: carried by A. Verified ground: A's own 2026-12-13 observation shows the transaction keys `id, amount, type, description, date` and no project id (forks/provider-choice.md Carries). P13 dropped.
- B defends P19 against A's leaning on a decline: a declined key or paid probe is not permission to drop Monkey or leave its old retrying path live; keep the two-provider contract pending unless the operator authorizes a staged release. Outcome: partly carried. The leaning already waits rather than cuts. On a decline, the skill's cut rule (SKILL.md `## Take`, no waiver) cuts only the live Monkey proof, not the local changes, so the retrying path is removed either way and Monkey stays an option. Standing dissent on the decline case.
