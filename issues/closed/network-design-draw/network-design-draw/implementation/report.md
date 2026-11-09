# Implementation report — network-design-draw

## Outcome

Slot A `implement`, serial-solo (every plan wave holds one unit). The per-site
design constraint is drawn deterministically from (`network_id`,
`sitemap.site_id`, rule version `1`) over a committed Fontsource catalog
snapshot; `design-prep` resolves it into every site spec and a per-site
`constraints` map on the network-plan spec; `check-design-instructions`
requires it on site specs; the three design subroutines carry the verbatim
rule and override; and the save check recomputes the constraint from the
site's identity and refuses off-drawn packages with named violation lines.
The committed chain packages were migrated to satisfy their draws and the
recorded audit-evidence manifest re-keyed.

## Commits (base cbc1a8d3ba → head 290cc12135)

- `5da08d1182` test: pin the constraint contract (plan-phase reds).
- `4f57945503` test: per-file Test-Change citations.
- `9de7a0c17f` feat: `site-design-constraint.ts` module, `font-catalog.json`
  (803 families), `capture-font-catalog.ts`.
- `e1e2543fe5` feat: constraint check in `check-site-design.ts`; fixture
  migration; audit-evidence manifest re-key.
- `a8ced0036` test: staged packages aligned to each staging network's draw.
- `290cc12135` feat: spec emission + gate + subroutine verbatim rules.

## Changed files and reasons

- `.claude/skills/_shared/libraries/site-design-constraint.ts` (new): draw,
  `constraintSpec`, `resolveNetworkId`, `checkPackageConstraint`,
  `hueInInterval`, `hslOfHex`, verbatim rule/override constants. `site_id`
  falls back to the site directory name when the sitemap carries none
  (mirrors the `network.json`/dir-name fallback for `network_id`) — needed
  by spec-staging tests that write sitemaps without `site_id`.
- `.claude/skills/_shared/libraries/font-catalog.json` (new): snapshot,
  803 families (google, OFL-1.1|Apache-2.0, latin, 400+700).
