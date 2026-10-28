# Plan: client-link-save-rule

## Problem

`checkLinkPayload` (audit-core.ts ~:1082-1164) is the only client-link payload decision; it runs at audit on `07-build/dist`. A footer-placement package omitting `{{{client_link}}}` passes `check-site-design` and halts at build (#436). The extraction makes the rule one pure function called by both the audit (dist) and the save check (in-memory rendered pages).

## Decisions

- **D1. One rule module:** `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` beside `contrast-core.ts` (the renderer already bundles `contrast-core`, so an audit-side leaf module is the established no-cycle path). It owns the decision verbatim: `LinkPlan`, `ClientLinkViolation`/`ClientLinkViolationReason`, `isClientHost`, `isDescendant`, `firstRankedListItem` use, and `evaluateClientLinkPlan({ plan, sitemap, htmlByRoute })` returning `{ routes, violations }`. Answers the design's open question ("where the extracted function lives without a cycle"). `routeBySlug`/`linkBySlug`/`routes`/`rankRoute` derivation is rule logic and moves inside.
- **D2. Audit adapter:** `checkLinkPayload` in audit-core.ts keeps its boundary (reads `link-plan.json`/`sitemap.json`, walks dist, builds `CheckResult`, throws `CheckResultHalt('CLIENT_LINK_PAYLOAD_MISSING', ...)`); the decision body is deleted. `SitemapDocument` stays in audit-core (three other checks use it); `LinkPlan` is imported from the new module and re-exported.
- **D3. Render adapter:** `loadSiteInputs` carries the parsed link plan verbatim as `linkPlan` (one read, no second parse). `checkPackagePagesRender` builds `htmlByRoute` keyed by `pageRoute({url_path: page.urlPath})` (equals `distRoute` output for emitted files) and calls `evaluateClientLinkPlan` only when `linkPlan !== null`; each violation becomes `SitePackageViolation('SITE_PACKAGE_CLIENT_LINK', detail)` carrying route/slug/reason/expected/actual. Skipping absent plans is safe: `siteDist` already treats `link-plan.json` as optional; the audit requires it via `requiredInputPaths`.
- **D4. Rule name `SITE_PACKAGE_CLIENT_LINK`:** the save check prints `rule: detail`, so violations must join the `SITE_PACKAGE_*` family. The line is added to `sitePackageRules()` (site-design.ts) and to the verbatim fenced blocks of `site-design.md` and `site-design-repair.md`, required by `check-design-instructions.ts`'s equality gate. `check-design-instructions.ts` `SITE_KEYS` gains `client_link_placement` so the new spec field passes its declared-keys gate.
- **D5. Placement fact to designer:** `design-prep.ts` emits `client_link_placement: <site_placement | null>` in the spec from `<siteRoot>/04-content/link-plan.json`; `site-design.md` `## Inputs` documents it (the chrome carries `{{{client_link}}}` when the site is footer-placed — the rule line added under D4 states this requirement).

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (lines ~1040-1164: violation types, `checkLinkPayload`; ~404-417 `runNamedCheck`; ~1083-1163 body)
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (`checkPackagePagesRender` tail: sources loop, carrier findings)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`SiteInputs`, `loadSiteInputs` link-plan block ~:190-250)
- `.claude/skills/_shared/scripts/check-site-design.ts` + `check-site-design.test.ts` (staging pattern)
- `.claude/skills/_shared/libraries/site-design.ts` (`sitePackageRules()` block ~:140-170, `SitePackageViolation`)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (spec literal ~:519-537)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (`## Inputs`, fenced rules block)
- `.claude/skills/design-satellite-homepage/test/{design-prep,design-instructions}.test.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` (seed sites: site-1 home placement, site-2 rank placement; `site-packages/` committed packages)
- `learnings/LESSONS.md` (2026-09-30/2026-10-05: install deps before trusting checks — done)

## Needed interfaces (after)

