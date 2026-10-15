# Slot B: EmDash scope

## 1. Pick, reason and cost

**D1 — Support standalone static sites only. Refuse EmDash uploads.** Today EmDash prep requires its own Worker entry, skips the static renderer, and bring-up selects the EmDash resource/build path. Its renderer owns `main`, DB, SESSION and MEDIA. Keep that path unchanged. Use a proposed `UPLOAD_SCOPE_UNSUPPORTED` halt for an EmDash runtime with an upload declaration or recorded `worker.uploads`, before project writes or resource operations. Cost: EmDash forms cannot offer this attachment feature. No EmDash attachment customer is identified in the permitted context. The named demand is Stopsol's static Astro quote form.

**D2 — Refuse uploads in actual Join Mode for now.** Today an offer joins the recorded live hub after `runHubCheck`, then uses separate prep, deployment-observation and route-check paths. It does not run normal static prep. Refuse when the joining offer declares uploads or the hub already records `worker.uploads`. The latter keeps an upload-enabled hub out of a deployment path that does not yet enforce the kit and upload proofs. Cost: even a plain offer cannot join an upload-enabled hub until that path is supported. No joined-offer attachment requirement is identified in the permitted context. Do not reject merely because `offer_slug` exists: without a recorded live hub, today's mode is create and a static site can use the standalone capability.

**D3 — Refuse static-to-EmDash conversion before changing the project.** Today conversion starts by writing the EmDash profile, including `src/worker.ts` and Astro configuration, and then builds, fills, compares and exports. There is no upload-specific fit check in the inspected routine/script. Check both the authoritative form declaration and recorded upload capability before profile writes. Return the same named incompatibility through conversion's coded-error mechanism. Cost: an upload site must stay static or explicitly retire uploads under the already-set removal contract before conversion. The related charts plan conversion and live adoption generally, but neither identifies an upload-bearing migration that requires preservation now.

## 2. Rejected options

**O1 — Add upload dispatch to EmDash now.** It requires another entry integration and binding/proof path without a demonstrated customer. Reusing MEDIA would also put CMS media under the attachment retention policy. Overwriting EmDash's entry is not a valid shortcut.

**O2 — Let joined offers inherit the hub upload bucket automatically.** Same-origin handling could work, but the current join branch bypasses capability installation and checks. Sharing storage and host-based quotas also changes the standalone site's ownership boundary. No current requirement justifies that work.

**O3 — Preserve uploads during conversion now, or reject only at deploy prep.** Preservation requires a supported EmDash handler and continuity for existing links. A deploy-only rejection occurs after conversion has changed the project. Neither meets the small, up-front refusal scope.

## 3. Evidence

All sources read **2026-10-15**. No external platform claim is needed for these repository routing decisions.

**E1 — operator:** `issues/chart/form-uploads/INTAKE.md`, source #111 Observation and Location, names Stopsol, the static Astro build, and its drawing field. It identifies no EmDash or joined-offer upload customer. This is absence in the supplied evidence, not a fleet audit.

**E2 — better-than-training:** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1868-1914` selects Join Mode before normal prep and handles EmDash separately. `:2608-2625` similarly selects join before EmDash/static bring-up. `scripts/libraries/emdash-profile.ts:93-119` owns the EmDash entry and MEDIA binding.

**E3 — better-than-training:** `scripts/libraries/hub-check.ts`, `deployModeFor`, selects create without recorded completion and halts `HUB_CHECK_FAILED` for an invalid recorded hub. `deploy-core.ts:1565-1618` checks offer form receipts in join prep. `:1750-1786` checks candidate HEAD and observes deployment. `SKILL.md`, Join Mode and `join_stage`, allows draft only for EmDash hubs. Draft does not make uploads supported.

**E4 — better-than-training:** `.claude/skills/dev-build-emdash/subroutines/convert.md`, steps 1–6, and `scripts/write-profile.ts:466-479,614-649` schedule and write the profile, then install dependencies. `issues/chart/emdash-convert-fit/CHART.md` scopes up-front incompatibility refusal. `issues/chart/emdash-live-adoption/CHART.md` scopes a candidate Worker and cutover, without an attachment migration requirement.

**E5 — operator:** Taken sections of `deploy-shape.md`, `declaration.md`, `storage-abuse.md` and `review-composition.md` settle static-only rendering, fixed bucket ownership, explicit removal, and kit verification. The current `scripts/libraries/halt-codes.ts` has no upload scope halt. D1–D3 name a proposed code, not an existing guarantee.

Deploy paths in E2–E3 and E5 are relative to `.claude/skills/dev-cf-workers-deploy/`.

## 4. Pitfalls and what removes each

**R1 — A guard after branch selection is bypassed.** Check the applicable declarations and recorded capability before returning into join or EmDash execution, including later deploy actions that do not rerun prep. Tests must show unsupported cases halt before writes, deploys or resource mutations, with a named runtime/offer and bucket when recorded.

**R2 — A stale or removed declaration hides existing uploads.** Conversion checks either declaration or recorded capability. Do not silently erase `worker.uploads`, delete its bucket, or treat missing forms.yaml as retirement. Test declaration-only and recorded-only cases. Wire the conversion check before `write-profile` mutations and test that project files remain unchanged on refusal.

**R3 — The refusal expands to ordinary sites or mistakes create for join.** Test static create with an upload declaration and `offer_slug` but no recorded hub, plain static and EmDash sites, and plain joins. Also test static and EmDash hub joins, including `join_stage: draft`, against D2. Preserve `HUB_CHECK_FAILED` rather than falling back to a new site.

## 5. Questions the fork does not ask

**Q1 — Is a named customer already planning attachments on an EmDash site or joined offer?** None appears in the allowed material. A concrete case could change the cost decision.

**Q2 — Who owns the pre-conversion incompatibility check?** Assign this upload-specific condition to the form-uploads implementation and let emdash-convert-fit consume it in its broader fit report. Do not defer the refusal until that separate chart ships.
