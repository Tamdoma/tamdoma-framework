# implementation/report.md — network-distinct-slugs

Slot A implement pass, serial-solo (plan.md holds waves of one unit each; config `implement: subagents`, every wave one unit → A implements itself, no workers, no worktrees).

## Base and head

- Base (AKROGON_BASE): `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` (= origin/main; refresh fetch+rebase: branch already up to date)
- Head: `a072fd7b5e` `network-distinct-slugs: exclude held URL slugs inside the draw`
- Test commit: `00868e770d` `test(network-distinct-slugs): exclusion draw, summed pools, retained replan`

## Changed files

### Product code (commit a072fd7b5e)

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `URL_SLUG_POOL_KINDS` export (`service`, `about`, `blog_post`); `GenerateInput.excluded_url_slugs` + `retained_url_slugs` with `validateInput` checks; `buildPages` slug IIFE replaces held picks by `drawWithoutReplacement` over pool minus held minus picked minus retained, emits `retained[position]` verbatim; `serviceCities` map same mechanics keyed `slugify(name)`; `attempted_path` added to the `SLUG_POOL_TOO_SMALL` and `NEIGHBORHOOD_POOL_TOO_SMALL` asserts.
- `.claude/skills/_shared/scripts/site-draws.ts` — `PeerDrawState.urlSlugs`; `heldUrlSlugs` (one network-wide `Set`) seeded from every recorded peer's sitemap URL kinds + service_city, grown per drawn site's pages and appended pages after its draw; `excluded_url_slugs` emits the set minus the site's own recorded slugs under each URL kind key; `retained_url_slugs` emits recorded slugs ordered per kind (`page.city` for service_city); sitemap-catch detail-append extended from `details.path` to `details.attempted_path`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles` sums need for `URL_SLUG_POOL_KINDS` slug files and `neighborhoods` files; other kinds keep per-site max.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `failedDraw` rethrow message = `site_id: code: detail` (or `site_id: detail` when detail already starts with the code), so the halt names the pool file and keeps the failure code.

### Test commits (00868e770d, trailer Test-Change lines carried)

- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — `cloneDistinctSites`, `padDrawnPools`, `URL_SLUG_KINDS`; criterion-1 ten-site distinct + preview-equals-commit; criterion-3 slug-short and neighborhoods-short halts naming files.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `writeSizedPools` sums slug+neighborhood needs; geo-namespaced `Fixture Borough` values; criterion-6 planted repeated slug keeps through update cycle with swap; drift test moved to a `local_qa` site + qa-questions mutation (retained makes partner_business pages immune to pool edits by design); about-identity describe updated to 10-slug pool.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — `PlanQaNeed` + `planQaNeeds` track `neighborhoods`/`about`/`topicCluster`/`questionDetail`; `padQaObs` pads `question_detail` slugs to the max; three new build tests + one `--check` test.
- `.claude/skills/arch-discover-providers/test/fixtures/observations-pools.json` — about entries 2 → 3 for the summed need.
- `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — partner about entries 4 → 5.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` — slug/neighborhood fixture values namespaced per file/geo; slug pools sized summed for `URL_SLUG_POOL_KINDS`.

## Proof results (head a072fd7b5e)

