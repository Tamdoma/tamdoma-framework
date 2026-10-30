# Implementation report: rendered-reachability

Base: `0d3236aebd` (AKROGON_BASE after refresh). Head: `edc93e52e6`.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `evaluateSiteReachability` (D1): same-origin http(s) anchors resolved against `baseUrl + source route`, uniform pathname normalization (`/` kept, terminal `index.html` and non-root trailing slash removed, query/fragment ignored), BFS from `/` over all `htmlByRoute` keys, `unreached` = indexable sitemap `url_path`s minus `/` minus 404 routes minus reached.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkReachability` adapter (base = `normalizeOrigin(parseBuildRecord(siteRoot).site_url)`), `runNamedCheck` branch, `perSiteCheckIds` entry after `check-link-payload`; halt `CheckResultHalt('UNREACHED_PAGE')` (D2).
- `.claude/skills/test-audit-satellite-network/scripts/check-reachability.ts` — new `runCli` wrapper.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — checks-table row.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `siteNav` helper + nav coverage on every generated/bespoke audited dist write (D5).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `SITE_PACKAGE_REACHABILITY` violation per unreached route in `checkPackagePagesRender` (D3).
- `.claude/skills/_shared/scripts/check-site-design.ts` — header comment names the rule.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `homeTargets` + omitted-section-root repair block deleted (D4).
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — selection-rule bullet + "verify additionally flags" clause deleted (D4).
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` — mirrored bullet deleted (D4, found by U3's sweep).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` + `subroutines/repairs/site-design-repair.md` + `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_REACHABILITY` rule line in the shared rules block (D4 doc sentence).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1..4}/07-build/dist/**/*.html` — missing sitemap routes appended inside each page's `<nav aria-label="Site">` (D6).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md` + `chrome.json` — `## Site pages` body links + nav_routes/nav_labels expanded to all indexable routes except `/helpful-resources` (D7; nav keeps the omission so the committed negative case names it).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `appendSitePagesCoverage` in `reconcileSiteContent` (home page links every sitemap route; replaces the plan's `canChrome nav_routes` clause — see mismatch below).
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — coverage re-run after the photo lane's mutations.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` — recaptured site-1 (twice: leaf inputs, then all three states on rebased inputs).
- `package.json` — `check-site-design-reachability.test.ts` added to `test:homepage-design`.

## Worker returns folded in

- U1 `d51411e8a6` (picked `301d7abb58`/rebased `30a1f525a7`): evaluator + check + fixture nav; 213/213 cases green; reported AC6 mismatch — `writeFabricatedHeldSite`/`At` named in my brief live in U4's owned file / don't exist; corrected by routing them to U4.
- U3 `d3796d25bb` (picked `87619940f7`/rebased `087eef1e47`): block + instruction deletions incl. `repair-chrome.md` mirror; 71/71 green.
- U2 `167b1bcc60` (picked `8623e7f1c3`/rebased `8709ba30f2`): save-check wiring + docs; M1 (test premise vs fixture) resolved by U4's fixture change — negative case strips body links so `/helpful-resources` is named, positive case adds the footer link; M2 (no `nav_routes` statement in site-design.md) accepted — rule sentence added to the rules block instead.
- U4 `132b7aa125` (picked `a0f313d681`/rebased `12a8b9f4ca`): dist patch, seed links, `appendSitePagesCoverage`; reported `canChrome nav_routes` clause unimplementable (pooled renderers halt on labels beyond sectionRoots; pin lands after chrome write) — replaced by home-page body coverage, accepted as the equivalent mechanism.
- U5 `a03a942f3e` (picked `0f22ac8f61`, then superseded by `edc93e52e6` after the rebase moved all evidence keys): recapture, `live=[site-1]` then `live=[site-1,site-2,site-2-repair]` post-rebase; suite green.

## Commands and results

- `check c1-save-check-final: 0` `check-c1-save-check-final-1793273134929-3582357.log` — `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`, 2/2 pass on `edc93e52e6`. Criterion 1.
- `check c2-c3-audit-final: 0` `check-c2-c3-audit-final-1793273135412-3582501.log` — `bun .../run-fixtures.ts --only reachability`, all 6 reachability cases pass on `edc93e52e6`. Criteria 2–3.
- `check c4-verify-network-final: 0` `check-c4-verify-network-final-1793273138358-3583282.log` — `bun test .../verify-network.test.ts -t "nav_routes omission..."`, 1/1 pass on `edc93e52e6`. Criterion 4.
- `check final-audit-suite: 0` `check-final-audit-suite-1793272183967-2858344.log` — `bun run test:audit-satellite-network`, 213/213 + 81/81 (minutes; ~5 min wall).
- `check fixture-network-rebased: 0` `check-fixture-network-rebased-1793273126974-3571848.log` — `timeout --signal=KILL 75s bun .../run-fixture-network.ts`, all steps green on `edc93e52e6` (seconds, ~13 s).
- `check final-content-tests: 0` `check-final-content-tests-1793272221858-2931464.log` — `bun test ./.claude/skills/write-satellite-content/test/`, 470/470 (~14 s).
- `check design-instructions-rerun: 0` `check-design-instructions-rerun-1793272285780-2955070.log` — `test:homepage-design` file list, 94/94 (~13 s).
- `check capture-refresh-2: 0` `check-capture-refresh-2-1793273109119-3287741.log` — `bun run chain-evidence:capture` on rebased inputs (minutes; ~7 min wall), `live=[site-1,site-2,site-2-repair]`.
- `akrogon verify` — `verify leaf edc93e52e6: green` (cheap set incl. `test:satellite-fixture-network`, typechecks; minutes).
- Worker-kept checks: `check u1-reachability-cases: 0`, `check u1-dilutor: 0`, `check u1-typecheck: 0`, `check u1-audit-fixtures-2: 0`, `check u3-verify-network: 0`, `check u2-typecheck: 0`, `check u4-render-sites: 0`, `check u4-audit-report: 0`, `check u5-capture: 0`, `check u5-fixture-network: 0` — logs under `implementation/check-u*-*-.log`.

## Criterion proofs

- C1: `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` — green on `edc93e52e6` (exit 1 naming `/helpful-resources` on the link-stripped stage, exit 0 with the chrome footer link).
- C2: `run-fixtures.ts --only reachability` — `check-reachability` halts `UNREACHED_PAGE` naming `/page-3`, same site passes once linked; green on `edc93e52e6`.
- C3: same command — isolated pair reported, spellings/foreign-origin/noindex-404 cases pass; green on `edc93e52e6`.
- C4: `verify-network.test.ts -t "nav_routes omission the home body does not link"` — zero chrome repairs; green on `edc93e52e6`.

## Refresh record

Refresh 1: prior base `06df22700d`, prior head `7b4dda7169` → rebased onto `ff57722f3b`, clean.
Refresh 2 (post-implement): prior head `edc93e52e` pre-image → base `0d3236aebd` (main moved: `menu-photo-release` + `site-capture` root-route fix). Conflict on `audit-evidence/manifest.json` resolved by taking my capture then recapturing on merged inputs (`chain-evidence:capture` run 2, all three states live); `RENDERER_VERSION` moved 1.13.0→1.13.1 upstream, making a fresh capture mandatory anyway.

## In-flight failures and repairs

- `test:homepage-design` red after wave 2: `SITE_PACKAGE_RULES` and `site-design-repair.md` missed the new rule line (U2 edited only `site-design.md`). Cause in the leaf diff; fixed in `51fcf28a1e`, rerun green.
- `capture-refresh` run 1: `CHAIN_FONT_REFUSED … cdp_timeout Target.getTargets` (blepsis CDP flake, `retryable:true`), no code cause; run 2 green — recorded, not filed.
- `u1-audit-fixtures` run 1 red (nav anchors missing `text-role-link`, tripping contrast rule); worker fixed `siteNav`, run 2 green — worker-internal repair.

## check.fix pass (2026-10-29, after red merge)

Rejected run: `akrogon verify --attempt 727b01cf-bf50-4fa5-b387-64d79d10601f` on rebased head `97cd1e559f` (base `7ecb37d31d`), failing `record-expectations.ts` (F4) and `photo-gate.test.ts` criterion 4 (F5); recorded command and output in `review-B.md` merge entry.

- F4 reproduction: `check fixa-f4-repro: 1` `check-fixa-f4-repro-1793275995116-1324191.log` — every frozen version + source drift mismatch on site-1.
- F4 repair `f7fd13bd59`: coverage hoisted out of `reconcileSiteContent` into `coverSiteLinkGraph`, applied by `buildFixtureSites` unless `coverReachability=false`; repro seeds pass false, scenario clones re-cover post-clone, `seedPackageSites` restores pinned recorded `chrome.json`/`home.md` (`seed-pins/`, byte-copies of the base seed files the expectations were recorded on). `check fixa-f4-green: 0` `check-fixa-f4-green-1793276111703-1341789.log` — all versions + source drift + both scenarios pass.
- F5 reproduction: full-file run `check fixa-f5-file-repro: 1` `check-fixa-f5-file-repro-1793276015905-1327125.log` — criterion 4 fails `unreached: ["/thank-you-extra"]` (filtered `-t` run passes because the injection is a cross-test sitemap mutation).
- F5 repair `f7fd13bd59`: injected `thank-you-extra` carries `noindex: true` matching every real `thank_you` row. `check fixa-f5-green: 0` `check-fixa-f5-green-1793276122266-1376810.log` — 27/27 pass.
- Refresh: none needed — head already contained `origin/main` tip (`7ecb37d31d`); `akrogon verify` green at `f7fd13bd59`.
- Criterion proofs: B's `repair-b-c1/c2-c3/c4` greens at `13a4c43896` unaffected by this repair (fixture/test-machinery changes only).

## check.fix pass 2 (2026-10-29, F6 merge flake)

Rejected run: `akrogon verify --attempt 4bcce633` on head `f7fd13bd59` (base `7ecb37d31d`). First run failed `fixture scroll-reveal` (`hero/bar-fill` opacity end 0.25 vs 1); the unchanged-head retry passed that case and failed `fixture interaction-triggered` (`faq/open` opacity end 0 vs 1) — different expected-pass case each run, same head, leaf touches no `dev-build-astro` surface. `--known-red` comparison: base green, head fail — not a base red.

Reproducing command (narrowest from the rejected run): `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`.

- Rerun on the rejected head: `check fixa-f6-repro: 0` `check-fixa-f6-repro-1793277262185-1977035.log` — full self-test PASS including both previously-failed scenarios.
- No repair needed (green narrow rerun); the parity self-test's expected-pass cases are timing-flaky under the merge environment — outside this leaf's surfaces, no code change made or warranted.
- Receipt: `akrogon verify` green at `f7fd13bd59` stands (worktree unchanged).

## Known limitations / unverified criteria

- `check-reachability` `details.routes_checked` counts walked dist routes (`htmlByRoute.size`), mirroring `check-link-payload`'s count field.
- Review-network `page.html` overrides keep case-authored HTML without nav (those dists are not audited by `check-reachability`).
- `framework:verify` (merge suite) not run — merge-only per config; the leaf's own suites all green.
- No unverified done-criteria.
