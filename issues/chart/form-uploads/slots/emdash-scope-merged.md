# emdash-scope, merged notes

Sources: [A](emdash-scope-A.md), [B](emdash-scope-B.md), [C](emdash-scope-C.md). 2026-10-15 at 28d1f011c. Paths under `.claude/skills/dev-cf-workers-deploy/` unless absolute or named by skill.

## Q1 options: which sites get uploads now
- Static sites deployed in create mode only. EmDash sites, offer-declared uploads on joined offers and static-to-EmDash conversion of an upload site are refused with halts (A,B,C).
  - Reason: the only named need is Stopsol, a static single-workspace site (A,B,C). Each refused case needs a second code path: a second entry inside EmDash's `src/worker.ts`, a shared hub bucket, or a migration (A,B,C).
  - Cost: EmDash and joined sites can't take attachments until a later chart. An upload site converts only after retiring uploads through the storage-abuse removal flow (A,B,C).
- EmDash today: prep asserts `src/worker.ts`, renders no wrangler config and reads no forms file (`deploy-core.ts:1876-1913`, C). Bring-up and go-live render `main: ./src/worker.ts` and one R2 binding `MEDIA` (`scripts/libraries/emdash-profile.ts:35,93-119`, A,B,C). EmDash has no Formspark forms path: add-offer declares `NO_ADDITIONS` and `formEntries: []` (`dev-build-emdash/scripts/add-offer.ts:90,958`, A).
- Joined offer today: join creates no Worker and renders no config (`deploy-core.ts:1659-1694,1750-1821`, A, `:1872-1874,2613-2615`, C). Offer forms are checked only as receipt keys and `protection` (`:1574-1625`, C). An offer declaring an upload would build a picker whose script posts to a path the hub may not serve, and the widened failed-upload rule then submits without the drawings, silently (C).
- Conversion today: `launch-preflight` writes `worker.runtime: emdash`, spreads existing `worker` keys and turns review off (`dev-build-emdash/scripts/launch-core.ts:215-220`) before deploy prep runs (`:562`, A). EmDash bring-up overwrites `wrangler.jsonc` with its own render (`deploy-core.ts:2469-2486`, A, C). Prep rebuilds `worker` from handoff inputs plus preserved owned regions (`:353-417`), so `worker.uploads` must be a preserved region or an EmDash prep rerun drops it silently (C).
- Rejected (A,B,C): an upload entry inside EmDash now (EmDash owns `main`, one kit worker variant). Rejected (B,C): reusing EmDash `MEDIA` for attachments (the 30-day rule would delete site media). Rejected (A,B,C): joined offers inheriting the hub's bucket automatically. Rejected (C): a separate upload Worker beside EmDash after conversion (foreclosed by deploy-shape). Rejected (C): no halt until a site asks, because join and EmDash reruns degrade silently today.

## Halt shape
- One new registered code for all refused cases, context naming the mode, offer and recorded bucket: `UPLOAD_SCOPE_UNSUPPORTED` (B) or `UPLOAD_RUNTIME_UNSUPPORTED` (C). A proposed reusing `LAUNCH_PREFLIGHT_FAILED` and widening the declaration halt.
- One shared assert helper reading both the forms.yaml declaration and a recorded `worker.uploads`, called before any write: in prep after the preserved projection is read (all branches), in join prep, and at the top of the EmDash bring-up branch for a hand-edited runtime (C). B: before returning into join or EmDash execution, including deploy actions that don't rerun prep.
- Halting on the record as well as the declaration stops a removed declaration from hiding a live bucket (A,B,C).

## Where slots differ
- Joined offers on an upload-enabled hub:
  - Refuse only when the joining offer's forms declare an upload field (A,C). A plain offer joining a hub that has uploads changes nothing.
  - Also refuse any join onto a hub that records `worker.uploads`, because the join path skips kit checks and upload proofs (B).
  - C asks whether an offer can reuse the hub's own upload form through `form_entries`.
- Up-front conversion refusal:
  - `launch-preflight` halts before it flips the runtime (A).
  - Conversion start, before `write-profile` writes `src/worker.ts`, owned by this chart's implementation (B, `dev-build-emdash/scripts/write-profile.ts:466-479,614-649`).
  - The deploy halt is the backstop before any live change, and the up-front line belongs to emdash-convert-fit's fit check (C). That chart's destination already says conversion "refuses up front with every incompatibility listed", and its fit-scope fork is open (`issues/chart/emdash-convert-fit/CHART.md`).

## Evidence
- `hub-check.ts:53-136`: join reuses the hub repo, Worker, domains and liveness, and join is chosen only on a passing hub check (A,B,C). Static join prep is tested (`test/deploy-core.test.ts:6280-6293`, A).
- `_shared/schemas/forms-config.md:16-23`: one forms.yaml per workspace, and join binds only the bound offer's entries (`dev-build-astro/subroutines/finalize/forms-declaration.md:20-25`) (A). The prep handoff carries `workspace` (`data/deploy-handoff.schema.json:46,65`) (C).
- `scripts/libraries/halt-codes.ts:3-68`: no runtime or capability mismatch code exists (A,B,C).
- `data/project-deploy.schema.json:77`: `worker` sets `additionalProperties: false`, so `worker.uploads` needs a schema entry (A).
- `issues/chart/emdash-convert-fit/CHART.md` Destination and `emdash-live-adoption/CHART.md` scope name no attachment migration (B,C).
- No outside source applies (A,B,C).

## Pitfalls and what removes each
- A declaration removed first to slip past the halt, leaving a live bucket: halt on the record too (A,B,C).
- The halt sits only in static prep, so join and EmDash branches never see it: one helper called from each branch before writes (B,C).
- Hand-edited runtime without a prep rerun: the helper at the top of EmDash bring-up (C) and the widened prep halt (A).
- A retired upload site keeps its kit files, and `UPLOAD_KIT_MISMATCH` fires after conversion: key every kit check to a recorded `worker.uploads` on the static runtime only. Unimported kit files are inert under EmDash's `main` (C).
- The refusal mistakes create for join: test a static create with an upload declaration and `offer_slug` but no recorded hub, plain joins, and `join_stage: draft`, and keep `HUB_CHECK_FAILED` (B).
- Conversion work spent before a deploy-time refusal: the up-front placement in "Where slots differ".

## Open questions raised
- Can an offer reuse the hub's upload form through `form_entries` (C)?
- Does a joined offer's upload declaration in the shared workspace forms.yaml make the hub's own next prep switch uploads on (A)?
- EmDash back to static gaining uploads, and the EmDash drill render (`emdash-profile.ts:121-135`) against a project with a recorded bucket (C).
- Is any named customer planning attachments on EmDash or a joined offer (B)? None appears in the intake.

## Rebuttals
- B R1, held: a plain offer joining an upload hub deploys a new revision of the shared site, and join skips the kit check and upload proofs, so refuse any join onto a hub recording `worker.uploads` unless join learns those checks. C RB1 and A: the missing check is one call of the shared helper plus the kit byte check in join when the hub records uploads, while a blanket refusal blocks every later offer on an upload site. This goes to the operator as a choice.
- B R2, held: the up-front conversion refusal should run before `write-profile` and ship with this chart, not wait on emdash-convert-fit's open fit-scope fork. A and C: the deploy halt runs before any live change, and the up-front line belongs in that chart's fit check. emdash-live-adoption (a separate candidate Worker cut over to the domain) needs the same line. This goes to the operator as a choice.
- C RB2, accepted: one new registered code for every call site. `LAUNCH_PREFLIGHT_FAILED` points to the wrong place at join and fresh EmDash prep. A withdraws reuse.