```ts
// link-payload-core.ts
export interface LinkPlan { site_placement: 'footer' | 'rank' | 'home'; rank_topn_slug?: string; client_url: string;
  pages: Array<{ slug: string; page_kind: string; client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body' } }>; }
export type ClientLinkViolationReason = 'planned_page_missing' | 'planned_link_missing' | 'planned_link_out_of_placement'
  | 'planned_position_mismatch' | 'route_page_missing' | 'link_missing' | 'anchor_text_mismatch' | 'link_target_mismatch'
  | 'position_mismatch' | 'extra_link';
export interface ClientLinkViolation { slug: string; route: string | null; reason: ClientLinkViolationReason; rendered?: number; expected?: string; actual?: string; }
export interface ClientLinkSitemapPage { slug: string; url_path?: string }
export function evaluateClientLinkPlan(input: { plan: LinkPlan; sitemap: { pages?: ClientLinkSitemapPage[] };
  htmlByRoute: ReadonlyMap<string, string> }): { routes: Array<{ route: string; slug: string }>; violations: ClientLinkViolation[] };
```

```ts
// site-dist.ts: SiteInputs gains `linkPlan: LinkPlan | null` (verbatim parsed JSON or null when absent)
// site-package-render.ts: violations.push(...linkViolations.map(v => new SitePackageViolation('SITE_PACKAGE_CLIENT_LINK', detail(v))))
```

## Units and waves

| Wave | Unit | Owns | Shared test resource | Depends on |
|------|------|------|----------------------|------------|
| 1 | U1 rule extraction | `test-audit-satellite-network/scripts/link-payload-core.ts` (new), `test-audit-satellite-network/scripts/audit-core.ts` | none | — |
| 1 | U3 designer placement fact | `design-satellite-homepage/scripts/design-prep.ts`, `design-satellite-homepage/scripts/check-design-instructions.ts` (`SITE_KEYS`), `design-satellite-homepage/subroutines/units/site-design.md` (`## Inputs` only) | none | — |
| 2 | U2 save-check adapter | `dev-render-satellite/scripts/site-package-render.ts`, `dev-render-satellite/scripts/site-dist.ts`, `_shared/libraries/site-design.ts`, `design-satellite-homepage/subroutines/units/site-design.md` (fenced rules block only), `design-satellite-homepage/subroutines/repairs/site-design-repair.md` (fenced rules block only) | none | U1 (`evaluateClientLinkPlan`, `LinkPlan` types) |

