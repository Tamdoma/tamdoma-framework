# Plan: home-rebind-repair

Leaf 2 of renderer-home-bindings (brief + locked design; leaf 1 home-display-render merged). Design prep (1) admits every built package site pinned below `RENDERER_VERSION` to `renderer-upgrade.json` (pooled excluded), and (2) dispatches one rebind repair per built, non-pooled package site whose home template lacks `{{{display.lines}}}` or carries a text node equal to the parsed sidecar's headline or a line — before request routing and the allowance block, keeping the manifest's `cycle`/`repairs_used` verbatim and advancing `revision` by one. Instruction text teaches the hero shape (`{{page.title}}` cover headline, `{{{display.lines}}}` beside it, no literal display copy) and the rebind scope.

## Read first

1. `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the site loop (request routing at `bindingRepair`/`reviewRequest`, `operatorRedesign` override, D6 allowance block, `hasDisplayCopy` gate, unit emit) and the `renderer-upgrade.json` write block.
2. `.claude/skills/write-satellite-content/scripts/home-display-contract.ts` — `parseHomeDisplay(value, siteId) → HomeDisplay`, `HomeDisplayHalt` (`HOME_DISPLAY_INVALID`). Pure module, no imports.
3. `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_DIR`, `hasSitePackage`, `SITE_PACKAGE_RULES` (home set already lists `{{{display.lines}}}`; fenced blocks in the instruction files are leaf 1's and stay verbatim).
4. `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (`"1.16.0"`), `PACKAGE_MIN_RENDERER` (`"1.12.0"`), `versionLt`, `resolveRendererVersion` (reads `renderer-upgrade.json` membership, then build-record pin).
5. `.claude/skills/_shared/libraries/build-record.ts` — `parseBuildRecord(siteRoot)` (already imported in prep).
6. `.claude/skills/dev-render-satellite/scripts/site-dist.ts` `loadSiteInputs` — the `INPUT_MISSING`/`HOME_DISPLAY_INVALID` sidecar contract the trigger mirrors: package + `url_path === '/'` reads the sidecar.
7. `.claude/skills/_shared/scripts/context-build.ts` + `_shared/scripts/gate-repairs.ts` `REPAIR_OWNERS` — `inputs.repair.kind` on a routed handoff must stay `'design'`; spec-side `kind` is unconstrained.
8. `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `REPAIR_KEYS` (spec gate).
9. `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `test/repair-regressions.test.ts`, `test/design-instructions.test.ts` — fixture harness (`fixtureNetwork`, `run`, `spec`, `handoffs`) and where cases land.
10. `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` — prose only (fenced `SITE_PACKAGE_RULES` untouched).
11. `node-html-parser` (`parse`, `NodeType.TEXT_NODE`) — already a dependency, used by `site-design.ts` for template text walks.
12. `learnings/LESSONS.md` — applied: `Test-Change` trailers are single-line per touched test file (2026-10-24); `bun test` needs `./` prefix on hidden paths (2026-09-13); doc assertions check token presence/structure, never verbatim prose (2026-10-01); leaf artifacts stay in the authoritative checkout `issues/` tree (2026-09-13).

## Interfaces needed (already exist)

- `parseHomeDisplay`, `HomeDisplay`, `HomeDisplayHalt` — leaf-1 contract module, importable by prep.
- `RENDERER_VERSION`, `versionLt`, `parseBuildRecord`, `loadSitemap`, `readJsonIf`, `existsSync`, `resolveRendererVersion` — already imported.
- `node_html_parser` `parse` + `NodeType.TEXT_NODE` for the literal text-node arm.

## Decisions

