# satellite-body-routes — implementation report (slot A)

Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851` (origin/main; unchanged at refresh — branch already based on it)
Head at implement start: `ea130341d9` (plan.synthesis test commits)

## Worker launches (grant: none configured; bound: n/a — counting only)

- U1 (brief-1.md, worktree `satellite-body-routes-u1`, spawn 1): count 1 — completed, commit `42ba17285` cherry-picked as `5db0008fc`
- U3 (brief-3.md, worktree `satellite-body-routes-u2`, spawn 1): count 1 — completed, commit `586bd0d78` cherry-picked as `46476ff11`
- U4 (brief-4.md, worktree `satellite-body-routes-u3`, spawn 1): count 1 — completed, commit `681f2943d` cherry-picked as `26ee38eb8`
- U2 (brief-2.md, worktree `satellite-body-routes-u4`, spawn 1): count 1 — completed, commit `fc02fa36d` cherry-picked as `4c887160a`

## Wave 2 outcome

U2 landed clean, no mismatch. `check u2-verify: 0` (185 pass). All worker worktrees removed; lane committed.

## Changed files and reasons

- `content-weaver-contract.ts` — `linkRouteFindings(ownRoute, routes, body)`: schemeless targets resolved against `https://x.invalid` + normalized ownRoute; pathname must equal `routes ∪ {ownRoute}` byte-for-byte (query/fragment never compare); a protocol-relative target resolves to a foreign host and refuses; exactly-one folded match (lowercase, non-root trailing `/`, `/index.html`, `.html`) names `suggested_route`, never validity. Stale `assertPageLinks` comment corrected.
- `assemble-page.ts` — `loadSitemap(siteRoot/03-ia/sitemap.json)` when the file exists (absent → no check; malformed → `ArtifactLoadStop`); findings emitted in the check block before the judgments barrier: `link_target_not_route: <target>[ -> <route>]`.
- `verify-network.ts` — same function called in `checkPage` beside the hub-child check, outside the `staleGen` gate; `ownRoute` = sitemap row's `url_path` else frontmatter, non-root trailing `/` stripped.
- `finding-records.ts` — `link_target_not_route` record, kind `links`, remedy: copy a `routes` `url_path` exactly or remove the link.
- `page-brief.ts` + `data/page-brief.schema.json` — every brief (prep, repair, dilutor-choice) carries optional `routes: [{slug, title, url_path}]` in sitemap order; old briefs still validate.
- `test-audit-satellite-network/scripts/link-payload-core.ts` — `unreached` compares normalized sitemap paths against raw `reached` (link targets no longer folded; `htmlByRoute` keys still fold).
- 15 `page-kind-*.md` + `repair-links.md` + `shared/repair-page-procedure.md` — one identical rule line in each link-duty block: `Internal body links copy a \`url_path\` from the brief's \`routes\` list exactly — no added trailing slash, no different spelling.`

## Proofs (all on committed head `4c887160af`, base `b0af639281`)

