# Plan: design-profiles

Synthesis, direct (debate: no). Sources: brief.md, design.md, live surfaces in
`.claude/skills/dev-render-satellite/` and the frozen `renderers/` line at base
777f2255. Prerequisite `phone-chrome-fit` is merged; its header-wrap rules,
reachable toggle, phone-width brand fit and pinned-offset mechanism are all
live in `templates/styles.ts` and `test/phone-chrome.test.ts`.

No env vars, grants or paid operations are named by the design; `akrogon
status design-profiles` shows no `Missing:` lines. Registry reads of
`@fontsource/*` are covered by the recorded anonymous-read proof in
readiness.yaml and were re-confirmed during this pass (14 candidate packages,
all OFL-1.1 at 5.3.x).

## Decisions

D1 — `profile` sits beside `slots` on `VariantAssignment`
(design question: inside or beside). `_schema_version` bumps `'1.0.0'` →
`'1.1.0'`; the parser accepts both: 1.0.0 records carry no `profile` (written
by pre-leaf renderers), 1.1.0 records require a non-empty `profile` string or
halt `VARIANT_ASSIGNMENT_INVALID`. Any recorded profile id is validated
against the profile pool of the record's own `renderer_version`; an id absent
from that version's pool (or any profile on a pre-pool version) halts
`VARIANT_PROFILE_UNKNOWN`. A 1.0.0 target migrating to a pooled version gets
a profile drawn at assignment time, the same as a fresh site; a 1.0.0 file
naming a pooled version directly gets the same draw at resolve time rather
than a halt, since the file predates the field. Old pinned renderers keep
their frozen parsers untouched. `test:schema-version-bumps` covers only
`.claude/schemas/` YAML; the variant-assignment shape lives in code, so the
bump is the `SCHEMA_VERSION` constant and parser, no schema file.

D2 — Profile pool data: `.claude/skills/dev-render-satellite/profiles.json`,
16 records, loaded via `loadProfilePool(version?)` in `scripts/profiles.ts`
through the same dual-layout lookup as `modules.json` (skill root in source,
`renderers/<v>/profiles.json` frozen beside `modules.json`). The loader runs
`assertPoolDistinct`: a profile equal to another on every visual axis halts
`PROFILE_POOL_DUPLICATE` — the mechanical layer-1 pool check from
review-teeth, enforced at load so a bad pool can never assign.

