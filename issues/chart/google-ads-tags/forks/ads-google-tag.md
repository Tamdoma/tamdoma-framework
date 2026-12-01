# Fork: GTM's auto-added Google Ads destination tag

Chart: google-ads-tags. Opened 2026-11-30 from the late find P5 in `forks/native-shape.md` `## Charting proofs`.

## Question

Creating an `awct` tag through the GTM API made Tag Manager add a tag of its own in the same workspace: `Google Ads AW-000000000`, type `dest_aw`, parameter `destinationId: AW-000000000`, on trigger 2147479573 (Initialization - All Pages), with no `notes` signature. It was published in the live version (P5, check log `direct/check-probe-ads-tags-1796062415312-3773329.log`).

How does the native-tags leaf treat this tag?

- (a) Leave it foreign. The skill never writes, deletes or checks it. `contentDiff` already compares only expected resources, so readback passes. A rerun probe must show a rerun (own awct deleted and re-created) compiles and leaves one `dest_aw`.
- (b) Own it. The desired state adds one skill-signed `dest_aw` tag (`destinationId` = the record's `AW-<digits>`, Initialization - All Pages) beside the awct tags. A probe must show Tag Manager then adds no second `dest_aw`. Own-resource replacement then removes it on a method switch or ID change, and readback proves it.
- (c) Another shape you name.

Also answer: does `DUPLICATE_GOOGLE_TAG` (or Q5 narrow's foreign-awct halt) need to cover a foreign `dest_aw` for the same AW ID, and what does each option leave behind when `google_ads.method` changes from `native_tags` to `ga4_import` or `none`, or the conversion ID changes?

### Carries

- Lock: `forks/seed-decision-948.md` `## Taken` with its 2026-11-30T15:15Z correction (build now, prove with `AW-000000000` on a throwaway GTM target).
- Signposts `## Taken`: 3a exclusive method, 4a existing consent rule, 6a awct plus Conversion Linker only.
- `forks/native-shape.md` `## Taken` and `## Charting proofs` P1-P6 (P1: conversionId must be digits; P2/P3: stored shapes equal sent shapes).
- Surfaces: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` `contentDiff`, `CONFIG_TAG_LABEL`, the foreign-resource and `DUPLICATE_GOOGLE_TAG` block in `runApply`, own-resource replacement (`own`).

## Findings

Blind notes: `slots/ads-google-tag-A.md`, `-B.md`, `-C.md`. All three pick (b) and widening `DUPLICATE_GOOGLE_TAG` to a foreign `dest_aw` for the same AW ID (A,B,C). Differences: trigger, `all_pages` (B) or an Init trigger unless the probe shows `all_pages` suffices (C); create order before awct (A,B,C). B noted the P5 capture path did not exist; the references now name the check log.

### Charting proofs

Budget: n=1 run, m=0 retries, no API charge. Reason: the trigger and create-order questions all three notes left to a probe. Script: A's scratch `probe-dest-aw.ts`, deleted at chart end.

- Interrupted run 2026-11-30 (capture `direct/capture-probe-dest-aw-0bfe8865-1c09-466c-b4fd-308b3a0825e2-out.log`): the operator interrupted the tool call after it created container `tamdoma-test-948` (GTM-NKFFQWQV, accounts/6383100460/containers/289561044), so its finally-block delete never ran. A found it when the rerun's create returned 400 `Found entity with duplicate name.`, read it (two signed triggers, no tags), deleted it, and read 404 (`direct/check-delete-leftover-1796062777479-3793417.log`). Lesson for the leaf's own proof: cleanup in-process is not enough against a killed process; the leaf's proof records the created container path first and verifies absence afterward.
- Run 2026-11-30 (`direct/check-probe-dest-aw-1796062890386-3793819.log`, exit 0; disposable GTM-TDQSTGSL deleted, GET 404):
  - P7 signed `dest_aw` (`destinationId: AW-000000000`) on a pageview `all_pages` trigger, posted before the awct: Tag Manager adds no tag; one `dest_aw`. No Init trigger needed.
  - P8 rerun (both deleted, re-posted in the same order): still one `dest_aw`; `create_version` and publish return no compilerError; `versions:live` holds both tags exactly as sent plus `consentSettings` notSet.
  - P9 awct posted first: Tag Manager adds its unsigned `Google Ads AW-000000000` on Initialization; a later signed `dest_aw` for the same ID is still accepted (200), leaving two `dest_aw` for one ID. Create order is required, and a foreign `dest_aw` for the same ID does not stop our create, so the duplicate halt is the only guard.
- Run 2026-11-30 for B rebuttal D1 (`direct/check-probe-remedy-1796063052939-3802446.log`, exit 0; disposable GTM-K5LHN845 deleted, GET 404; script `probe-remedy.ts`, deleted at chart end):
  - P10 a foreign unsigned awct for the ID brings Tag Manager's unsigned `dest_aw`; after that `dest_aw` is deleted it stays gone, the signed `dest_aw` and signed awct are accepted with no tag re-added, and `create_version` returns no compilerError. The halt remedy "remove it" is proven; "pause" is unprobed (the client library has no PUT).

Rebuttals: `slots/ads-google-tag-rebuttal-B.md`, `-C.md` on `slots/ads-google-tag-final.md`. B D2 and C agree: the readback count must use the halt's type set (`dest_aw`, `googtag`), not `dest_aw` alone, because `readback-only` and `published-existing` never run `build`'s halt (C). B D1: the halt message names the AW ID, not the measurement ID; remedy proven by P10.

## Taken

A's pick under Full autopilot, not operator words. Deciding values: removing over adding (nothing the skill causes is left unowned), the existing GA4 `dest_ga` precedent (`_shared/subroutines/mapping/goal-to-gtm.md` Step 1b), probes P7-P10.

- (b) Own it. The native generator step emits one skill-signed `Google Ads - Config` tag, type `dest_aw`, `destinationId` = the record's `AW-<digits>`, on the existing `all_pages` pageview trigger (P7). (A,B,C; C's Init trigger dropped by P7)
- Create order: the apply posts config tags (`dest_ga`, `dest_aw`) before any awct, by explicit order in `build`, not name sorting; the Q4 pre-write check requires exactly one `dest_aw` carrying the record's ID in the import file (P9). (A,B,C)
- One config-tag rule for the AW ID, used by both the halt and the readback: unpaused tags whose type is in `CONFIG_TAG_LABEL` with `dest_aw` added and whose `configTagId` (reading `destinationId` for `dest_aw`) equals the record's `AW-<digits>`. `DUPLICATE_GOOGLE_TAG` halts on a foreign one before any write, naming the AW ID, remedy "remove it in Tag Manager" (P10); `contentDiff` wants exactly one, beside the existing count keyed on the measurement ID. A foreign config tag for another AW ID is ignored. No new halt code. (A,B,C; count type set from B D2 and C)
- gclidw stays (lock, signpost 6a), though Google says a page-wide destination tag makes it unnecessary (B X1).
- The leaf's live proof records the created container path before any other write and verifies 404 after (interrupted run).
- Declined arm: the import file holds the owned `dest_aw` first, so it does not depend on what the console adds on manual import (unproven, B X2). `tags_created` lists it through the existing own-resource listing (B X3).
- Rejected (a): leaves an Ads Google tag loading on every page after a switch to `ga4_import` or `none` or an ID change, outside every file, check and readback (A,B,C). Rejected (c) adopt or delete the auto-added tag: a write the client lacks, and the skill never changes unsigned resources (A,B,C).
