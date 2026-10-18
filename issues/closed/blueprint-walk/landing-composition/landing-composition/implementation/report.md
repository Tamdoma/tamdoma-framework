# Implementation report — landing-composition

Base: `d1dcc899d` (refreshed from `1715eedf9` via rebase onto `origin/main` at implement end; 26 leaf commits). Head: see `git log -1` on `landing-composition`. Mode: subagents (waves 1-2 delegated, wave 3 single worker, waves 4-5 A).

## Changed files and reasons

### Code

- `.claude/skills/_shared/scripts/offer-routes.ts` (new, U1) — shared pure `offerRoutes(slug, variants)` returning `{routes, optional_routes, sitemap_urls}`; the verbatim reservation arrays.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (U1) — `buildEntry` consumes `offerRoutes`; reservation output identical (fixture runner green).
- `.claude/skills/_shared/scripts/family-membership.ts` (U2) — `check --compositions --landing-census --offer-slug` mode; census-derived `WriterManifest` (stems `landing-page`/`disclaimer`/`privacy-policy`, routes from `offerRoutes`), SECONDARY from `legalPages`; `LandingCensusError` propagates named.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (U3 + A) — `--landing-census --offer-slug` mode (`ia-path` must be `-`); census routes via `offerRoutes`; `censusSections` pairs first-N `##` blocks with census names, trailing blocks key under the file stem (writer-template metadata sections), fewer blocks falls back to whole-file stem.
- `.claude/skills/_shared/scripts/read-landing-census.ts` (new, U4) — census-dir → JSON CLI the subroutine docs cite; `LandingCensusError` → stderr + exit 1.

### Contracts, blueprint, docs

- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (U4 + A) — `variants:` on `blueprint` (landing requires `landing_copy_path`, `offer_slug`; website requires `ia_path`, `content_path`); landing census procedure; landing plan shape (one CUSTOM `landing-page` on `/<offer_slug>`, legal SECONDARY, zero template); landing manifest unit (`route`, `content_sources`, `members: null`); plan file named `_composition-plan.yaml`.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (U4) — same `variants:` split; Gate 0/12 landing census-mode commands.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` (U6 + A) — landing note: ids are the unit's `content_sources` (census kebab ids), never heading-derived; cta-role sections bind an action prop; shown props always carry values; multi-prop ordered sources bind `source#h3-slice` refs.
- `.claude/skills/design-create-compositions/SKILL.md` (U6) — landing inputs block; `custom/landing-page.json` output.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (U6 + A) — landing variant (`landing_copy_path`+`offer_slug`) vs website variant (`writer_content_path`/`ia_path`/`composition_maps_path`); family check command per shape; writer manifest path derived as `writer_content_path/manifest.yaml`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (U4) — `composition-maps` split into `composition-maps-prep` / `composition-maps` (`design-compose-batch`, parallelizable) / `composition-maps-finalize` (`inputs.output_path`); phase table + gate-row consumers updated; Phase 3d prose rewritten.
- `.claude/skills/write-draft-landing-copy/SKILL.md` + `.claude/workflow/skill-dependencies.yaml` (U5) — `produces: landing_copy_path` (directory format); regenerated.
- Variant `when.blueprint` values are bare blueprint names in all three contracts — `enter-blueprint` writes the state `blueprint:` verbatim and every recorded handoff carries the bare name.

### Test and recording artifacts

- `.claude/hooks/tests/landing-composition.test.ts` (new, plan-time red; two expectation corrections: `body:{ref:'hero'}` claim so the OK case can exit 0, trailing-metadata `##` block reproduction case added as the proven-bug reproduction).
- `.claude/hooks/tests/composition-spine.test.ts` — `landing recording` describe + js-yaml import + `plan:`-nested assertion.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (new, U7 + A fixes) — three-stage driver; tokens staged before prep (check-batch-reads contract), landing-inputs map.
- `.claude/hooks/tests/fixtures/composition-spine/landing-inputs/component-library/_component-map.json` (new, A) — recorded declared-surfaces map + `comp-section-form` (needs-creation) so a form-capable component exists; map notes name action props.
- `.claude/hooks/tests/fixtures/composition-spine/recordings/landing/` (new) — the captured walk; `meta.consumed_copy_recording: client-voice-spine/landing/happy`.
- `.claude/hooks/tests/fixtures/composition-spine/recordings/README.md` — landing section + recapture line.

