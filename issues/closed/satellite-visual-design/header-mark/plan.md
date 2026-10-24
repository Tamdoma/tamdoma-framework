# Plan: header-mark

Synthesis, debate off (`debate: "no"`). Source of truth: `brief.md` +
`design.md` in this folder. Design wins over brief where they diverge.

## Decisions

- D1: Header brand becomes
  `<a class="text-role-heading" href="/"><img class="site-mark" src="<ctx.assets.favicon>" alt=""><businessName></a>`
  in `render-page.ts` `headerModule`, inside both branches (pinned-bar topbar
  and static/pinned header). The `site-logo` img and `ctx.assets.logo` go away;
  `alt=""` stays because the adjacent name already labels the link.
- D2: `SiteAssets` (templates/context.ts) drops `logo` and narrows `favicon` to
  `string` — every page-emitting mode now supplies a path, so null is no
  longer representable. `render-page.ts` emits `<link rel="icon" …>` and the
  header `<img>` unconditionally.
- D3: Prepare assets record: `favicon: "../favicon.png"` — the PNG sits in
  `06-images/`, one level above `preview/<slug>.html`, matching the existing
  `../logo.svg` / `../og-card-template.svg` convention and surviving the
  `preview/` rm+mkdir the prepare mode runs. Final stays `/favicon.png`.
- D4: The PNG is produced host-side by the prepare caller (`photo-gate.ts`)
  through the existing `planFavicons` / `verifyFaviconRecord` /
  `commitFavicon` functions — `commitFavicon`'s `distDir` parameter points at
  `06-images/` instead of `07-build/dist/`. The frozen bundle's prepare
  contract (`mode`, request/response JSON) is unchanged and no favicon
  drawing code enters `render.js` (favicon-render D1: sharp/fontkitten never
  enter the bundle).
- D5: `runPhotoGate` order: config/ledger → targets → per-site version plan →
  `ensureNetworkAssignments` → `planFavicons` (all targets, before any folder
  or preview write; `favicon_reassign: []`) → drop folders → photo-request.md →
  per-site loop: `verifyFaviconRecord` (halts on drift before that site's
  preview writes), `prepareSite` (bundle), `commitFavicon` (needs the stamped
  `tokens.yaml` the bundle just wrote; writes a fresh site's first
  `07-build/favicon-assignment.json` plus `06-images/favicon.png`). Verify and
  commit run only for sites resolving to `RENDERER_VERSION` — older pinned
  bundles emit no favicon reference, so no PNG is produced for them. The
  gate's `written` gains `06-images/favicon.png` and, for a first record,
  `07-build/favicon-assignment.json`.
- D6: `dist/assets/logo.<hash>.svg` copy is dropped: after D1 its only
  consumer is gone, so the file stops shipping (the criterion-3 inventory).
  `06-images/logo.svg` generation and the `BOOTSTRAP_SVGS` stamp contract
  stay — the stamp requires the file present on every prepare/render,
  including under older bundles.
- D7: `.site-logo` → `.site-mark` in `templates/styles.ts` and test
  selectors. Same rules: 2rem height, 1.25rem under nav-minimal,
  `vertical-align: middle; margin-right: 0.5rem`. The mark is the recorded
  favicon, not a logo; the class name says what it is.
- D8: `RENDERER_VERSION` → `1.9.2` in `render-sites.ts` and
  `modules.json`. `renderers/1.9.2/upgrade-note.md` is authored before
  `freeze-renderer.ts` runs so it is sealed into `closure.json` — the freeze
  refuses an existing `render.js` only, and `walkFiles` seals whatever the
  version dir holds. The note names the header change (favicon mark +
  name-once, logo image removed).
- D9: Serial-solo: three units in strict order — U1 renderer source → U2
  freeze 1.9.2 → U3 gate wiring. U3's green proof needs the frozen bundle
  from U2, and the RENDERER_VERSION bump must not land before U1's source
  verifies against frozen 1.9.1 expectations.
- D10: Criterion 3 is a report deliverable: `implementation/report.md`
  records the `logo.svg` consumer inventory (who references it, who keeps
  it) and the decision that `dist/assets/logo.<hash>.svg` stops shipping.
- D11: Criterion 4 is visual and lands in the report (standing design):
  captured PNGs of the header at 360 and 1440 for each theme mode the
  fixture sites declare, via the existing `satellite-site-capture` /
  `capturePage` machinery, plus the `viewport-fit` `.site-mark` height test.
  `satelliteThemeMode(persona_id)` decides modes; the four fixture personas
  derive `light` (generate-satellite-tokens.ts:175 comment).

## Read-first

- `brief.md`, `design.md` (this folder)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  (`headerModule` :219-252, head `favicon` link :514-516)
- `.claude/skills/dev-render-satellite/templates/context.ts`
  (`SiteAssets` :24-30)
