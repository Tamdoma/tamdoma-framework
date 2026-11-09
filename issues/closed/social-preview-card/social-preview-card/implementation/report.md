# Implement report: social-preview-card

## Base and head

- Base after refresh: `0e502866b9` (origin/main; prior base `cbc1a8d3ba`, rebase clean, no conflicts).
- Committed head: `5ab6bc4ee3` (9 commits on `social-preview-card`).

## What changed and why

- `.claude/skills/dev-build-astro/scripts/social-card.ts` (new): writes `public/og-image.jpg`, a 1200x630 JPEG under 300KB, site name in `brand.onAccent` on `brand.accent` from tokens (`meta.project` name, `meta.theme_mode` scheme, `--name` override); halts `SOCIAL_CARD_INPUT_MISSING:<input>` (plan D1, D2).
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`: `checkSocialImages(distPath, pages, urlPolicy)` runs in `verifyDist` and `verifyEmdashDist`. Codes `SOCIAL_TAG_MISSING/DUPLICATE/ABSOLUTE/MISMATCH/REMOTE`, `SOCIAL_IMAGE_MISSING/FORMAT/SMALL/LARGE`; noindex checked, 404 exempt (D3, D6).
- `.claude/skills/dev-build-emdash/kit/emdash/pattern-emdash-layout.astro`: unconditional `og:image`/`twitter:image` on every page including 404; `seo.ogImage` wins, else the source layout's declared image (carried as `[DEFAULT_SOCIAL_IMAGE]`), else `/og-image.jpg`; resolved absolute against `[SOCIAL_IMAGE_ORIGIN] → seo.canonical → Astro.url` (D7, refined in plan implementation notes).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`: substitutes `[SOCIAL_IMAGE_ORIGIN]` with the approved static origin and `[DEFAULT_SOCIAL_IMAGE]` with the mined source-layout social image.
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`: collects same-site absolute social image URLs from crawled heads, refetches each from the crawled runtime only, requires ok response whose bytes sharp decodes else `SOCIAL_IMAGE_FETCH_FAILED:<tag URL>` exit 1; writes bytes to `dist-emdash<pathname>` before `.build-origin.json` (D9).
- Docs: `site-media-publish.md` step 5 card command, `convert.md` step 4, `seo-structured-data.md` contract note, both `verification-gates.json` descriptions.
- Test-infra updates (each committed with `Test-Change:` trailer): `crawl-compare.test.ts` setup runs the card script in every conversion pipeline; `simple-banner.test.ts` card step before crawl; `route-fidelity.test.ts` 7 commands + `<design_system_path>`; `crawl-pass` gate fixture social tags + card + `dist-static` origin; `mpa-navigation/public/og-image.jpg`; `test/fixture/public/og-image.jpg` for the spine crawl.

## Units (delegated run)

- U1 (worker): `social-card.ts` + site-media-publish docs — commit `9085ba4d5d` (lane).
- U2 (worker): `checkSocialImages` + verify-sitemap wiring + gates description — `9317fe802b`.
- U3 (worker): layout substitution, write-profile, crawl-compare capture, convert.md, emdash gates json — `60dbe612d3`.
- Briefs: `implementation/brief-{1,2,3}.md`. U3 flagged two consequences: the `[DEFAULT_SOCIAL_IMAGE]` mining (recorded as D7 refinement in plan implementation notes) and unserved-card crawl failures in pre-existing tests (resolved by the test-infra commits above, verified by full-suite green).

## Proofs

- `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test` → check sitemap-shape: 0 (`check-sitemap-shape-1794167603584-3872555.log`, head 5ab6bc4ee3).
- `bun test ./.claude/skills/dev-build-astro/test/social-card.test.ts` → 3/3, check social-card: 0 (`check-social-card-1794167603925-3872750.log`).
- `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` → 11/11, check sitemap-emdash-gate: 0 (`check-sitemap-emdash-gate-1794167604559-3873168.log`).
- `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` → 8/8, check crawl-full: 0 (`check-crawl-full-1794160140818-72068.log`, pre-rebase head; code unchanged by rebase).
- `bun test ./.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts` → 3/3, check run-gates: 0 (`check-run-gates-1794160166157-317061.log`).
- `bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` → 1/1, check simple-banner: 0 (`check-simple-banner-1794160393240-551146.log`).
- `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` → 3/3, check route-fidelity: 0 (`check-route-fidelity-1794164975344-1274807.log`).
- `bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts` → 2/2, check spine: 0 (`check-spine-1794165151374-1549093.log`).
- `bun test --isolate ./.claude/skills/dev-build-emdash/test/` on head `5ab6bc4ee3`: 635/636, check emdash-conversion: 1 (`check-emdash-conversion-1794169373168-3875245.log`). Single red: `served-page-proof.test.ts` "prove passes when new appears and old is gone" — `polls` expected >=3, got 2 (timing assertion); `git diff 0e502866b9...HEAD` touches nothing under `served-page-proof` or `lib/prove`, so retried per protocol: `bun test ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` green 3/3 on the same head (`check-served-page-proof-1794170351540-2457538.log`) → marked **inconsistent**, both logs kept. Prior full run on the pre-rebase head was 636/636 (`check-emdash-conversion-1794167190240-1737975.log`).
- `akrogon verify` on head `5ab6bc4ee3`: green (`check-cheap-1794167600448-3851358.log`).

## Retries

- First full emdash run (`check-emdash-conversion-1794164483668-2706135.log`): 3 reds, all real causes inside the leaf diff, repaired: route-fidelity doc count (convert.md grew to 7 commands), spine fixture missing the card (`SOCIAL_IMAGE_FETCH_FAILED`), crawl-compare hook timeout under `--isolate` contention. Rerun green 636/636; the standalone crawl-compare file also passed in `check-crawl-full`.
- `akrogon verify` first run red on lint in leaf-touched files (`fileURLToPath`, unused import); fixed in `5a32f76ed1`, verify green.

## Known limitations

- Offer routes reuse `getSeoMeta`'s `seo.ogImage` fallback; not separately exercised (recorded in plan notes).
- Card text supports Latin-script names (sharp SVG rasterization).
- The post-rebase `test:emdash-conversion` run had the one inconsistent timing flake recorded above; every leaf-touched path is covered green on head `5ab6bc4ee3` by the targeted proofs and `akrogon verify`.

## check.fix, 2026-11-08 — proof-command correction (F3 handed to A)

- Correction under the plan.synthesis proof-command rule. Old: `bun test .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. New: `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. Reason: bun 1.4.4 treats the hidden-directory path without `./` as a test-name filter, exits 1 with "The following filters did not match any test files" — runner semantics, not product failure (`check repair-b-emdash-gate: 1`, retry same). plan.md criterion-9 row updated; a dated plan implementation note records old/new commands.
- Equivalence guard: corrected command runs the same file — `check emdash-gate-corrected: 0` (`check-emdash-gate-corrected-1794171053458-3003395.log`), 11 pass, 24 assertions, on head `68cfdab366`. Deliberate break (early `return []` in `checkSocialImages`, reverted after the run): `check emdash-gate-break: 1` (`check-emdash-gate-break-1794171057137-3006345.log`), 6 fail / 5 pass — the corrected command still fails when the checker drops findings.
- No code changed by A in this pass; the deliberate break was uncommitted and reverted.

## check.fix, 2026-11-08 — repair for rejected merge attempt f43f3b4e (F4, F5)

- Rejected run `293a5536` red on `68cfdab366` (base `0e502866b9`), command `akrogon verify --attempt …` → `hooks:selftest` failed: 7 deferred-gates-enable cases (`SOCIAL_TAG_MISSING` on the fixture's valid build) + verify-aliases closure (`unwired: social-card.test.ts, social-image-base.test.ts`).
- Reproduction (B's narrow command, exact args): `check merge-integration-red: 1` (`check-merge-integration-red-1794171645323-3655682.log`), 8 fail on `68cfdab366`.
- Repairs (one wave, two workers; briefs `implementation/brief-4.md`, `brief-5.md`):
  - F4 `9093513a2f`: the deferred-gates-enable `build/` fixture carries `og:image`/`twitter:image` `https://example.com/og-image.jpg` on every non-404 page (noindex included) plus a real 1200×630 JPEG; `dist/` decoy untouched. Worker proof `check f4-deferred-gates: 0`, 16/16.
  - F5 `5468ef7e2a`: `test:sitemap-shape` in package.json extended with `bun test --isolate` over both new test files (worker flagged the missing `--isolate`; approved — the closure test requires it). Proofs `check f5-closure: 0`, `check f5-script: 0`.
- Rerun of the reproducing command on repaired head `5468ef7e2a`: `check merge-integration-green: 0` (`check-merge-integration-green-1794171774830-3753847.log`), 45/45 — returns the leaf to review.
- Affected done-criterion proofs: none of the planned proof inputs changed (fixture files outside `verify-sitemap.js` fixtures, package.json script not a proof command); B's repair proofs already cover the touched checker. `akrogon verify` on `5468ef7e2a`: green.