## Done-criteria evidence

| # | Criterion | Result | Command / evidence |
|---|-----------|--------|--------------------|
| 1 | Landing drafts admit without IA/writer manifest | GREEN | `check lc-final-tests: 0 implementation/check-lc-final-tests-1792298496826-2346176.log` — `landing-composition.test.ts` criteria 1 green on head: prep + finalize drafts RESOLVED, `landing_copy_path`/`component_map`/`offer_slug` bound, `ia_path`/`writer_content_path` absent, admission errors `[]`; three phases in order |
| 2 | Real run plans base CUSTOM + legal SECONDARY; Gates 0/12 pass; names consumed copy | GREEN | `check lc-capture12: 0 implementation/check-lc-capture12-1792298466275-2247816.log` (wall ~5 min per run; 12 capture attempts, runs 8 and 12 green) + `check lc-replay2`'s successor run: 94/94 on `composition-spine.test.ts` — recorded `custom_pages` = `landing-page @ /offer-a`, `template_types.count 0`, secondary `[disclaimer, privacy-policy]`; `_composition-notes.md` Family Assignment YES, Candidate Bindings YES, action checks YES; `meta.consumed_copy_recording` names `client-voice-spine/landing/happy` |
| 3 | Gate 12 resolves legal links/fragments, fails broken (synthetic) | GREEN | same lc-final-tests log — `/offer-a/privacy` + `#form-cta` resolve exit 0; `/offer-a/no-such-page`, `/offer-a#no-such-fragment` fail `unresolved-ref` exit 1 |
| 4 | Family rule assigns from census (synthetic) | GREEN | same — `{custom:[landing-page], secondary:[disclaimer,privacy-policy], families:{}}` |
| 5 | Missing base page/sequence halts naming it | GREEN | same — both halt cases name `landing-page.md` / `prep/section-sequence.md` |
| 6 | Reservation writes same routes | GREEN | same — `offerRoutes` parity vs `reserveOffer` for two slug/variant combos; `offer-reservation` fixture runner green (`check lc-regress`) |
| 7 | Website composition + extraction unchanged | GREEN | `check lc-regress: 0` (family-resolver, family-membership-spine, family-artifact, action-check fixtures, offer-reservation fixtures) + `check lc-variants: 0` (256 variant contract tests) + `akrogon verify` full cheap suite green |

## Live-run notes (criterion 2)

12 capture invocations; fixes landed between runs: `_composition-plan.yaml` naming (M1), census name↔block pairing (F2 reproduction test), `route`+`content_sources` on the landing unit, cta-role action-prop rule, shown-props-always-valued rule, `comp-section-form` staged map, tokens staged pre-planner, bare `when.blueprint` values. Final run green: `landing/finalize/draft-report.json` binds `landing_copy_path` + `offer_slug`; `batch-lane sync: 1 complete`. No env vars required (`env_names: []`).

## Worker returns

- U1 `fcddd136` (cherry-picked `24d7349c0`): offer-routes + reserve-offer; sitemap swap semantics preserved (thank-you ↔ privacy, not a filter).
- U2 `5807520` (`2e279fb1e`): family census mode; blocked on U1's module until it landed — resolved at pick time.
- U3 `c6a6db7` (`8205f7e11`): checker census mode; flagged criterion-3 OK-case unbound-unit → A corrected the test fixture (real cause: no content claim bound).
- U4 `a7bddea` (`83c773f66`): contracts + blueprint; M-series accepted — website variants keep `ia_path`/`content_path` (the only resolvable keys), `offer_slug` moved to landing-variant required, `page_type_counts` dropped (no reader), extra `composition-maps` row for contracts:verify.
- U5 `6255fe4` (`474544979`): `produces: landing_copy_path` + deps regen.
- U6 `01db57a` (`9abaf0f87`): extraction-prep variant + docs; A repaired two defects (qualified names — later reverted to bare with evidence; `writer_manifest_path` as required — derived path, not a bound input).
- U7 `92f5f23` (`287653fa9`): capture driver; M1 (plan.yaml filename) resolved by adopting `_composition-plan.yaml`.

## Commands run

