# Plan: csp-finds-fonts-and-outputs

Slot A plan.synthesis, 2026-11-22. Proves the brief's four done-criteria from the
locked design (chart csp-inputs.md + the 2026-11-22 leaf-review corrections).

## Read-first

- `brief.md`, `design.md` (this leaf's folder)
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — writer: `parseArgs`, `FLAG_MAP`, `Args`, `ContributionInputs`, `collectContributions`, `fontDeliveryContributions`, `resolveOutput`/`run`.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` — checker: its own `parseArgs`/`FLAG_MAP`/`Args` and `hasInputs`.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — "Pre-build CSP policy" paragraph + EmDash second run.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — `font_delivery_path` input + CSP compile prose + restore prose.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — CSP evidence pre-check.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — flag mentions.
- `.claude/workspaces/{website/blueprints/{local-business-website,national-brand-website,ecommerce-website},landing-pages/blueprints/advertising-landing-page,global/blueprints/_template}.md` — `development-build-verify` `font_delivery_path` binding.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `readExpectedGoLiveCspHeader` remedy.
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — `policyArgs` (font note already planted at site root + `src/offers/<slug>/`).
- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` — keeps `font_delivery_path` (reads the design-stage `_font-delivery.json`); NOT a caller being changed.
- `learnings/LESSONS.md` relevant lines: `bun test` needs `./` prefix; `Test-Change:` trailers are single lines in the final trailer block; grep every `*.test.ts` hit when a CLI message changes; git-negative fixtures need scratch outside repositories (mkdtemp projects are outside any repo — good).

## Decisions

- D1: New module `.claude/skills/_shared/libraries/csp/discovery.ts` exports `discoverFontDeliveryNotes(project: string): string[]` returning sorted paths for `<project>/font-delivery.json` (root first) plus `<project>/src/offers/*/font-delivery.json` (immediate child dirs only, sorted by slug). Both `write-policy.ts` and `verify-csp-freshness.ts` import it; a future embed-note discovery joins the same module after N3 (csp-embed-notes' unit).
- D2: `collectContributions` drops `ContributionInputs.fontDelivery` and reads each discovered note through `fontDeliveryContributions` in discover order. `Args.fontDelivery`, `--font-delivery` and `verify-csp-freshness`'s `Args.fontDelivery`/flag go away. A note that is missing (impossible — discovery only returns existing files) or malformed exits 1 naming the file, same contract as the flag form.
- D3: `parseArgs` in both CLIs rejects the three removed flags (`--font-delivery`, `--out-headers`, `--out-policy` in write-policy; `--font-delivery` in verify-csp-freshness) before any value handling with `removed flag <flag>` → exit 2. Unknown flags keep `unknown argument <flag>` → exit 2.
- D4: write-policy writes fixed outputs under the resolved project root: `public/_headers` and `csp-policy.json` always; `src/emdash/csp-policy.json` additionally when `src/emdash/` exists as a directory. `resolveOutput`, `outHeaders`, `outPolicy` deleted; usage becomes `write-policy.ts --project <root> [--analytics <path>] [--forms <path>] [--embed <path>]...`. Everything is resolved against `--project`, so cwd cannot matter (this deletes the #825 mistake class).
- D5: `verify-csp-freshness` `hasInputs` counts discovered font notes, so a font-only project still requires the recorded `csp` block (otherwise a writer run that granted fonts could never produce `CSP_STALE reason=no_recorded_csp`; and a font-note change post-build produces `CSP_STALE`).
- D6: Callers drop the three flags. `setup.md` tells the caller to pass only `[--analytics] [--forms] [--embed]...`, states that font delivery notes are found by name at `font-delivery.json` and `src/offers/*/font-delivery.json`, and deletes the EmDash second run (the writer writes `src/emdash/csp-policy.json` itself when `src/emdash/` exists). `build-verify.md` drops the `font_delivery_path` input key, its `--font-delivery <font_delivery_path>` mention and the whole restore paragraph. `post-build-gate.md` drops `[--font-delivery <_font-delivery.json>]` and the "same contribution input flags" clause names the surviving flags. `csp-security-guide.md` rewrites the invocation and removes flag prose. Five blueprints drop `font_delivery_path` from `development-build-verify` inputs. `deploy-core.ts` remedy becomes `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project <project>` (the writer writes `src/emdash/csp-policy.json` itself when `src/emdash/` exists).
- D7: Tests move font notes into the project: `csp-compiler.test.ts` drops the `--font-delivery` entries and places the note at `font-delivery.json`; `csp-spine.test.ts` `runWritePolicy`/`runFreshnessScenario` copy `inputs/font-delivery.json` to `<project>/font-delivery.json`; `live-worker-proof.ts` copies it to `SITE/font-delivery.json`. `csp-spine` stage 6 drops its manual `csp-policy.json → src/emdash/` copy (the writer now produces that file when `src/emdash/` exists; the test creates `src/emdash/` first).
- D8: `blueprint-phase-split.test.ts` test (g) asserts `development-build-verify` still binds `forms_path` and `analytics_config_path` and binds no `font_delivery_path`, across every enumerated blueprint that declares the phase (plus a negative assertion the literal key is absent from the phase's `inputs` map in all blueprint files). `deploy-core.test.ts` remedy assertions add `not.toContain` for all three removed flags.
- D9: All test-side edits (new assertions + collateral flag removals + blueprint fix) land in one test commit before product code, with `Test-Change:` trailers, one line per touched test/fixture file.
- D10: Interface locks kept: the `source: google` branch stays; discovery never reads `_font-delivery.json` (leading underscore — a different name) and never descends below `src/offers/<slug>/`; `--embed` stays on both CLIs (csp-embed-notes removes it later).

## Model-choice reading

None. Every done-criterion is mechanical; no value is a model choice or an unnamed-source count/similarity check.

## Units and waves

Every wave ends up holding exactly one unit (each later unit needs the unit
before it to exist), so this run is serial-solo: A implements the plan itself
with no workers.

- U1 (wave 1): shared discovery + flag/output removal in code.
  Owns: `.claude/skills/_shared/libraries/csp/discovery.ts` (new),
  `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`,
  `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`.
  Proves: criteria 1, 2 and the code half of 4.
- U2 (wave 2): caller docs, blueprints, remedy string, fixture caller.
  Owns: `phases/setup.md`, `phases/build-verify.md`, `phases/post-build-gate.md`,
  `libraries/csp-security-guide.md`, the five blueprint files,
  `dev-cf-workers-deploy/scripts/deploy-core.ts`,
  `.claude/workflow/scripts/lib/blueprint-fixture.ts`,
  `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts`.
  Depends on U1: its command strings must match the post-removal CLI, and its
  tests (`csp-build-materialization`, `blueprint-phase-split`, `deploy-core`)
  assert the post-removal text. Proves: criterion 3 and the doc/fixture half of 4.

Test-file collateral edits (`csp-compiler`, `csp-spine`, `csp-headers-freshness`,
`csp-headers-region`, `live-worker-proof.ts`, `write-profile.test.ts`,
`deploy-core.test.ts`, `blueprint-phase-split.test.ts`,
`csp-build-materialization.test.ts`) are part of the plan-time test commit, not
a unit.

## Done-criterion proofs

### Criterion 1 — discovery grants font origins without a flag

Result: `write-policy.ts --project <p>` with `<p>/font-delivery.json` and
`<p>/src/offers/<slug>/font-delivery.json` present grants both notes' origins;
a discovered malformed note exits 1 naming it; a `_font-delivery.json` (design
note name) or a note outside the two locations contributes nothing.

- Test: new cases in `.claude/hooks/tests/csp-compiler.test.ts`:
  - `discovers font-delivery.json at the project root and under src/offers/<slug>/` — root note contributes `https://use.typekit.net` (style-src/font-src) and offer note contributes a second embed origin; run passes no font flag. Boundary: the real CLI over a mkdtemp project copy; failure caught: the #810 exit-0 font drop.
  - `a malformed discovered font-delivery.json exits 1 naming the file`.
  - `a _font-delivery.json design note or a note outside root/src/offers/* contributes nothing` — the project's `_font-delivery.json` and `public/font-delivery.json` plant a sentinel origin; it must not appear in the header.
- Command: `bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`
  (seconds; rerun when discovery or write-policy changes).
- Conditions checked (each decision vs. what must hold):
  - D1 vs. "only the two name/locations": covered by the scope test above; a wider glob would pick up the sentinel — shown red today (the discovery test fails on current code).
  - D2 vs. "missing/undiscovered note is no contribution, malformed exits 1": covered by the malformed-note case — red today.
  - D1 vs. "root and offer notes both contribute": the multi-note case — red today.

### Criterion 2 — fixed outputs, cwd-independent, conditional emdash copy, exit 2

Result: every compile writes `<project>/public/_headers` + `<project>/csp-policy.json`;
`src/emdash/csp-policy.json` only when `src/emdash/` exists; any removed flag
exits 2 naming it; nothing lands relative to cwd.

- Test: new cases in `csp-compiler.test.ts`:
  - `writes public/_headers and csp-policy.json under --project whatever the cwd` — run with `cwd` set to a different mkdtemp dir and project in another; outputs appear under project, none under cwd.
  - `writes src/emdash/csp-policy.json only when src/emdash exists` — two projects: with `src/emdash/` the file is written and byte-equal to `csp-policy.json`; without it, absent.
  - `removed flags exit 2 naming the flag` — `--font-delivery`, `--out-headers`, `--out-policy` each supplied with a value and `--project`: status 2, stderr contains `removed` + the flag name (the `removed` qualifier avoids a vacuous pass on the usage string — 2026-10-28 negative-detector lesson).
- Command: same file as criterion 1.
- Conditions checked:
  - D4 vs. "emdash copy only when src/emdash/ exists": the two-project case — red today (no such write exists).
  - D3 vs. "exits 2 naming it for all three flags": the `removed flag` case — today `--font-delivery` parses as a real flag, so red.
  - D4 vs. "nothing under cwd": cwd-scoped run — red today (exit 2, outputs not under project).
  - D3 vs. "flag-without-value also names the flag": `--out-headers` as the last argv element throws `missing value for --out-headers` before the removed-flag check fires only if the check runs before value handling — covered inside the same test (`--out-headers` alone, no value: still `removed`); D3 order is the traced reason this cannot break silently.

### Criterion 3 — no caller carries the flags; no blueprint binding; remedy clean

Result: `rg` finds no non-transcript caller; no blueprint binds
`font_delivery_path` on build-verify; the go-live remedy test asserts the
printed command holds none of the removed flags.

- Observation command (repo root):
  `rg -uu -- '--font-delivery|--out-headers|--out-policy'`
  (seconds; rerun after U2). IMPORTANT: plain `rg` skips hidden dirs — `.claude/`
  is a dot dir where every caller lives — so the brief's literal command finds
  nothing even while callers remain. `-uu` disables both filtering. Remaining
  matches must be recorded transcripts (`recordings/`), the error/test strings
  that name a removed flag, or the flag-rejection/usage lines in the two CLIs —
  no invocation may pass one.
- Test updates proving the criterion's named parts:
  - `blueprint-phase-split.test.ts` (g): bind check — `font_delivery_path` must be absent from every `development-build-verify` inputs map; `forms_path`/`analytics_config_path` still required. Command: `bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts` (seconds).
  - `deploy-core.test.ts` remedy case: assert `write-policy.ts` present and `--font-delivery`, `--out-headers`, `--out-policy` all absent. Command: `bun test --isolate -t 'GO_LIVE_CSP_IDENTITY_MISSING' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (minutes — fixture-heavy; rerun when deploy-core changes).
- Conditions checked:
  - D6 vs. "no caller passes removed flags": the `rg -uu` observation plus doc tests asserting the new invocation text — red today (docs contain the flags).
  - D8 vs. "no blueprint binds font_delivery_path on build-verify": the (g) update — red today (the binding exists).
  - D6 vs. "remedy holds no removed flag": the extended assertion — red today (remedy prints `--out-headers`).

### Criterion 4 — named tests pass

Result: the CSP tests, `blueprint-phase-split.test.ts`, `write-profile.test.ts`
and `deploy-core.test.ts` pass.

- Commands (leaf scope, at implement end; minutes):
  - `bun run test:csp-spine`
  - `bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-headers-freshness.test.ts ./.claude/hooks/tests/csp-headers-region.test.ts ./.claude/hooks/tests/csp-build-materialization.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts`
  - `bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` (fixture copies a project + runs the writer; minutes)
  - `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (the repo's own `test:cf-workers-deploy` invocation is wider; the criterion names this file)
- `checks:` the configured `cheap` cover applies at merge, not here.

## New/red evidence at planning

Recorded by `akrogon run-check` on the test commit (pre-product tree), all
citing `check <label>: <exit> <path>`:
- `check plan-red-csp-compiler: 1 implementation/check-plan-red-csp-compiler-1795355313705-2532771.log` — 28 fail / 8 pass. New cases red as intended: all five discovery/output/removed-flag assertions fail (`expect(status).toBe(0)` sees the old usage exit 2; removed-flag cases see no `removed` word). The 18 pre-existing CLI tests fail for the same reason — their `runWritePolicy` calls no longer pass the out flags — which is the collateral the same commit carries.
- `check plan-red-csp-freshness: 1 implementation/check-plan-red-csp-freshness-1795355316937-2533879.log` — 5 fail / 0 pass. The font-discovery case fails at its writer spawn (exit 2 on the missing required flags); existing cases share the collateral.
- `check plan-red-phase-split: 1 implementation/check-plan-red-phase-split-1795355318824-2534350.log` — 1 fail / 7 pass. (g) fails on `website/local-business-website development-build-verify must not bind font_delivery_path` — the binding exists today.
- `check plan-red-deploy-remedy: 1 implementation/check-plan-red-deploy-remedy-1795355321060-2535094.log` — 6 fail / 3 pass (460 filtered). The remedy assertions fail on `--out-headers`/`--out-policy` present in the printed remedy.

Test commit: `0058d6a77c test: CSP writer discovers font notes and owns
fixed outputs` (11 files, `Test-Change:` trailer per touched file).

## Shared test resources

- `csp-spine` fixture root is per-run via `createFixtureRoot` under os.tmpdir;
  `mkdtemp` projects live outside any repo (the 2026-09-30 Git-negative
  fixture lesson). No live accounts, no network. The only model/paid surface
  is stage-1's committed recording replay (already committed, not re-captured).

## Limitations preserved

- `font_delivery_path` stays on `phases/font-setup` and on the
  `development-data-extraction-prep` route bindings: that input points at the
  design-stage `_font-delivery.json`, which discovery deliberately never reads.
- `--embed` and its callers stay until csp-embed-notes lands after N3.
- A caller on an old checkout still passing a removed flag gets exit 2 with
  `removed flag <name>` — no compatibility shim (refuse-to-narrow was rejected).

## Notes for review

- The brief's literal criterion-3 command `rg -- '--font-delivery|...'` would
  pass vacuously: `rg` skips hidden dirs and every caller lives under
  `.claude/`. The proof uses `rg -uu`; same intent, hidden dirs searched.
- `upload.spec.ts` and `blueprint-fixture.ts` dropped the removed flags inside
  the test commit; their greens arrive with the product change in U1.
- `csp-spine` stage 6 now relies on the writer's own `src/emdash/csp-policy.json`
  write instead of a manual copy — tighter to criterion 2.

## Operator blockers

None. `grants: []`, no env names in `akrogon status`; every proof command is
local and free.

## Implementation notes

- 2026-11-22 (B, F1) — Run the documented compiler at the production build step after font setup, including the build before forms declaration, so the route grants project font origins as required by brief criterion 1 and design Q1.
- 2026-11-22 (B, F2) — Let EmDash conversion fit accept the writer's matching Worker policy copy during reruns, as required by design's “Changed state and consumers” contract for write-profile and the writer.
