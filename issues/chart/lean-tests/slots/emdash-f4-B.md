Pick (c): (a) and (b) together, with the pass rule fixed by the door before the writer runs anything. Neither alone ends the loop.
- (a) alone: the before is one red in two rounds (lane-repro-driver.log:5-7). A green after of the same two rounds can be luck, and B has refused that form eight times.
- (b) alone: a short timeout going red proves only that timeouts fire. It does not show the lane run needed more than 30 s.
- (c) step 1, plant pair on the one case (the brief's own plant form, no product flag): scratch copy with `timeout: 5000` at setup-claim.playwright.ts:154 is red with the same `TimeoutError: goto` at the same call; the repaired head is green.
- (c) step 2, the lane-repro driver on the repaired head, same rounds, printing each first-navigation time. Pass: the case is green and at least one printed time is over 30 s. That number is the missing causal trace: the old bound would have failed there.
- Fixed outcomes: a 120 s timeout at the same call is F4 red (a hang, not slow work), not "a new finding". No time over 30 s means not proven; the writer adds rounds, not prose. Any other red is a new finding.
- B checks only steps 1 and 2. C3 is not waived: failure shown under forcing, gone after, in product source (brief.md:15).
Wrong facts:
- W1. Fork :25 "measured cause ... 16.6 s idle, 23 s CPU-saturated". Both are under 30 s, and neither number is in report.md or any repro-evidence log. They exist only in the uncommitted code comments. "Past 30 s under lane load" is inferred.
- W2. The diff also raises admin-session.ts:364, a call with no captured red (the red is setup-claim.playwright.ts:149, lane-conv-r2-red.log:876-883). Print its time in step 2 too, or drop the edit.
- W3. Fork cites review-B.md:780-845. The file has 839 lines.