- **D1 — rebind named by `spec.repair.kind: 'rebind'`** (answers the design's open question: spec key, not `repair.reasons`). `REPAIR_KEYS` in `check-design-instructions.ts` gains `'kind'`; leaf 2 owns those constants. `kind` is emitted only for rebinds, so ordinary repair specs keep `{reasons, revision, repairs_used}` byte-shape. The handoff's `inputs.repair` stays `{kind: 'design', items: reasons}` — `kind: 'rebind'` there would trip context-build's `cross-owner-write` (`REPAIR_OWNERS` has no `rebind` entry and that registry is outside this leaf). Rejected `repair.reasons` naming: reasons are model-facing steering text; a sentinel substring there is invisible structure the spec key expresses.
- **D2 — trigger evaluation point:** inside the per-site loop, after `pkg`/request-file reads, before the `bindingRepair`/`reviewRequest` routing `if` chain and before the D6 allowance block. Eligibility: `pkg !== null` (non-pooled per prep's loose package read) && `existsSync(07-build/build-record.json)` (built). The trigger preempts all request routing including the operator-redesign override: rebind sets `repair` and `repairCycle`, the `bindingRepair`/`reviewRequest`/`operatorRedesign` branches are skipped for that site, and every request file stays unconsumed (each keeps `isConsumed`-fresh state and re-routes on the run after the rebind saves, with its own revision bump and allowance — criterion 2's "stays pending").
- **D3 — trigger predicate:** for an eligible site, read the package manifest's `templates` map loosely (absent/invalid/non-string `home` entry → trigger fires). Template present → read the file under `SITE_PACKAGE_DIR`; unreadable/absent → fires. Then: `!template.includes('{{{display.lines}}}')` → fires. Otherwise the literal arm: parse `04-content/home-display.json` via `parseHomeDisplay` when present (a built package site with a `/` home route and no sidecar halts `INPUT_MISSING` naming `04-content/home-display.json`; a parse failure propagates `HOME_DISPLAY_INVALID` — both mirror the render-side contract); walk the template's TEXT_NODEs (entity-decoded, whitespace-trimmed); trigger fires iff any node's text equals the trimmed `headline.text` or a trimmed `lines[].text`.
- **D4 — rebind unit values:** `repair = { kind: 'rebind', reasons: [<trigger evidence>], revision: pkg.revision + 1, repairs_used: pkg.repairs_used }`; `unit.cycle = pkg.cycle`; `unit.repairsUsed = pkg.repairs_used` (verbatim copy, distinct from the ordinary-repair literal `1`); `unit.revision = pkg.revision + 1`. The D6 allowance block is skipped when `repair.kind === 'rebind'`. `spec.repair` carries `{kind, reasons, revision, repairs_used}`.
- **D5 — keep-outstanding handoff rule:** the existing `previousHandoff.id !== handoff.id → writeJson` logic stays, extended so the **spec rewrite runs only when the handoff was (re)written**. Reason: a rebind and an outstanding ordinary-repair handoff share the id shape `c<cycle>-r<rev+1>`; overwriting the outstanding handoff's spec with rebind content would silently re-task a dispatched unit. Keeping the outstanding file self-heals — a failed rebind re-triggers next run (criterion 3), and a saved one stops firing.
- **D6 — upgrade admission:** `renderer-upgrade.json` `site_ids` = every configured site where `readPackage(siteRoot) !== null` && `07-build/build-record.json` exists && `versionLt(record.renderer_version, RENDERER_VERSION)`, iterated in `config.sites` order. Replaces "emitted design unit selects" + the prior-file keep-union (the state rule re-derives pending members: a member whose build reached target, whose record vanished, who left config, or whose package vanished drops out — same reconcile outcome without the file read for selection; the malformed-file guard and the read stay so a bad file still halts `RENDERER_UPGRADE_INVALID`).
- **D7 — sidecar read gating:** the literal arm needs the sidecar only when the template carries `{{{display.lines}}}`; the INPUT_MISSING halt applies to eligible (built + package + `/` home route) sites regardless of template state, because a rebound output without a sidecar cannot render. Home-route presence comes from `loadSitemap` (already imported; the loaded sitemap is reused for the `contact_profile` block instead of loading twice). Under `--root` or an absent sitemap the loose read treats no `/` page as no home route → no sidecar halt.
- **D8 — instruction text:** `units/site-design.md` states the home hero shape (cover headline comes from `{{page.title}}`, display lines from `{{{display.lines}}}`, never literal display copy) in the home-relevant prose; `repairs/site-design-repair.md` gains a `kind: rebind` paragraph: when `spec.repair.kind` is `rebind`, change only the home template's hero to `{{page.title}}` + `{{{display.lines}}}` removing literal display copy, changing nothing else. Both outside the fenced `SITE_PACKAGE_RULES` block (leaf-1-owned verbatim). `check-design-instructions.ts`'s forbidden-token scan unaffected (no new steering tokens).

## Checklist — file → criterion → wave

### U1 (wave 1) — design-prep behavior (owns prep + its test file)

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — D2/D3/D4/D5/D6/D7: rebind trigger + unit values, allowance-block skip, keep-outstanding spec rule, upgrade admission, sidecar halts (C1, C2, C3).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — new `design-prep home rebind` describe + fixture updates + expectation updates for state admission (committed at plan; Test-Change trailer).

### U2 (wave 1) — instruction surface (owns the checker + instruction docs + their test)

- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `REPAIR_KEYS` gains `kind` (C2-part, C4).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — hero-shape prose (C4).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — hero shape + rebind scope (C4); save-check line already names `check-site-design.ts` (C3-part).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — rebind spec-key + hero-shape cases (Test-Change trailer).

U1 and U2 share no owned path, no shared test resource (tmp-dir fixtures only), and neither depends on the other → one wave of two.

## Criterion → proof

### C1 — built package sites below RENDERER_VERSION are written to renderer-upgrade.json at the current version; pooled and at-current sites are not

Observation: `00-network/renderer-upgrade.json` content after `run()` on a fixture network.
Test: `design-prep.test.ts` `design-prep home rebind › prep admits every built package site below RENDERER_VERSION` — site-1 (package, built 1.11.3) listed with `to_version === RENDERER_VERSION`; site-2 (package, built RENDERER_VERSION) unlisted; site-3 (no package, built 1.11.3, pooled) unlisted; site-4 (package, unbuilt) unlisted.
Command: `akrogon run-check --name home-rebind-rebind-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`
Size: seconds. Rerun trigger: `design-prep.ts` site loop, `readPackage`, or the upgrade block changes; inputs are the tmp fixture, replayed by the test (no model inputs).
Condition cases:
- D6 "pooled sites excluded": site-3 in T-c1 asserts exclusion — decision-breakable (admission keyed on build record only). Absent-feature red: current code only admits emitted-unit sites → site-1 unlisted, test red.
- D6 "at-current version unchanged": site-2 in T-c1 — decision-breakable (dropping the `versionLt` term).
- D6 "pending members survive / stale drop": updated `zero-admission rerun` + `rerun sequence` legs 4–7 — decision-breakable (reconcile keyed on prior file instead of state).
- "sites already at the current version unchanged" (no rebind, no spec): covered by T-c3 compliant-site case (no handoff emitted).

### C2 — one rebind unit despite allowance/pending review; request stays pending; rerun emits same unit; after save no rebind and cycle/repairs_used verbatim, revision +1; compliant template gets none

Observation: emitted `homepage-design-handoffs/<site>.json`, `homepage-design-specs/<site>.yaml`, `homepage-design-blocked.json`, request-file bytes, across a save-and-rerun fixture sequence.
Tests (same command):
- `rebind emits one unit past the allowance with a pending review kept pending` — pkg `{cycle 2, revision 3, repairs_used 1}` + pending `design-review-request` + literal-hero template: run 1 emits the rebind unit (`spec.repair.kind === 'rebind'`, `revision === 4`, `repairs_used === 1`, `cycle === 2`, `inputs.repair.kind === 'design'`), review file bytes unchanged; run 2 byte-identical; simulate save (manifest r4 + compliant template); run 3 routes the review request into the D6 block (`blocked` row, no handoff).
- `rebind copies the manifest cycle and repairs_used verbatim` — `repairs_used: 0` fixture: `spec.repairs_used === 0` and `spec.repair.repairs_used === 0` (red under the ordinary-repair literal `1`).
- `rebind fires on literal sidecar copy with the binding present` — compliant `{{{display.lines}}}` template holding a text node equal to the headline → unit emitted.
- `a site binding display.lines with no literal sidecar copy gets no rebind` — compliant fixture: no handoff, no blocked row.
Condition cases:
- D4 verbatim `repairs_used`/`cycle`: T-c2b — decision-breakable (literal `1`/`repairs_used+1`); absent-feature red on current code (blocked row instead of unit).
- D2 "pending request stays pending": T-c2 leg 1/3 — decision-breakable (consuming the request on rebind, or request routing winning over the trigger).
- "rerun before the save emits the same unit, not a second one": T-c2 run 2 — decision-breakable (revision+2 on re-emit); temp-edit proof below.
- D2 "operator/other requests preempted": the trigger-first ordering — covered by the pending-review legs (same code path as operator request routing).
- D3 "no rebind on compliant site": T-c3 — negative guard, decision-breakable (trigger without the literal/binding check).

### C3 — a rebind output that still fails the trigger is dispatched again; standard save check applies

Observation: same files as C2 across a rebind → non-compliant save → rerun sequence; plus the instruction file's save-check line.
Tests (same command): `a rebind output still failing the trigger is dispatched again` — save manifest `{cycle 2, revision 4, repairs_used 1}` leaving the literal-hero template → run 3 emits a rebind at revision 5.
Condition cases:
- D3 retrigger-on-state: decision-breakable (rebind recorded as one-shot marker instead of state evaluation); absent-feature red.
- "standard save check applies": traced — `site-design-repair.md` already routes every repair through `check-site-design.ts` and the rebind unit is a normal repair handoff; the doc test asserts the file carries the `check-site-design.ts` command (existing assertion). No new check written per design ("change nothing outside the hero" is instruction, not a check).
- D3 sidecar read: `missing sidecar on a built package site halts INPUT_MISSING` + `invalid sidecar surfaces HOME_DISPLAY_INVALID` — decision-breakable (swallowing/omitting the sidecar read); absent-feature red.

### C4 — unit and repair instructions state the hero shape and the rebind scope, agreeing with the renderer's binding set

Observation: instruction-file text outside the fenced rule block; spec gate output on a rebind spec.
Tests: `design-instructions.test.ts` — `a rebind spec carrying repair.kind passes the spec gate`; `the instruction files teach the home hero shape and rebind scope` (outside-fence text of `site-design.md` and `site-design-repair.md` carries `{{page.title}}`, `{{{display.lines}}}`, and `site-design-repair.md` names the rebind scope token; verbatim equality of the fenced block with `SITE_PACKAGE_RULES` is the existing check that locks agreement with the binding set).
Command: `akrogon run-check --name home-rebind-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`
Size: seconds. Rerun trigger: instruction md files or `check-design-instructions.ts` key sets change.
Condition cases:
- D1 spec-key acceptance: rebind spec passes; a spec with an undeclared repair key still fails (existing negative kept green).
- D8 "instruction, not check": hero shape stated as unit text — token-presence assertions only (lesson 2026-10-01).

## Planned red at planning

Both runs on unmodified product code (`bun install` seeded `node_modules` first per the leaf-worktree lesson):

- `check home-rebind-prep: 1 check-home-rebind-prep-1793809346304-3196465.log` — 33 pass / 14 fail. Every rebind and state-admission case fails on the absent feature: no `site-1.json` handoff (blocked row only for the allowance fixture, no unit otherwise), `spec.repair` absent, `renderer-upgrade.json` empty where package+below-version fixtures need a member, both sidecar halts exit 0 (`INPUT_MISSING`, `HOME_DISPLAY_INVALID`), and the rerun-sequence legs fail on the new admission expectations (`["site-2","site-3"]` vs `["site-2"]`).
- `check home-rebind-instructions: 1 check-home-rebind-instructions-1793809351513-3198777.log` — 13 pass / 2 fail: `FAIL spec: undeclared repair key kind` (REPAIR_KEYS lacks `kind`), and neither instruction file names `{{page.title}}`/`{{{display.lines}}}` outside the fenced block.

Intended greens that lock current behavior: `a compliant site with no literal sidecar copy emits no rebind`, `an outstanding handoff and spec at the emitted revision are kept when the trigger flips` (passes now because no rebind exists to collide — it pins the outcome D5 preserves once the rebind does exist), the malformed `renderer-upgrade.json` halt, plan-only byte-identity, chrome migration, and every unbuilt-package case.

Temp-edit violation proofs: none applicable at planning — every decision condition fails on the absent feature itself (the violation exists; no planted break adds information). The two guards whose mechanism is absent (`{{{display.lines}}}`/literal arms, verbatim `repairs_used`) are covered by the criterion cases themselves: the compliant-template negative case greens only when both trigger arms exist, and `repairs_used: 0` vs `repairs_used: 1` fixtures separate the verbatim copy from the ordinary-repair literal.

## Implementation notes

- 2026-11-04 — **Review B F2:** evaluate rebind eligibility for every configured site, while ordinary create/repair/redesign routing remains limited to affected sites; brief criterion 2 and design 3b require a rebind for each built, non-pooled qualifying package site without an update-cycle exemption.

- 2026-11-04 — **D6 refinement, emitted-unit arm kept:** the plan's state rule was written as package+build-record only. The chrome-migration tests (`an admitted below-floor site is listed at RENDERER_VERSION and its chrome migrated`, `every roots-shape chrome migrates`) prove one case state alone misses: an operator redesign emitting on a built, package-less site must list so its fresh package renders on the current renderer (`resolveRendererVersion` resolves members to `to_version`; unlisted it would resolve its stale build pin). D6 is implemented as state-union-emitted: `readPackage(siteRoot) !== null || emitted unit this run`, plus build record + `versionLt`. The design's 5a ("every built site with a package below RENDERER_VERSION") is unchanged; the arm covers only what the old emitted-unit selection already covered.

## Docs affected

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — hero-shape sentence in home prose.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — hero shape + `kind: rebind` scope paragraph.
- `.claude/skills/design-satellite-homepage/SKILL.md` — untouched: its subroutine table describes `repairs/site-design-repair` generically ("repair the saved package"), which covers the rebind; phase-lane steps are unchanged (prep output shape unchanged).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, runbook, `.claude/skills/AREA.md` — untouched: prep artifacts (handoffs, specs, manifest, upgrade file) keep their shapes and names; only emitted content changes.
- No other agent or human doc affected.

## Risks

- R1 — `fixtureNetwork` package fixtures lacked `templates`/`templates/home.html`; under the trigger they all rebind. Fixture default writes a compliant home template (and a valid sidecar), so fixture-package sites stay unselected; rebind cases opt out via `homeTemplate`/`homeDisplay` overrides. Same `Test-Change` trailer scope.
- R2 — Outstanding-handoff/spec desync (rebind vs ordinary repair sharing an id): D5 keep-outstanding; a wasted-dispatch window exists (outstanding rebind file while another unit type is emitted) — bounded to one stale handoff of the same family the next run reconciles.
- R3 — `inputs.repair.kind` must stay `'design'` (context-build `cross-owner-write`); the emit-pretool leg in existing tests (`admitPretool` on the emitted handoff) covers the real admission path including this check.
- R4 — Sidecar parse inside prep adds `HOME_DISPLAY_INVALID`/`INPUT_MISSING` failures to a class of site that previously sailed through. Bounded to eligible sites (built + package); the design locks this as leaf-1's contract applied at the same read point.
