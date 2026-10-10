# Implementation report — site-media-publisher

Base `93951b589` → head `19eac5e0d` (5 commits: U1 module, U2a skill docs, U2b shared docs, A repairs, U3 spine stage 6 + A lock-list updates).

## What landed

- **U1** `13a62ae2e`: `dev-build-astro/scripts/site-media-publisher.ts` (`map|publish|check`, `site-media-map-v1`, `SITE_MEDIA_{DERIVATIVE_MISSING,MAP_STALE,MAP_MISSING,NAME_COLLISION,URL_UNPROVEN}`); `hooks/tests/site-media-publisher.test.ts` (17 tests) + `fixtures/site-media-publisher/` site fixtures.
- **U2a** `341896d97`: `phases/site-media-map.md` + `phases/site-media-publish.md`; SKILL.md routes (`site-media-map` in data-extraction-prep, `site-media-publish` between media-asset-integration and image-prop-wiring), catalogue/inputs (`bundle_path`, `site_media_map_path`, `media_manifest_mode: [require, skip]`); media-asset-integration provisioning gutted (Steps 1A/1B/1C/2.1 removed); image-prop-wiring → map lookup; fidelity-gate Gate-1 URL check; contracts/kit/layout `/media/` migration.
- **U2b** `d01f07422`: `media/resolve-assets.md` rewritten resolver-only; `prep/media-asset-preparation.md` deleted; `media-manifest.md` identity-valued semantics (`public_base` removed); `input-resolution.md` Step 2.6, `skill-dependencies.yaml` media rows + `bundle_path`/`site_media_map_path` (regenerated via `generate:deps`), blueprint prose.
- **A repair** `cc2d00cf9`: offer_slug publish rewrites `src/offers/<slug>/data/` not `src/data/`; offer-data-extraction-prep route gains `site-media-map`; `photo-intake-resolve.test.ts` DOCS/quoted-identity exemption; `offer-scoping/run-fixtures.ts` + `two-offer-media` fixture emulate the publisher (`site-media-map.json`, `public/offers/<slug>/media/`).
- **U3** `fc829f85c`: spine stage 6 real — `stageRecordedDelivery` → `map` → `publish` → `check` (exit 0) → `astro build` renders mapped `/media/` urls; fixture `fixtures/media-intake/stage-6-site/`; stand-in deleted.
- **A lock updates** `19eac5e0d`: `inject-context.test.ts` route locks, `validate-handoff-schema.test.ts` artifact-root bindings (+`site-media-map/publish` `output_path`), fidelity gate-text hash re-pinned.

## Commands run (lane HEAD)

- `bun install --frozen-lockfile` — clean.
- `bun run hooks:parity` — 23 pass.
- `bun run contracts:verify` — ok (pre-existing `test-audit-backlink-portfolio` warnings).
- `bun test ./.claude/hooks/tests/site-media-publisher.test.ts` — 17 pass.
- `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` — 19 pass (stage 6 green + red-step).
- `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` — all cases pass.
- `bun test ./.claude/hooks/tests/{photo-intake-resolve,inject-context,validate-handoff-schema,internal-gate-function}.test.ts` — all green.
- `bun run hooks:selftest` — **3481 pass / 0 fail / 232 files** (`/tmp/selftest-smp2.log`).

## Done-criteria → evidence

1. Single canonical publisher — `site-media-publisher.ts` (U1) + spine stage 6.
2. Map before component conversion — `data-extraction-prep` route insertion + offer route (cc2d00cf9) + inject-context locks.
3. Media destinations under `public/media/` (+`offers/<slug>/media/`) — collect/`mediaRoot`, offer-scoping fixture asserts.
4. Hash-verified bytes, staged copies — publish hash-check + `derivatives verify` test.
5. `resolve-assets` resolver-only — U2b rewrite + `photo-intake-resolve` C8 green.
6. `media-asset-preparation` deleted — tree removed; grep refs gone outside leaf artifacts.
7. Raw uploads never opened/scanned — `raw uploads under the source media trees are never opened` test.
8. `media_manifest_mode: auto` removed — SKILL enum `[require, skip]`, whole-skill-default updated; supplied-manifest values are source identities.
9. Gate 1 URL check — `check` command + fidelity-gate wiring; `SITE_MEDIA_URL_UNPROVEN` tests.
10. No `public/images/` writes from this lane — destinations all under `media/`; satellite lane untouched.
11. Determinism — canonical-JSON map, sorted entries/files, no-op rerun test.
12. Spine stage 6 real — `media-intake-spine.test.ts` stage 6 passes under full `hooks:selftest`.

