# Implementation report: production-compare

Mode: delegated (`implement: subagents`; wave 1 held 2 units). Wave 1: U1+U2 parallel. Wave 2: U3. U4 (integration validation) ran as A inline because its failure triage crosses unit boundaries and workers may not edit tests or write product fixes outside their unit.

## Outcome

Pass ends `failed`: done-criterion 1's proof (`bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` green) cannot be shown within the leaf's owned surfaces. Evidence and blocker fields below.

## Base and head

- Head: `4fa9a61904` (committed, worktree clean)
- Refresh 1 (before wave 1): fetched, rebased from `origin/main` 22-behind/1-ahead onto `b7b3010176`, leaf test commit replayed cleanly as `2d1cebab17`.
- Refresh 2 (after wave 2): fetch ok, main had moved 8 commits (peer-capture-freshness leaf); rebased the 7 leaf commits onto `d49723a83f` cleanly. Prior base `b7b3010176`, new base `d49723a83f`; prior head `8724a710b5`, new head `4fa9a61904`. AKROGON_BASE printed `b7b3010176` before the rebase; the new base is the current `origin/main` tip. The moved commits touch no file this leaf owns (no interference).
- Final-head proof runs below are on `4fa9a61904`; wave-time runs cite the pre-rebase shas as recorded.

## Worker budget records

The U1–U3 worker launches are LLM runs through `akrogon run-check` with `timeout 2400` (40 minutes) as the budget stop in the command. Reason for 40 minutes: U2's surface (production serve + compare machinery) was the largest unit with an unknown-but-bounded edit set; U1 was small; 40 minutes is far above any observed worker duration in this repo's history while still bounding a stuck session. Actual wall times: U1 1m54s, U2 17m31s, U3 11m57s (the write-profile suite itself takes minutes per run).

- U1 command: `akrogon run-check --name u1-kit-tailwind -- timeout 2400 pi --model devin/swe-2-1-max --thinking high -a -p --no-session --exclude-tools request_user_input <brief-1 prompt>` — exit 0, `check u1-kit-tailwind: 0 implementation/check-u1-kit-tailwind-1795894406889-1385610.log`, commit `daa50d4021` → cherry-picked as `5fbda898f5`.
- U2 command: same shape, `--name u2-compare-machinery`, brief-2 — exit 0, `check u2-compare-machinery: 0 implementation/check-u2-compare-machinery-1795895343393-1385611.log`, commit `15cc6b20b7` → cherry-picked as `4e99cc293c`.
- U3 command: same shape, `--name u3-write-profile`, brief-3 — exit 0, `check u3-write-profile: 0 implementation/check-u3-write-profile-1795896145366-1903199.log`, commit `050421309f` → cherry-picked.

Worker worktrees `production-compare-u1/-u2/-u3` all removed after clean-tree verification.

## Mismatches returned and resolved

M1 (U2): three pre-existing tests in `test/unit/compare.test.ts` (`dev nodes strip but real diffs still mismatch`, `island runtime on deployed side only still passes`, `island runtime on both sides still passes`) pin exactly the dev-era mechanisms the design-locked decisions D3/D5 delete — a planning miss, plan.md `## Implementation notes` records the correction. Resolved under the test-writing rule: A deleted the three tests and their unused constants in commit `81560083dd` with the `Test-Change:` trailer. After the correction `compare.test.ts` is fully green: 24 pass, 0 fail.

