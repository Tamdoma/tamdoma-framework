# Implementation report: image-delivery

Base: `cd84da88317d8ea41a020832ad63d16d67e81ae1` (origin/main; branch rebased 6b1b05aad → cd84da883 at implement start, fast-forward, no conflicts).
Head: `434f0205c`. Mode: `subagents`, two waves (U1+U2 parallel, then U3). Worker worktrees created at HEAD, cherry-picked, removed.

## Changed files and reasons

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` — `withAlt` emits `src` as `/_image?href=<encoded file route>&w=1920&f=webp` for storageKey records and `/_emdash/api/media/file/` strings (D1).
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro` — `unwrapDeliverySrc` passes the `/_image` `src`'s decoded `href` to core `Image` once; unparseable/other `src` passes through (D2).
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — `CapturedImage` gains `original`/`fetchFailed`/`deliveryFailed`; `capturePage` unwraps same-origin `/_image` srcs to the media-route original for sha1 and probes served bytes for decode; `compareImages` adds `fetchFailed` to `image-digest` and the new `image-delivery` aspect on the EmDash side (D3–D5).
- Fixture byte copies: `site/src/emdash/adapters.ts`, `site/src/components/EmDashImage.astro` (D6).
- Doc lines: `kit/README.md` (pattern-emdash-image + adapters purposes), `kit/quickref.md` (same two lines), `crawl-compare.ts` header (compare-by-original clause). `convert.md` and `dev-build-emdash/kit/quickref.md` needed no change — no served-byte rule line exists there.
- Test surface (plan.synthesis commits): criterion tests, `plain_image` fixture block, seed media, `gallery-2.jpg`, `write-profile --composition-maps` + `locations/[slug].astro` fit repairs (pre-existing breaks). During implement: explicit probe moved to a file route `src` (EmDash dev `remotePatterns` authorize only `/_emdash/api/media/file/**`, so a `/images/` src renders untransformed — the probe's point is an explicit non-adapter src, preserved); gallery markup filter excludes the hero (the `plain_image` block adds imgs sharing the alt prefix).

## Proofs

| Criterion | Command | Commit | Result | Log |
|---|---|---|---|---|
| C1 adapter cases | `bun test adapters.test.ts` | 434f0205c | 16 pass / 0 fail | `check-c1-adapter-1792288342956-1074600.log` |
| C2 delivery + wrapper | `bun run test:e2e:emdash-kit` | 434f0205c | 16 passed (~1.0m) | `check-c2-e2e-1792288946116-1518834.log` |
| C3 crawl + swap | `bun test crawl-compare.test.ts` | ba9a0b2f3 (product-identical) | 4 pass / 0 fail (~145s) | `check-c3-crawl-1792288489257-1074830.log` |
| C4 compare cases | `bun test compare.test.ts` | 434f0205c | 20 pass / 0 fail | `check-c4-compare-1792288343115-1074677.log` |
| checks cheap | `akrogon verify` | 434f0205c | `verify leaf: green` | `check-cheap-1792289155427-1653033.log` |

C3's log also shows the new swap test (`two same-sized images swapped fails image-digest`, 42s) and the `/_image` + encoded-`href` assertions on the crawled page.

## Deliberate breaks (criterion 5), run on a detached scratch worktree, reverted after each

| Break | Command | Result | Log |
|---|---|---|---|
| B1: adapter `src` back to raw file route | `bun test adapters.test.ts` | 2 fail (C1 red) | `check-b1-adapter-red-1792288956596-1559887.log` |
| B1 + fixture copy | `npx playwright test e2e.spec.ts --grep "adapter-fed"` | 1 fail at `pathname === "/_image"` (C2 red) | `check-b1-e2e-red-1792289041543-1589635.log` |
| B2: served-byte sha1 restored | `bun test crawl-compare.test.ts -t "crawls local"` | exit 1 at `expect(result.exitCode).toBe(0)` — rendition bytes never match approved originals (C3 red) | `check-b3-crawl-red2-1792289119759-1639598.log` |
| B3: null-equal digests restored | `bun test compare.test.ts` | `a failed fetch ... is a mismatch` fails (C4 red) | `check-b4-compare-red-1792289122358-1651642.log` |

Note: under B2 the swap test stays green — swapped renditions differ from approved originals under any digest source; the original-unwrap rule is what lets the *correct* run pass.

## Worker returns (folded)

- U1 `e9a30c2b4` → picked `17492fe2a`: adapter + fixture copy; adapters.test.ts 16/16 both runs. Limitation noted: storageKey percent-encoding is encoded twice inside `href` (spec-correct).
- U2 `866daea70` → picked `ef577866f`: compare.ts; compare.test.ts 20/20, capture.test.ts 2/2, direct `tsc --noEmit --strict` clean (compare.ts is outside `skills:typecheck` scope). Limitations: delivery decode uses `sharp(...).metadata()` (header parse; a truncated body with valid header passes); `content-type` ignored; approved-side `deliveryFailed` recorded, never reported (per plan D4).
- U3 `724e1c7b3` → picked `ba9a0b2f3`: wrapper + fixture copy + doc lines; helper check 8/8, adapters.test.ts 16/16, byte-diff empty. Reported gap `new URL` throwing on malformed `src` → fixed on the lane in `8c34ef92f` (try/catch pass-through); `darkVariant` left unwrapped (outside brief).
- A's own fix `8c34ef92f`; test-surface corrections `ef256e2ab`, `434f0205c` with `Test-Change:` trailers.

## Wall times (minutes-sized commands)

crawl-compare suite ~2.4m; e2e suite ~2.3m (failing run) and ~1.0m (green); break runs ~34s/~29s/~38s/~66ms; `akrogon verify` cheap stage within timeout.

## Known limitations / unverified

- `client-acceptance.test.ts` fails on main (same stale `write-profile` call, no `--composition-maps`) — pre-existing, unchanged by this leaf; not in any criterion's proof path.
- The swap-test's `swapped` counter isn't asserted; the test's `image-digest` aspect assertion is the guarantee.
- Deliberate-break B1's e2e run used `--grep "adapter-fed"` on the same spec/config as the full command (the file's own runner); the green run used the full `test:e2e:emdash-kit`.
- `merge_checks` not run — reserved for merge per plan.

