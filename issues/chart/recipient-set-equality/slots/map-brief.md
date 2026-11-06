# Brief: opening map for chart recipient-set-equality (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/recipient-set-equality/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/recipient-set-equality/forks/signposts.md, section Taken. 1a systems lens: name the stocks (the receipt in formspark.yaml, the pending update intent, the remote form), the flows (update delta, PATCH, read-back, intent identity, provision drift, settings diff), and the loop the defect breaks (an order-sensitive comparison keeps a correct update pending, the pending intent then refuses every later update on the key: a reinforcing block); prefer one recipient-equivalence rule read by every comparer over patching one reader. Signposts findings carried: one recipient-set equality across sameIntentChange, appliedMatches, remoteMismatches, updateDelta, provision drift and diffApplied; fixing one reader leaves the pending intent blocking the key (B,C,D); do not extend unordered semantics to unrelated arrays (B); verify recovery of an already-pending intent without manual deletion or another unnecessary PATCH (B). 3a records decide. 4a no client .spec; a live Formspark call needs an operator grant. 7a an already-stuck key recovers on rerun.

## Live surfaces (start here, go wider as needed)

- `integrations/formspark/update-run.ts` (`sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, `runUpdate`)
- `integrations/formspark/provision-run.ts` (`sameStrings`, `runProvision`, `unrelatedDrift`), `integrations/formspark/settings.ts` (`diffApplied`)
- the intent and receipt record shapes and their tests
- whether any other integration shares this comparison

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/recipient-set-equality/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/recipient-set-equality/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/recipient-set-equality/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
