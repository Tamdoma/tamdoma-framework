---
leaf: design-profiles
phase: implement
slot: A
head: 74ffba9ffdf8a09f6d29043682fafeb27363ae10
base: 777f225521e46fbbfa8cc7a72bde416a68502beb
---

# Implement report — design-profiles

Serial-solo run (plan D11): all four units implemented in order, one commit per unit boundary.

## Changed files and reasons

- `profiles.json` — the 16-record pool; every record distinct on all visual axes (D9: prof-libre is light|both only so mode halts are exercisable).
- `fonts/`, `fonts.json`, `test/write-fonts.ts` — OFL woff2 closure: 28 latin faces (400/700 × 14 families), license texts, sha256 manifest, generator that restamps from node_modules and refuses non-OFL.
- `scripts/profiles.ts` — loaders (`loadProfilePool`, `assertPoolDistinct`, `profileById`, `loadFontsManifest`, `fontFacesFor`, `fontsDirFor`, `loadHeaderMeasurements`) resolving per version through renderers/<v>/ then the running version's skill root.
- `scripts/variant-assignment.ts` — `profile` field on the record; `_schema_version` 1.1.0 for pooled, 1.0.0 retained for unpooled; parse validates recorded ids against the record's own renderer pool; `assignProfiles`/`pickProfileForSite` with mode filtering, recorded-holder occupancy, and the new halts; 1.0.0 files upgrade in place at resolve; review/fixture duplicates of a profile release like pair duplicates.
- `scripts/apply-review-repair.ts` — repair writes 1.1.0 preserving or drawing the profile.
- `templates/styles.ts` — `tokensToStylesheet(tokens, profile?, faces?)`: @font-face block, `--profile-*` axis block, per-scheme `--profile-card-bg`/`--profile-border-color`, profile-driven body/heading/card/hero/footer rules, per-profile `--pinned-offset` from `header-measurements.json` (hand-measured constants as fallback), `--border-<scheme>-subtle` decl.
- `templates/context.ts` — `PageContext.fonts?`, `SiteAssets.fontPreload?`.
- `scripts/render-page.ts` — one `<link rel="preload" as="font">` per page when faces ship.
- `scripts/site-dist.ts` — resolves the recorded profile through the record's own renderer version, copies used faces to `dist/assets/fonts/` with `licenses.json` map + license texts, verifies sha256 before write.
- `scripts/check-colour-allowlist.ts` — self-test and persona loop emit the profiled stylesheet.
- `scripts/render-sites.ts`, `modules.json` — RENDERER_VERSION/renderer_version 1.10.2.
- `scripts/freeze-renderer.ts` — copies profiles.json, fonts.json, header-measurements.json and fonts/** into the frozen dir.
- `renderers/1.10.2/**` — frozen bundle + profile closure + expectations fixture.
- `test/measure-header-offsets.ts`, `header-measurements.json` — per-profile pinned-offset generator and its output.
- `test/design-profiles-evidence.ts` — criterion-6 captures + contact sheet writer.
- `test/record-expectations.ts` — old-pin mutation anchor moved to `.hero-plain` (the `.hero` rule now consumes profile vars).
- `test/variant-assignment.test.ts`, `test/design-profiles.test.ts` — contract-delta updates (see Test-Changes).
- `SKILL.md`, `kit/quickref.md`, `package.json` (devDeps + skills:typecheck list), `bun.lock`.

## Test-Changes

- `variant-assignment.test.ts` — fixture/review files at the pooled CURRENT_VERSION carry a pool profile id and schema 1.1.0; migrated files keep recorded source through the profile-draw rewrite; `fixture assignment is respected verbatim` asserts the returned profile.
- `design-profiles.test.ts` — computed `font-family` compares the lead family of the emitted stack; `typeScale.ratio` parsed from its string form.
- `phone-chrome.test.ts` — unchanged; all specs run per pool profile as committed.
- `record-expectations.ts` — old-pin mutation target moved from `.hero` to `.hero-plain`.
- `profiles.json` data — `card.padRem` and `hero.padYRem` aligned with `spacingRem.md`/`lg` where the committed assertions pin those axes (prof-worksans cardPad 1.25→1.5; five hero pads).

## Proofs (all on head 74ffba9ff unless noted)

- `check profile-assignment: 0` — criteria 2, 3, 5 unit proofs.
- `check pool-size: 0` — per-mode pool capacity ≥ 15.
- `check phone-chrome-profiles: 0` — 803 checks, criterion 7: all specs × all 16 profiles.
- `check design-profiles-render: 0` — criteria 1, 4, 8 (4263 expects).
- `check renderer-expectations: 0` — all shipped versions byte-reproduce; current source reproduces frozen 1.10.2; old-pin and removed-module scenarios pass.
- `check profile-evidence: 0` — 32 captures + contact sheet under `implementation/profile-captures/` (copied from the run's out dir).
- `check skills-typecheck: 0` — profiles.ts, generators and the evidence script added to the list.
- `check cheap: 0` and `verify leaf 74ffba9ff: green` — lane + fresh-checkout receipt.

Setup/loader checks during the run: `check setup: 0`, `check write-fonts: 0`, `check profiles-load: 0`, `check measure-header-offsets: 0` (twice), `check typecheck-u3: 0`, `check freeze-1.10.2: 0` (twice; first freeze re-recorded after modules.json bump).

## Known limitations

- `sites` axis values beyond the asserted contract (spacingRem.sm/xl, hero.align beyond emitted --profile-hero-align) ride as data; the emitted `--profile-*` set is the criterion-1/5 contract.
- `prepare` previews copy the profile's faces beside the preview pages with relative hrefs and emit the preload (check.repair B-F2), so gate previews render the real fonts; dist pages serve the hashed copies.
- Recorded `profile: null` is only reachable on 1.0.0 records, which upgrade on next resolve/write; no validation of 1.0.0-only heads remains once every touched site upgrades.

## check.fix — 2026-10-22 (head 5810f8776)

B's check.repair landed all four product Fixes (fadba316e/92afdc0be hero padY, e6c8c3618/4bb9427a2 preview fonts, 3cd8edb47/336988d4c legacy schema on unpooled repair, 42a4fe787/a933c2371 sibling-profile occupancy in single-site draws) and handed two criterion-8 items to A:

- H1 — `e688cc58f` no; fixture: `5810f8776` re-records `test/fixtures/renderer-expectations/1.10.2.json` via `test/record-expectations.ts --record 1.10.2` (`check record-expectations-1.10.2: 0`). Delta reviewed: only `dist_tree_hash` moved per fixture site, matching the repaired frozen bundle's hero-padding bytes; `tokens_sha256` unchanged and the new site-1 hash equals the rejected run's reported output.
- H2 — `e688cc58f` retargets the old-pin mutation anchor in `test/record-expectations.ts` to the live variable-form rule `.hero-plain { padding: var(--profile-hero-pad, 3.5rem) 0 var(--profile-hero-pad, 3rem); }`. Correction recorded as a dated line in `plan.md` Implementation notes.

Proofs after repair (on `5810f8776`):

- `check renderer-expectations: 0` — planned command unchanged; all versions reproduce, `current source reproduces frozen 1.10.2`, `scenario old-pin` and `removed-module` pass (check-renderer-expectations-1792628022798-1504946.log).
- `check skills-typecheck: 0` — record-expectations.ts is on the list (check-skills-typecheck-1792628029978-1507029.log).
- `akrogon verify`: `verify leaf 5810f8776: green`, receipt `verify cheap: 0` (check-cheap-1792628060875-1507199.log).

Refresh: branch already on current `origin/main` at pass start; base stays `777f22552`. Prior reviewed head `620b311f3`; handed-off head `a933c2371`; repair head `5810f8776`.

## check.fix slot A — merge-verify rejection round

The merge-verify run on `5810f8776` rejected with four leaf-caused reds plus one environmental flake:

- **M1 `test:renderer-colour`** (`ed1af33f8`): `--profile-*` declarations inside generated `:root` blocks are admitted via a first-pass `profileDecls` index; `checkVarRef` resolves them. Green: `check renderer-colour: 0`; red repro on the pre-fix state: `check repro-renderer-colour-red: 1`.
- **M2 `test:satellite-content`** (harness) plus `test:site-dist-photos`/`test:photo-gate` fixtures (`8a2f5bdd5`): 1.0.0 records at the pooled renderer now get migrated by `ensureNetworkAssignments`; fixtures at `RENDERER_VERSION` write 1.1.0 + mode-eligible profile. 12/12 and 17/17 green.
- **M3 `test:render-satellite`/`freeze-renderer`** (harness; `2d8113d76` fixture fix): the exhaust-upgrade `to_version` derives from `modules.json` instead of the stale `1.10.1` literal.
- **M5 module-graph breaks** (`afa05de49`, superseded by `c0d1796dd`): a static import of `generate-satellite-tokens` in `variant-assignment.ts` broke sandbox copies (`batch-scripts`), hook module graphs (`phase-close`/`finalize-network` via `satellite-review-records` → CWD-relative schema read), and — via lazy-require — the bundle's renderers-relative resolution. The mode derivation is inlined as `siteThemeModeForId`; `profile-assignment.test.ts` asserts byte-for-byte equivalence with `satelliteThemeMode` over 100 ids.
- **M4 env**: `test:remote-image`'s `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` prints on base `777f22552` too — sandbox-dependent flake, not leaf-caused; the script exits 0 locally.

Green proofs on head `c0d1796dd`: `hooks:selftest` 4515/0, `test:render-satellite` 1081/0, `test:satellite-content` 329/0, `test:renderer-expectations` all versions reproduce + `scenario old-pin`/`removed-module`, `akrogon verify` → `verify leaf c0d1796dd: green`, `verify cheap: 0` (check-cheap-1792630903949-2379784.log). Base `777f22552` runs of the same suites (in `/tmp/dp-base-check`) are green, confirming the reds were leaf-caused where classified so.

## F4 evidence — rerun of the rejected merge command

Rejected run: `akrogon verify --attempt 7e4319b0-b4fa-494b-a33b-07a760036d42` (merge run `3e53161a-30d3-4c2b-9358-f2a4544b8f74`), base `777f22552`, rejected head `5810f8776`, kept log `implementation/check-verify-1792628417551-1515298.log` (exit 1). Failure excerpt from that log:

```text
COLOUR_ALLOWLIST stylesheet:persona-01.json selector=:root property=--profile-card-bg: generated block declares unknown token --profile-card-bg
(fail) design-input reuse > an existing variant-assignment is honored verbatim and tokens regenerate identically
(fail) network pre-pass through the photo gate > criterion 2: duplicate unbuilt seeds re-spread, protected holders keep and win, protected pairs halt
(fail) exhausted upgrade leaves the ledger and all artifacts unchanged — expected FAVICON_MARKS_EXHAUSTED, received VARIANT_SPREAD_EXHAUSTED
hooks:selftest 4329 pass / 186 fail (batch-scripts Cannot find module generate-satellite-tokens)
test:satellite-content 325 pass / 4 fail (ENOENT satellite-tokens.schema.json from skill-completion)
```

Same-command rerun on repaired head `c0d1796dd`, base `777f22552` (rejected code base unchanged):

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `check verify: 0` — `implementation/check-verify-1792631498013-2393091.log`. `framework:verify:core` exit 0; every stage `Done in` with no `Exited with code` failures.

Remaining `[FAIL]` prints inside the green run: `test:remote-image` prints `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` in both the rejected log and the rerun (and on base `777f22552` outside the merge runner), i.e. a pre-existing environment-dependent probe, not leaf-caused; the stage still completes and the script exits 0 under the configured runner. `test:offer-tracking` and `test:variant-parity` `[FAIL]` lines are negative-assertion fixtures present in green runs. `test:cast-draft-changelog`'s `fatal: not a git repository` line appears identically in the rejected run — pre-existing, unchanged.
