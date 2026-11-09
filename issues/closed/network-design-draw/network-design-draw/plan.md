# Plan: network-design-draw

Slot A synthesis from `brief.md` + locked `design.md`. No design/brief conflict found. The design's stated limit stands: constraint compliance and removed identical steering, not proven distinct looks.

## Read-first paths

- `.claude/skills/_shared/libraries/site-design.ts` — manifest parse, `validateSitePackage`, `SITE_PACKAGE_RULES` verbatim-block machinery (`// --- site-package-rules begin ---`), `SitePackageViolation`.
- `.claude/skills/_shared/scripts/check-site-design.ts` — save-check CLI; single-site path (parse, validate, render, pin) vs `--network` mode (unchanged).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — site spec projection + `emitPlanOnly` network-plan spec; `siteIds` = affected set under `--root`.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS`/`NETWORK_PLAN_KEYS`, `checkSubroutines` verbatim rules (`DIRECTION_SPREAD_RULE` precedent).
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — spread-rule export precedent.
- `.claude/skills/design-satellite-homepage/scripts/fetch-font.ts` — `OPEN_LICENCES` = `OFL-1.1|Apache-2.0`, `defSubset` download, `family` = display name.
- `.claude/skills/design-satellite-homepage/subroutines/units/{site-design,network-plan}.md`, `subroutines/repairs/site-design-repair.md`.
- `.claude/skills/design-satellite-homepage/test/{design-prep,design-instructions,fetch-font}.test.ts`, `.claude/skills/_shared/scripts/check-site-design*.test.ts`, `.claude/skills/dev-render-satellite/test/{package-output-signatures,home-display-render}.test.ts`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` — `site-packages/{site-1,site-2,site-2-repair}`, `seed/sites`, `audit-evidence/manifest.json`.
- `.claude/workspaces/seo/satellite-network/test/{run-fixture-network.ts,chain-evidence.ts}` — `execChainDesignCheck` runs the real CLI; `chainEvidenceInputs`/`evidenceKeyForSite` recompute manifest bindings.
- `docs/reference-index.md`, `learnings/LESSONS.md` (2026-11-06 validator first-failure lesson: constraint check reports per-kind violations so a repair needs no second round).

## Decisions

