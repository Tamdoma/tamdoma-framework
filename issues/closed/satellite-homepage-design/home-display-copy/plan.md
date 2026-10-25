# Plan: home-display-copy

Synthesis: `debate: no`, so this plan derives directly from `brief.md` and `design.md` (both read at pass start). Standing design confirms: no paid launch in this leaf; tests use hand-written sidecars as boundary inputs; writer and checker state/call one rule.

## Read-first paths

- `issues/open/satellite-homepage-design/home-display-copy/brief.md`, `design.md` — scope and D7/D26 binding text
- `.claude/skills/write-satellite-content/SKILL.md` — routes map, `inputs.required.mode` enum, Outputs list
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertClaimBindings` (`:886`), `resolveBinding` (`:833`), `ClaimBinding` (`:636`), `loadProvidersDossier`, `buildReviewProperNounAllowlist`/`buildPageProperNounAllowlist`/`extractPageSubjectEntities`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `unknownProperNoun` (`:221`), `EMPTY_GEOGRAPHY`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `loadSite` allowlist assembly (`:311`–`:352`), `checkPage` claim/proper-noun calls (`:564`–`:600`), bucket/repair-brief/emit flow (`:1320`+)
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — gate-script shape to mirror
- `.claude/skills/write-satellite-content/verification-gates.json` — `chrome-copy-complete` precedent (route-bound blocking gate)
- `.claude/skills/write-satellite-content/kit/quickref.md` — modes table the writer reads
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `ROUTE_KINDS['content-verify']` (`:22`); emit blocks on unmappable kinds
- `.claude/skills/write-satellite-batch/SKILL.md` — `subroutines.repairs` table (`:32`–`:36`), per-kind unit handling (`:73`–`:98`)
- `.claude/hooks/posttool/skill-completion.ts` — `${key}` gate args bind `handoff.inputs[key]` typed by `loadDeclaredArgTypes` (`:1074`), first declaration wins
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — tmp-repo fixture machinery (`makeRepo`, `writeProviders`, `writeSitemap`, `writePersona`, `runMain`)
- `.claude/skills/write-satellite-content/test/fixtures/providers.json` — real dossier fixture (Sunward Air, Tucson)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `content-verify` phase context
- `learnings/LESSONS.md` — 2026-09-12 routed-subroutine-manifest-replacement (subroutine inputs replace SKILL.md inputs on routed dispatch)

## Decisions

- D1. Sidecar contract module `scripts/home-display.ts`: `HomeDisplay { schema_version: 1, headline: {text, claims}, lines: [{text, claims}] }` with `lines.length ≤ 3`; `parseHomeDisplay(value)` validates shape including each claim's `ClaimBinding` fields and throws `HOME_DISPLAY_INVALID: <field> <detail>`. This is the single boundary parse every consumer imports (design leaf architecture).
- D2. One field-check implementation `assertHomeDisplayField(field: {text, claims}, ctx)` in `scripts/home-display.ts`, calling the content lane's existing primitives: `unknownProperNoun` (proper-noun rule, returns the term) and the claim rule split out of `assertClaimBindings` (D3). Rejects any link in a field (`DISPLAY_LINK_FORBIDDEN`): display fields are link-free, so the page-only credit sub-check (inline/`Source:` links, `CLAIM_BINDING_WRONG_PROVIDER`) cannot apply — a printed dossier number covered by a valid in-field binding is covered, and `WRONG_PROVIDER` is unreachable. `RAW_URL_IN_TEXT` is kept: it is a copy rule, not link-placement machinery. Open question resolved: the check claims number coverage only for dossier numbers (the numeric scan never did more than that); prose truth is not claimed.
- D3. Split `assertClaimBindings` in `content-weaver-contract.ts`: extract the dossier-number set, sentence scan, `resolveBinding` map and `CLAIM_BINDING_MISSING`/`UNKNOWN_FACT` throw into `assertFieldClaimCoverage(text, bindings, geography)` (new export) plus the page link block into a private `assertPageLinks`; `assertClaimBindings` keeps its exact signature and behavior (calls both). No flag parameter. Field path calls `assertFieldClaimCoverage` only.
- D4. Allowlist/context assembly `loadDisplayCheckCtx(siteRoot, config, dossier)`: site allowlist exactly as `verify-network.ts:336`–`:339` builds it (`buildReviewProperNounAllowlist(geography, persona, suppliedFacts)`; client name + city + author_name fallback when geography is null), then `buildPageProperNounAllowlist(allowlist, homePage.display_title, homePage)` over the sitemap's `page_kind === 'home'` page. Shared by both check callers so they can never drift.
- D5. Verify-network sidecar check: new `checkHomeDisplay(buckets, site)` runs per affected site inside the `sites` loop (with `checkChrome`), skips absent `04-content/home-display.json` (criterion 4: byte-identical behavior for sites without it), pushes failures into a new non-page bucket `unit_id <site>/home-display`, `unit_type 'display'`, `path <site>/04-content/home-display.json`, `slug 'home-display'`. The findings emit forces `kind: 'display'` for `unit_type === 'display'` (shared codes like `unknown_proper_noun` must not resolve a page kind via `KIND_ORDER`). `ITEM_KIND` gains `home_display_invalid: 'display'` and `display_link_forbidden: 'display'`; field-rule codes (`unknown_proper_noun`, `claim_binding_missing`, `claim_binding_unknown_fact`, `raw_url_in_text`) are reused so repair wording stays uniform, and detail strings name `headline` / `lines[n]`.
- D6. Repair surface for display findings — required for emit correctness: `gate-repairs.ts` `ROUTE_KINDS['content-verify']` gains `'display'` (else any display finding blocks emit = whole content verify dead). `write-satellite-batch` `subroutines.repairs` gains `display: targeted/repair-display`; new `subroutines/targeted/repair-display.md` (reads `path` + `spec_path`, rewrites only the sidecar). `repairBrief` display branch emits `{site_id, editorial_identity, supplied_facts?, proper_noun_allowlist, provider_context}` — the same context the writer had.
- D7. Route: `display-copy` added to `SKILL.md` `routes:` → `[targeted/display-copy]`; `inputs.required.mode` enum gains `display-copy`; quickref modes table gains one line; Outputs list gains `04-content/home-display.json`; `verification-gates.json` gains blocking gate `home-display-complete` on routes `["display-copy"]` → `scripts/check-home-display.ts` with args `${network_config_path} ${network_root} ${site_id} ${providers_path}` (`${site_id}` binds because `display-copy.md` declares `site_id` as a required string input — first declaration wins and no subroutine declares it today). The subroutine's frontmatter inputs become the receiving manifest (lesson 2026-09-12), so it declares all four keys.
- D8. `check-home-display.ts` script: args `network_config_path network_root site_id providers_path`; loads config, dossier, sitemap, persona; builds ctx via D4; requires the sidecar to exist (missing = `HOME_DISPLAY_INVALID site=<id> file missing`, exit 1 — the route must leave a file); parses via D1; runs D2 per field; prints `HOME_DISPLAY_INVALID: site=<id> file=<path> field=<headline|lines[n]|file> code=<CODE> detail=<detail>` lines, exit 1 on any, 0 clean. Never writes.
- D9. Same-text rule statement (criterion 3): `home-display.ts` exports `DISPLAY_COPY_RULE` — the normative one-paragraph statement of the proper-noun + claim rule for display fields. `targeted/display-copy.md` and `repair-display.md` embed it verbatim; a test asserts the constant's text appears in both files so doc drift fails.
- D10. Sidecar writer output contract: `display-copy.md` instructs writing exactly `04-content/home-display.json` drawn from the home body, records (`providers.json` geography for the site city), persona `editorial_identity` and `supplied_facts`; each printed dossier number must carry a same-field binding; fields are plain text, no links, no URLs.
- D11. `assertClaimBindings` error semantics for the emit path are unchanged; verify's existing `addCheck` regex (`:581`) already maps thrown `CODE: detail` messages to finding codes, reused for display items.

## Needed interfaces

- `parseHomeDisplay(value: unknown, siteId: string): HomeDisplay` — throws `HOME_DISPLAY_INVALID`.
- `assertHomeDisplayField(field, ctx): void` — throws coded errors (`UNKNOWN_PROPER_NOUN`, `CLAIM_BINDING_MISSING`, `CLAIM_BINDING_UNKNOWN_FACT`, `RAW_URL_IN_TEXT`, `DISPLAY_LINK_FORBIDDEN`).
- `assertFieldClaimCoverage(text, bindings, geography): void` — extracted shared claim rule (no link checks).
- `loadDisplayCheckCtx(siteRoot, config, dossier): {allowlist, geography}` — D4.
- `DISPLAY_COPY_RULE: string` — D9.
- Downstream (other leaves): design-render-path imports `parseHomeDisplay` + `HomeDisplay` type; homepage-design-route invokes route `display-copy` per site.

## Wave checklist

Wave 1 — foundation (all later units import it):
- U1 `scripts/content-weaver-contract.ts` (split per D3, no behavior change), `scripts/home-display.ts` (new: D1, D2, D4, D9), `scripts/check-home-display.ts` (new: D8), `test/home-display.test.ts` (new), `test/check-home-display.test.ts` (new). Test resource: none shared.

Wave 2 — consumers and surfaces, both need U1's exports, disjoint paths:
- U2 `scripts/verify-network.ts` (D5, D6 repairBrief branch), `test/verify-network.test.ts` (new `home-display` describe block).
- U3 `.claude/skills/_shared/scripts/gate-repairs.ts` (`ROUTE_KINDS` D6), `write-satellite-content/SKILL.md` (D7), `write-satellite-content/subroutines/targeted/display-copy.md` (new, D9/D10), `write-satellite-content/subroutines/targeted/repair-display.md` (new, D6/D9), `write-satellite-content/verification-gates.json` (D7), `write-satellite-content/kit/quickref.md` (D7), `write-satellite-batch/SKILL.md` (`repairs.display` + one unit line D6).

No shared test resources across units (all tests run in-process on tmp fixtures). U2 and U3 share a wave; U1 precedes.

## Implementation notes

- 2026-10-23: `subroutines/targeted/display-copy.md` and `subroutines/targeted/repair-display.md` move from U3 to U1 — the committed `DISPLAY_COPY_RULE` test (criterion 3) reads both files, so they must exist in the wave that runs U1's tests. U3 keeps `write-satellite-content/SKILL.md`, `verification-gates.json`, `kit/quickref.md` and `write-satellite-batch/SKILL.md` only.
- 2026-10-23: `gate-repairs.ts` `ROUTE_KINDS` moves from U3 to U2 — U2's verify-network tests emit repairs through `gate-repairs emit`, which fails closed without `'display'` registered, so the edit must land in the same commit as the emit path. U1's mismatch also showed the SKILL.md subroutine catalog must list new subroutine files; A added the two rows.

## Criterion proofs

- C1 (writes `home-display.json` with the schema, `ClaimBinding` claims, no other `04-content/` change; A,B):
  - Observable result: `parseHomeDisplay` accepts exactly the specified shape (schema_version 1, `{text, claims}` headline, 0–3 lines) and rejects malformed shapes; the check script and verify hook read the file and write nothing. The route's single-output contract is the subroutine text; the real route write is observed only in the S1 recording (`homepage-chain-recording` owns it — recorded-output rule; noted as a limitation below).
  - Test: `test/home-display.test.ts` (parse accept/reject cases); `test/check-home-display.test.ts` + `verify-network` display tests assert file bytes unchanged after runs and no other writes under `04-content/` (snapshot listing before/after).
  - Command: `akrogon run-check --name 'home-display-unit' -- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts`
  - Planned red (recorded 2026-10-23): `check home-display-unit: 1 implementation/check-home-display-unit-1792751601721-3751480.log` — `Cannot find module '../scripts/home-display'` (module not yet written).
  - Size: seconds. Rerun trigger: any edit to `home-display.ts`, `check-home-display.ts`, or the ClaimBinding type.
- C2a (unknown proper noun rejected, naming field and term; A,B):
  - Boundary: `assertHomeDisplayField` on a hand-written field with an unsourced capitalized run; and the verify path emitting `unknown_proper_noun` with `headline`/term in detail.
  - Commands: `akrogon run-check --name 'home-display-unit' -- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` and `akrogon run-check --name 'verify-display' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'home-display'`
  - Planned red (recorded 2026-10-23): `check verify-display: 1 implementation/check-verify-display-1792751603645-3751614.log` — 4 failures: emit carries no `display` kind and no display findings exist (undefined repair entry / `entry.kind` TypeError). The no-sidecar and unrelated-JSON guards pass at baseline (unchanged behavior).
  - Size: seconds. Rerun: allowlist or noun-rule changes.
- C2b (missing or invalid binding rejected the same way; A,B):
  - `CLAIM_BINDING_MISSING`: field prints a dossier number (e.g. `4.9`) with `claims: []`. `CLAIM_BINDING_UNKNOWN_FACT`: binding's `dossier_ref.key` names no real fact. Both via unit test and the emitted finding.
  - Commands: same two as C2a. Planned red: same `verify-display` log — `claim_binding_missing`/`claim_binding_unknown_fact` cases fail identically.
  - Size: seconds. Rerun: claim-rule changes.
- C2c (sourced field with valid evidence accepted; A,B):
  - Valid sidecar → `check-home-display.ts` exits 0; `verify-network` emits no display finding. Fixture: `test/fixtures/providers.json` dossier.
  - Commands: `akrogon run-check --name 'home-display-unit' -- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` (gate cases live in that file's `check-home-display gate` block) and `--name 'verify-display'` as above. Planned red: `home-display-unit` log — gate tests fail with the missing module.
  - Size: seconds. Rerun: ctx builder changes.
- C2d (does not claim truth of arbitrary prose):
  - Field text containing a non-dossier number (e.g. `12`) with empty claims passes `assertFieldClaimCoverage` unchanged — proves the scan only covers dossier numbers.
  - Command: `home-display-unit` test. Planned red: same missing-module log.
  - Size: seconds.
- C3 (writer instructions state the rule from the same definition; A,B):
  - `DISPLAY_COPY_RULE` constant is the normative text; test asserts the substring is present verbatim in `targeted/display-copy.md` and `repair-display.md`, and asserts the check functions the text names are the ones `assertHomeDisplayField` calls (both live in `home-display.ts`, single module — the check's definition *is* the source the text describes).
  - Command: `home-display-unit` test. Planned red: same missing-module log.
  - Size: seconds. Rerun: rule-text or subroutine-doc edits.
- C4 (site with no `home-display.json` verifies exactly as before; A,B):
  - New verify-network test: fixture site without the sidecar → verdict pass, zero findings; plus an unrelated extra JSON file under `04-content/` ignored (the walk reads named files only — D5/open-question resolution).
  - Command: `verify-display` test run — the no-sidecar + unrelated-JSON case passes at baseline in the recorded log (it is a guard for unchanged behavior, not a new-behavior red).
  - Size: seconds. Rerun: `loadSite`/check wiring changes.

## Notes

- Design vs brief conflicts: none found. Design "Open for the plan" resolved at D5 (named-file reads; display findings ride the existing findings doc through a new `display` kind — emit contract requires it).
- Real limitation preserved: the model-facing route write (a session actually composing `home-display.json`) has no proof inside this leaf; it is covered by the S1 recording owned by `homepage-chain-recording` per the standing design. This leaf proves the file contract, the shared check, the gate and the emit path.
- New proof machinery: none needed — all proofs run existing `bun:test` plus in-process `main()` invocations.
- Env: none. `akrogon status` shows `env_names: []`, `Missing:` absent.
- Doc impact: `write-satellite-content/SKILL.md`, `kit/quickref.md`, `verification-gates.json`, `subroutines/targeted/display-copy.md`, `subroutines/targeted/repair-display.md`, `write-satellite-batch/SKILL.md`. Human docs: none affected (blueprint phase wiring belongs to `homepage-design-route`).