## check.fix pass (2026-10-18)

Refresh: branch rebased `cd84da883` → `630ddf37a` (origin/main), clean. Reviewed head was `94aefb442`; B's check.repair landed `9c134d4c5`+`002f0e98d` (F1 full pixel decode), `985616abd`+`e09d1c9c1` (F2 non-media transforms keep served-byte identity); post-rebase SHAs `a60e95993`/`cdb09259a`/`8d97aeb7d`.

Handed-to-A repair: `98ae6133b` — corrected the existing `transform with missing, malformed or non-media href fails image-digest` case to `missing or unparseable href`: dropped the valid non-media case (B's `non-media transforms compare their served bytes` covers it per F2), replaced `href=%%%` (decodes to a parseable relative URL) with `href=http%3A%2F%2Fa%20b` (unparseable), kept missing-href. `Test-Change:` trailer citing review-B F2.

| Proof | Command | Commit | Result | Log |
|---|---|---|---|---|
| C4 | `bun test compare.test.ts` | 98ae6133b | 22 pass / 0 fail | `check-c4-fix-1792289679940-2123871.log` |
| checks cheap | `akrogon verify` | 98ae6133b | green | `check-cheap-1792289715376-2127524.log` |

C1/C2 green evidence stands (no input changes); C3 green on the repaired head via B's `check-repair-b-c3-crawl` log; F1/F2 red-before/green-after evidence in `review-B.md`'s repair table.

## check.fix pass 2 (2026-10-18): merge rejection M3

B's solo merge attempt `85f8fec0` was rejected red in `test:meta-content-coverage` → `spaced-checkout.test.ts` → consumer `fixture-structure.test.ts` (`U10 fixture comp-* components are static-shaped and used by pages`).

- Recorded command: `akrogon verify --attempt 85f8fec0-9df6-45ea-88de-b257bcb53d04`, rejected base `00ea78f4ceb4bc77414484f39ff8230140d59485`, rejected head `1a413a6f8f49775464ba73cc6616045ea5601c32` (review-B.md).
- Reproducing command: `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` (B's `check-merge-b-solo-fixture-red` log, red on the rejected head).
- Cause: the leaf's `locations/[slug].astro` fit repair (import aligned to the composition map's `comp-hero`) contradicted the consumer's stale expectation naming `comp-hero-location`. The composition map is the contract; the page is correct; the expectation was wrong.
- Repair `2c8b634a3`: assertion now expects `comp-hero` for the locations page. `Test-Change:` trailer citing review-B M3.
- Rerun: base `00ea78f4`, head `2c8b634a3` — reproducing command green 9/9 (`check-m3-fixture-structure-1792316000347-2122925.log`); `akrogon verify` green (`check-cheap-1792316043429-2128771.log`).
- Branch refresh: already on `00ea78f4` (merge's built-on base); no rebase needed.