- `.claude/skills/_shared/scripts/capture-font-catalog.ts` (new): capture tool.
- `.claude/skills/_shared/scripts/check-site-design.ts`: parses the package
  once, resolves identity (`sitemap.site_id` ?? dir name; `network.json`'s
  `network_id` ?? artifact-root dir name), collects constraint violations
  unordered beside the existing findings.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: site
  specs carry `constraint` (resolved via the same identity rules);
  network-plan spec carries `constraints` keyed by config `site_id`.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`:
  `constraint` in SITE_KEYS and required on site specs; `constraints` in
  NETWORK_PLAN_KEYS; verbatim rule/override required in the three
  subroutines.
- Subroutines `site-design.md`, `site-design-repair.md`, `network-plan.md`:
  verbatim rule + override plus the spec-block usage note.
- Fixture `site-packages/{site-1,site-2,site-2-repair}`: manifests rewritten
  to drawn families (site-1 Lexend Zetta/Glory, site-2* Archivo/Andada Pro,
  first shortlist entry per role), woff2 files renamed (bytes reused —
  `fonts.sha256` stays honest), `site.css` family names updated, accent hexes
  rotated to each site's hue centre keeping saturation/lightness.
- `audit-evidence/manifest.json`: per-state `inputs`/`evidence_key`
  recomputed through `synthesizeChainInputs` + `evidenceKeyForSite` (the
  recorded lighthouse/contrast/exiftool payloads replay; a real re-capture
  is only needed when a bound input's *render output* matters, and the
  replay keeps tests deterministic).

## Verification

- `check draw-module: 0` — 11 tests (determinism, both ids, site-set
  independence, shortlist properties, too-small refusal, hue wrap, hsl,
  spec rendering, verbatim exports).
- `check save-constraint: 0` — 49 tests incl. criterion-4 cases (role shape,
  membership, hue interval, wrap, saturation floor, spec-copy recompute,
  malformed network.json identity refusal).
- `check save-side: 0` — content, reachability, package-output-signature
  suites.
- `check network-suite: 0` — `--network` text-repeat pass, site-design and
  homepage-design libraries unaffected.
- `check spec-subroutine: 0` — spec gate requires `constraint` on site
  specs, allows `constraints` on network-plan specs, verbatim subroutine
  checks.
- `check prep-constraint: 0` — 53 tests incl. emitted-spec constraint,
  repair-unit constraint, plan `constraints` map, criterion-6 scoping.
- `akrogon verify` on head `290cc12135`: green (fresh checkout, all cheap
  checks incl. `test:satellite-fixture-network` replaying the re-keyed
  evidence).

## Plan-phase reds resolved

`draw-module`, `save-constraint`, `prep-constraint`, `spec-subroutine` were
recorded red in the plan pass (`implementation/check-*.log`); all now green.

## check.fix — 2026-11-08 (F6–F9 from B's rejected merge)

Rejected rebase top `18f303c752` on target `64464c54e3`; merge verify
run `988e9066` red in hooks:selftest (closure), test:satellite-network
(font gate + spine) and test:renderer-expectations. Repaired head
`8e37f5b2142b8e02b202df7d28e78732149f13f2`.

### F6 — draw test wired into configured verification

`site-design-constraint.test.ts` sat outside every `framework:verify`
step (closure guard `unwired`). Added to `test:homepage-design` beside
`site-design.test.ts`. Repro `check repro-f6: 1`; green
`check fix-f6: 0` (`check-fix-f6-1794163971968-236472.log`). Commit `9ac8b1d6a`.

### F7 — font-gate regressions rebound to the migrated fonts

`chain-capture-font-gate.test.ts` planted `'Roboto'` stacks and read
`fonts/roboto-latin-400-normal.woff2`; the migrated site-2 package
declares Archivo/Andada Pro (pre-migration it declared Roboto alone,
which is why the old setup passed). Fixes: probes name the declared
body family `'Andada Pro'`; both body-override mutations also pin
`h1–h6` to `'Archivo'` so the heading face still loads (the old
single-family package had no second face to strand); corrupt-bytes and
unused-face mutations resolve the planted path from the manifest
instead of the deleted filename. Each negative condition preserved:
loaded face with zero glyphs for assigned text, loaded fallback never
used, undecodable bytes under matching sha, registered face unused by
visible text. Repro `check repro-f7: 1`; green `check fix-f7: 0` (`check-fix-f7-1794164179486-427615.log`, 9/9). Commit `9ac8b1d6a`.

### F8 — seed specs carry the required constraint

Committed seed `homepage-design-specs/site-{1,2}.yaml` predated the
required `constraint` key; the spine contract runs the real spec gate
over them. Added the block drawn from (`homepage-chain-2026-q4`,
`sitemap.site_id`) — identical draws to the migrated packages. Repro
`check repro-f8: 1`; green `check fix-f8: 0` (`check-fix-f8-1794164219640-516904.log`). Commit `8e37f5b21`.

### F9 — frozen renderer inputs pinned

`seedPackageSites` copies committed site-packages into frozen renderer
runs; the migration changed the recorded inputs so every
1.12.0–1.16.0 expectation and current-vs-frozen 1.16.0 drifted.
`seed-pins` (the existing recorded-inputs mechanism) now restores the
pre-migration manifests, site.css and woff2 bytes for site-1/site-2;
stray undeclared font files are ignored by the manifest-driven copy
and hash. Frozen expectations stay byte-honest; live chain checks keep
exercising the migrated packages. Repro `check repro-f9: 1`; green
`check fix-f9: 0` (`check-fix-f9-1794164326615-579360.log`, all
versions + both scenarios). Commit `8e37f5b21`.

### Full-suite disposition

`bun run framework:verify` rerun on `8e37f5b21` (/tmp/full-verify.log):
all four findings' suites green — hooks:selftest closure (unwired
cleared), test:satellite-network 193/0, test:renderer-expectations all
PASS incl. current-source-vs-frozen 1.16.0. One residual red:
`test:emdash-kit` `(fail) (unnamed)` — a beforeEach/afterEach hook
timeout (6.6s) inside the 289s parallel rest-a shard; unrelated to the
leaf (dev-build-astro suite). Standalone reruns green on both system
Bun 1.4.4 (`check repro-emdash-kit: 0`) and the pinned 1.4.3 canary
(`check repro-emdash-pinned: 0`) — parallel-load flake.

- `akrogon verify` on `8e37f5b21`: **green**.

## check.fix — 2026-11-08 (F4, F5 handed from B's check.repair)

Reviewed head at handoff: `ff3243a414c05a97a0dee8872a50421e53b5db56`
(B's repairs: `6a56ba7b95` repro + `843c26024b` plan constraints over
config.sites; `03e8861dcf` repro + `ff3243a414` NETWORK_PLAN_KEYS +
generation/violations). Repaired head: `3a85c0544da2d71daf7a8aaef15c14e4e1964a8f`.

### F4 — audit evidence recaptured for the migrated packages

Root cause of the earlier wrongness: plan D8 re-keyed
`audit-evidence/manifest.json` over the new package inputs while keeping
the payloads captured under the old bytes — obsolete measurements passed
as evidence. Correction recorded in `plan.md` ## Implementation notes.

What the repair did:

1. Restored the manifest to its pre-migration keys
   (`git checkout cbc1a8d3 — audit-evidence/manifest.json`) so the capture
   tool's key plan marked every state `live`.
2. First live capture failed the font gate: `CHAIN_FONT_REFUSED … font
   face Archivo 400 normal status unloaded` — the declared heading family
   styled nothing, so Chrome never loaded the face. Fixture `site.css`
   gained `h1–h6 { font-family: '<heading>', serif }` in all three
   packages (mirrors real packages).
3. Second live capture crashed the blepsis tab mid-evaluate: both role
   files were the same woff2 bytes, so Chrome saw two `@font-face` rules
   backed by one internal family. Bytes were split so each role file
   carries a distinct internal family (`Roboto` vs `Inter`); manifest
   `files[].sha256` recomputed — sha256 stays honest (it hashes content).
4. `check chain-capture: 0`
   (`check-chain-capture-1794161833603-1539400.log`): all three states
   recollected — `v1/site-1`, `v1/site-2`, `v2/site-2` contrast.json
   rewritten by real lighthouse runs; `exiftool.json` byte-identical (same
   images); `lighthouse.json` regenerated; manifest rewritten with real
   keys/inputs/versions/captured_at.
5. `check chain-replay: 0`
   (`check-chain-replay-1794161880419-2120850.log`): full
   `test:satellite-fixture-network` replay green against the genuine
   captures.

Commits: `211ff14568` (fixture + evidence, Test-Change-cited).

### F5 — proof-command correction + deliberate-break evidence

- Plan correction recorded in `plan.md` ## Implementation notes
  (2026-11-08): every `bun test <path>` argument gains the `./` prefix;
  Bun reads a bare `.claude/…` arg as a test-name filter
  (B's logs: `check-review-b-current-{instructions,save}-*.log`, exit 1).
  Same files, same cases — B's rerun under the new spelling: 21 + 49
  tests green.
- Deliberate break (criterion 4, locked design requirement): patched
  `check-site-design.ts` so the checker reads the spec's `constraint`
  copy instead of recomputing. Under the break, the edited-spec test
  fails — the refusal names the copy's empty body shortlist and never
  `Not A Drawn Family`, proving the test detects a trusting checker
  (`check deliberate-break: 1`,
  `check-deliberate-break-1794161908841-2234007.log`). Reverted; rerun
  green (`check save-constraint: 0`,
  `check-save-constraint-1794161917463-2250309.log`).

### Ancillary repair

- `3a85c0544` — B's reproduction test carried `for (const x: boolean of
  …)`, a parse error under `biome lint` (red verify on `211ff14568`;
  `--known-red` judged `fail` correctly — the cause was in the leaf's
  diff, not base). Annotation removed; lint + prep suite green.

### Verification on repaired head `3a85c0544`

- `check prep-constraint: 0` — network-plan spec gate case green.
- `check save-constraint: 0` — edited-spec case green post-revert.
- `check chain-replay: 0` — full recorded chain replay green.
- `akrogon verify` on `3a85c0544`: **green**.

Wall time: `chain-evidence:capture` ~8 min across three attempts (two
font-gate/CDP iterations before the green run); `akrogon verify` ~4 min.

## Notes

- Draw implementation uses the full sha256 digest (`BigInt(hex) % pool`), so
  drawn values differ from the planning-pass prototype's first-8-bytes
  mod — committed fixture values were re-migrated under the implemented
  draws (this is internal; no external identity depended on the prototype).
- Real `sitemap.site_id` values are business ids
  (`plumbing-tucson-az-4d4f178eaedca733`), not directory names — the check
  draws under them (criterion: identity binds the site, not the folder).
- Wall time: `check-site-design.test.ts` ~48s; full `akrogon verify` ~4min.
