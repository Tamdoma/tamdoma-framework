# ads-google-tag, slot A (blind)

## Pick

(b) Own it. The skill already writes its own GA4 config tag and halts on a foreign one for the same ID (`CONFIG_TAG_LABEL`, `DUPLICATE_GOOGLE_TAG` in `runApply`). A skill-signed `dest_aw` reuses that mechanism for the Ads ID. Own-resource replacement (`own`) then deletes it on a method switch or an ID change, and `contentDiff` proves it on readback. Nothing the skill causes is left unowned. Cost: one more kit template and a probe that GTM adds no second `dest_aw` when one already exists.

## Rejected

- (a) leaves a tag the skill caused but never removes. After a switch to `ga4_import` or `none`, or a new conversion ID, the old `dest_aw` keeps loading the Ads Google tag on every page. A rerun's behavior is unproven (a second auto-add could break the compile the way two GA4 config tags do, per the `runApply` comment).
- (c) adopting the auto-added tag (rename or sign it after creation) needs a write the GTM client does not make (`request` has no PUT) and relies on GTM's auto-add as an input.

## Evidence

- Probe P5, 2026-11-30, capture `direct/capture-probe-ads-tags-0a5a4690-*-out.log`: the auto-added tag ID 5 follows the awct ID 4, so it is created with the awct, unsigned, on Initialization - All Pages.
- `apply-gtm-api.ts` `contentDiff`: expected ⊆ stored, so an extra tag never fails readback. `runApply` foreign block: a foreign resource with an expected name halts `RESOURCE_NAME_CONFLICT`.
- `CONFIG_TAG_LABEL` covers `dest_ga`, `googtag`, `gaawc`; not `dest_aw`.

## Pitfalls

- GTM still auto-adds a second `dest_aw` beside the owned one: removed by ordering the owned `dest_aw` before the awct tags in the create order, and proven by probe.
- A client's hand-made `dest_aw` or Google tag for the same AW ID: extend the duplicate check to `dest_aw` keyed by `destinationId`, halting like `DUPLICATE_GOOGLE_TAG`.
- Name clash with GTM's default name `Google Ads AW-<id>`: the owned tag uses a skill name, so a leftover auto-added tag never trips `RESOURCE_NAME_CONFLICT`.

## Unasked

Does a `googtag` Google tag whose ID is the GA4 measurement ID already serve the Ads destination, making `dest_aw` redundant? The probe container had no GA4 tag, so P5 cannot answer it.

## Smallest probe

Disposable container: create the signed `dest_aw`, then one awct and the gclidw. List tags (expect one `dest_aw`), create a version (no compilerError), publish, read `versions:live`. Then delete the awct and re-create it (a rerun) and list again. Delete the container and check for 404.