- `akrogon run-check --name lc-final-tests -- bun test landing-composition.test.ts composition-spine.test.ts` — 105 pass, 0 fail (log cited).
- `akrogon run-check --name lc-capture12 -- bun .../capture-landing-composition.ts --evidence-root implementation/capture-evidence` — exit 0 (~5 min).
- `akrogon run-check --name lc-regress / lc-variants / lc-composition` — all exit 0.
- `akrogon verify` — `verify leaf 22532e1b3...: green` on the committed head (`check-cheap-1792298529680-2346868.log`).

## Known limitations

- Census↔block pairing is positional; a copy file whose sections are reordered vs `section-sequence.md` pairs wrong ids to blocks — surfaces as binding findings at Gate 12 (plan R1, accepted).
- Form delivery is recorded `UNVERIFIED` (no forms.yaml provision); never a finding by contract.
- `component_root` unbound on the landing finalize: all map entries are `needs-creation`, so Gate 12 reads no `.astro` — contract documented.
- `privacy`/`disclaimer` variant slugs would collide with legal suffix matching in `family-membership.ts` (U2 note; census reports no variants today).

## Unverified criteria

None. All seven done-criteria carry green evidence on the committed head.

## check.fix — 2026-10-18 (slot A)

B's check.repair handed H1: the recorded `_composition-plan.yaml` custom page now carries `content_sources` from the census, which the exact-equality assertion at `composition-spine.test.ts:1534` rejected.

Repaired at `fa3db9998`: the expected object gains the actual `content_sources` list (`hero…final-cta`); required slug/`/offer-a`/`content_file` outcomes unchanged. Evidence: `check lc-fix-replay: 0 implementation/check-lc-fix-replay-1792299268176-2700081.log` (95/95 spine tests green, including the recorded walk and B's new producer-map regression). `akrogon verify` green on the committed head (`verify leaf fa3db9998…: green`, `check-cheap-1792299298542-2700865.log`).

## check.fix #2 — red merge rerun (slot A)

The merge attempt `719aa707-7296-4d8f-8120-a16b6069aa40` rejected at `verify merge 9dc3d51f202ad899fbbc420159f24d9f56cea486` on base `fc4baf7c30122d3aaa475819c06d53def3f5beb0`: 9 hook failures, three this leaf's surfaces.

- Red on the rejected head (existing evidence): `verify verify: 1 implementation/check-verify-1792300524947-3161000.log`, read back by B (`check merge-alone-failure-trace: 0 implementation/check-merge-alone-failure-trace-1792300533827-3212701.log`).
- Reproducing command (verbatim, original arguments):

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

- Green rerun on the repaired head: `check lc-merge-verify-rerun: 0 implementation/check-lc-merge-verify-rerun-1792301896911-3715515.log` — the exact command above (label `lc-merge-verify-rerun`), rerun base `fc4baf7c30122d3aaa475819c06d53def3f5beb0`, rerun head `90497b389fb33b997b8f70f23a15e37244ae2450`; `framework:verify:core` exit 0.
- `check lc-fix-fails` was a targeted three-file run made while the contract changes were in the working tree; it is not a reproduction of the original failures.
- Repaired at `90497b389`:
  - `when.blueprint` lists in all three receiving manifests now carry both bare and package-qualified spellings (`local-business-website` + `website/local-business-website`, `advertising-landing-page` + `landing-pages/advertising-landing-page`). Cause: blueprint state carries the enter argument verbatim and both forms resolve via `resolveBlueprint`; the receiving-contract tests feed the qualified form.
  - `validate-handoff-schema.test.ts`: `dev-build-astro/prep/compute-content-batch-assignments:ia_path` joins `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` — subroutine-required vs skill-optional-only.
  - `parallel-execution-mandate.test.ts`: landing expected phases now `composition-maps-prep`/`composition-maps-finalize`; `design-compose-batch` is outside the unit-execution catalog so `composition-maps` stays filtered.
- `check lc-fix-fails2: 0 implementation/check-lc-fix-fails2-1792300712189-3341818.log` — all three previously-red files green (546/546).
- `check lc-fix-full-tests: 0` — criterion proofs still green.
- `akrogon verify` on `90497b389`: `verify leaf 90497b389…: green` (`check-cheap-1792300743698-3343087.log`).
