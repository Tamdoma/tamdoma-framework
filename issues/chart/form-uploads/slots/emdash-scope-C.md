# emdash-scope, blind notes slot C

## Pick

Uploads ship for static, non-join sites only. The other three cases refuse with one new halt, `UPLOAD_RUNTIME_UNSUPPORTED`, registered in `scripts/libraries/halt-codes.ts` beside `UPLOAD_KIT_MISMATCH`, with context naming the mode and the recorded bucket when one exists. Reason: the only named need is Stopsol, a static site, and each refused case needs a second code path (second entry, shared bucket, or migration) that no current site uses. Cost: an EmDash or joined site cannot take drawing attachments until a later fork, and converting an upload site to EmDash first requires retiring uploads through the storage-abuse removal flow (operator clears recorded `worker.uploads`, next deploy drops paths and bindings).

C1, EmDash site. Today: emdash prep writes the project config and asserts `src/worker.ts` exists, renders no wrangler config and reads no forms file (`deploy-core.ts:1876-1913`). Bring-up and go-live render EmDash's own config with `main: ./src/worker.ts` and one R2 binding `MEDIA` (`emdash-profile.ts:35,99,108`). Nothing anywhere reads an upload declaration yet. Need: none named. Stopsol is static, and neither related EmDash chart mentions forms or attachments. Enforcement: the declaration-Taken halt, placed so it fires on declaration in forms.yaml or on a recorded `worker.uploads`, whichever is present. Test: emdash prep with a declaration halts, and with a recorded bucket only also halts.

C2, joined offer. Today: `deployModeFor` picks join when a recorded hub passes the hub check (`hub-check.ts:125-136`), and join prep creates no Worker and renders no config (`deploy-core.ts:1872-1874,2613-2615,3070-3071`). Offer forms are checked only as receipt keys with a `protection` value, which has no upload field (`deploy-core.ts:1574-1625`). An offer form declaring uploads would be ignored: the build emits the picker, the script posts to the hub host, there is no handler, and the widened submit-without-files rule sends the form without the drawings. Silent loss, no halt. Need: none named. Enforcement: join prep reads the same forms.yaml declaration static prep reads (the prep handoff already carries `workspace`, `deploy-handoff.schema.json:46,65`) and halts when an offer form declares `file_upload_field`. An offer with no upload form joining a hub changes nothing and needs no halt. Test: join prep with a declaring offer form halts before the unchanged-output gate runs.

C3, static to EmDash conversion. Today: `dev-build-emdash` converts a verified static site (`dev-build-emdash/SKILL.md:6,157`), and emdash bring-up expects the earlier static bring-up's recorded repo connection (`deploy-core.ts:2526`), so a converted upload site is a normal path through deploy. Prep rebuilds the `worker` object from handoff inputs (`deploy-core.ts:353-417`), so a recorded `worker.uploads` survives a prep rerun only if it becomes a preserved owned region. Otherwise an emdash prep rerun drops it without a word, emdash bring-up overwrites `wrangler.jsonc` with its own render, and the live form keeps a picker whose uploads go nowhere. Need: no site is named as converting with uploads. Enforcement: refused before conversion takes effect. The C1 halt fires at the emdash prep rerun, which precedes every live mutation (resource allocation and the wrangler overwrite happen in emdash bring-up). The intended path is retire uploads first, deploy static, then convert. Test: emdash prep against a config carrying recorded `worker.uploads` halts naming the bucket, and a static prep rerun preserves the recorded bucket name unchanged.

## Rejected options

- Preserve uploads through conversion by dispatching upload paths inside EmDash's `src/worker.ts`: the EmDash kit worker has one variant (Carries), and this creates a second composed entry plus a kit byte-check inside a file the conversion owns. No converting site needs it.
- Store form uploads in the EmDash `MEDIA` bucket: CMS media has no 30-day expiry and is served as site media. Applying the upload lifecycle rule would delete site media, and skipping it breaks the storage-abuse Taken.
- Joined offers share the hub bucket: breaks one bucket per site, the fixed recorded bucket name has no offer-level meaning, and offer and hub share one host, so host-keyed rate limits and the Worker request budget merge anyway.
- Keep the static upload Worker running beside EmDash after conversion: a separate upload Worker is already foreclosed in deploy-shape, and it adds a second deploy and route lifecycle.
- Silently drop `worker.uploads` when runtime becomes emdash: the owner keeps receiving forms, drawings stop arriving, and nobody is told. The storage-abuse removal flow exists precisely to make that choice explicit.
- No halt now, decide when a site asks: join prep and the emdash prep rerun both degrade silently today, so waiting turns the first real case into lost client files instead of a clear refusal.

