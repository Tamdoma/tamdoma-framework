# Brief: offices-from-records

## What

A script writes `contact.offices[]` inside the four-key `site-chrome.json`, one entry per `.spec/shared/business/locations/*/` record. Fields: `id`; `name` from the recorded address city and state; `address` only when recorded; display `phone` from `info.md` `## Facts`; `phoneHref` derived from that same phone; `office_type` from `facts/gbp-profiles.yaml` only when that file exists. `factBullets` and `gbpOffices` move from `test-audit-live-site/scripts/evidence/records.ts` to `_shared` and both callers use them; `recordRows` and `recordSources` stay with the audit types. (B) Scalar `contact` fields come from the same list; `footer.contact` is deleted. shared-data-prepass "Contact chrome" runs the script instead of writing contact from prose. An existing post-build script checks that every recorded office address renders inside `<footer>`, compared against the shared reader's output. No map URL is stored in the data.

## Why

#845: the footer showed one office while the business has several (operator item 14). The prepass wrote `contact` from prose, twice, with no tie to the location records. Deriving the list from the records removes the hand copy and the drift.

## Done-criteria

These are the door's criteria: seed decision #845 has no `Done when:` clause.

1. Given a business folder with three location records and no `facts/gbp-profiles.yaml`, the script writes three offices with name, address, display phone and `phoneHref`, and no `office_type`; with the profile file present, each office also carries its `office_type`. Proof: own test, the multi-office case failing before the change.
2. `test-audit-live-site` evidence reads the same records through the moved shared readers with unchanged output. Proof: its existing evidence tests. (C)
3. A built footer missing one recorded office address fails the post-build check, naming the office; the complete footer passes. Proof: own test.
4. `site-chrome.json` keeps the four keys emdash enforces and no `footer.contact` is written. Proof: the existing emdash seed and adapter checks pass on the new shape. (C)
