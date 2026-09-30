# Repair G1: gate semantics (B-F5 sitemap origins, B-F6 relative refs, B-F9 gate keys, B-F7 compareSites half)

## 1. Goal

Fix four gate defects in `unchanged-output.ts` and prove each through the real capture/gate fixtures. Refines D11 and check-fix notes.

## 2. Numbered acceptance criteria

1. Sitemap origins (B-F5): the gate keeps full loc URLs. A dropped or changed live loc (full-string compare, origin included) is a diff. A new candidate loc passes only when its pathname is in declared `sitemap_urls` AND (the live build has no such sitemap file OR its origin is in that file's live origins).
2. Relative refs (B-F6): normalization also substitutes dot-free relative needles computed from the route against each loaded response, under both base interpretations (route-as-file and route-as-directory, query preserved). `../` forms stay literal; a code comment documents that limit.
3. Form keys (B-F9 gate half): per-route capture collects form KEYS from `_redirect` `?form=<key>` values (regex `/[?&]form=([^&"']+)/` over the raw HTML). A candidate key absent from the live route must be in declared `formEntries`, else `undeclared`. A live key absent from the candidate fails `missing` unless the candidate route carries a declared key. Action-URL substring matching is removed. Binding semantics shared with R4b: entries are `forms.yaml` keys; keys render in `_redirect`.
4. Known routes (B-F7 gate half): `compareSites(live, candidate, declared, knownRoutes: string[] = [])` adds a separate loop: known routes in neither capture and not declared append to `notBuilt` (never fail). Deletion of a previously built route still fails `missing` when the live set is closed. Default `[]` keeps every existing caller green.
5. Fixtures under `test/fixtures/unchanged-output/`: existing `09-undeclared-form-entry` rogue form gains a `_redirect` with an UNDECLARED key (fail preserved); `01-clean-added-offer` candidate-only shared route gains a form with the DECLARED key `offer-b-lead` (pass preserved, allowance proven); new `13-wrong-sitemap-host` (same paths moved to another origin, undeclared → fail); new `14-relative-asset-rename` (same-bytes rename via relative href → pass); new `15-offer-privacy-route` (declared `/offer-b/privacy` route + sitemap + build → pass; offers.yaml hand-written with the R1 shape: routes and sitemap_urls both containing `/offer-b/privacy`). `run-fixtures.ts` covers the new cases (extend discovery if it lists cases explicitly).
6. All 12 existing fixture verdicts unchanged; the full `deploy-core.test.ts` gate-wiring block green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (parseSitemapLocs, captureRoute normalization, formActions compare, compareSites)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` (discovery + runner)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/09-undeclared-form-entry/` (case to rework)
- Leaf `plan.md` check-fix notes B-F5/B-F6/B-F7/B-F9 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none (R1's reservation shape is spelled out in criterion 5; fixtures are hand-written). Wave 2.
Owns: `scripts/libraries/unchanged-output.ts`, `test/fixtures/unchanged-output/`. No other file (not deploy-core, not docs).
Consumes: nothing. Produces: `knownRoutes` param consumed by D1's prep call (`compareSites(live, candidate, declared, knownRoutes?: string[])`).

Needle rule detail (criterion 2): for route R and loaded path P (query preserved separately): baseFile = R === "/" ? "/" : R.slice(0, R.lastIndexOf("/") + 1) || "/"; baseDir = R === "/" ? "/" : R + "/"; add posix-relative(base, P) when non-empty and dot-free, plus existing absolute + root-relative needles. Longest-first ordering stays.

## 5. Do-not, reasons and exceptions

- Do not touch deploy-core or its tests; D1 owns them (it lands after this unit and covers `knownRoutes` end to end). Reason: independent picks. Exception: none.
- Do not touch docs or reservation; R1/R4b own them. Reason: same-file conflicts. Exception: none.
- Do not weaken any existing fixture verdict. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Library for criteria 1-4: sitemap records, needles, formKeys, knownRoutes loop. Derive each fixture's expectation before its code; show red then green per fix (new fixtures fail on unfixed code).
2. Fixtures for criterion 5: rework 09/01, add 13/14/15, extend discovery if needed.
3. Run `run-fixtures.ts` plus the `deploy-core.test.ts` gate-wiring block for criterion 6.
4. Run section 7 command.

Advisory size: about 8 files plus fixtures and under 30 turns; single-theme gate work. Return a mismatch with evidence if the scope exceeds a coherent unit.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