## Evidence

- better-than-training · repo at 28d1f011c, read 2026-10-15 · `.claude/skills/dev-cf-workers-deploy/SKILL.md:217-219` · Join Mode binds `offer_slug`, `deployModeFor` picks join only on a passing hub check, a missing receipt never selects create · join is a distinct deploy path, not a static variant.
- better-than-training · repo · `scripts/libraries/emdash-profile.ts:35,93-119` · both EmDash renders set `main: ./src/worker.ts` and exactly one R2 binding, `MEDIA` · there is no free entry or bucket for the upload kit to occupy.
- better-than-training · repo · `scripts/deploy-core.ts:1525-1545,1574-1625` · join context reads the recorded hub config, `join_stage: draft` requires an emdash hub, and offer form checks read receipt `key` and `protection` only · the receipt cannot carry an upload declaration, so forms.yaml is the only place join prep can see one.
- better-than-training · repo · `scripts/deploy-core.ts:353-417,1898-1913` · prep reads a preserved owned-region projection, then rebuilds the project config from handoff inputs, with the emdash branch writing no wrangler config · `worker.uploads` must be a preserved region and the emdash halt must read preserved state, not renderer output.
- better-than-training · repo · `scripts/libraries/halt-codes.ts:3-60` · deploy gates use specific registered codes (`HUB_CHECK_FAILED`, `FORM_RECEIPT_NOT_READY`, `REVIEW_WRAPPER_MISMATCH`) · one registered upload-scope code fits the existing pattern and is directly testable.
- better-than-training · `issues/chart/form-uploads/INTAKE.md` Scope and Location, read 2026-10-15 · the only consumer is Stopsol, `local-business-website` blueprint, static, in info-gathering · no EmDash, joined, or converting site needs uploads now.
- better-than-training · `issues/chart/emdash-convert-fit/CHART.md` Destination, read 2026-10-15 · conversion "either succeeds without losing site behaviour or refuses up front with every incompatibility listed" · refusing upload sites matches that destination, and uploads belong on its future incompatibility list.
- No outside source was needed. This fork is decided by the repo's own deploy paths.

## Pitfalls

P1. The declaration is removed from forms.yaml first to slip past the emdash halt, leaving a live bucket and issued links behind. Removed by halting on recorded `worker.uploads` as well as on declaration. Clearing the record stays the operator's explicit retirement step.

P2. The halt lands only in static prep, so join prep and the emdash branch never see it. Both dispatch before static prep's forms read (`deploy-core.ts:1873,1904`). Removed by one shared assert helper called from join prep and from prep after the preserved projection is read, before any config write.

P3. `deploy.yaml` is hand-edited to `runtime: emdash` without a prep rerun, and emdash bring-up renders over the upload config. Removed by the same assert at the top of the emdash bring-up branch, reading the already-loaded config for a recorded `worker.uploads`.

P4. A site that properly retired uploads still has the two kit files in its repo, and `UPLOAD_KIT_MISMATCH` keeps firing after conversion. Removed by keying every kit check to a recorded `worker.uploads` on the static runtime only. Unreferenced kit files are inert because EmDash's `main` does not import them.

P5. The refusal arrives at deploy prep, after `dev-build-emdash` has already spent the conversion work. The deploy halt is still the backstop because it precedes live mutation. Removed fully only if emdash-convert-fit's fit check lists uploads at conversion start. That line belongs to that chart (see Q1 below), not to a second check built here.

## Questions the fork does not ask

Q1. Which chart owns the up-front conversion refusal: emdash-convert-fit's fit scope listing uploads as an incompatibility read from `deploy.yaml` and forms.yaml at convert start, or this chart's deploy halt alone? Both reading the same two signals is fine, but someone must own the convert-start list.

Q2. Can an offer join a static hub that itself has uploads and reuse the hub's existing upload form through `form_entries`? The hub `main` already handles the paths, so that may already work with no offer-level declaration. My pick refuses only offer-declared forms. Is the shared-form case supported, or refused too?

Q3. Is the reverse move in scope anywhere: an EmDash site converting back to static and gaining uploads? The recorded bucket name rules cover naming, but no fork asks whether deploy must accept that direction.

Q4. The emdash drill render (`renderEmdashDrillConfig`, `emdash-profile.ts:121-135`) is a third EmDash config. If a drill ever runs against a project with recorded uploads, does the C1 halt apply there too, or are drills static-only by construction?