- `.claude/skills/dev-render-satellite/templates/styles.ts`
  (`.site-logo` rules :94-95)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (prepare assets
  :783-789, dist assets :828-845, `BOOTSTRAP_SVGS` :438)
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`
  (`runPhotoGate` :400-500, `prepareSite` :203-243)
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`
  (`planFavicons` :180-264, `verifyFaviconRecord` :274-310,
  `commitFavicon` :313-394, `faviconRecordPath` :95-96)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
  (`RENDERER_VERSION` :61, plan/verify/commit wiring :296-340, :390-410)
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts`
  (prepare contract — unchanged)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  (walkFiles seals the version dir)
- `.claude/skills/dev-render-satellite/test/{favicon-e2e,photo-gate,
  site-dist-photos,run-render-sites,render-page,variant-geometry,
  viewport-fit,photo-emission,record-expectations,render-frozen-titles}*`
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts:226`
  (SiteAssets literal)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`,
  `_shared/libraries/page-measure.mjs` (`capturePage`, `CAPTURE_WIDTHS`
  360/1440) — criterion-4 evidence
- `learnings/LESSONS.md` + `learnings/history/2026-09-29-new-kind-frozen-mirror-sync.md`
  (freeze is a multi-surface change: bundle, mirrors, closure, expectations)

## Interfaces (existing, reused unchanged)

```ts
// scripts/favicon-assign.ts
export function planFavicons(input: {
  networkId: string; config: SatelliteNetworkConfig; ledger: NetworkLedger;
  targets: Map<string, string>; // site_id -> resolved renderer version
  currentVersion: string; favicon_reassign: string[];
}): Map<string, FaviconPlanEntry>;

export function verifyFaviconRecord(input: {
  siteId: string; siteRoot: string; favicon: FaviconPlanEntry | undefined;
}): Promise<FaviconVerification | null>; // { kind, png } | null

export function commitFavicon(input: {
  siteId: string; siteRoot: string; distDir: string;
  favicon: FaviconPlanEntry | undefined;
  verified: FaviconVerification | null;
}): Promise<FaviconCommitResult | null>; // { href, sha256 } | null

export const faviconRecordPath: (siteRoot: string) => string;
```

Changed interfaces:

```ts
// templates/context.ts
interface SiteAssets {
  stylesheet: string;
  background: string;
  ogCard: string;
  favicon: string; // '/favicon.png' dist, '../favicon.png' prepare preview
}
// logo field removed.
```

## File checklist (waves)

### Wave 1 — U1: header mark + assets record in source

Owns: `scripts/render-page.ts` (brand markup, unconditional icon link),
`templates/context.ts` (`SiteAssets`), `templates/styles.ts`
(`.site-mark`), `scripts/site-dist.ts` (prepare `favicon: "../favicon.png"`,
drop logo copy), `scripts/check-colour-allowlist.ts` (ctx literal).
Committed test changes (same-commit `Test-Change` trailers):
`test/render-page.test.ts` (ctx literal + header assertions),
`test/variant-geometry.test.ts` (literal), `test/photo-emission.test.ts`
(literal), `test/viewport-fit.test.ts` (favicon data-URI + `.site-mark`
selector/heights), `test/run-render-sites.test.ts` (header mark assertions
in the all-sites test), `test/favicon-e2e.test.ts` (header block in
"fav-full"), `.claude/skills/write-satellite-content/test/
readable-outbound-links-e2e.test.ts` (literal).
Prereq: none.

### Wave 2 — U2: freeze renderer 1.9.2

Owns: `scripts/render-sites.ts` (`RENDERER_VERSION`), `modules.json`,
`renderers/1.9.2/` (`upgrade-note.md` authored first, then bundle, modules,
assets, `closure.json`, `runtimes.json` via `freeze-renderer.ts`),
`test/fixtures/renderer-expectations/1.9.2.json` (recorded by the freeze),
`test/favicon-e2e.test.ts` (`--favicon-exhausted` upgrade pin 1.9.1 → 1.9.2).
Prereq: U1 (frozen bundle must contain the new header).

### Wave 3 — U3: gate favicon production + preview assertions

Owns: `scripts/photo-gate.ts` (plan/verify/commit wiring, `written`),
`subroutines/phases/photo-gate.md` (one line naming the new prepare
outputs). Committed test changes: `test/photo-gate.test.ts` (prepared-block
flip + record/PNG assertions), `test/favicon-e2e.test.ts` ("fav-photo" flip
+ record assertions), `test/site-dist-photos.test.ts` (`../favicon.png`
assertion).
Prereq: U2 (preview assertions only go green against the frozen 1.9.2
bundle).

Every wave holds one unit → serial-solo; implement-issue's rule has A
implement all units itself.

### Docs

- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`:
  outputs line gains `06-images/favicon.png` + first-assignment record (one
  line).
- `renderers/1.9.2/upgrade-note.md`: authored, names the header change.
- No other agent or human doc names `logo.svg`, `favicon: null` or the
  header brand markup — the SKILL.md header paragraph speaks of chrome
  behaviour only.