U1+U3 are disjoint and independent (U3's spec field is plan-JSON data, not the new module). U2 needs U1's exported surface; it cannot share wave 1. The two verbatim-block .md edits sit in U2 because `check-design-instructions.ts` gates the block against `SITE_PACKAGE_RULES` — a wave-1 doc edit would fail on a `sitePackageRules()` that lacks the line, a wave-3 edit would leave U2's commit red. Two waves, max two units per wave.

## Criterion proofs

### C1 — check-site-design fails a footer chrome without the client link, passes with it

- **Observation:** `check-site-design.ts <site_root>` exits 1 printing `SITE_PACKAGE_CLIENT_LINK` for a footer-placement site whose chrome omits `{{{client_link}}}` (catches #436 exactly); exits 0 once chrome carries it inside `<footer>`.
- **Product failure caught:** package saves despite an unrenderable-planned client link → `CLIENT_LINK_PAYLOAD_MISSING` at build.
- **Test:** new `describe('check-site-design client-link rule')` in `check-site-design.test.ts`, staging `homepage-chain/seed/sites/site-1` + committed `site-packages/site-1` with a footer-placement plan (every sitemap slug gets `client_link position:'footer'`, seed `client_url` kept) and the seed's body client link stripped from `home.md` (footer placement permits zero non-footer client anchors):
  1. `footer chrome without the client link fails the save check` — chrome as committed → exit 1, `SITE_PACKAGE_CLIENT_LINK`.
  2. `footer chrome carrying the client link passes the save check` — chrome gains `<footer>{{{client_link}}}</footer>` → exit 0, empty output.
  3. `a client link outside the footer fails the save check` — binding moved outside `<footer>` → exit 1 (condition check for D3's placement branch: proves the rule examines position, not presence).
- **Command:** `akrogon run-check --name criterion1-client-link-save -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts` — size: seconds. Rerun trigger: any change to `checkPackagePagesRender`, `link-payload-core`, `loadSiteInputs`, or the save-check CLI.
- **Condition checks for C1 decisions:**
  - D3 (adapter sees every sitemap route, not only planned routes): footer placement makes every route planned, so route coverage cannot be reached here — traced: the rendered-page `htmlByRoute` is built from `collectSources` output covering all sitemap url_paths; unplanned-route coverage on home/rank placements is the existing committed-package pass plus the C2 home negative case. No new case.
  - D3 (`linkPlan === null` skips the rule): absent-plan sites are the only sites where the rule could false-fire today; `loadSiteInputs` sets `linkPlan` null only when the file is absent, and `checkPackagePagesRender` gates the evaluation on non-null. Traced, no case: a plan-less staged root does not exist in the committed fixtures and creating one adds fixture machinery the criterion does not name.
  - D4 (rule name surfaces): sub-case 1 asserts the output token.

### C2 — home and rank placements pass without a chrome client link

- **Observation:** `check-site-design.ts` exits 0 for staged site-1 (home) and site-2 (rank) with committed packages (no `{{{client_link}}}` in either chrome).
- **Product failure caught:** the new save-time rule over-fires, blocking packages that legitimately omit the binding.
- **Test:** existing `the committed packages pass the save check silently` already exercises the new rule path on real seeds (site-1's `home.md` body carries its planned `plumbing` link; site-2's `water-heater-installers.md` carries the ranked-list client link). **Extended:** new case `home placement still enforces the planned body link` in `check-site-design.test.ts` — staged site-1 with the home body client link removed → exit 1 `SITE_PACKAGE_CLIENT_LINK`, proving the rule runs (not skips) on home placement.
- **Command:** same run as C1 — size: seconds. Rerun trigger: as C1.
- **Condition checks:** D3's per-route evaluation on home placement is shown by the de-linked-home sub-case; rank placement parity is proven by C3's fixture cases at the audit boundary plus the committed-package pass.

### C3 — per-site audit reports the same result on the same built pages

- **Observation:** all 25 existing `client-link` fixture cases in `test-audit-satellite-network/test/run-fixtures.ts` pass after extraction, byte-for-byte on violation rows, halt code, severity and details JSON — footer, home and rank, clean and broken.
- **Product failure caught:** extraction drifts the rule (route scope, counts, placement, target, anchor text) so the audit disagrees with its pre-change self.
- **Test:** no new test. **Command:** `akrogon run-check --name criterion3-client-link-parity -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` — size: minutes (ran ~90 s at planning). Rerun trigger: any change to `link-payload-core.ts` or `checkLinkPayload`.
- **Condition check for D2 (extraction fidelity):** temporary edit at planning — flip one rule constant in the extracted function (e.g. `anchors.length > 1` extra-link threshold to `> 2`) and the suite must go red on `duplicate-footer`/`extra-item-link`. Red output recorded below.

### C4 — the site-design unit states the site's link-plan placement

- **Observation:** `<network>/00-network/homepage-design-specs/<site>.yaml` carries `client_link_placement` equal to the site's link-plan `site_placement`, and `site-design.md` `## Inputs` documents it.
- **Product failure caught:** the designer never learns the placement → footer sites save chrome without the binding (#436's upstream half).
- **Tests:**
  1. `design-prep.test.ts` new case `the spec carries the site's client_link_placement` — fixture gains `04-content/link-plan.json` (`site_placement: 'rank'`); emitted spec asserts `client_link_placement === 'rank'`.
  2. `design-instructions.test.ts` — new case asserting `site-design.md` `## Inputs` names `client_link_placement` (string assert; instructions cannot be proven executed, text presence is the boundary), plus `client_link_placement` added to `VALID_SPEC` (the declared-keys gate accepts it after `SITE_KEYS` gains the key).
- **Commands:** `akrogon run-check --name criterion4-design-prep-spec -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` and `akrogon run-check --name criterion4-design-instructions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — size: seconds. Rerun trigger: `design-prep.ts` spec literal or `site-design.md` Inputs edits.
- **Condition check:** D5 reads the live file per site, not a static value — the test fixture's `link-plan.json` is written by the test itself, so a constant in product code fails it.

## Red evidence at planning

- C1/C2-new: `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` — new cases fail (check exits 0 today; test expects 1).
- C3 condition edit: see "Red runs" below once recorded.
- C4: `design-prep` spec lacks `client_link_placement` (expectation fails); `site-design.md` lacks the string.
- No plan-less-site criterion case (traced above); no whole-suite requirements beyond `checks` config.

## Red runs

- `check criterion1-2-client-link-save-red: 1 implementation/check-criterion1-2-client-link-save-red-1793130985633-643324.log` — 3 new cases fail (each expects exit 1 + `SITE_PACKAGE_CLIENT_LINK`; current check exits 0): footer-chrome-without, footer-link-outside-footer, home-body-link-absent. `criterion1-client-link-save` and C2 proof commands are the same file.
- `check criterion4-design-spec-red: 1 implementation/check-criterion4-design-spec-red-1793130987123-643326.log` — spec lacks `client_link_placement` (new design-prep case fails), VALID_SPEC + key rejected (SITE_KEYS undeclared), site-design.md lacks the string.
- `check criterion3-fidelity-edit-red: 1 implementation/check-criterion3-fidelity-edit-red-1793131004234-644637.log` — temporary flip of `anchors.length > 1` to `> 2` in `checkLinkPayload` (line ~1136) produced `fixture failures: client-link footer extra-route-link, client-link footer duplicate-footer, client-link footer link-off-route, client-link rank extra-item-link`; reverted. Proves the suite pins the rule's count semantics for the D2 extraction.

## Docs checklist

- `design-satellite-homepage/subroutines/units/site-design.md` — new rule line in the fenced block (U2) + `client_link_placement` in `## Inputs` (U3).
- `design-satellite-homepage/subroutines/repairs/site-design-repair.md` — same fenced-block line (U2, verbatim gate).
- `design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS` + `client_link_placement` (U2).
- `_shared/libraries/site-design.ts` `sitePackageRules()` — new `SITE_PACKAGE_CLIENT_LINK` line (U2; feeds the verbatim gate).
- `test-audit-satellite-network/SKILL.md` check table — unchanged (`check-link-payload` semantics unchanged).
- `dev-render-satellite/SKILL.md`, `check-site-design.ts` header — unchanged (rule surfaced through `checkPackagePagesRender`, already described as "the audit's carrier check" family).
- `learnings/LESSONS.md` — no new lesson (one-line extraction with established adapter precedent).

## Implementation notes

2026-10-27 — `check-design-instructions.ts` `SITE_KEYS` moved from U2 to U3: the committed `design-instructions.test.ts` `VALID_SPEC` case goes red the moment `client_link_placement` is absent from `SITE_KEYS`, and U2 lands a wave later; the spec-key gate is part of the spec-field unit, so each unit's own tests stay green at its own commit. In exchange the two verbatim fenced-block `.md` edits (`site-design.md`, `site-design-repair.md`) sit with U2, bound to `sitePackageRules()` in the same commit. Wave structure unchanged.

## Blockers

None. `akrogon status` lists no `Missing:` env names; `env_names: []` in state.
