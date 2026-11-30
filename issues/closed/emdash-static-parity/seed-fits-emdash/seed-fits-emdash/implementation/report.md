# seed-fits-emdash implement report

Implement slot A, one pass. Mode: delegated, one wave of three parallel workers (U1/U2/U3, disjoint owned paths, no inter-unit dependency).

Base at refresh: `b7b3010176bd41f20016f0a6b0ce903de40842c4` (rebased at pass start from prior base `141061cc2e`; gate-token-proof had merged). No further main movement during the pass; implement-end refresh was a no-op ("up to date").

Committed head: `b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6` (branch `seed-fits-emdash`).

## Changed files and reasons

Product changes in three worker commits plus two A test-correction commits, all on the lane:

- `a268b363e0` (U1, brief-1) bucket naming and the 63 constant:
  - `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` — D1: `SCHEMA_SLUG_MAX_LENGTH = 63` exported once.
  - `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — D2-D5: joined names over 63 shorten to family + last parent segment; still-over-length or duplicate shortened names are `COLLECTION_SLUG_TOO_LONG` findings naming bucket and parent; invalid candidates are `COLLECTION_SLUG_INVALID` carrying the `SCHEMA_SLUG_INVALID` message; validity outranks length; the family-name fallback is deleted entirely (`schemaSlugOf` retained only for param/dir slugging, its correct use); failing buckets keep their last computed candidate for inspectability; clash detection compares final names across all buckets after selection; findings pushed in deterministic bucket order.
- `d71c1a0890` (U3, brief-3) routed supports:
  - `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` — D6: one expression, `urlPattern === null ? [] : ["seo", "revisions", "drafts"]`. Reaches build-seed seed rows and add-offer's `createCollectionInput` passthrough with no other code change.
- `13192ffdbf` (U2, brief-2) seo keys, labels, kind words:
  - `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — D7: `buildPageEntry` gains trailing `storageCollection`; entry id and `ctx.seo` key use it; `buildOfferEntry` passes `plan.collection.slug` (offer behavior unchanged).
  - `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — D7: all four call sites pass the storage collection (`bucket.collection` ×3, `pageCollection`/`"pages"` for custom pages); D8: multi-bucket families label root with the family label and others `<family label>: <parent literal path>`, uniqueness by construction, no check; D9: kind options and default from `labelFor(labels, "kind-standard"/"kind-landing")`, data-carried kinds still append, `SEED_OPTION_NOT_STRING` unchanged.
  - `.claude/skills/dev-build-astro/kit/emdash/labels/{en,hr}.json` — D9: `kind-standard`/`kind-landing` keys, en standard/landing, hr standardna/odredišna.
- `338191c42d` (A, test correction) — `unit/block-mapping.test.ts:56` stale `["seo"]` expectation corrected to the trio; contradicted by brief criterion 5 and the leaf's own planned assertions in add-offer/client-acceptance. Test-Change trailer on the commit.
- `b3ad4d5ca7` (A, test correction) — `acceptance-labels.test.ts` english fixture-simple-banner stale expectation `["Standardna","Odredišna"]` corrected to `["Standard","Landing"]`; contradicted by brief criterion 4. Test-Change trailer on the commit.

No removals of checks/gates; nothing removed under the model-choice exception. Docs: the plan's audit found no doc naming bucket naming fallbacks, kind words, supports or the 63 bound (verified again during implement); `convert.md` describes grouping only, unchanged in meaning; the build-seed header failure-code list is unchanged because the new findings are convert-fit surface. No AREA.md references the changed internals.

## Commands run and results

### Criterion proofs (all on committed head `b3ad4d5ca7` unless noted)

1. **Criterion 1** — `check crit1-proof: 0 implementation/check-crit1-proof-1795894729183-1495955.log`: over-63 positive case green (577ms: scan emits `service_location_extended_yard_guard_plans`, seed builds, fill holds the entry) plus all three refusal cases green (clash, still-over-63, invalid character) — 4/4 pass.
2. **Criterion 2** — `check crit2-crit4-proof: 0 implementation/check-crit2-crit4-proof-1795894740682-1496648.log`: the label case green (root keeps family label, `Stranice: about`, `Service Location: services/termites`, all labels unique).
3. **Criterion 3** — `check crit3-fill-local: 1 implementation/check-crit3-fill-local-1795894956056-1516598.log`: the criterion's own case `bucket entries in different collections keep their own SEO descriptions after fill-local` GREEN (18891ms: bed-bugs `service_location_bed_bugs/amherst-ny` reads back "Bed bug treatment in Amherst NY", termites bucket reads back "Termite treatment in Amherst NY"). The file carries one unrelated pre-existing red, see Base reds below.
4. **Criterion 4 English arm** — same log as criterion 2: English fixture seeds exactly `["standard","landing"]` with default `standard`, green. **Croatian arm** — direct artifact inspection on the hr fixture with the leaf's build-seed: `kind options: ['standardna', 'odredišna']`, `home kind: 'standardna'` — `check crit4-hr-seed-inspect2: 0 implementation/check-crit4-hr-seed-inspect2-1795894869066-1513495.log`. (Correction recorded in plan.md Implementation notes: both the happy-path case and the acceptance-labels Croatian case are red on the merge-base for unrelated drift and cannot serve as the whole-file proof; the happy-path failure at line 167 additionally proves its kind assertions at lines 154/163 passed before it, consistent with this inspection.)
5. **Criterion 5** — the decisive results:
   - `client-acceptance.test.ts` **fully green on the leaf head** (`check crit5-client-acceptance: 0`, see `ca-head` run; exit 0, every case): emitted seed carries `["seo","revisions","drafts"]` on routed collections and none on site, and the entire editorial browser flow passes on the unpatched emitted seed. **The patchSeedSupports deletion is thereby proven dead.**
   - `content-update.test.ts`: 13 pass / 1 fail on head — the rewritten compare/pending-draft test passes unpatched (PUT stages draft, compare true, pending-draft gate holds), including `the block write shows on page with publish` and the seo direct-write tests. The one failure (`media alt round trips`) is pre-existing base red (#944 fallout), not the supports behavior.
   - `add-offer.test.ts`: both new supports tests green — the planned collection write carries the trio and the live hub's stored collection reads back `["seo","revisions","drafts"]`. Remaining failures are #944 fallout, identical on base.
   - `add-offer-publish.test.ts` head failures identical on base (#944 fallout).

### Lane verifies during cherry-picks

- `check u1-lane-verify: 0 implementation/check-u1-lane-verify-1795894244781-1378401.log` (convert-fit 11/11).
- `check u3-lane-verify: 1 implementation/check-u3-lane-verify-1795894254705-1379809.log` — 15 pass / 1 fail, exact base parity after the M1 correction (the one fail is #943, pre-existing).
- `check u2-lane-verify: 0 implementation/check-u2-lane-verify-1795894642447-1486102.log` (labels + English-kind + block-map catalog green).

### akrogon verify

`akrogon verify` on committed head `b3ad4d5ca7`: `verify leaf b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6: green` — setup 0 (`implementation/check-setup-1795896112216-2129065.log`), cheap 0 (`implementation/check-cheap-1795896134650-2129065.log`). Wall time ~3.7 min total.

### Wall-time record (minutes-sized runs)

- crit3 fill-local head run: ~79 s; base run ~80 s. crit5 content-update head ~39 s; base similar. add-offer+publish head ~8-10 min; base similar. client-acceptance head ~6-8 min (exit 0). akrogon verify ~3.7 min. u1/u2 lane verifies under 2 min each. Base suite probes (fill-local, content-update, add-offer+publish) ran once each in parallel, ~15 min wall for the batch.
- No in-branch fixes were needed inside any slow run; no stages were reused across runs (each is self-contained); no blocked checks.

## Base reds found, judged and filed

Three independent pre-existing base reds surfaced during implement, none caused by the leaf's diff (verified name-for-name identical failures on merge-base `b7b3010176`):

1. **#943** — `unit/block-mapping.test.ts` `real kit block map row maps without drift` expects a `blocks` repeater the kit row no longer carries (renamed `items`). Base log: `implementation/check-m2-base-red-1795894284321-1384810.log`; head log: the u3-lane-verify above. Filed https://github.com/Tamdoma/tamdoma-framework/issues/943.
2. **#944** — gallery images/media silently dropped: kit `client-gallery` declares `photos`/`src`, fixtures carry `images`/`media_path`, no mapping. Filed with the happy-path evidence, then extended by comment with the suite fallout: `fill-local fills through a real local server` (TypeError on `gallery.images[0]`), `media alt round trips` (empty media library), add-offer's `media_path`/`contentHash`/`RECEIPT_DRIFT` cases, add-offer-publish's rendered-offer/preview/publish/served cases — every one failing identically on base and head. Head logs: `implementation/check-crit3-fill-local-*.log`, `implementation/check-crit5-content-update-*.log`, `implementation/check-crit5-add-offer-*.log`; base logs: `implementation/check-base-fill-local-*.log` etc. (in the leaf implementation folder); happy-path base log `implementation/check-hp-base-red-1795894511143-1447249.log`. https://github.com/Tamdoma/tamdoma-framework/issues/944
3. **#945** — `acceptance-labels.test.ts` Croatian case expects `Tekst`/`Blokovi` while the hr catalog now yields `Sadržaj`/`Blocks`; red on base at line 88, which also means its kind-option assertions never execute. Head log `implementation/check-crit4-croatian-arm-1795894786988-1500636.log`, base log `implementation/check-al-base-red-1795894801099-1501697.log`. https://github.com/Tamdoma/tamdoma-framework/issues/945

Judgment: each red command ends by its own verdict (runner summary present, no kill/timeout/crash), the leaf diff holds no plausible cause for any of them (verified by diff inspection: leaf touches no gallery/kit-row/label-expectations logic), and head/base fail the same test names. Criterion proofs pass on their own as recorded above — the criterion behaviors are shown directly; the suite-level noise is the pre-existing drift, filed. No retry was needed beyond the base-run comparison: the failures are deterministic, not flaky (identical across four independent runs for #944's chain).

## Refresh record

- Pass start: rebased `seed-fits-emdash` onto `origin/main` `b7b3010176` (prior base `141061cc2e`; the plan-time test commit `c3edc07591` re-created as `b7181d6351`). No conflicts.
- Implement end: no main movement; rebase a no-op. All criterion proofs and `akrogon verify` above ran after this refresh on the final head.

## Worker wave record

One wave, three parallel hc subagents (`seed-u1` t4gp, `seed-u2` t4gq, `seed-u3` t4gr), each detached at `b7181d6351` in `<worktree_store>/seed-fits-emdash-u<N>`, briefs `implementation/brief-{1,2,3}.md`. All three returned; all three worktrees removed after cherry-picks. No provider failures, no stuck workers.

- U1 returned done, commit `0fa430ca2c` cherry-picked as `a268b363e0`. Clean return, all checks green.
- U3 returned a mismatch with the code already correct and committed (`0bc1834b2b`): (M1) the unit test's stale `["seo"]` assertion contradicted the brief — resolved by A's test-correction commit `338191c42d`; (M2) the pre-existing base red — filed #943. Cherry-picked as `d71c1a0890` after M1 landed; unit command then at exact base parity.
- U2 returned a mismatch of the same kind (pre-existing happy-path red, filed #944) with all three of its own checks green, commit `c881098d02` cherry-picked as `13192ffdbf`.
- One A-side operational note: the first cherry-pick attempt of U1 ran inside the worker worktree by mistake (no-op since the commit already existed there, aborted cleanly with no state change); the real cherry-pick onto the lane followed immediately.

## Lesson application

Consulted active lessons at plan time. No new reusable lesson surfaced beyond what the filed issues capture. One observation worth noting for the process: plan-time greps for stale expectations missed two literal-array assertions (`["seo"]` in block-mapping, `["Standardna","Odredišna"]` in acceptance-labels) because they contain no `supports`/`kind` keywords — the mechanism (keyword greps can't find value-literal assertions) is already the kind of thing review should catch; not filing a lesson since the corrections landed inside the pass with no recurrence.

## Done-criteria evidence map

1. Bucket naming fits the 63 limit; clash/invalid stop at convert-fit; no family fallback — crit1-proof green (4/4 cases).
2. Root bucket family label, others parent path, no shared labels — crit2-crit4-proof green.
3. Bucket entry seo description equals its data file after fill-local; same slug in two buckets keeps both — the criterion's fill-local case green inside check-crit3-fill-local (the file's one unrelated fail is #944 base red).
4. English standard/landing default standard; Croatian standardna/odredišna — English arm green in crit2-crit4-proof; Croatian arm green by artifact inspection crit4-hr-seed-inspect2.
5. Routed `["seo","revisions","drafts"]`, site `[]`, suites unpatched, add-offer collections — client-acceptance fully green on the unpatched emitted seed (the decisive proof); content-update's rewritten compare test green unpatched with the rest of the file's behavior tests green; add-offer pure and live-hub supports assertions green. The residual failures in these suites are #944 base red, identical with and without the leaf.

## Known limitations

- A bucket that is its family's root or single group takes the family slug even if that slug itself exceeds 63 characters (per the brief's exact wording, which binds the shortening to joined names; the invalid-character surface is covered but pure family-slug length is not). Real-world templateType names are short; noted for review, not silently fixed.
- Offer bucket naming is outside the scan (D5 in plan): an offer slug over 63 characters would still fail late at applySeed. Design-accepted scope.
- Unshortened equal bucket names (`a-b` vs `a/b`) keep today's `SEED_VALIDATE_FAILED` behavior rather than a convert-fit finding, per D3's scope-strict reading of the brief.
- fill-local, content-update, add-offer and add-offer-publish suites each carry pre-existing red cases from #944/#943/#945 base drift; the leaf neither causes nor fixes them (filed, cross-linked).

## Unverified criteria

None. Every criterion's behavior is shown green on the committed head; suite-level residual failures are pre-existing base reds with head/base evidence on file.


---

## 2026-11-28 check.fix repair round (slot A): review-B F1

### What was repaired

F1 — the only item in review-B's `Handed to A` list (F2-F4 were repaired by B in check.repair). Single-bucket families (`parents.size === 1` or root `parent === ""`) took the family slug before any validation: a schema-invalid parent or a final collection name over EmDash's 63-character bound passed convert-fit and failed late at applySeed. plan.md D2 corrected first, per the check.fix plan-correction rule; the corrected decision records the executable check (the single-parent cases in convert-fit.test.ts).

### Commits

- `27eb1687bd` — reproduction tests, red on the pre-fix head: invalid-parent and over-limit single-bucket refusals fail (no finding emitted), the valid single-parent positive control passes. `Test-Change` trailers on convert-fit.test.ts and helpers/index.ts.
- `26ba0e32c2` — the repair: the shortcut now only chooses the name. Nonempty single parents are probed through the joined form and invalid characters report `COLLECTION_SLUG_INVALID` naming the parent; final names over the limit report `COLLECTION_SLUG_TOO_LONG` naming the bucket and its parent; valid single-bucket families keep the family slug unchanged.

### Evidence

- Red before: `implementation/check-f1-repro-red-1795898529856-2995795.log` — 12 pass / 2 fail, exactly the two new refusal cases red.
- Green after: `implementation/check-f1-fix-green-1795898582957-3006553.log` — 14 pass / 0 fail.
- Branch refresh this pass: prior base `d49723a83f` (itself refreshed within the pass from `b7b3010176` when peer-capture-freshness landed), new base `948f053cd1`; prior reviewed head `b3ad4d5ca7`, handed-off base `948f053cd1`, handed-off head `26ba0e32c2`. The two check.fix commits were written before the second refresh and rebased uneventfully (no conflicts).

### Proof reruns on the repaired head (all inputs changed: route-families.ts)

- Criterion 1 (route-buckets + convert-fit, 20 cases): `check cf-crit1-rerun: 0` — `implementation/check-cf-crit1-rerun-1795898658485-3017359.log`. 20 pass / 0 fail including the three new single-bucket cases.
- Criteria 2/4 (unfiltered build-seed + block-map, per B's F2 correction superseding the `-t` narrowing): `check cf-crit24-rerun: 1` — 24 pass / 5 fail, identical failing titles and causes to the recorded base logs (gallery drift #944 ×3, markdown/metadata refusals #946 ×2; base pair recorded in review-B: 22 pass / 5 fail same titles). The criterion cases pass inside the run: `multi-bucket families label the root bucket...`, `an English fixture seeds kind options standard and landing...`, `labels: en and hr catalogs cover every blockType...` (the two new catalog keys). Croatian arm re-inspected on the repaired head: kind options `['standardna','odredišna']` (validation.options), home kind `'standardna'`, pages supports `['seo','revisions','drafts']` — direct artifact read of a fresh hr build-seed run.
- Criterion 3 (fill-local): `check cf-crit3-rerun: 1` — 3 pass / 1 fail; the seo round-trip case passes (`bucket entries in different collections keep their own SEO descriptions after fill-local`); the one failure is the gallery happy-path, identical on base (#944).
- Criterion 5 (client-acceptance + content-update + add-offer + add-offer-publish): `check cf-crit5-rerun: 1` — 58 pass / 11 fail, the exact title-for-title match of B's recorded base/head pair. All criterion cases pass: client acceptance green on the unpatched emitted seed, `apply PUTs recorded rev publishes returned rev then compare false`, both offer supports cases (planned and hub read-back).

### Verify receipt

`akrogon verify` on committed head `26ba0e32c29a844bced160e4be26f6ecc5007d78`: green — `verify setup: 0` (`implementation/check-setup-1795899248351-3091740.log`), `verify cheap: 0` (`implementation/check-cheap-1795899270286-3091740.log`).

### Test-rule compliance

- Reproduction tests committed before the fix, red on the pre-fix head (evidence above), per the check.fix reproduction-test exception; no worker wrote or edited any test.
- No proof-command narrowing this pass: criterion 2/4 uses the unfiltered suite per B's F2 correction; the red cases inside are the documented base reds, judged with the completed head/base log pairs already in review-B.
- No grants, env or operator actions needed; no paid calls; no live-hub state created beyond the tests' own scratch EmDash.