D3 — Fonts: checked-in `fonts/` woff2 + `fonts.json` manifest at skill root,
both frozen into `renderers/<v>/` beside `modules.json` (not under `assets/` —
they resolve through the modules-path lookup, not cwd). Faces are the
pre-subsetted `latin` files shipped by pinned `@fontsource/*` devDependencies
(`files/<name>-latin-{400,700}-normal.woff2`); the manifest records per face:
`family`, `weight`, `file`, `license` (`OFL-1.1`), `sha256`, `subset`
(`latin`), `unicodeRange` (from the package's `latin.css`). A generator
script `test/write-fonts.ts` copies and stamps from `node_modules/@fontsource`
so the manifest is reproducible. Emitted `@font-face` rules carry
`font-display: swap` and `unicode-range`; exactly one face (heading regular)
is preloaded.

D4 — Profile values flow straight from the profile into the stylesheet:
`tokensToStylesheet(tokens, profile, faces)` gains two params; `tokens.yaml`
and `tokens-css.ts` keep their semantic-colour role untouched
(`generateSatelliteTokens` typography stays empty). `styles.ts` emits
`@font-face` srcs and `--profile-*` declarations in `:root`; the component
rules replace fixed literals with `var(--profile-*)` for font stacks, type
scale, line height, spacing, radius, border and shadow, surface rhythm and
the section/card/hero treatments. External `tokensToStylesheet` callers pass
a pool profile: `check-colour-allowlist.ts` scans colours only, so it passes
`loadProfilePool()[0]`; the test callers pass the profile under test.

D5 — Theme mode at assignment: `modeFor(siteRoot)` reads
`01-persona/persona.json` `persona_id` and applies `satelliteThemeMode`; an
absent or unparseable persona (unit fixtures, offline peers) counts as
eligible for every mode and is skipped for the pairing check. A recorded
profile on a target site that does not list the site's mode halts
`VARIANT_PROFILE_MODE_UNSUPPORTED` at `ensureNetworkAssignments` plan time,
before any write.

D6 — Profile spread: `assignProfiles({ siteIds, networkSeed, pool, occupied,
modeFor })` in `variant-assignment.ts`, same contract family as
`assignNetworkPairs`: per-site candidates = pool filtered by `modeFor`, pick =
`sha256(networkSeed|siteId)` index into candidates probing forward past
occupied ids, halt `VARIANT_PROFILE_SPREAD_EXHAUSTED` naming pool size and
site count when candidates cannot cover the sites. `ensureNetworkAssignments`
runs it per planned-version group after the pair draws: surviving recorded
profiles occupy first, uncovered config sites draw, and step-5 writes carry
`profile`. `pickProfileForSite` is the exported occupancy-aware singleton the
`review-profile-teeth` leaf calls for repair. `resolveVariantAssignment`'s
seeded path draws `pickProfileForSite` for the running version. Pool pick
order is pool file order; profiles are append-only per renderer line by
convention and documented so in SKILL.md.

D7 — `PageContext.assets` gains `fontPreload` (href or absent) and `PageContext`
gains `fonts` (`FontFaceSrc[]`: `family`, `weight`, `href` — emitted only
when set, so pre-photo/preview contexts and unit fixtures stay valid).
`render-page.ts` emits one `<link rel="preload" as="font" type="font/woff2"
href="..." crossorigin>` in every document head when `fontPreload` is set.
`site-dist.ts` orders the build: resolve assignment → resolve profile → copy
`fonts/` faces the profile uses into `dist/assets/fonts/` (hashed names, same
`copyHashedAsset` scheme) → write `dist/assets/fonts/licenses.json` (file →
license + sha256 per emitted face) → emit the stylesheet with the copied
hrefs → render pages. The photo-gate preview branch writes `preview/fonts/`
copies with relative hrefs so previews render the real faces.

D8 — Pinned offsets become per-profile measured data: `header-measurements.json`
at skill root, frozen into `renderers/<v>/`, keyed
`[profileId][band: phone|desktop][variant|pinned-bar]` → rem offset.
`test/measure-header-offsets.ts` generates it: headless Chromium over the
emitted stylesheet per profile, longest fixture brand + strapline, sticky
chrome measured at 320/360/390 (phone) and 1440 (desktop); recorded value =
ceil to quarter-rem of (max measured height + 16px). `styles.ts` emits the
offset rules from the profile's row. The phone-chrome test re-measures live
and fails below height+16, so a stale table is caught per profile.

D9 — Pool composition: 16 profiles named `prof-*`; font matrix pairs
heading ∈ {playfair-display, merriweather, libre-baskerville, lora, pt-serif,
montserrat, work-sans, nunito} with body ∈ {inter, source-sans-3, open-sans,
roboto, lato, source-serif-4, work-sans, nunito} (no same-family pair). 15
profiles declare `['light','dark','both']`; one declares `['light','both']`
(`prof-libre`, libre-baskerville/inter) so the mode halts are exercisable
end-to-end while per-mode capacity still covers the largest package (15 ≥
15). Axes vary per profile: `typeScale` (baseRem, ratio), `lineHeight`,
`spacingRem` {sm,md,lg,xl}, `radiusRem`, `border` {style,width}, `shadow`,
`surfaceRhythm`, `section` {padYRem}, `card` {padRem, borderStyle}, `hero`
{padYRem, align}.

D10 — New frozen version `1.10.2`: `RENDERER_VERSION` and `modules.json`
bump; `freeze-renderer.ts` copies `profiles.json`, `fonts.json`, `fonts/**`,
`header-measurements.json` into `renderers/1.10.2/` and its existing
record-expectations step writes `renderer-expectations/1.10.2.json`. Byte-
identical old-version renders are proven by `test:renderer-expectations`
re-rendering every shipped version against its committed expectations.

D11 — Serial-solo: every unit below depends on the previous unit's exported
surface (the assignment consumes `profiles.ts`, the render layer consumes the
assignment's `profile`, the freeze consumes all of it), so each wave holds
one unit and the run is serial-solo — implement-issue's rule has A implement
the plan itself with no workers.

D12 — `apply-review-repair.ts` writes repaired records preserving the site's
recorded `profile` and emitting `_schema_version` `1.1.0`; the repair merge
touches `slots` only. `satellite-review-records.ts` needs no change (the
`profile`-carrying review finding belongs to `review-profile-teeth`'s layer
3, excluded here).

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — assignment record, spread, halts, `ensureNetworkAssignments` plan-then-write.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — pipeline order; where profile resolution, font copying and stylesheet emission land.
- `.claude/skills/dev-render-satellite/templates/styles.ts` + `templates/context.ts` — fixed literals to parametrize; `PageContext`/`SiteAssets` shape.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — head assembly for the preload link.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `test/record-expectations.ts` — freeze copy set and expectations recording.
- `.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` + `test/package-pool-size.test.ts` + `test/variant-assignment.test.ts` — the proof surfaces this leaf extends.
- `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` — `satelliteThemeMode` (theme modes are persona-derived, not recorded).
- `.claude/skills/_shared/libraries/static-http.mjs`, `browser-owner/index.mjs` — serve dist + launch headless Chromium in tests.
- `issues/chart/satellite-visual-design/forks/design-profiles.md`, `forks/review-teeth.md` — binding picks.
- `learnings/LESSONS.md` — occupancy-scan-before-migration (scan post-mutation), seed-fed-blacklist-replan (draw under original config order — reused here: rotation key is network id + version).

## Interfaces

- `scripts/profiles.ts`: `DesignProfile` (id, fonts {heading,body: {family,package}}, typeScale {baseRem,ratio}, lineHeight, spacingRem, radiusRem, border, shadow, surfaceRhythm, section, card, hero, themeModes), `FontFaceSrc` ({family, weight, href}), `loadProfilePool(version?)`, `assertPoolDistinct(pool)`, `loadFontsManifest(version?)`, `fontFacesFor(profile, version?)`.
- `variant-assignment.ts`: `VariantAssignment.profile: string` on 1.1.0; `assignProfiles(input)`, `pickProfileForSite({ siteId, networkSeed, pool, occupied, mode })`; halt codes `VARIANT_PROFILE_UNKNOWN`, `VARIANT_PROFILE_MODE_UNSUPPORTED`, `VARIANT_PROFILE_SPREAD_EXHAUSTED`, `PROFILE_POOL_DUPLICATE`.
- `tokensToStylesheet(tokens: ParsedTokens, profile: DesignProfile, faces: FontFaceSrc[])`.
- `PageContext.fonts?: FontFaceSrc[]`; `SiteAssets.fontPreload?: string`.

## Acceptance criteria → proof

Criterion 1 (per-profile computed styles + own-dist fonts): proof test
`test/design-profiles.test.ts` `criterion 1` — renders each pool profile on a
minimal real site root via `renderSiteDist`, serves `07-build/dist` through
`serveStatic`, loads `/` in headless Chromium at 360 and 1440 under each
declared theme mode, asserts computed h1/body font-family, h1/body size
ratio, card radius/padding and hero padding equal the profile's values, and
asserts every `.woff2` response came from that site's own `/assets/fonts/`.
Product failure caught: a profile that silently falls back to system-ui or
leaks another profile's spacing. Command: `akrogon run-check --name 'design-profiles-render' -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/design-profiles.test.ts`. Size: minutes (16 renders + ~64 page loads). Rerun: any change to profiles.json, fonts, styles.ts, render-page.ts or site-dist.ts.

Criterion 2 (fresh network spread, determinism, holders): proof test
`test/profile-assignment.test.ts` `profile spread` — `ensureNetworkAssignments`
on 15 seeded site roots at the current version asserts distinct profiles,
identical redraw on a fresh copy, and holder preservation on rerun including
an offline (non-target) site whose profile reserves its seat. Command:
`akrogon run-check --name 'profile-assignment' -- bun test ./.claude/skills/dev-render-satellite/test/profile-assignment.test.ts`. Size: seconds. Rerun: variant-assignment.ts or profiles.ts changes.

Criterion 3 (loud halts): same file, `profile halts` — pool-too-small and
fully-occupied `assignProfiles` calls halt `VARIANT_PROFILE_SPREAD_EXHAUSTED`;
a recorded unknown id halts `VARIANT_PROFILE_UNKNOWN`; a recorded
mode-unsupported pairing halts `VARIANT_PROFILE_MODE_UNSUPPORTED`. Same
command as criterion 2.

Criterion 4 (dist fonts, licence+sha, swap, one preload, subset glyphs):
`design-profiles.test.ts` `criterion 4` — per profile, dist `assets/fonts/`
holds exactly the profile's faces, `licenses.json` records `OFL-1.1` and the
file sha256 recomputed from bytes, the stylesheet carries `font-display:
swap`, every rendered page has exactly one font preload, and `fontkitten`'s
`hasGlyphForCodePoint` covers every codepoint in the fixture business name
and body copy. Same command as criterion 1.

Criterion 5 (pool refuses visual duplicates): `profile-assignment.test.ts`
`pool integrity` — `assertPoolDistinct` passes the committed pool and halts
`PROFILE_POOL_DUPLICATE` on a doctored twin; `package-pool-size.test.ts`
additionally asserts `maxSize <= profilePool` per theme mode. Commands:
profile-assignment run above plus `akrogon run-check --name 'pool-size' -- bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts`. Size: seconds.

Criterion 6 (report captures): `test/design-profiles-evidence.ts` renders the
fixture network with assigned profiles and writes per-profile home captures
at 360 and 1440 plus a one-page contact sheet under the operator-given out
dir; the leaf report links the PNGs and sheet. Command: `akrogon run-check --name 'profile-evidence' -- bun .claude/skills/dev-render-satellite/test/design-profiles-evidence.ts "$TAMDOMA_CAPTURE_DIR/profiles"`. Size: minutes. Rerun: report assembly; the artifact review is the consumer (report check at review).

Criterion 7 (phone-chrome outcomes hold with every profile): extended
`test/phone-chrome.test.ts` — all specs run per pool profile with real font
faces served from the skill's `fonts/` and the profile's emitted stylesheet:
menu toggle/close at 360 × 3 kinds, 44px toggle + paint-over, longest-brand
fit at 320/360/390 × 4 variants × 3 behaviours, and pinned-offset ≥ measured
sticky height + 16px at 320/360/390/1440 per (behaviour, variant) row against
the profile's emitted offsets. Command: `akrogon run-check --name 'phone-chrome-profiles' -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts`. Size: minutes (~900 page loads). Rerun: styles.ts, render-page.ts, header-measurements.json or phone chrome markup changes.

Criterion 8 (new frozen version, old sites byte-identical): `test/design-profiles.test.ts` `criterion 8` asserts RENDERER_VERSION > 1.10.1, frozen closure, frozen profiles.json/fonts.json, and recorded expectations for it; `bun run test:renderer-expectations` re-renders every shipped version against committed expectations, which is the byte-identical proof for sites recorded on older versions. Commands: the design-profiles run plus `akrogon run-check --name 'renderer-expectations' -- bun run test:renderer-expectations`. Size: minutes.

Lane checks: `checks.cheap` (`akrogon run-check --name 'cheap' ...`) before
merge per repo config; no merge_checks additions — the brief names no whole-
suite requirement.

Restart boundaries (serial-solo): after U1 (data + loader compile), after U2
(assignment unit tests green), after U3 (render-layer browser tests green),
after U4 (freeze + expectations + docs). Each is a clean commit point.

## Waves (serial-solo — every wave holds one unit)

- Wave 1, U1 profile data + loader: owns `profiles.json`, `fonts.json`,
  `fonts/**`, `scripts/profiles.ts`, `package.json` (+@fontsource devDeps),
  `bun.lock`, `test/write-fonts.ts`. Writes the 16 records per D9, generates
  fonts + manifest from the pinned packages, loader + pool check.
- Wave 2, U2 assignment: owns `scripts/variant-assignment.ts`,
  `scripts/apply-review-repair.ts`. Field + schema bump, parse/ensure spread +
  halts per D1/D5/D6, `pickProfileForSite` export, repair preserves profile.
- Wave 3, U3 render layer: owns `templates/styles.ts`,
  `templates/context.ts`, `scripts/render-page.ts`, `scripts/site-dist.ts`,
  `scripts/check-colour-allowlist.ts`, `test/measure-header-offsets.ts`,
  `header-measurements.json`, and the `tokensToStylesheet` call-site updates
  in `test/render-page.test.ts`, `test/variant-geometry.test.ts`,
  `test/viewport-fit.test.ts`, `test/render-fixture-run.ts` (plus
  `package.json` skills:typecheck entry for the measure script).
- Wave 4, U4 freeze + docs + evidence: owns `scripts/render-sites.ts`
  (version bump), `modules.json`, `scripts/freeze-renderer.ts` (copy set),
  `renderers/1.10.2/**`, `test/design-profiles-evidence.ts`,
  `test/fixtures/renderer-expectations/1.10.2.json`, `SKILL.md`,
  `kit/quickref.md`, and any doc naming the variant-assignment record or the
  stylesheet surface found by grep at implement time.

## Affected docs

- `.claude/skills/dev-render-satellite/SKILL.md` — profile pool, fonts
  closure, `profile` field, new halt codes, pinned-offset data, version bump.
- `.claude/skills/dev-render-satellite/kit/quickref.md` — same.
- No other agent or human doc names these surfaces; a grep for
  `variant-assignment`/`system-ui` across `.claude/` and `docs/` is the U4
  completeness check.

## Notes for review

- Brief/design agreement: none conflicted; the design's "open for the plan"
  items resolve to D1, D4, D5, D6.
- `persona.json`-derived theme mode (D5) means the pairing halt for a
  recorded-but-unsupported profile needs a dark-mode persona fixture; the
  test derives one by scanning ids through `satelliteThemeMode` rather than
  pinning a magic string.
- Real limitation preserved: profiles are append-only per renderer line by
  convention, not by guard — removing a shipped profile id would break
  recorded holders, and only review catches it. Acceptable per design
  (records halt loudly at parse, `VARIANT_PROFILE_UNKNOWN`).

## Criterion tests committed red (this pass)

All written before product code; red outputs below are the observed
`run-check` results.

- `test/profile-assignment.test.ts` (criteria 2, 3, 5)
- `test/design-profiles.test.ts` (criteria 1, 4, 8)
- `test/package-pool-size.test.ts` extension (criterion 2 pool capacity)
- `test/phone-chrome.test.ts` extension (criterion 7)

Red evidence (exit 1 each, logs under `implementation/`):

- `check profile-assignment: 1` — `Cannot find module '../scripts/profiles'` (check-profile-assignment-1792625242621-1370113.log)
- `check pool-size: 1` — `Cannot find module '../scripts/profiles'` (check-pool-size-1792625242594-1370115.log)
- `check design-profiles-render: 1` — `Cannot find module '../scripts/profiles'` (check-design-profiles-render-1792625244660-1370251.log)
- `check phone-chrome-profiles: 1` — `Cannot find module '../scripts/profiles'` (check-phone-chrome-profiles-1792625244653-1370253.log)
- `check setup: 0` — `bun install --frozen-lockfile` + `akrogon guard own-modules` green before the runs (check-setup-1792624823533-1364578.log)

## Implementation notes

- 2026-10-22 check.fix: the old-pin mutation anchor in `test/record-expectations.ts` tracks the live `templates/styles.ts` source line it mutates rather than a pinned literal; when the stylesheet rule moves to `--profile-*` variables the anchor mutates the variable form. The expectations fixture for a version is re-recorded with `test/record-expectations.ts --record <version>` whenever a repair changes bytes the frozen renderer emits, and the unchanged `bun run test:renderer-expectations` command verifies the recorded output (check: `akrogon run-check --name renderer-expectations -- bun run test:renderer-expectations`).
- 2026-10-22 check.fix (merge verify): five fixes on the rejected merge head. (a) `check-colour-allowlist` admits `--profile-*` declarations emitted inside generated `:root` blocks via a first-pass index (ed1af33f8). (b) `site-dist-photos`/`photo-gate` fixtures write 1.1.0 records with mode-eligible profiles at the pooled renderer; 1.0.0 records now get migrated by the pre-pass, breaking byte identity (8a2f5bdd5). (c) `favicon-e2e`'s exhaust-upgrade target derives `to_version` from `modules.json` so it tracks the current renderer (2d8113d76). (d) `write-fonts.ts` and `measure-header-offsets.ts` moved to `scripts/` with `import.meta.main` guards: `bun test <dir>` made test/ files inventory entry points flagging intentional checkout writes, and a static @playwright/test import outside test/ violates the default-browser policy (0b3a43360). (e) `siteThemeModeForId` inlines the persona mode derivation so `variant-assignment.ts` stays self-contained for sandbox copies, hook graphs, and the frozen bundle (c0d1796dd). `test:remote-image`'s `[FAIL] CONNECT` line is environmental — identical on base `777f22552`.
- 2026-10-22 check.fix (F4): the exact rejected merge command (`akrogon run-check --name verify -- sh -c 'flock … bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && bun run framework:verify'`) re-ran green on `c0d1796dd`; both runs recorded in implementation/report.md.
