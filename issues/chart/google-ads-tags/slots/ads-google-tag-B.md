# Fork notes, slot B: ads-google-tag

Blind notes. Working tree, 2026-11-30. `S` = `.claude/skills/arch-create-analytics-config`. Tiers: inspected (read today), probe (A's run today), outside (URL fetched today), unproven (needs the probe below). The capture path in the brief does not exist. I read `direct/check-probe-ads-tags-1796062415312-3773329.log` instead, which holds the `live_tags` step.

## Pick

(b) Own it. The new generator step emits one skill-signed `dest_aw` tag, `destinationId` = the record's `AW-<digits>` (prefixed, as GTM stored it), on the existing `all_pages` trigger, placed before the awct tags.

- Reason 1: the skill already does exactly this for GA4. `goal-to-gtm.md` Step 1b emits `dest_ga` and says "This tag is Google's own destination tag for the ID, so Tag Manager adds no tag beside it." Owning `dest_aw` is the same rule for the second ID.
- Reason 2: it leaves nothing behind. `build` deletes and recreates every resource with `notes === SIGNATURE`, so a method switch or ID change removes the tag with no new code.
- Reason 3: readback proves it. `contentDiff` compares every expected resource, so the live `dest_aw` is checked like the awct tags.
- Reason 4: the manual-import file becomes complete too, instead of depending on what the Tag Manager console adds on import.
- Cost: one more kit template, one more line in the Q4 check (exactly one `dest_aw` carrying the record's ID), and a create-order rule if the probe shows order matters. No new trigger: `dest_ga` already fires on `all_pages`.

## Rejected

- (a) Leave it foreign. What it leaves behind:
  - `native_tags` to `ga4_import` or `none`: the own awct and gclidw are deleted, the `dest_aw` stays published and loads the Ads Google tag on every page. The record then says `none` while an Ads tag runs, and the Q3 CSP origins are gone because they are gated on native, so its requests are blocked.
  - Conversion ID change: the old ID's `dest_aw` stays and GTM adds one for the new ID.
  - Rerun: unknown whether deleting and re-creating the awct adds a second `dest_aw` or fails on the name. (a) needs its own probe just to show it is safe.
  - It also makes a published tag that no file, check or readback of the skill describes.
- (c) Adopt it: after the awct create, find the auto-added tag and write the signature onto it. It adds a PUT call the skill does not use today and a find-by-type step, and the tag still has no entry in the import file, so readback and the manual path do not cover it.
- (c) Delete the foreign tag on switch: the skill never deletes unsigned resources (`build`, `own`).

## Does a halt need to cover a foreign `dest_aw`

Yes, under (b), for the same AW ID only, through the existing `DUPLICATE_GOOGLE_TAG` block, not the Q5 awct halt.

- A kept client container that was tagged by hand may already hold a `dest_aw` or a `googtag` for the ID. Posting our own beside it either fails mid-build with a raw Google 400 or publishes two config tags for one destination. A halt before any write, with the existing remedy text, is the cleaner outcome.
- Shape: `configTagId` in `S/scripts/gtm-import-rules.js` reads `destinationId` for `dest_aw` as it does for `dest_ga`, and the duplicate block in `build` also compares against the record's AW ID. No new halt code.
- `contentDiff`'s "exactly one active config tag" count must stay scoped to the measurement ID, so a signed `dest_aw` does not turn the count to two.
- A foreign `dest_aw` for a different AW ID is ignored. It does not count the record's conversions.
- Under (a) no halt helps: the foreign tag is the one GTM made for us.

## Evidence

- Probe, `direct/check-probe-ads-tags-...log` step `live_tags`: tag 5 `Google Ads AW-000000000`, type `dest_aw`, `destinationId: AW-000000000`, trigger 2147479573, no notes, created right after awct tag 4.
- Inspected, `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` Step 1b: the owned `dest_ga` precedent and its sentence above.
- Inspected, `S/scripts/apply-gtm-api.ts`: `CONFIG_TAG_LABEL` (`dest_ga`, `googtag`, `gaawc`), the `DUPLICATE_GOOGLE_TAG` block and `own` in `build`, the config-tag count in `contentDiff`.
- Inspected, `S/scripts/verify-gtm-import.js` `validateMeasurement`: rejects only `gaawc` and `googtag` and checks only `dest_ga` and `gaawe`, so a `dest_aw` passes untouched. `MEASUREMENT_PARAMETER_KEYS` overwrites `destinationId` for `dest_ga` only.
- Outside, https://support.google.com/tagmanager/answer/7549390: a container that loads a Google tag or destination tag on every page "does not also need a conversion linker tag".
- Unproven: that GTM adds no second `dest_aw` when a signed one exists first, and what happens in the reverse order.

## Pitfalls and what removes each

- P1. Create order. If the awct is posted first, GTM adds its own `dest_aw` and ours becomes a second one or a 400. Removed by the probe's step 4. If order matters, the import lists `dest_aw` before the awct tags and the Q4 check requires it.
- P2. Trigger. GTM's own tag uses the built-in Initialization trigger 2147479573. The skill maps every `firingTriggerId` through its own triggers (`TRIGGER_ID_UNMAPPED`), so a built-in ID cannot be sent. Removed by firing on `all_pages`, which the probe must show GTM accepts as the destination tag.
- P3. ID form. `dest_aw` takes `AW-<digits>` and awct takes digits only (P1 of the charting proofs). Removed by the template writing each form and the Q4 check comparing each form.
- P4. Signpost 6a says no remarketing. The Ads destination tag sends page views to the Ads account, and GTM adds it under both options. Not removable by the skill. Record it in the blueprint text.

## Smallest live probe

One disposable container, no GA4 property, about ten calls:
1. POST a pageview trigger. POST `dest_aw` (`destinationId: AW-000000000`, signed) on it. Expect 200.
2. POST the awct with digits. List tags. Expect exactly one `dest_aw`, the signed one.
3. DELETE both, POST both again in the same order, `create_version`. Expect one `dest_aw` and no compiler error. This is the rerun.
4. DELETE both, POST the awct first, list (GTM's own tag appears), then POST the signed `dest_aw` and record the status. This answers P1 and shows what a foreign `dest_aw` does to our create.
5. DELETE the container.

## Questions the fork does not ask

- X1. With an owned `dest_aw` on every page, Google says the Conversion Linker is not needed. Keep gclidw because the lock names it? I would keep it.
- X2. Does the Tag Manager console add a `dest_aw` on manual import of a file that holds only awct tags? It decides whether the declined arm needs (b) as well.
- X3. Should `outputs.json` `google_ads` list the `dest_aw` among its tags?