- Criterion 1 (distinct slugs, preview == commit): `check site-draws-preview: 0` → `implementation/check-site-draws-preview-1794218145911-2940326.log` — 14 pass.
- Criterion 2 (no-change byte-parity): the existing preview/write-parity suite inside `site-draws-preview.test.ts` and `network-plan.test.ts` keeps `plan completed` byte checks green; same logs.
- Criterion 3 (pool-short halt names file): same `site-draws-preview` log — `SLUG_POOL_TOO_SMALL` names `slug-pools/about/default.json`, `NEIGHBORHOOD_POOL_TOO_SMALL` names `neighborhoods/tucson-az.json`.
- Criterion 4 (build sums + frozen check): `check build-pools: 0` → `implementation/check-build-pools-1794218173691-3072368.log` — 39 pass.
- Criterion 5 (#564 2-slug-about halts at build): covered by the build-pools "an about pool below the summed slug need" case (have 2 need 3 → `POOL_COUNT_INSUFFICIENT`) in the same log.
- Criterion 6 (recorded repeat survives update, swaps apply): `check network-plan: 0` → `implementation/check-network-plan-1794218171366-2942284.log` — 79 pass.
- Appended records e2e: `check appended-page-records-e2e: 0` → `implementation/check-appended-page-records-e2e-1794218177649-3073783.log` — 4 pass.
- `akrogon verify` on a072fd7b5e: green (`verify leaf a072fd7b5e: green`), cheap receipt `check cheap: 0` → `implementation/check-cheap-1794218202075-3103613.log`.

Wall time for sized commands: `network-plan.test.ts` ~25s; others seconds.

## check.fix repair (2026-11-09, head cef6e7a06b)

B handed two items; both repaired in this pass.

### F2 — exclusion scope narrowed to kind and geography

B's finding: the brief excludes only the same page kind from one shared file, and neighborhoods draw from one geography's independently sized file. The network-wide held set let a Chicago neighborhood consume Evanston's file (`NEIGHBORHOOD_POOL_TOO_SMALL pool_size 0`) and let different kinds block each other.

Repair commit `cef6e7a06b`: `heldUrlSlugs` keyed per page kind plus `service_city/<geoKey>`; `PeerDrawState` carries `geo` for the key; self-exemption subtracts the site's recorded slugs of that kind; criterion-6 sweep drops `service_city` (cross-geo repeats legal); fixture namespace changes reverted in `network-plan.test.ts` and `one-client-link-e2e-runner.ts`; `padDrawnPools` stem carries the route (same-kind files share the kind's held set). `plan.md` D1/D6 reconciled to the binding scope.

Proof rerun on the repaired head (inputs changed):

- `check fix-network-plan: 0` → `implementation/check-fix-network-plan-1794219086071-785519.log` — 80 pass (includes B's F1 regression test).
- `check fix-appended-e2e: 0` → `implementation/check-fix-appended-e2e-1794219091172-809267.log` — 4 pass.
- `check fix-one-client-link: 0` → `implementation/check-fix-one-client-link-1794219109865-812136.log` — 1 pass.
- `check fix-f3-restored-green: 0` → `implementation/check-fix-f3-restored-green-1794219056525-773881.log` — site-draws-preview 14 pass.
- `akrogon verify` on `cef6e7a06b`: green (`verify leaf cef6e7a06b: green`).

### F3 — deliberate-break discrimination proof for criterion 1

Break: `generate-sitemap.ts` `heldSlugs` bound to an empty `Set`, ignoring `excluded_url_slugs`. Command: `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`.

- Red: `check fix-f3-break-red: 1` → `implementation/check-fix-f3-break-red-1794219049250-766077.log` — criterion-1 and the slug-short criterion-3 tests fail.
- Restored (same edit reverted): `check fix-f3-restored-green: 0` → `implementation/check-fix-f3-restored-green-1794219056525-773881.log` — 14 pass on `cef6e7a06b`.

No operator actions. Wall time for sized commands: network-plan ~22s, one-client-link ~19s.

## Known limitations

- Design decision 3a (no repair): `dr-v-wellness` keeps its recorded repeats untouched; it requires an operator re-plan, recorded here for the completion broadcast line.
- A recorded network where two sites legitimately hold the same slug on *different* page kinds (e.g. service + blog_post value shared across pool files) would now collide under the network-wide held set; pool files must carry distinct values, which the new summed sizing plus build smell gates enforce.

## Deviations from plan.md (refinements found during implement)

- `heldUrlSlugs` is one network-wide `Set` (plan D1 wrote `Map<PageKind, Set>`): a held value blocks every URL kind since equal slugs share `url_path` — discovered when an appended `article` slug key hit the `INVALID_INPUT` validator.
- `takenSlugs`/`takenCities` seed from the whole picked/drawn set (plan said "minus already-picked"): a held pick's replacement must not land on a picked-but-not-yet-emitted value — discovered via site-10 `SCHEMA_VALIDATION_FAILED` duplicate `url_path`.
- `retained_url_slugs` is a new input not in plan D1: self-exemption only covers the exclusion set; `checkDrift` compares sitemap pages positionally, so a snapshot-covered site must emit its recorded slug at each position to keep pages verbatim (criterion 6).
- `failedDraw` message keeps the code: `titleRefusal.detail` does not carry the failure code, so prefixing raw detail alone dropped `WORKING_TITLE_INVALID` from halt messages.