## Verification map (criterion → proof)

| # | Proof | Command | Catches | Size | Rerun |
|---|-------|---------|---------|------|-------|
| 1 final header mark + name-once + no logo img + bytes = record | run-render-sites "full" (per-site brand-line + logo-file absence) and favicon-e2e "fav-full" (img.site-mark/src/absence on every page, PNG bytes vs record redraw) | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` and `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | wrong src, duplicated name, logo leftover, PNG drift | minutes | any header or assets change |
| 1 prepare preview relative path + PNG beside pages | favicon-e2e "fav-photo" (icon link + `src="../favicon.png"` + `06-images/favicon.png` exists + sha == record) | same favicon-e2e command | missing/absolute preview ref, unwritten PNG | minutes | same |
| 1 unit-level markup | render-page.test.ts brand assertions | `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` | markup regression without e2e cost | seconds | same |
| 2 prepare creates first record; render reuses | photo-gate.test.ts `expectPrepared` (record exists after gate; preview ref) + fav-photo record sha equality pre/post render | `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` + favicon-e2e | second allocator, reassignment, lost PNG | minutes | same |
| 3 logo.svg consumer inventory + dist drop | report inventory (grep listing) + run-render-sites "full" asserts no `logo.*.svg` under dist/assets | same run-render-sites command + report evidence | stale consumer, dead shipped file | minutes | same |
| 4 header at 360/1440 in each fixture theme mode | report capture PNGs via satellite-site-capture (per-site theme_mode) + viewport-fit `.site-mark` height case | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts` + report evidence | size/alignment regression, invisible mark on a scheme | minutes | any styles or header change |
| 5 frozen 1.9.2 + old versions byte-identical | `renderers/1.9.2/` sealed + `RENDERER_VERSION`/`modules.json` = 1.9.2 + all shipped expectations reproduce + source == frozen 1.9.2 | `bun run test:renderer-expectations` | unfrozen drift, old-version output change, missing expectation | hours | any renderer source change; rerun trigger is recorded-output replay for every shipped version |
| 5 upgrade note names header change | `renderers/1.9.2/upgrade-note.md` exists, names the change (doc artifact, checked in review) | report evidence | — | — | — |

`logo.svg` inventory (criterion 3, recorded in report):

- `06-images/logo.svg` producer: `design-bootstrap-image-slots`
  `generate-logo.mjs` via `run-bootstrap` — kept (`BOOTSTRAP_SVGS` stamp).
- Dist `assets/logo.<hash>.svg`: header was the sole consumer → stops shipping.
- Preview `../logo.svg`: header was the sole consumer → replaced by `../favicon.png`.
- `og-card-template.svg`: generated from tokens+persona text, never embeds
  `logo.svg` — unchanged.
- `02-schema` payloads: no `logo` reference found in
  `arch-discover-page-schema` or fixture payload producers — unchanged.
- Audit/deploy paths: no `logo.svg` reference found — unchanged.

## Red record (ran against current code)

All logs under `implementation/` (akrogon run-check names in parens):

- render-page.test.ts (red-render-page): 21 fail — `esc` TypeError on
  `ctx.assets.logo` now undefined plus the new brand assertions missing
  `site-mark`.
- site-dist-photos.test.ts (red-site-dist-photos): 1 fail — preview emits
  `src="../logo.svg"`, not `../favicon.png`; html shows `site-logo`.
- viewport-fit.test.ts (red-viewport-fit): 9 fail — same `esc` TypeError on
  the fixture ctx; `img.site-mark` selector absent.
- photo-gate.test.ts (red-photo-gate): 1 fail — ENOENT
  `07-build/favicon-assignment.json` in `expectPrepared`: prepare produces
  no record today.
- favicon-e2e.test.ts (red-favicon-e2e): 2 fail — dist pages lack
  `<img class="site-mark" src="/favicon.png" alt="">`; preview pages carry
  no `rel="icon"`, no `06-images/favicon.png`.
- run-render-sites.test.ts (red-run-render-sites): 1 fail — the all-sites
  brand-line / logo-file assertions.

Green after: U1 fixes render-page/site-dist-photos/viewport-fit/variant-
geometry/photo-emission/readable-outbound-links; U3 fixes photo-gate and
the fav-e2e preview block; run-render-sites and fav-full go green once the
frozen 1.9.2 bundle renders (U2).

## Noted limitations

- A bare `mode:"prepare"` bundle call (outside the gate) emits preview pages
  referencing `../favicon.png` without a PNG when no record exists —
  `site-dist-photos.test.ts` exercises that shape directly; production
  prepare is always photo-gate, which commits the file.
- `assets.background` is written but already unread by render-page
  (pre-existing; left alone).
- Old pinned bundles keep `../logo.svg` headers in previews and template
  logos in dists (simplify Q16); prepare favicon production is gated on
  `rendererVersion === RENDERER_VERSION` so old pins see no new artifacts.
