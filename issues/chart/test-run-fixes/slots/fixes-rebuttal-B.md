# Rebuttal B: fork fixes

One disagreement, on the witness wording in Q3 (3a and Proof). No disagreement with the picks 1a, 2a, 3a.

## D1. The witness must be anchored to the write time, not to the stamp

Q3 says the witness is "force the handoff mtime just before the stamp" (3a) and "forcing the data handoff's mtime just under the stamp" (Proof), with "green after".

A handoff older than the stamp is the case the product must refuse. `validate-phase-sequence.test.ts` test '15. Next slot blocked when the DONE handoff predates phase_entered_at' sets exactly that with `fs.utimesSync(handoffPath(), STALE_MTIME, STALE_MTIME)` and expects the block (walk-rewind criterion 3). So a witness defined relative to the stamp has two faults:

- It stays red after the 2a fix. With the stamp at `Date.now() - 1000`, a handoff forced "just under the stamp" is still older than the stamp, and `currentPhaseDoneLogPath` still skips it. "Green after" cannot hold.
- As the per-file inventory in 3a, it marks every file that uses the allowance as exposed, including `validate-phase-sequence.test.ts`, whose stamps are fixed synthetic values and which cannot race.

The witness has to model the real fault: the file clock is at most one tick behind the wall clock at the moment of the write. Two forms do that:

- Shift the stamp expression forward by a tick-sized amount: replace `Date.now()` in the fixture's stamp with `Date.now() + 2`. This is what my map F5 ran. Base: 3 pass, 1 fail with #740's exact block. A fixture stamping `Date.now() - 1000 + 2` passes.
- Or set the handoff's mtime to its own write time minus one tick (for example `Date.now() - 10` taken at the write), not to a value derived from the stamp.

Either form is red on the base and green after the fix, and leaves a file with synthetic stamps green, so it sorts the 18 stamp sites correctly.

## Not a disagreement, evidence added

The 2a note says no production path writes a handoff within a tick of phase entry. `run-gate-receipts-live.ts` stamps `Date.now()` and writes its gate handoff in the same process (`writeJson(... 'handoffs', GATE_ID + '.json')`). I did not check whether it then asks for the next slot. The 3a per-file witness covers it as a fixture runner, provided it uses the D1 form.