M2 (U3): the plan-time input-side assertion in `write-profile.test.ts` pinned the exact inline string `'<script type="module">'`, but the real build externalizes hoisted module scripts into src chunks (the plan's own D6a build fact). Corrected under the test-writing rule with a cited real source in commit `7beade3408` (`Test-Change:` trailer): the assertion now matches inline or src form, preserving the input-side proof. After the correction `write-profile.test.ts` is fully green: 62 pass, 0 fail, run on head `7beade3408`, 46.3s wall.

## Changed files and reasons

Wave 1, U1 (`5fbda898f5`): `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` (EMDASH_BASELINE tailwindcss/tailwindcssVite at 4.3.3, D8), `kit/emdash/pattern-emdash-astro-config.mjs` (tailwindcss import + vite plugins block copied verbatim from the static template), `kit/emdash/pattern-package.emdash.json` (dependency entries), `test/emdash-kit/site/astro.config.mjs` + `site/package.json` (faithful e2e copies).

Wave 1, U2 (`4e99cc293c`): `scripts/lib/normalize.ts` (D5: stripDevNodes deleted whole), `test/unit/normalize.test.ts` (D5: 8 tests whose only subject was the deleted rules, Test-Change trailer by the worker), `scripts/lib/compare.ts` (D4 css aspect capture+check, D11 module chunk content keying, D3 banner strip + motion-marker heuristic deletion), `dev-build-astro/kit/emdash/local-dev.ts` (D1 `startProductionEmDash`: port-first, wrangler.local.jsonc write, astro build with SITE/EMDASH_LOCAL_WRANGLER_CONFIG, detached wrangler dev process group, readiness on HTTP answer, stop kills group, failures naming command/project/origin/deadline/log), `scripts/crawl-compare.ts` (D2: production serve switch, `.css` content type).

A corrections: `81560083dd` (M1), `7beade3408` (M2), `8724a710b5` (fixture canonical correction, see below).

Wave 2, U3 (cherry-picked): `scripts/write-profile.ts` (D9 extractLayoutMarkup skips type=module scripts + island runtime + loader stubs; D8 package merge writes baseline tailwind only when absent, keeps project's own verbatim).

Fixture canonical correction (`8724a710b5`, A, in-pass discovery): the rebuilt dist trees showed canonicals `https://fixture-static.test/index.html` and `/about.html` because Astro 7.3.3 exposes output file paths in `Astro.url.pathname` under `format: 'file'`. The kit's own `pattern-page-url.ts` exists for exactly this (pattern-layout-template.astro uses it) and is now copied into all three fixture sources; dists rebuilt. Verified on the real build output before commit.

## Commands run and results

- `check u1-kit-tailwind: 0 implementation/check-u1-kit-tailwind-1795894406889-1385610.log` — baseline.test.ts 11 pass 0 fail (was 4 fail at red time).
- `check u2-compare-machinery: 0 implementation/check-u2-compare-machinery-1795895343393-1385611.log` — capture.test.ts 4 pass 0 fail (both planned css capture reds green); compare.test.ts 24 pass 3 fail pre-correction with all planned reds green (2 css aspect, both d11 cases incl. the previously vacuous differ case now passing for the right reason); normalize.test.ts 11 pass 0 fail.
- `check u3-write-profile: 0 implementation/check-u3-write-profile-1795896145366-1903199.log` — both package-merge tests green; layout-capture test red only on its wrong input-side assertion (M2).
- `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` on `81560083dd`: 24 pass 0 fail.
- `check c3-write-profile-capture: 0 implementation/check-c3-write-profile-capture-1795898543953-2986087.log` — write-profile.test.ts 62 pass 0 fail on final head `4fa9a61904` (~2min wall). Criterion 3 proven green.
- `check c4-baseline-tailwind: 0 implementation/check-c4-baseline-tailwind-1795898503305-2985983.log` — baseline.test.ts 11 pass 0 fail on final head. Criterion 4 proven green.
- `check c2-compare-css: 0 implementation/check-c2-compare-css-1795898483547-2883741.log` — compare/capture/normalize suites green on final head (39 pass 0 fail across the three). Criterion 2's css aspect units proven green.
- `check c1-crawl-compare: 1 implementation/check-c1-crawl-compare-1795898703833-3001363.log` — 3 pass, 5 fail on final head `4fa9a61904`: `crawl-compare crawls local and --base-url on a filled project`, `each served route carries its own static JSON-LD and no other`, `crawled pages carry production social tags and dist-emdash holds the served card bytes`, `crawl-compare exits TEXT_NOT_ON_STATIC with priority and still writes files`, `two same-sized images swapped fails image-digest`. Failure analysis below.
- One `akrogon run-check` attempt for c2 printed no `check` line (the shell command hit its own 200s tool timeout during `bun install` under host load before the run started — no capture pair exists because the run never began; process discovery showed no abandoned c2 process). The identical command rerun green is the recorded check above.

## Integration failure analysis (the blocker)

Manual chain reproduction (write-profile → build-seed → fill-local → crawl-compare, all exit 0 except the compare) plus direct database reads established, in order:

F1. Conversion-chain content loss, pre-existing on the leaf's own base: seeded EmDash blocks drop `body` and nested `blocks` from `body_prose` sections, all of `client_gallery`'s images/items, and every `cta` heading. Reproduced byte-identically on a pristine worktree of base `b7b3010176` (unmodified fixture, unmodified chain), so nothing in this leaf caused it. The mechanism: `mapRowFields` in `scripts/lib/offer-content.ts` copies only fields the kit block-map row declares; the `body-prose` row declares no `body`/`blocks`, the `cta` row declares `heading` while fixture data and components use `headline`, and the `client-gallery` row declares `photos[]` while fixture data uses `images`/`items`. Fitting the fixture to the contract is possible for prose but the gallery's media-pipeline shape (`swapGalleryImages` test expectations, pre-existing, red on base) has no contract-correct realization in evidence — `photos[].src` is type `string`, not `image`, so repeater-carried images are never tracked for media upload. Fixing any of this means editing `offer-content.ts`, `block-mapping.ts` or the kit `block-map.json` — none owned by this leaf (owned list in design.md `## Leaf architecture`). Open unverified intake already on file: #941 (exactly this headings/empty-h2 observation), #944 (client-gallery image drop), #943 (the block-map drift family). The sibling leaf `seed-fits-emdash` (same epic, in implement by another seat) covers schema labels/slug/supports only — its committed fixes do not touch this loss.

F2. Island comparison noise, new defect filed this pass as Tamdoma/tamdoma-framework#947: with the database hand-patched to full content parity (debug project `/tmp/cc-debug`, patching only what F1 drops), every content aspect compared equal and `navigation` still mismatched solely because `<astro-island>` elements carry random per-build `uid` attributes and per-build hashed `component-url`/`renderer-url` chunk paths. A probe canonicalizing those two noise classes made all three nav blocks byte-equal. This defect is inside the leaf's owned surfaces (`compare.ts`/`normalize.ts`) but was not repaired because the pass ends here: with F1 unfixable in-leaf, the criterion cannot green regardless, and the repair would also require unplanned test work the protocol reserves for a properly scoped pass.

F3. The five failing integration tests (`crawl-compare crawls local and --base-url`, `each served route carries its own static JSON-LD`, `crawled pages carry production social tags`, `crawl-compare exits TEXT_NOT_ON_STATIC`, `two same-sized images swapped`) all fail downstream of F1: the compare exits COMPARE_MISMATCH on headings before any later aspect runs, and `swapGalleryImages` finds zero `media_path` keys because gallery data never reaches the seed. The negative tests fail only because the wrong mismatch fires first.

Positive findings the failure analysis also produced: the production serve works end-to-end (wrangler dev over the built worker serves all routes; the manual chain crawled it repeatedly); the canonical fix holds (`/` and `/about` canonicals now match); the compare's ordering, report writing and aspect coverage behave as designed — it detected real content loss precisely, which is its purpose.

## Unverified criteria

- Criterion 1 (`crawl-compare.test.ts` passes fully; crawls never hold astro dev output): the production-serve half is verified in the unit and manual runs (no astro dev process starts; `.astro/dev.json` absence logic unexercised in the suite because the suite never gets past F1). The full-suite green is blocked per above.
- Criterion 2 (`convert-fit.test.ts` passes fully): not rerun this pass; convert-fit was green serially at plan time and no convert-fit-owned file changed, but no fresh run on the final head exists.
- Criterion 5 (verification-gates.json version shape): verified at plan-time red/green boundary in unit tests; no integration rerun.

## Known limitations

- startProductionEmDash is proven end-to-end only through the manual debug chain and the integration suite's partial progress, not through a green suite.
- U2's known limitation stands: the css defined-scan unescapes CSS text then regex-matches with a name-terminator lookahead, so escaped decimal class names can read as class chains (ponytail comment in compare.ts).
- `.emdash/wrangler-dev.log` is shared by build and wrangler output.

## Intake filed this pass

- Tamdoma/tamdoma-framework#947 — island uid/hash normalization noise in crawl-compare (lifecycle filing, base-judged defect).

## Blocker record for the failed stop

- Input: done-criterion 1 of the production-compare leaf (`plan.md` criteria, brief contract exit 0 green crawls).
- Attempted operation: prove `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` green on the committed head.
- Error: `check c1-crawl-compare: 1 implementation/check-c1-crawl-compare-1795898703833-3001363.log` — 5 of 8 tests red on final head `4fa9a61904`, all downstream of conversion-chain content loss reproduced on the pre-rebase base (`b7b3010176`, pristine worktree, identical DB block content; the 8 newer main commits are a different leaf's surface).
- Owner/scope missing: the conversion fill chain — `scripts/lib/offer-content.ts` (`mapRowFields`/`mapRepeaterItems`), `scripts/lib/block-mapping.ts`, `dev-build-astro/kit/emdash/block-map.json`, and the gallery media pipeline — none in the leaf's owned surfaces. Open intake: #941, #944, #943, and new #947.
- Exact operator action: decide the disposition of the conversion-chain content-fidelity gap — expand the seed-fit family's scope (the natural owner, already in flight as `seed-fits-emdash` plus intake #941/#944/#943) or chart a new leaf — and re-plan production-compare's integration proof against it; the compare machinery itself is implemented and green at unit level.


---

# Retry pass (second implement pass) — resolution record

The first pass ended `failed` on criterion 1 with the operator decision recorded above. The retry pass was authorized to repair in-branch under the plan's risk R2 ("implement must fix in-branch"). It landed the disposition the blocker record asked for: the conversion-chain content-fidelity gap, the island comparison noise, and three further defects discovered only at integration depth — all inside this leaf's implementation, since the leaf owns the proof that exposes them and no other leaf covered them.

## Retry-pass worker budgets

Two launches ran through `akrogon run-check`, one Pi session per worker and a 40-minute outer timeout per session. The 40-minute bound matched the first wave. U4 ran the seed and route-bucket suites and a scratch conversion. U5 ran the compare, capture and normalize suites. The earlier U2 run took over 17 minutes, so the shared limit left room for implementation and verification. This rationale was reconstructed in review from the recorded limit, earlier timings and the two sub-briefs.

- U4 used `akrogon run-check --name u4-chain-contract -- timeout 2400 pi --model devin/swe-2-1-max --thinking high -a -p --no-session --exclude-tools request_user_input "<brief-4 prompt>"`. One session, 459.078 s, exit 0. Run `cfed67a8-0d67-4ad7-a197-582d6d2e4420`, kept log `check-u4-chain-contract-1795901021889-3726563.log`.
- U5 used `akrogon run-check --name u5-island-compare -- timeout 2400 pi --model devin/swe-2-1-max --thinking high -a -p --no-session --exclude-tools request_user_input "<brief-5 prompt>"`. One session, 325.572 s, exit 0. Run `8208970b-3c40-487c-8e52-b4fb95707605`, kept log `check-u5-island-compare-1795900888387-3726564.log`.

## Retry pass commits (cherry-picks first, then A in-branch)

- `44a13ee4de` (U4 worker): cta/headline, body-prose body+blocks, client-gallery items/images declared in block-map.json — the F1 repair surface.
- `d6a2bf4391` (U5 worker): island uid stripping in normalize, hashed asset content keying in capture — the #947 repair.
- `8c2f0ecc7f` (A, in-branch under R2): module script graph fingerprints (literals + identifier names over the recursive import graph, linkage excluded) replacing byte/content-hash keys after proving byte equality impossible across bundle shapes; hero body field row addition with red-first build-seed assertion; `NODE_ENV=production` forced in the startProductionEmDash build env after proving `bun test` leaks `NODE_ENV=test` and svelte compiles dev metadata into island chunks.
- `5e48c541d8` (A): simple-banner fixture 404 wiring script moved from head to body — the placement inconsistency the region-aware capture correctly refused; the fixture, not the capture, was wrong.
- `14099dada0` (A): the U4/U5-era block-map edits moved into SECTION_SHAPE_VOCABULARY + generate-emdash-block-map.ts after discovering block-map.json is generated (the golden test caught the drift). The regenerated JSON is byte-identical to the hand-applied version, validating the semantic choices. cta carries `headline` AND `heading` — the pure rename broke buffalo-snapshot's composition-authored cta-banner sections (`heading`), and conversion data uses `headline`, so both stay declared. en/hr label catalogs completed. block-map shape rule documents the body-prose.blocks exception.

## Fidelity and noise defects resolved this pass

- F1 (conversion-chain content loss) — fixed at the contract root: build-seed.test.ts is 19/19 including the new verbatim hero-body carry assertion, and the full integration chain carries every fixture content shape.
- F2/#947 (island uid noise) — fixed (U5); uid differences no longer mismatch, SSR content differences still do (unit tests).
- F4 (new): module script comparison across divergent bundle shapes — the same hoisted script emits as external bootstrap-plus-imports chunks on the static build (two importers) and as one inline self-contained body on the EmDash build (one importer), with constant-propagation folding differing per shape. Byte equality is impossible by construction; comparison now keys by graph fingerprints. Red-first unit repro in compare.test.ts.
- F5 (new): island chunks compiled with svelte dev metadata under `bun test` because `NODE_ENV=test` leaked into the production build. startProductionEmDash forces `NODE_ENV=production`.
- F6 (new): the main fixture 404 lacked the action-bar markup the kit layout renders on every route; added inline (the fit gate rejects component imports in replaced files).
- F7 (new): the banner fixture 404 carried the consent wiring in head while layout pages carry it in body; region-inconsistent capture is correct behavior, fixture corrected.

## Final-head proof results (head `14099dada0`)

- `check c1-final-head: 0` — crawl-compare.test.ts 8 pass 0 fail. Criterion 1 green.
- `check c2-final-head: 0` — compare/capture/normalize units 45 pass 0 fail. Criterion 2 green.
- `check c3-final-head: 0` — write-profile.test.ts 62 pass 0 fail (one earlier 120s timeout rerun green per the retry rule). Criterion 3 green.
- `check c4-final-head: 0` — baseline.test.ts + block-map.test.ts green. Criterion 4 green.
- `check c5-build-seed-final: 0` — build-seed.test.ts 19 pass 0 fail.
- `check c6-final-head: 0` — simple-banner.test.ts 1 pass 0 fail (full chain plus all 16 gates).
- `akrogon verify` on `14099dada0`: `verify leaf 14099dada00b32d9589b1bd0d104c046ff939fd1: green` (setup 0, cheap 0).
- Regression blast radius checked green: buffalo-snapshot 20/20, design-create-compositions 29/29, emdash-kit adapters, fixture-structure.

## Manual end-to-end evidence

The manual chain in /tmp/cc-v4 (write-profile → build-seed → fill-local → social-card → crawl-compare) exits `crawl-compare: ok routes=7 issues=0`; the banner chain in /tmp/banner-v2 exits `ok routes=3 issues=0`.

## Known limitations carried forward

- Module script fingerprints key on literals plus identifier names; a script differing only in minified-local variable names or numeric constants with no string content fingerprints equal. Accepted and documented in compare.ts comments.
- Nested chunk fetch failure during fingerprinting contributes nothing (ponytail comment in compare.ts).
- pure-linkage scripts (no literals, no member names) fingerprint to the empty hash — collision only with other content-free scripts.

## Blocker resolution

The operator-decision blocker from the first pass is resolved in-leaf: the conversion content-fidelity gap was repaired at the contract root inside this pass, criterion 1 is green on the committed head, and no scope expansion or new leaf is needed. Intake #941/#944/#943 are closed by demonstration: their exact failure shapes now pass end-to-end. Intake #947 is likewise repaired and green.


## Refresh records

- Pass-start rebase (before first unit): prior base `b7b3010176`-era, new base `26ba0e32c29a844bced160e4be26f6ecc5007d78`; heads rewritten per the first-pass sha map above.
- End-pass refresh (before phase move, required because main advanced during the pass): prior base `26ba0e32c29a844bced160e4be26f6ecc5007d78`, new base `70c01326cbb16d13cc188727123c3522e10bd737`; prior head `85d05ef3b4`, new head `480ace974f`. The rebase replayed all 15 leaf commits clean with no conflicts. The 259-file overlap reported by a naive stale-merge-base diff was an artifact of main's own motion; the true leaf delta (`origin/main..HEAD`) is the 15 leaf-owned commits with no semantic overlap with main's new commits. All criterion proofs rerun green on the rebased head:
  - `check c1-rebased: 0` (8 pass 0 fail), `check c2-rebased: 0`, `check c3-rebased: 0`, `check c4-rebased: 0`, `check c5-rebased: 0`, `check c6-rebased: 0`.
- Two citation-only empty commits (`b3790209a4`, `480ace974f`) carry the Test-Change trailers the first pass's fixture commits lacked, citing the real build output per the test-writing rule.

- Final citation pass: a third empty commit `7b657d85a5` carries the citations for 11 remaining dist pages the first pass rebuilt without trailers. The leaf moved to `check.review` on head `7b657d85a5` with `verify leaf 480ace974f: green` and all criterion proofs green (`c1-rebased` through `c6-rebased`, all exit 0).


---

# check.fix pass — repair of review-B handed findings (F1, F2, F3, F6)

Review input: `review-B.md` 2026-11-29 check.repair `Handed to A` (F1 snapshot asset URLs, F2 motion-threshold fingerprints, F3 fractional class masking, F6 root-routes crawl red on the mapped offer). F4/F5 were repaired by B. No operator actions open.

Prior reviewed base `70c01326cbb1`, prior reviewed head `7b657d85a5`. This pass handed-off base `6c96e32c85d0`, final head `1ce28fef9105`. Two refreshes landed during the pass: first onto `e07eb178a2` (mid-pass), final onto `6c96e32c85d0` before proofs; both rebases replayed clean with no conflicts. Main's delta between the two (`e07eb178a2..6c96e32c85d0`) touches none of the leaf's proof inputs; the final-head reruns below stand regardless.

## Repairs

- F1 (`4cfa4842ea` pre-rebase, rebased in final head): `capturePage` returns the served bytes verbatim in `html` and emits the asset-keyed variant as `keyedHtml`; `comparePages` reads `keyedHtml`, crawl-compare's snapshots keep real `/_astro/` URLs. Regression: the crawl test asserts `dist-emdash/index.html` keeps real asset references and no `asset:` keys. Red repro committed in `21a9479081` before the fix.
- F2 (`965232e1f2`, plus type repair `79fa59579c` this pass): module fingerprints walk the babel AST and carry string/template/regex/numeric literals plus member-access and global-surface names, linkage excluded. The numeric-literal inclusion is what catches the 0.1 → 0.9 motion threshold change over the fixture's real emitted chunk pair (red repro in `79ebe2ce6e`, positive control clean). The babel `ExportNamedDeclaration.source` optional-typing miss surfaced in `akrogon verify`'s skills:typecheck; fixed in one line, units green after.
- F3 (`a74bab6211`): `classDefinedInCss` matches raw selector tokens and unescapes each token before exact comparison, so `.py-1\.5` reads as `py-1.5` and never satisfies `py-1` (red repro in `5514c1cc3c`).
- F6 (`588efa19c7` input repair, `7f4e4aa2dd` collateral input correction, rebased as `7246adcc2d`/`7f4e4aa2dd`-era): analysis changed the repair target. The root-routes fixture's `.page-map.json` carried a `/spring-sale` row since the fixture's first commit; a static page map can never carry an offer row in a real conversion — `OFFER_URL_TAKEN` refuses any site with a page at the offer URL, so offers are conversion additions with no approved static counterpart by construction — and no conversion consumer reads the row (`buildOfferEntry` reads the offer data path directly; `scanRuleBuilt` matches by slug). The compare's TEXT_NOT_ON_STATIC on the row was correct behavior over an incoherent input. Repair: row removed from both page-map copies; the four no-offer build-seed test uses strip the offer composition input (a no-offer conversion never carries offer handoff input); the regression test's comment corrected. No product code changed. The interrupted-pass product edit (skipping offer rows in crawl-compare) was discarded as dead-in-production machinery that weakens the comparator.

## Commands and results (final head `1ce28fef9105` unless noted)

- `check f6-root-routes-crawl: 0 implementation/check-f6-root-routes-crawl-1795940271678-1646342.log` — the F6 regression (write-profile → build-seed → fill-local → social-card → crawl-compare over fixture-root-routes with `--offer-slug spring-sale`) green, 28.8 s, on the pre-final base; rerun `check f6-rebased: 0` and the full-suite c1-final run below confirm on the final head.
- `check c1-final: 0 implementation/check-c1-final-1795942559511-3266384.log` — crawl-compare.test.ts 9/9 in 193.8 s. Criteria 1 and 3's production-side counts green, including the F1 saved-route assertions and the F6 regression test.
- `check c3-final: 0 implementation/check-c3-final-1795942414230-3266386.log` — write-profile.test.ts 62/62 in 48.5 s. Criterion 3 green.
- `check c4-final: 0 implementation/check-c4-final-1795942574314-3292895.log` — baseline.test.ts + block-map.test.ts 21/21. Criterion 4 green.
- `check units-final: 0 implementation/check-units-final-1795942340299-3261972.log` — compare/capture/normalize 47/47. Criterion 2 green including the F1–F3 regression cases.
- `check c5-final: 0 implementation/check-c5-final-1795942360446-3261974.log` — build-seed.test.ts 19/19 in 20.3 s.
- `check c6-final: 0 implementation/check-c6-final-1795942401513-3266388.log` — simple-banner.test.ts 1/1 in 35.8 s.
- Blast radius of the F6 fixture input change: `check buckets-final: 0 implementation/check-buckets-final-1795942347790-3261976.log` (6/6), `check fill-final: 0 implementation/check-fill-final-1795942652307-3292897.log` (4/4 in 78 s), `check served-final: 0 implementation/check-served-final-1795942599056-3292899.log` (9/9), `check convert-fit-f6fix: 0 implementation/check-convert-fit-f6fix-1795942229924-3237182.log` (14/14, pre-final base; scan inputs unchanged on the final head).
- `check f2-fix-typecheck-units: 0 implementation/check-f2-fix-typecheck-units-1795942313216-3258559.log` — compare units 30/30 after the type repair.
- `akrogon verify` on `1ce28fef9105`: `verify leaf 1ce28fef9105801abec3c7b7d3c38b298ae8661b: green` (setup 0, cheap 0). The first verify attempt was red only on skills:typecheck TS18048 in compare.ts (the F2 AST walk's optional `source` read), repaired in `79fa59579c` and re-verified green.

## Test-change notes for the pass

F1–F3 red repros committed before their fixes with realistic sources cited (the real crawl's snapshot write; the fixture's real emitted chunk pair with the demonstrated threshold substitution; the pinned Tailwind compiler's actual emitted selectors). F6's repro was committed before the input repair; the input correction and the no-offer test input corrections carry conversion-input citations. No existing expectation changed in any test beyond the F1-contract `keyedHtml` field addition and the corrected regression comment.

## Refresh records for this pass

- Pass-start state: branch 24 ahead / 26 behind; first rebase onto `e07eb178a2` clean (25 commits replayed).
- Mid-pass the working tree held the interrupted session's uncommitted crawl-compare offer-skip edit, discarded before the F6 input repair per the analysis above.
- Final refresh onto `6c96e32c85d0` clean (27 commits replayed) before the proof batch; all proofs above ran after it.

## Known limitations

- The module fingerprint still cannot see behavior encoded only in minified local variable names (unchanged from the implementation record); control-flow-only changes with identical literals and member names fingerprint equal. This is the documented ceiling B accepted by handing the mechanism rather than demanding control-flow equality.


---

# check.fix pass 3 — F7 repair

Review input: `review-B.md` 2026-11-29 `check.repair after F7 review` — sole handed item F7 (unescaped ID suffix swallowed into the class token by the F3 scanner; use the pinned Tailwind selector from `check-review-b-css-id-before-after-1795942945205-3390626.log` and keep the fractional test).

Prior reviewed base/head `6c96e32c85d0`/`1ce28fef9105`. This pass's head `286fd414f71b` on the same base (main did not advance during the pass; refresh up to date at both ends).

## Repair commits

- `dfc734f788` repro: `f7: an unescaped ID suffix does not swallow the scoped class definition` uses the compiler-emitted selector `.\[\&\#main-content\]\:flex#main-content{display:flex}` verbatim from B's probe log, asserts the missing rule reports the class and the present rule passes. `check f7-repro-red: 1 implementation/check-f7-repro-red-1795943473065-3630471.log` — red on the unfixed head (`missing` side returned zero css issues), as required.
- `286fd414f7` fix: `#` joins the token-terminating exclusion set in the scanner regex. An unescaped `#` never continues a class name — real names escape it as `\#`, which the escape alternative already consumes — so this terminates the token exactly where the selector grammar does. `check f7-fixed: 0 implementation/check-f7-fixed-1795943499583-3816536.log` — compare units 31/31 including the f3 fractional and both f7 halves.

## Proofs on final head `286fd414f71b`

- `check units-f7final: 0 implementation/check-units-f7final-1795943507296-3817058.log` — compare/capture/normalize 48/48. Criterion 2 green.
- `check c1-f7final: 0 implementation/check-c1-f7final-1795943728424-3817704.log` — crawl-compare.test.ts 9/9 in 210.3 s. Criteria 1 and 3 green.
- `check c3-f7final: 0 implementation/check-c3-f7final-1795943563995-3817706.log` — write-profile.test.ts 62/62 in 45.9 s.
- `check c4-f7final: 0 implementation/check-c4-f7final-1795943741161-3870561.log` — baseline + block-map 21/21. Criterion 4 green.
- `check c5-f7final: 0 implementation/check-c5-f7final-1795943761107-3870563.log` — build-seed 19/19.
- `check c6-f7final: 0 implementation/check-c6-f7final-1795943555541-3817708.log` — simple-banner 1/1.
- `check buckets-f7final: 0 implementation/check-buckets-f7final-1795943748806-3870565.log` — route-buckets 6/6.
- `akrogon verify` on `286fd414f71b`: `verify leaf 286fd414f71bd11b2a5d06fb47c1f252205d391a: green` (setup 0, cheap 0).

Wall times recorded inline above; all runs through `akrogon run-check` except `akrogon verify` itself.
