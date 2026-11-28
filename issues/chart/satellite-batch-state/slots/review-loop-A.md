# A's own view: review-loop (written before reading B or C)

Q1. The re-review runs inside `content-verify`, the phase whose close consumes its seal. `content-verify` admits `write-review-copy` beside `write-satellite-batch` (`phase-actor.ts` `phaseAdmitsSkill` admits only `skill` or one `repairs_with`; the blueprint field takes a list). `verify-network.ts` calls the review-binding reader; a due page is a gate finding, so the gate never accepts with an empty `repairs` list while a page is due. A round is: repair dispatch, then one scoped review dispatch whose `unit_ids` are the reader's due list, then verify. A blocked review's effort failure carries phase `content-verify`, so `pendingRefusals` refuses the close (review-binding R2 condition met). Not a rewind to `content-review`: re-entering `content-verify` resets `copy-judgment-state.json`, losing the bound and accepts.

Q2. The existing verify bound (2 repair rounds) is unchanged; the review dispatch belongs to the round of the repair it follows and charges nothing. Bound exhausted with pages still due halts to the operator as today. No limit raise.

Direction: the review reads each page's repair brief through review-binding R7's recorded-brief function, so it sees the repair's `direction`.

Q3. Yes. Build, approve and reject import the reader beside `assertBodyBindings` (review-binding R4). The check sits at verify (producer side) and at build/approve as the floor for walks entering at `network-build` (4a: the producer cannot prevent a hand edit or a late entry). Replays: review-binding R3 already has the harnesses run the seal.

Proof: one deterministic gate test: a repaired page with no review entry makes verify return a review finding; after a scoped seal it accepts; a blocked review dispatch under `content-verify` refuses the close.