## Known limitations

- `check` provenance is heuristic literal-scanning (file-like literals only; import specifiers skipped), not a parser — matches contract §4.
- `check` skips `src/offers/` (satellite-owned lanes); offer `check` coverage is a future gap if needed.
- U3 red-step mutates a page URL literal rather than a JSON value — data-value mutations can't fail `check` (scan surface is astro/css/js/ts); behavior documented in test.
- `--map-path` honored everywhere; only its default is covered by spine, alternates covered in unit tests only.
- Runtime string-concatenated URLs remain under the existing assetUrl/mockup-prefix contract (open limitation carried from plan).

## Unverified criteria

None — all 12 criteria have proof above; `hooks:selftest` fully green.

## check.fix round 1 (2026-10-10)

B repaired A-F1/A-F2/A-F3, B-F2, B-F4 (`cd9427964`…`1f39bc1e6`). Handed to A: B-F3, B-F5, B-F6.

- **B-F3 repaired** `acc61b3a2`: plan.md reference-set text revised to the design's binding closure; `collect()` keeps bundle files referenced by bundle text (`bundleReferences`), video members, reviewed assignments, or declared chrome/SEO basenames (`CHROME_SEO_NAME`), and the brand lane filters to the same names; `check` relative/bare literals lane-scoped. `Test-Change` cites fixture updates.
- **B-F5 repaired** `9396713fa` (worker BF5): stage-6 fixture proves criterion 2 (CSS-only image in `dist/_astro/*.css` + dist bytes), criterion 6 (`intro-clip` video/poster/caption byte-identity + offer `promo` page/data/check), unreferenced pool entry absent from public/ and dist/. 41/41 publisher+spine tests pass.
- **B-F6 repaired — round 2** (operator guidance: receipts work under a plain shell; the missing `status:` line is a log-contract violation): root cause was `sessionLogStatus` demanding an optional `status:` frontmatter key — `log-facts-contract.md` makes `status` optional, mirroring `result`. Fix `95f530a84` falls back to the DONE/PARTIAL/FAILED mirror; test added in `internal-gate-proof-resume.test.ts`. The seat-side no-receipt failure was `TMPDIR`-scoped env: `--record` rerun with `env -u TMPDIR -u AKROGON_BASE` produced dispatch receipts, both sessions `status: success`, `verdict: non-blocking`. Fresh capture committed `726d8c55f` (recorded `source_revision` 95f530a84, gate hash `f337bb77…` matches live). `internal-gate-function.test.ts` 13/13 green.

- **B-F7 repaired** (`17007f121`): declared brand assets with arbitrary basenames were dropped by the B-F3 chrome/SEO name filter. The stable declaration contract (per B's handoff) is the design-system deliverable itself: `design-system.md` frontmatter gains `logo:` carrying the input path or the `"text logo"` flag (design-create-design-system template + checklist updated), `PublisherInput`/CLI gain `--design-system` (dir, `tokens.yaml`, or `design-system.md`), and declared file paths enter the brand lane regardless of basename at both map and publish — the deliverable exists before `site-media-map` runs, so both steps plan the identical set. Unresolvable declared paths warn `SITE_MEDIA_LOGO_UNRESOLVED` instead of planning phantom bytes; the data rewrite also matches repo-root-style `/.spec/...` values to spec-relative identities so `site-chrome.json logo.src` lands on `/media/brand/<basename>`. plan.md D4 amended. Regression tests: declared custom-name logo maps/publishes/rewrites chrome, unused brand file excluded, `"text logo"` declares nothing.

Proofs at repair head `17007f121`: `bun test ./.claude/hooks/tests/site-media-publisher.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts` 44/44; `internal-gate-proof-resume.test.ts` 5/5; `internal-gate-function.test.ts` 13/13; `hooks:parity` 23/23; `contracts:verify` ok; offer-scoping runner all pass; **`hooks:selftest` 3490/3490 pass, 0 fail**.
