# Brief: trust-facts-record

## What

The business folder gains one optional create-only record, `facts/trust.yaml`: licences, insurance, guarantees, pricing stance, and disclosures each with the page types it must appear on. It holds only operator-confirmed facts. The same `info-gathering` steps that write the other `facts/` records (business-facts-records) show claims found on the old website as candidates and save only the ones the operator confirms. `admin-add-business-records/scripts/check-business-facts.ts` checks it, and a project past `info-gathering` gets it through `admin-add-business-records` like the other records. (A,B,C,D)

## Why

Wireframing places trust facts by evidence and must never invent one (signposts S13). Today trust claims sit in prose or nowhere, so there is no confirmed fact to place and no way to tell a missing fact from an unconfirmed one.

## Done-criteria

1. A valid `facts/trust.yaml` passes the check; a field outside the schema, an empty value, or a disclosure naming a page type that is not a known pageType is refused with the file and field named.
2. Without `facts/trust.yaml`, readers get no trust facts and the check passes.
3. From a confirmation input holding confirmed and unconfirmed candidates (candidates come from the raw business files the operator supplies, old-website claims included), the record steps write only the confirmed facts, and an existing `facts/trust.yaml` is kept (create-only lane).
4. The Buffalo fixture (from a hand-written confirmation input, public facts only) and the two synthetic fixtures hold a `facts/trust.yaml` that passes the check; the synthetic ones are marked synthetic.
5. The records stage of the IA spine checks `facts/trust.yaml` and passes on Buffalo and both synthetic fixtures.
