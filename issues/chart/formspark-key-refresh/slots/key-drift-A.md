# Key drift: notes, Slot A

## Pick, reason and cost

On a key mismatch for a requested recorded entry, write the env key into the entry, demote a ready entry to pending, skip the PATCH for that entry in this run and emit an action telling the operator to paste the Botpoison secret that pairs with the BOTPOISON_PUBLIC_KEY now in .env (no value printed). The next run promotes through the existing PATCH/GET flow. Reason: provision cannot read the dashboard secret, so a key change is the one moment a fresh paste may be missing. Cost: one extra rerun in the reported sequence, where the operator had already pasted.

## Rejected

- Keep stale key: the defect.
- Refuse with a problem and a hand edit: leaves the receipt as a second config input.
- Sync silently: marks ready if env changed without a re-paste.
- Drop the key from the receipt so consumers read env: removes the copy but touches forms-provision.md, forms/formspark.md, the build-wiring proof runner and fixtures, and loses the record of which key the form was readied under.

## Evidence

- `integrations/formspark/provision-run.ts` `runProvision`: `botpoisonKey` is assigned only in the new-entry literal; ready entries reading BOTPOISON `continue` before any write (inspected 2026-10-20).
- `issues/chart/formspark-api/proofs.md` P7 (GET form fields carry `spamProtection` only, no key field), P16 (dashboard paste alone sets BOTPOISON; PATCH is a no-op confirmation), P18 (only a real browser Botpoison submission exercises the pair), 2026-10-10.
- Stdout exclusion of the Botpoison key: `formspark-provision.test.ts` "stdout result never carries token, botpoison key or spam-word text".

## Pitfalls

- PATCH would succeed at once after demotion because the old secret is still pasted: removed by skipping PATCH in the demotion run.
- Key value leaking into the action text: removed by naming the env var, not the value.
- Entries outside the input touched: loop over input forms only.

## Missing question

None beyond Q1.
