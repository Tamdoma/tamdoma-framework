# Merged: leaf-review-1

Skipped relabelling (one consultant return). Seat B, address t68f (restarted from t67k; exchange.ts lost the new address and returned `unknown`, collected by hand), session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T08-13-27-377Z_d6f26788-22bb-4884-9615-1884bba3b909.jsonl, returned 2026-12-14T09:17Z. File: slots/leaf-review-1-B.md. Points tagged B.

- F1 [B] outside replies were prose, not replayable recordings: fixed. Real reply bodies saved at direct/2026-12-14-indexer-replies.jsonl with capture script direct/2026-12-14-capture.ts; design separates recorded success replays from hand-written failure and boundary inputs; readiness commands point at them.
- F2 [B] recorded Monkey success lacks `data.errors`, which `parseSubmit` requires (checked at monkey-indexer-rest.ts:196): fixed. Criterion 2 requires the recorded reply to confirm; design names the parser and mock correction.
- F3 [B] `framework:verify:cheap` walks no blueprint: fixed. Criterion 4 names the four walk specs, the satellite lane tests and the checkpoint stop, SKIP refusal, approval and walk completion.
- F4 [B] `v2-parallel.test.ts` asserts 17 phases: fixed. Listed as a consumer; criterion 4 asserts the dispatch property, not a count.
- F5 [B] red proof needs a reachable base call: fixed. Criterion 3 and design name the base `main` with an old-style direct request and a throwing fetch.
- F6 [B] approval not bound to the quote spent: fixed. Criterion 2 refuses a replaced or mismatched quote, proof includes the replacement case; `superseded` state added; the binding mechanism is Open for the plan with the gate's limit named.
- F7 [B] two submitters can both pay: fixed. Exclusive durable claim before network I/O, atomic writes, unparseable record halts; concurrency case counted at a local server.
- F8 [B] fetch follows a 307 on POST: fixed. POSTs use `redirect: "manual"`, a 3xx leaves the batch sent, requests counted at the receiving server.
- F9 [B] lost reply has no ids for resolution: fixed. Resolution by batch id; `charged` without ids is marked operator-confirmed; balance before is kept on the batch and shown with the current balance as evidence only; no answer leaves it sent.
- F10 [B] mixed Monkey rule could confirm without evidence: fixed. Subset confirmed only when the four counts agree, else the whole batch stays sent and the run stops; an operator subset returns its complement to quoted.
- F11 [B] `none` versus a sent batch: fixed. Any sent batch stops the quote first, `none` included, with that one balance read; `none` otherwise calls nothing and the paid step ends DONE.
- F12 [B] duplicates counted as paid: fixed. Deduplicate first; duplicates and already-paid counted separately.
- F13 [B] Direct Mode payment policy and chat handoff: fixed. Same quote, approval and send on a named record; `include_paid: true` for resubmitting changed pages, website after-indexing lines aligned; quote ends and the orchestrator dispatches the paid action on the operator's yes.
- F14 [B] old post-payment checkpoint and handoff text: fixed. Paid phase keeps `checkpoint: true` as the after-run review, not an approval; both audit branches route to the quote; satellite Close Branches named.
- F15 [B] DONE deploy may leave an older CSV: fixed. Quote accepts only the bound network's latest non-dry DONE deploy list; how it establishes that is Open for the plan.
- F16 [B] `verifyDeployedSitemap` returns counts, not pages: fixed. Not reused; the skill's reader expands an index to page URLs with the host guard and keeps `sitemap_url`.
- F17 [B] pacing reads headers, retries only 429/500/503, API doc outdated: fixed. Pacing on the `/me` body limits with a low-limit resume proof; GET retries 429 and 500-599, POST never; `docs/monkey-indexer-api-v1.md` added to the rewrite list.
