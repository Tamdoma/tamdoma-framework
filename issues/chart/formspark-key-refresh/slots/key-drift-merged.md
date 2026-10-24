# Key drift: merged notes (A, B), 2026-10-20

Sources: [A](key-drift-A.md), [B](key-drift-B.md).

## Options

- O1 sync (B): for each requested recorded entry, after the all-problems gate, write the env key and persist before the protection loop's early continue; states unchanged; no new problem or action. Reason: the receipt key is a stored copy of the configured public key, and new entries already take it from env. Cost: a wrong env key replaces a correct one, the same limit creation already has.
- O2 sync plus demote and re-paste action (A): write the env key, demote ready to pending, skip PATCH that run, emit an action naming BOTPOISON_PUBLIC_KEY (no value). Reason: a key change is when a fresh paste may be missing. Cost: one extra rerun; the action is operator trust, not a check, so it proves nothing a sync would not (B, O3/O4).
- O3 refuse with a blocking problem and hand edit: rejected (A,B), makes a generated receipt a config input.
- O4 keep stale key: the defect (A,B).
- O5 drop the key from the receipt, consumers read env: rejected (A), wider consumer change and loses the readied-under record.

## Evidence

- `provision-run.ts` `runProvision`: key assigned only at creation; ready-BOTPOISON entries `continue` before any write (A,B).
- `forms-provision.md` and `forms/formspark.md`: consumers read the key from the ready receipt, so fixing persistence reaches them unchanged (B).
- `issues/chart/formspark-api/proofs.md` P7, P16, P18 / closed `formspark-integration/readiness.yaml` proofs, 2026-10-10: the recorded GET field list carries `spamProtection` and no key field, paste alone sets BOTPOISON, and the only recorded operation that exercised the pair is the P18 browser submission (A); the provision path neither sends the public key to Formspark nor checks the dashboard key identity (A,B).

## Pitfalls and removals

- Refresh only in the PATCH-success branch misses ready and 400-pending entries: persist before the protection loop (B).
- Entries outside the invocation's input changed: select through the input (A,B).
- Refresh bypasses creating/unverified/drift gates: keep it after the all-problems gate (B).
- Key values in stdout: test distinct A and B values absent from the whole serialized result (A,B).
- Wording that calls BOTPOISON read-back pair verification: state the narrow guarantee (B).

## Open questions

- Q2 (B): does `ready` certify a real public/secret match, or keep meaning provider protection on with the operator owning the pair? B: keep current meaning.

## Where slots differ

- O1 vs O2: whether a key change demotes to pending with a re-paste action.
- External proof: none new needed (A,B); leaf proofs link the 2026-10-10 records.
