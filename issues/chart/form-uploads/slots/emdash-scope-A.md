# emdash-scope, slot A notes

Written before reading B or C. Facts gathered 2026-10-15 at 28d1f011c. Paths under `.claude/skills/` unless absolute.

## Q1 pick: uploads only on a static site deployed in create mode; EmDash, joined offers and conversion are refused with halts
- The only site asking for uploads, Stopsol, is a static single-workspace site with no hub or EmDash runtime (`/home/ivan/Work/personal/Stopsol/website/wrangler.jsonc` main is the Lens wrapper, `.spec/workspaces/website/infrastructure/deploy.yaml` has no `runtime` key and one workspace).
- EmDash site: refused. Declaration Taken already halts prep on `runtime: emdash` with an upload declaration. EmDash has no Formspark forms path at all: add-offer declares `NO_ADDITIONS` and `formEntries: []` (`dev-build-emdash/scripts/add-offer.ts:90,958`), and no EmDash routine references forms.yaml or Formspark (grep). So no EmDash form can declare an upload today, and the halt is a guard, not lost work.
- Joined offer: refused. Join prep writes only the gate result and evidence and renders no `main`, assets or bindings (`dev-cf-workers-deploy/scripts/deploy-core.ts:1659-1661,1694`). Join bring-up renders no config (`:1750-1821`). An offer's upload would depend on the hub's Worker, bucket, lifecycle rule and request budget. Join prep halts when the bound offer's form entries declare an upload field. Lifting this later means one rule: allow when the hub records `worker.uploads`.
- Conversion: refused before the runtime flip. `launch-preflight` writes `worker.runtime: emdash` and spreads the existing `worker` keys (`dev-build-emdash/scripts/launch-core.ts:215-220`), so `worker.uploads` would survive into an EmDash config, and EmDash bring-up then overwrites `wrangler.jsonc` with the EmDash render (`deploy-core.ts:2469-2486`), dropping the upload paths while old email links still point at them. `launch-preflight` halts with `LAUNCH_PREFLIGHT_FAILED` naming the recorded bucket before it writes, beside its existing checks (`launch-core.ts:205-207`). The declaration prep halt widens to `runtime: emdash` with either an upload declaration or a recorded `worker.uploads`, as the backstop when the runtime is edited by hand.
- Reason: no current site needs any of the three, each would need its own design (EmDash renders its own entry and MEDIA bucket, `scripts/libraries/emdash-profile.ts:93-119`; join shares hub state), and a refusal costs one halt each.
- Cost: an upload site can't become EmDash or host joined offers with uploads until a later chart designs it. The operator first removes the upload field (declaration Taken removal path) or waits for that chart.

## Rejected
- Uploads on EmDash now: EmDash owns `main` (`emdash-profile.ts:35,104-119`) and has no forms path, so this is a second entry design plus a forms path, for no current site.
- Joined offers share the hub's upload capability now: join has no config render to verify paths, the offer silently inherits hub limits and bucket, and no site needs it.
- Preserve uploads through conversion: needs an EmDash upload entry, the rejected first option.
- Only the deploy prep halt for conversion, no launch-preflight check: launch-preflight has already flipped the runtime and turned review mode off (`launch-core.ts:215-220`) before deploy prep runs (`launch-core.ts:562`), leaving a half-converted config to undo by hand.

## Evidence
- better-than-training, repo: join reuses hub repo, Worker, domains and liveness (`dev-cf-workers-deploy/scripts/libraries/hub-check.ts:53-123`), join branch runs before the runtime branch (`deploy-core.ts:1869-1875`), static join prep is tested (`test/deploy-core.test.ts:6280-6293`).
- better-than-training, repo: forms.yaml is one file per workspace (`_shared/schemas/forms-config.md:16-23`), and join binds only the bound offer's entries (`dev-build-astro/subroutines/finalize/forms-declaration.md:20-25`).
- better-than-training, repo: no halt code covers a runtime or capability mismatch (`dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:3-68`).
- better-than-training, repo: `worker` in `data/project-deploy.schema.json:77` sets `additionalProperties: false`, so `worker.uploads` needs a schema entry in the declaration leaf.
- No outside source applies. This is repository scope.

## Pitfalls and what removes each
- Conversion drops upload routes while emailed links still work for 30 days: launch-preflight refuses before the flip. Done-criterion: a launch-preflight test with a recorded `worker.uploads` halts and leaves the project config unchanged.
- A hand-edited runtime bypasses launch-preflight: the widened deploy prep halt. Done-criterion: prep with `runtime: emdash` and a recorded `worker.uploads` halts before any config write.
- A joined offer's upload script posts to a path the hub Worker doesn't serve: the join prep halt. Done-criterion: a join prep test whose bound offer declares an upload field halts naming the offer and form.
- A joined offer's declaration lands in the workspace forms.yaml, so the hub's next own prep could switch uploads on for the hub: the join halt runs at the offer's first deploy, and the operator removes the field there. Open question below.

## Questions the fork does not ask
- Should the halts reuse existing codes (`LAUNCH_PREFLIGHT_FAILED`, `INVALID_CONFIG`) or share one new code such as `UPLOADS_UNSUPPORTED`?
- If an offer's form declares an upload in the workspace forms.yaml, does the hub's own prep treat it as the hub's declaration?