- Criterion 1-3: `check criterion-1-2-3: 0` — `check-criterion-1-2-3-1794524429019-2866632.log` (130 pass: refuse/pass matrix, suggestion strings, routes-less brief validates).
- Criterion 4 + repair leg of 5: `check criterion-4-5-repair: 0` — `check-criterion-4-5-repair-1794524436244-2869458.log` (verify emits `link_target_not_route: /contact/ -> /contact`, kind `links`; repair brief carries routes).
- Criterion 5 first-write: `check criterion-5-prep: 0` — `check-criterion-5-prep-1794524437728-2871940.log` (every prepared brief's routes deep-equals the sitemap rows; baselines re-recorded and green).
- Criterion 6: `check criterion-6: 0` — `check-criterion-6-1794524429159-2867623.log` (`/contact/` and `/contact/index.html` leave `/contact` unreached; `/contact` reaches).
- Criterion 7: `check criterion-7-context: 0` — `check-criterion-7-context-1794524429314-2867720.log` (all 17 subroutines carry the literal rule; article batch context carries it, dilutor batch does not; base-context byte-compare green).
- Brief suite proofs: `check suite-satellite-content: 0` — `check-suite-satellite-content-1794524557926-2930927.log` (914 pass); `check suite-audit-network: 0` — `check-suite-audit-network-1794524637369-2962783.log` (128 pass, run-fixtures script included).
- `check audit-fixture-script: 0` — `check-audit-fixture-script-1794524518314-2872899.log`.
- `akrogon verify` on `4c887160af`: green (checks.cheap); receipt `1b35a834-8555-4d2c-99ad-4ddba3b98492` reused on final head `6bd5c9cb7` (identical tree `357fe18f` — the head commit is trailer-only).
- `6bd5c9cb7`: trailer-only commit carrying per-file `Test-Change:` citations for the 23 re-recorded fixture paths — the phase guard requires exact paths, not directory prefixes.

## Refresh record

- At pass start: fetched; origin/main = `b0af639281` = branch base; no rebase needed (prior base `b0af639281`, new base `b0af639281`, prior head `ea130341d9`, new head `ea130341d9`).
- At implement end: fetched again; origin/main unchanged; base `b0af639281`, head `4c887160af`.

## check.fix pass (2026-11-13) — F1: deliberate-break captures

B's `Handed to A` F1: the plan.synthesis break demos ran ad-hoc with no kept output. Each break re-applied to product code, run through `akrogon run-check`, then reverted (`git checkout --`); the head never moved — `6bd5c9cb7` before and after.

- Break T1 (`linkRouteFindings` refuses every schemeless target): `check break-T1-refuse-all: 1` — `check-break-T1-refuse-all-1794524943283-3259884.log`. All 7 criterion tests red: pass legs caught the over-refusal (`/contact`, query+fragment, own-route, slashed `url_path`), refuse legs red on the missing ` -> /contact` suggestion.
- Break schema `required: routes`: `check break-schema-required: 1` — `check-break-schema-required-1794524952822-3269406.log`. Criterion-3's validate leg red (routes-less brief fails schema) plus every other fixture brief — expected collateral, all restored.
- Break `pageBrief.routes` incomplete (`.slice(0, -1)`): `check break-routes-incomplete-prep: 1` — `check-break-routes-incomplete-prep-1794524965364-3287479.log` (deep-equal catches the dropped route; baselines also red) and `check break-routes-incomplete-verify: 1` — `check-break-routes-incomplete-verify-1794524974506-3291423.log` (repair-brief projection red).

No commits, no test edits, no product change landed in this pass. Refresh at pass start: origin/main unchanged (`b0af639281`), no rebase needed. `akrogon verify` re-run on `6bd5c9cb7` reuses receipt `1b35a834` (identical tree `357fe18f`).

## check.fix pass 2 (2026-11-13) — F2: red merge repair

Rejected run: merge attempt `dba0fc48-cc3c-460c-a628-91f2a46747a9` ran `bun run framework:verify` (via `akrogon verify --attempt`) on rejected head `7e68e446517476f527bc143af24d481a597d52d1`, tree `cbc84a5008a6dea69c8e10762322ec3c5f5f32ba`, base `917c8811715f82720cc2b0ad3b2aedec8f878d4e`. Failing output: `verify verify: 1` in `check-verify-1794531728512-2796317.log` — `hooks:selftest` > `satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs`, `.claude/hooks/tests/client-voice-spine.test.ts:1547`: fresh briefs carry `routes`, the recorded model-input briefs predate it.

Reproducing command (narrowest, not the merge suite): `akrogon run-check --name f2-reproduce -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` — red on the rejected head: `check f2-reproduce: 1` `check-f2-reproduce-1794532500067-3415278.log` (185 pass, 1 fail, same test name).

Repair (`39f5c799a4`): the recorded-brief comparison already deletes the retired `contact_form_fact` on the recorded side; it now also deletes `routes` on the produced side — the recording's provenance stays, every other field still compares byte-equal, and `routes` presence is proven by the leaf's own criterion-5 tests. Committed with `Test-Change:` citing criterion 5 and the real verify failure.

Green rerun on the repaired head: `check f2-repaired: 0` `check-f2-repaired-1794532530297-3451966.log` (186 pass, 0 fail). Refresh after the repair commit: origin/main `917c8811715` unchanged, no rebase needed. `akrogon verify` on `39f5c799a4`: green. Prior review: base `b0af639281`, head `6bd5c9cb7`; handed-off base `917c8811715`, head `39f5c799a4`.

## Known limitations and unverified criteria

None. Every done-criterion has a green own-test proof on the committed head; the configured `cheap` check is green through `akrogon verify`. `merge_checks` deferred to merge per the lifecycle rule.

## Wave 1 outcome

All three units landed clean. U1 returned one real conflict: the content-forecast test expected a one-page retitle to emit one unit, but every brief's `routes` now carries each page's `display_title`, so retitling one page drifts every site-1 brief — A corrected the two expectations to the whole site-1 emit set in `f1b7808858` (`Test-Change:` trailer cites the leaf's own output, check-u1-prep log), then cherry-picked. Both byte-baseline fixtures held pre-`routes` bytes; A re-recorded them via a throwaway copy of `prepare-briefs.test.ts` with the recording branch restored (the committed test keeps its no-re-record rule) and committed in `3a7053e540` with `Test-Change:` trailers. wave1-assembly, wave1-prep (post-re-record green shown by the `baseline` filter run), wave1-link-payload, wave1-context all green — `check wave1-*: 0` logs in this folder. U4 noted the brief's rule sentence differs slightly from plan D7's wording; the test pins the `ROUTE_RULE` substring, which both share — no action.

## Baseline re-record detail

Throwaway `.baseline-record.test.ts` (copy of `prepare-briefs.test.ts` + `RECORD_BASELINE=1` branches) ran the two baseline tests once each to write fixtures, then was deleted. Diff is `routes` rows plus the request-fingerprint/outcome files they feed — verified before commit.
