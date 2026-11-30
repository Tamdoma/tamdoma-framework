# Focused final-shape check 2 (slot C): re-review corrections

## `registration-signal.md` — last `Correction`

**Finding (hides a real registered service worker on early `quiet` exit):**
- **Code fact:** In `settle()` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`), once `quiet` is true and `inFlightMarker !== 0 && seenMarkerSeq >= inFlightMarker`, `settle()` returns immediately without issuing another `pageTask()` poll.
- **How it fails as written:** Suppose a page is already quiet with its marker satisfied (`seenMarkerSeq >= inFlightMarker`), and `onServiceWorker` records an attach event (for example from a gone frame, iframe, or late attach) while Poll `k` is in flight. The Correction bars Poll `k` from refusing on "attached with no entry" because Poll `k` was issued before the attach event was recorded. If `quiet` checks only page-side `pending` entries (which Poll `k` does not see), Poll `k` hits `if (inFlightMarker !== 0 && seenMarkerSeq >= inFlightMarker) return;` and exits `settle()` without ever issuing Poll `k + 1` — causing `captureSite` to **resolve** despite an attached service worker.
- **Fix:** Hold `quiet` `false` whenever any recorded `onServiceWorker` URL has not yet been cleared by a `rejected` entry (so `settle()` is guaranteed to issue a post-attach poll to decide it instead of returning on Poll `k`).

## `clock-proofs.md` — last `Correction`

**Minor ordering trap (implementer must defer the callback off the synchronous `page.evaluate` entry):**
- **Code fact:** In `settle()` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`), `await cancelled(pageTask(), null)` evaluates `pageTask()` — entering `page.evaluate(...)` — synchronously **before** `cancelled(...)` runs and assigns `settleCancelResolve`.
- **Impact:** If the test's `page.evaluate` spy invokes the captured `setTimeout` callback synchronously on entry, `settleCancel()` inside the bound callback fires while `settleCancelResolve` is still `null` (before `settle()` is awaiting `cancelled(...)`). Scheduling the captured callback asynchronously (`queueMicrotask`) once `taskEntered` (and `/hang.txt` in the first test) holds ensures `page.evaluate` has returned its promise and `cancelled()` has registered `settleCancelResolve` before the bound fires. No other finding.