- **D1 — module.** New `.claude/skills/_shared/libraries/site-design-constraint.ts`. `RULE_VERSION = '1'` (string; bumped whenever `font-catalog.json` is re-captured — a new snapshot is a new rule version). `drawSiteConstraint(networkId: string, siteId: string): SiteDesignConstraint` returns `{ rule_version, heading: string[], body: string[], accent: { hue_centre, hue_halfwidth: 15, saturation_min: 35 } }`; font entries are Fontsource **family ids** (fetch-font's `<family_id>` input) per the locked interface. `constraintSpec(constraint)` renders the spec value: `{ rule_version, heading: [{id, family}], body: [{id, family}], accent: {hue_centre, hue_halfwidth, saturation_min} }` — ids for `fetch-font.ts`, display names for the manifest `family` field. `SITE_DESIGN_CONSTRAINT_RULE` and `SITE_DESIGN_CONSTRAINT_OVERRIDE` hold the writer-facing rule text and the override clause, authored once here (DIRECTION_SPREAD_RULE precedent). `loadFontCatalog()` reads the committed catalog once per process.
- **D2 — draw algorithm.** Per axis, `digest = sha256('1:' + networkId + ':' + siteId + ':' + domain + ':' + i)`, `i = 0,1,…`; `idx = int(digest) mod pool.length`; first 4 distinct picks win. Domains: `heading`, `body`, `accent`. Hue = `int(sha256('1:'+nid+':'+sid+':accent')) mod 360`. Interval = centre ±15°, wrapping mod 360 (`hue_in_interval(h) = ((h − centre + 360) mod 360) ≤ 15 or ≥ 345`). Every axis carries both ids; the signature has no site-set parameter, so other sites cannot enter a draw (site-set independence by construction, plus a determinism regression test).
- **D3 — catalog.** `.claude/skills/_shared/libraries/font-catalog.json`: `{captured_at, source, filter, families:[{id,family,category,license}]}`, id-sorted, built from `https://api.fontsource.org/v1/fonts` (2103 entries observed 2026-11-08) filtered to `type:'google'`, `license ∈ {OFL-1.1, Apache-2.0}` (same set as `fetch-font.ts` `OPEN_LICENCES`), `'latin' ∈ subsets`, `400 ∈ weights ∧ 700 ∈ weights` → 803 families; heading pool (serif, sans-serif, display) 724, body pool 628; every survivor `defSubset: 'latin'`. Capture script `.claude/skills/_shared/scripts/capture-font-catalog.ts` does that one GET + filter + write; re-run = new `captured_at` + bumped `RULE_VERSION` by hand. Too-small pool: `SiteDesignCatalogError` named `SITE_DESIGN_CATALOG` when a role pool < 4.
- **D4 — spec shape (criterion 3).** Site spec gains `constraint: {rule_version, heading:[{id,family}], body:[{id,family}], accent:{hue_centre,hue_halfwidth,saturation_min}}` — one writer call site in `design-prep.ts`, so create/repair/rebind/operator-redesign inherit it. Network-plan spec (emitPlanOnly path) gains `constraints: {<site_id>: <constraint spec>}` for every config `site_id` plus `rule_version`. `check-design-instructions.ts --spec`: `SITE_KEYS += 'constraint'`, `NETWORK_PLAN_KEYS += 'constraints'`; `--spec` refuses a site spec lacking `constraint` or a network-plan spec lacking `constraints` (new required-key check, same FAIL channel).
- **D5 — identity resolution (answers design "Open for the plan").** `site_id` = parsed `sitemap.site_id` — the sitemap already gates the check (SITE_PACKAGE_SITEMAP on absent/unparseable) and already carries `site_id`; the manifest `site_id` copy in a spec is never consulted. `network_id` = `network_id` field of `<dirname(siteRoot)>/network.json` when that file exists (fixture artifact-root layout; a non-string/missing `network_id` key or unparseable JSON is a `SITE_PACKAGE_CONSTRAINT_IDENTITY` violation naming the file), else `basename(dirname(siteRoot))` — production roots sit at `<networkArtifactRoot>/<site_id>` so the parent dir name is the network id. The `--network` mode is untouched: its parse-error/write-back surface stays as-is (no constraint pass there; single-site runs carry the rule).
- **D6 — check placement and rules.** In the single-site path, after `validateSitePackage` plus a successful `parseSitePackage` (constraint needs the parsed manifest; a manifest that fails to parse already refuses), collect: `SITE_PACKAGE_FONT_ROLE` for fonts `[]`, missing `heading`/`body` role, any other `role` value, or a role entry with `files: []`; `SITE_PACKAGE_FONT_CONSTRAINT` for a `heading`/`body` `family` outside that role's shortlist (display names); `SITE_PACKAGE_ACCENT_CONSTRAINT` for `brand.accent`/`brand.accentHover` in **each palette row present** with hue outside centre±15° (wrap-aware) or HSL s < 35; `SITE_PACKAGE_CONSTRAINT_IDENTITY` for a present but unreadable/mis-shaped `network.json`. Every violation detail: `site <id>: expected <…>, actual <…>, rerun site-design`. HSL converted from `#rrggbb` locally in the module (standard rgb→hsl; no new dep).
- **D7 — writer text.** `site-design.md`, `site-design-repair.md`, `network-plan.md` each carry `SITE_DESIGN_CONSTRAINT_RULE` and `SITE_DESIGN_CONSTRAINT_OVERRIDE` verbatim (override = the resolved constraint overrides conflicting font/colour wording in an existing direction or kind idea). `checkSubroutines` asserts `includes` of both constants in all three files — the `DIRECTION_SPREAD_RULE` mechanism, not inside `SITE_PACKAGE_RULES`. `site-design.md`/`site-design-repair.md` also name the spec `constraint` field in their Inputs paragraphs; `network-plan.md` gets a numbered rule that each direction is built around its site's drawn values.
- **D8 — fixture migration (criterion 4 keep-green).** Committed `homepage-chain/site-packages/{site-1,site-2,site-2-repair}` become compliant under network `homepage-chain-2026-q4` (CHAIN_NETWORK_ID): each manifest `fonts` gets exactly two entries — `family` = drawn display name, `role` heading|body — with `files` carrying the existing woff2 bytes renamed `<id>-latin-400-normal.woff2` (sha256 of bytes unchanged, `first_screen` preserved); `licence`/`licence_path` kept (OFL already committed). `site.css` `font-family` strings updated to the drawn display names. `brand.accent`/`accentHover` hexes recomputed to hues inside the drawn interval, s ≥ 35, preserving the passing contrast pairs. Drawn values (algorithm D2, RULE_VERSION 1): site-1 heading `PT Sans`, body `Yanone Kaffeesatz`, hue 166 → interval [151,181]; site-2 (and site-2-repair) heading `Noto Sans Kannada`, body `Khand`, hue 230 → [215,245]. Recorded audit binding: `audit-evidence/manifest.json` `states.{site-1,site-2,site-2-repair}.{inputs,evidence_key}` recomputed via `synthesizeChainInputs` (v1 = site-1+site-2, v2 = site-1+site-2-repair) — the recorded lighthouse/contrast/exiftool bytes stay; inputs move to the new package bytes. Honesty note for review: re-keyed bindings replay tool payloads captured under the previous package bytes; the recorded files are unchanged and still exercise the replay machinery.
- **D9 — test staging identity.** Every test that runs the CLI stages `network.json` at the artifact root: `writeFileSync(join(artifactRoot,'network.json'), JSON.stringify({network_id:'homepage-chain-2026-q4',sites:[…]}))`. Files: `check-site-design.test.ts` (`stageSite`, `stageSiteIn`, `stageFooterSite`), `check-site-design-content.test.ts`, `check-site-design-reachability.test.ts`, `package-output-signatures.test.ts` (`stageSite` → `join(runRoot,'homepage-chain-2026-q4',siteId)` shape already has a named parent — write `network.json` at `runRoot` for uniformity, or rely on `join(runRoot,'homepage-chain-2026-q4')` parent basename; chosen: name the site parent `homepage-chain-2026-q4`, no file needed), `home-display-render.test.ts`, `design-instructions.test.ts` (its `join(root, kind)` staging becomes `join(root, kind, 'homepage-chain-2026-q4', 'site-1')`). `run-fixture-network.ts` needs no edit — `chainRoot` already ends `…/homepage-chain-2026-q4/<site>` (D5 fallback).
- **D10 — hue boundary case.** CLI wrap case stages a compliant package under `network.json` `network_id 'net-lo'`, `site_id 'site-1'`: drawn hue 359 → interval [344,14] crossing 0°; accent at hue 344 (inside) passes; accent at hue 15–330-ish fails. Package fonts for that identity: heading `Pragati Narrow`, body `Noto Sans Gurmukhi`.
- **D11 — criterion 6 proof.** Under `--root` every config site is "affected", so a site outside the affected set = a package dir on disk absent from `network.json` sites: fixture adds a third built site dir (package + build record) not in the config; assert no `<site>.json` handoff and no spec for it.
- **D12 — check ordering.** Constraint violations collect alongside (not gated by) `validateSitePackage` results once the manifest parses — a package failing both gets all findings in one refusal round (LESSONS 2026-11-06).

## Interface additions

```ts
// _shared/libraries/site-design-constraint.ts
export const RULE_VERSION: '1';
export interface ConstraintFontEntry { id: string; family: string }
export interface SiteDesignConstraint {
  rule_version: string;
  heading: string[];            // Fontsource ids, length 4, distinct
  body: string[];               // Fontsource ids, length 4, distinct
  accent: { hue_centre: number; hue_halfwidth: 15; saturation_min: 35 };
}
export function drawSiteConstraint(networkId: string, siteId: string): SiteDesignConstraint;
export function constraintSpec(c: SiteDesignConstraint): { rule_version: string; heading: ConstraintFontEntry[]; body: ConstraintFontEntry[]; accent: SiteDesignConstraint['accent'] };
export function checkPackageConstraint(pkg: SitePackage, constraint: SiteDesignConstraint, siteId: string): SitePackageViolation[];
export function hslOfHex(hex: string): { h: number; s: number; l: number };
export function hueInInterval(h: number, centre: number, half: number): boolean;
export class SiteDesignCatalogError extends Error; // code 'SITE_DESIGN_CATALOG'
export const SITE_DESIGN_CONSTRAINT_RULE: string;
export const SITE_DESIGN_CONSTRAINT_OVERRIDE: string;
export function loadFontCatalog(): Catalog; // {captured_at, source, filter, families}
```

Consumers: `design-prep.ts` (site spec writer + `emitPlanOnly` plan spec); `check-site-design.ts` (identity resolution + `checkPackageConstraint` after `validateSitePackage`); `check-design-instructions.ts` (key sets + `checkSubroutines` verbatim checks + required-constraint rule); the three subroutines (text only). Unchanged: `check-homepage-directions.ts`, directions format, `fetch-font.ts`, `verify-rendered-review.ts`/`packageDesignFamilies`, `--network` mode, `homepage-design.ts`.

## File/criterion checklist — waves

### Wave 1 — U1 (proves criteria 1, 2)

- `.claude/skills/_shared/libraries/site-design-constraint.ts` (new): D1–D3 exports.
- `.claude/skills/_shared/libraries/font-catalog.json` (new): committed snapshot.
- `.claude/skills/_shared/scripts/capture-font-catalog.ts` (new): one GET + filter + write.
- `.claude/skills/_shared/libraries/site-design-constraint.test.ts` (new, committed): determinism, both-ids, site-set independence, shortlist properties, wrap interval, too-small refusal.
- Owns: the three new module/catalog/script paths. No shared paths, no shared test resource.

### Wave 2 — U2 (proves criterion 4; depends on U1's module+catalog)

- `.claude/skills/_shared/scripts/check-site-design.ts`: identity resolution (D5) + constraint pass (D6, D12).
- `.claude/skills/_shared/scripts/check-site-design.test.ts`: staging `network.json` + criterion-4 cases.
- `.claude/skills/_shared/scripts/check-site-design-content.test.ts`, `check-site-design-reachability.test.ts`: staging `network.json` (D9).
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`, `home-display-render.test.ts`: staging `network.json` (D9).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`: `join(root, kind, 'homepage-chain-2026-q4', 'site-1')` staging edit (D9).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/{site-1,site-2,site-2-repair}/**` + `audit-evidence/manifest.json`: D8 migration.
- Depends on U1: fixture compliance needs `drawSiteConstraint`; staged CLI tests need `checkPackageConstraint`.

### Wave 3 — U3 (proves criteria 3, 5, 6; depends on U1)

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `constraint` on the site spec + `constraints` map on the plan spec (D4).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`: key sets, required-constraint refusal, `checkSubroutines` verbatim rules (D4, D7).
- `.claude/skills/design-satellite-homepage/subroutines/units/{site-design,network-plan}.md`, `subroutines/repairs/site-design-repair.md`: rule + override verbatim, spec `constraint` field named, network-plan per-site-direction rule (D7).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: constraint in emitted site spec, per-site `constraints` in plan spec, unaffected-site case (D11).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`: `VALID_SPEC` constraint, missing-constraint refusal, staged subroutine drift cases (also touched by U2 — serial wave rule applies: U3 lands after U2).
- Depends on U1 (`drawSiteConstraint`, `SITE_DESIGN_CONSTRAINT_RULE`, `SITE_DESIGN_CONSTRAINT_OVERRIDE`); serial after U2 because both edit `design-instructions.test.ts`.

Doc surface: the three subroutine markdown files (edited). No SKILL.md, README, AREA.md or other agent/human doc names the spec keys or the rule text — verified via `grep -n 'spec' SKILL.md` and the index; one line: no other doc affected.

## Verification: criterion → observation

| # | Criterion | Observation (boundary, before→after, failure caught) | Proof command | Size | Rerun trigger |
|---|-----------|-----------------------------------------------------|---------------|------|---------------|
| 1 | Deterministic, per-site draw | `drawSiteConstraint` calls at module boundary: same ids → deep-equal result twice; representative pairs `(chain,site-1)` vs `(other-net,site-1)` and `(chain,site-1)` vs `(chain,site-2)` differ on heading, body and hue (verified live: all three axes differ for these pairs). Catches: shared-input collapse, axis cross-contamination. Site-set independence: signature carries no site set — a "config" is never an input; regression test re-calls with same args after drawing other ids. | `akrogon run-check --name draw-determinism -- bun test .claude/skills/_shared/libraries/site-design-constraint.test.ts` | seconds | any edit to module or catalog |
| 2 | Catalog membership + 4-per-role + refusal | Same file: every returned id resolves in committed `font-catalog.json` to the role's category set; shortlists are 4 distinct; a 3-family injected catalog throws `SiteDesignCatalogError` (catches silent short/repeat lists). | same as above (`--name draw-catalog`) | seconds | catalog refresh, filter change |
| 3 | Every emitted spec carries the constraint | `design-prep.ts` CLI over fixture networks (real boundary): site spec has `constraint` equal to `constraintSpec(draw(net,site))`; plan-only run's `network-plan.yaml` has `constraints` for every config site; `--spec` accepts them and refuses a spec missing the key (catches dropped/renamed key, stale staging change). | `akrogon run-check --name prep-constraint -- bun test .claude/skills/design-satellite-homepage/test/design-prep.test.ts`; `akrogon run-check --name spec-gate -- bun test .claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | design-prep or key-set edit |
| 4 | Save check enforces constraint | `check-site-design.ts` CLI on staged packages (real boundary): refusal cases (empty fonts, missing role, unsupported role, no face, off-shortlist family, accent outside interval incl. wrap, s<35) exit 1 printing site+expected+actual+rerun; compliant fixture packages exit 0; a spec whose `constraint` copy is rewritten to admit the package's values still fails (proves recompute, catches "trusts spec copy" break). | `akrogon run-check --name save-constraint -- bun test .claude/skills/_shared/scripts/check-site-design.test.ts` | seconds | site-design.ts, module, catalog, or fixture package edit |
| 5 | Writers state the same rule | `check-design-instructions.ts --check-subroutines` over committed subroutines; staged drift copies (rule text mutated, override clause dropped) fail `checkSubroutines` (catches text divergence). | `akrogon run-check --name subroutine-rule -- bun test .claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | any of the three .md or the exported constants |
| 6 | Unaffected built site gets no handoff | `design-prep.ts` `--root` run with a built, packaged site dir absent from `network.json`: no `<site>.json` under handoffs, no spec emitted (catches scoping regression). | `akrogon run-check --name prep-scoping -- bun test .claude/skills/design-satellite-homepage/test/design-prep.test.ts` | seconds | prep classification change |

No whole-suite or merge_checks additions beyond the configured `checks.cheap`/`merge_checks.verify`. The chain fixture run (`test:satellite-fixture-network`, inside `framework:verify:cheap`) also exercises `execChainDesignCheck` live — evidence D8 re-keying keeps it green.

## Condition cases traced (per skill rule)

- D2 "both ids enter every axis": test asserts pairwise difference on all axes for fixed pairs — case = `draw(other-net, same-site)` and `draw(same-net, other-site)`; red at plan = module absent (cannot import).
- D5 "never the spec copy": staged spec `constraint` rewritten to admit planted values still fails — case inside criterion-4 tests; red at plan = check absent.
- D6 "exactly heading+body roles before membership": substitution package (single body role, like current fixtures) must refuse `SITE_PACKAGE_FONT_ROLE` — red at plan = check absent (and fixture migration makes base state compliant).
- D8 "fixtures stay green": keep-green covered by existing `check-site-design` test suite + chain run; red only post-migration if values drift.
- D7 "verbatim agreement": staged drift subroutine fails; committed passes.
- D11 "outside affected set": disk-only built site yields zero handoffs.
- Deliberate-break standing-design case: criterion 4's edited-spec test is the deliberate break (checker trusting spec copy → test red).

## Plan-phase reds (akrogon run-check, this pass)

- `check draw-module: 1 …/check-draw-module-1794158935382-3262845.log` — module absent: `Cannot find package './site-design-constraint'`; criteria 1-2 red as intended.
- `check save-constraint: 1 …/check-save-constraint-1794158966844-3262847.log` — 7 new criterion-4 cases fail (exit 0 where refusals are expected; fixture `fonts.find(heading)` crash before U2 migration; check reads nothing). 42 existing cases pass.
- `check prep-constraint: 1 …/check-prep-constraint-1794158970684-3313883.log` — 3 criterion-3 cases fail (no `constraint` in emitted spec, missing module import); criterion-6 case already passes on existing scoping (proof recorded, no new behavior needed for 6 beyond staying green).
- `check spec-subroutine: 1 …/check-spec-subroutine-1794158970819-3313885.log` — 5 fails: `undeclared spec key constraint` (3), missing-constraint spec accepted (1), module import for verbatim constants (1); 16 existing pass.

## Implementation notes

- **2026-11-08 — Proof-command correction (check.fix, F5).** Every `bun test <path>` argument the verification table names must carry the `./` prefix — `bun test ./.claude/…` — because bare `.claude/…` is read by Bun as a test-name filter, not a path (`error: filters did not match any test files`, exit 1, B's logs `check-review-b-current-{instructions,save}-*.log`). Old commands: `bun test .claude/skills/…` (four table rows). New commands: `bun test ./.claude/skills/…` (same files, same cases). Equivalence: the identical test files and cases run — B re-ran both suites under the new spelling green (`check-review-b-current-instructions-path: 0` 21 tests, `check-review-b-current-save-path: 0` 49 tests).
- **2026-11-08 — D8 corrected (check.fix, F4).** Re-key-only re-binding of `audit-evidence/manifest.json` was wrong: the recorded lighthouse/contrast/exiftool payloads were captured under the old package bytes, so replaying them under new input keys passed obsolete measurements as evidence. Correction: after fixture migration, refresh the evidence set through the existing capture workflow `bun run chain-evidence:capture` (`.claude/workflow/scripts/capture-chain-evidence.ts`), which re-keys only states whose key moved and re-collects live states' tool output. The replay contract stays byte-identical for states whose key did not move.

## Notes

- No credential names in design/brief; `akrogon status` shows `env_names: []` — no missing-env stop.
- Fontsource GET: unauthenticated public read already recorded as `proofs` in `readiness.yaml`; the capture script does the same operation in implementation.
- `rule_version` is a hand-bumped string beside the catalog so a capture date can't silently rotate draws.
- Chance collisions across networks remain (design's stated cost); wrap and pool-size refusals are tested, not enumerated.
