# Proof generation and proof persistence have different owners

Date: 2026-09-30. Leaf: emdash-access-gate. Merge slot B. Nit: A-N1.

## Case

The gate library returns a successful proof and updates the in-memory record. The command-line caller explicitly saves that record after proving. A direct library caller gets durable proof evidence only after writing the record or closing the gate. A crash in between can lose the proof while leaving resource recovery intact.

## Evidence

Reviewed head: dac218de33c789955e49d5e1f71a83caa55b8019.

In scripts/libraries/access-gate.ts, proveGate assigns record.proofs.prove and returns without writing a file. In scripts/run-access-gate.ts, runCheck then calls writeGateRecord. closeGate also saves the record. The earlier A review recorded the distinction as non-blocking Nit N1, carried by B's repair review. Launch and upgrade consumers are outside this leaf, so no consumer changes were made.

## Learning

For a library that generates evidence, make the persistence owner explicit. Returning a proof and updating an object do not make that proof durable. Keep resource recovery and proof persistence as separate guarantees, and document which operation saves the evidence.
