# Review A — geo-pages-own-stem

Base: `01569d27e7c221be005f4dea80df7bfb3678646c`. Reviewed head: `a66d806b4` (branch tip; last commit carries `Test-Change:` trailer lines only, tree `23e7a35b` identical to verified `4f81d8b31e`).

## Evidence read

- Whole initial diff `git diff 01569d27e7..a66d806b4`: code (wireframe.ts, plan-units.ts, wireframe-scripts.ts, assemble-wireframes.ts, ia-plan.ts, stamp-page-plan.ts, check-page-plan.ts, 3 callers), prose (9 docs), regenerated plans/scopes, `plan-units-before` deletions, README, test rewrites, recordings.
- Grep sweep for `borrows`/`borrowed_from`/`BORROW` over `.claude/` and `docs/`: the only live survivors are the two findings below; `geo-hierarchy-guide.md`'s "borrowed office home read" is the design's stated keep; `borrowed_bans`/`borrow-candidates.ts`/`BORROW_CANDIDATE`/`punished_bans` untouched (design's stay).
- `akrogon verify` green on the reviewed tree (receipt reuse; `check-cheap` kept log `implementation/check-cheap-1795379836148-2067445.log`).
- `check impl-ia-spine3: 0` — 178/178 on `4f81d8b31e`; `check impl-gso`, `impl-gsp`, `impl-ia5`, `impl-pci`, `impl-rdi`, `impl-seo` all green in `implementation/`.
- `check impl-stf-red: 1` — `verify-section-traceability-fixtures.ts`: 1/6 fixtures match; 5 refuse `WIREFRAME_INVALID: ...evidence.borrowed_from: unknown key; allowed kind, read, call` (kept log `check-impl-stf-red-1795380404314-3807678.log`).
- Criterion 6 (model choice, read): `wireframes/buffalo/run/.../_section-source-map/service-area.yaml` — sections hero, services-grid, local-area (`source_tier: client_fact`, `source_name: locations/<office>/geo-areas.md`), trust-signals, cta-banner; `first/` identical. The list fits a facts-only town page: no card-hosted section needs a read, `local-area` sources the per-town area fact, and every `service-area` page brief carries `Local facts about <area>, this page's own area` (alden spot-checked). Whether `services-grid` over `service-area-map` is the better pick is a reading, not a defect — see N1.
- `geoService` `lent` recomputed from `city/<office city>/` key holders (`entryProblems`), `SERVICES_MISMATCH` detail names the refused service ([gso-c3] green); `geo_area` reads read off the `city/<office city>` holder; `geoPages` `read` untouched per the stated limit.

## Findings

### Fix 1 — `test:section-traceability` is red on this head (merge_checks member)

`verify-section-traceability.ts` refuses 5 of 6 committed fixtures with `WIREFRAME_INVALID: evidence.borrowed_from: unknown key`. Realistic source: the leaf itself — `EVIDENCE`/`ROUTE_EVIDENCE` strict-key parsing (unchanged behavior; the same `object()` that now refuses `borrows` in a plan) plus the dropped `borrowed_from` allowed-key, while the committed fixtures under `.claude/skills/arch-create-wireframe/test/section-traceability/{fixture-area-section-missing,fixture-pass,fixture-source-map-missing,fixture-unbacked-section,fixture-unmapped-card-topic,fixture-unmapped-card-topic-waived}/` still carry `borrowed_from` in `evidence/route-facts.yaml` and `wireframes/wireframes/briefs/location/locations/buffalo-ny/amherst.yaml`. Consequence today: `merge_checks.verify` = `bun run framework:verify` → `framework:verify:rest-b` → `test:section-traceability` exits 1, so the land gate refuses this leaf; meanwhile the four verdict fixtures whose borrowed key is read before their named defect never exercise the gate at all. Criterion/gap: the leaf's own merge gate (`plan.md` "Merge gate: `akrogon verify` runs the whole hooks selftest") plus the brief's "delete the `borrows` mechanism ... end to end" — committed live fixtures still carry the mechanism's key. Repair: strip `borrowed_from` from the 12 fixture files (stale-key removal, same source as the regenerated scopes — no re-record needed, these are hand-built fixtures) and rerun `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` to confirm each fixture reaches its `expected.json` verdict, not just parses.

### Fix 2 — `arch-create-ia/SKILL.md` still documents `BORROWS_MISMATCH`

`.claude/skills/arch-create-ia/SKILL.md` line 352 lists `BORROWS_MISMATCH` in the Page Plan Check's emitted-code list and in "On `IDENTITY_MISMATCH` or `BORROWS_MISMATCH`, rerun the Page Identity Stamp". Source: any consumer of the Page Plan Check contract — `IaPlanCode`/`check-page-plan.ts` no longer emit the code (the leaf removed it), so the contract names an impossible outcome; `check-page-plan.ts`'s own docstring (edited in the leaf) correctly drops it, so the two skill-facing contract points now disagree. Consequence today: a seat or model following the fix hints reads a dead code name — small but real contract rot in a file the leaf already edited. Criterion/gap: brief's "the contract prose that states them". Repair: remove `BORROWS_MISMATCH` from the code list and the rerun clause.

### N1 — `service-area-map` pattern vs the recorded `service-area` sidecar

`libraries/section-patterns.md` names `service-area-map` "Service area pages / Coverage area visualization"; the recorded sidecar picks `services-grid` + `local-area` instead. Deferred: this is a reading of a recorded model choice, which the design assigns to the reviewing seat and whose quality "stays unproven by script"; `local-area` already sources the town fact per page, so the pick is defensible. Promotes to a Fix only if the pattern library's "Best For" wording is judged binding on skeleton picks — nothing in contracts.md makes it binding.

## Verification summary

- `akrogon verify`: green on the reviewed tree (`4f81d8b31e`, same tree as head).
- `check impl-ia-spine3: 0`, `impl-gso: 0` (post re-record), `impl-gsp: 0`, `impl-ia5: 0`, `impl-pci: 0`, `impl-rdi: 0`, `impl-seo: 0`, `impl-e2e-psb: 0`, `impl-wf-c14: 0`.
- `check impl-stf-red: 1` — red with cause in the leaf diff (Fix 1); no retry/known-red applies.
- Report check: `implementation/report.md` runs the planned proofs through the commands plan.md names; grant accounting records N2 invocations (wf 2/2 with session counts inside bounds, seo 1/2); no skip/filter of a planned test. Two wrong-expectation corrections (`4f81d8b31e`) each carry a `Test-Change` trailer citing the re-recorded run as the real source — `[psb-c1]` (facts-only pages hold no card section) and `[e2e-c2]` (recorded rerun reproduced identical picks; `CHANGED === differs` still asserted). `ia-spine.test.ts` also gained new `[gso]` cases; their current green run is `impl-ia-spine3` (post-change), satisfying the latest-change rule.

Verdict: **fix**.
