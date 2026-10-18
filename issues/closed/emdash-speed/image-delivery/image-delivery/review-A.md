# Review A: image-delivery

Base: `cd84da88317d8ea41a020832ad63d16d67e81ae1` · Reviewed head: `94aefb442` · Verdict: **nits**

## Verification evidence (from `implementation/report.md` logs, spot-rechecked)

- C1 `check-c1-adapter-…-1074600.log`: 16/16. C2 `check-c2-e2e-…-1518834.log`: 16 passed on head `434f0205c`. C3 `check-c3-crawl-…-1074830.log`: 4/4 incl. swap test. C4 `check-c4-compare-…-1074677.log`: 20/20. `akrogon verify` cheap: `verify leaf 434f0205c: green`.
- C5 break logs: `check-b1-adapter-red-…-1559887` (2 fail), `check-b1-e2e-red-…-1589635` (1 fail at `/_image` pathname), `check-b3-crawl-red2-…-1639598` (exit 1 on the passing crawl test), `check-b4-compare-red-…-1651642` (1 fail). All three intended-break surfaces reproduce red.
- Fixture byte-copy contract verified live: `diff` empty for both `adapters.ts` and `pattern-emdash-image.astro` vs the kit fixture copies.
- No `AREA.md` in the diff; doc surfaces naming the changed behavior (`kit/README.md`, `kit/quickref.md`, `crawl-compare.ts` header) were opened and each claim is accurate. `convert.md`'s only "byte-equal" line is the CSP file copy, unrelated to the image rule — correctly left alone.

## Judgment against plan/brief/design

- D1/D2: adapter emits the exact delivery URL (`href` = encoded file route, `w=1920`, `f=webp`); wrapper unwraps `pathname === "/_image"` `src` to decoded `href`, try/catch passthrough for unparseable and missing-`href` values. Matches; e2e proves no nested `/_image` and one transform through core.
- D3/D4/D5: `capturePage` unwraps same-origin `/_image` srcs to media-route `href` originals for sha1, records `original` (pathname), keeps served `size` for the budget, sets `fetchFailed` for missing/malformed/off-route `href` and failed fetches, `deliveryFailed` for failed fetch/non-2xx/undecodable. `compareImages` adds `fetchFailed` to `image-digest` and reports `image-delivery` on `ea` only. Matches, including plan D3's last clause being tightened by the tests (off-route `href` → `image-digest`, per criterion-4 test).
- Test-surface changes are consistent: `swapGalleryImages` asserts `swapped === 2`; the `locations/[slug].astro` + `--composition-maps` repairs are documented pre-existing main breakage, needed for criterion 3's real pipeline.
- `Test-Change:` citations: all recorded test-matched paths carry trailers (`7ae9ca45b`, `434f0205c`, `94aefb442`); the phase move accepted them.

## Nits (deferred, no realistic source today)

- **N1** `unwrapDeliverySrc` does not descend into `ImageValue.darkVariant`; a wrapped delivery `src` there would render the URL itself (still a working image). Deferred: `withAlt` never produces wrapped `darkVariant` values — nested fields pass through untouched — so no realistic source reaches this today. Promoting evidence: a stored record whose `darkVariant.src` is a delivery URL and a consumer rendering it untransformed.
- **N2** `unwrapDeliverySrc` also unwraps absolute `/_image` `src`s from any origin (pathname check only). Deferred: every producer (adapter, stored values) emits root-relative srcs; unwrap on an absolute delivery URL is still the correct treatment. Promoting evidence: a foreign-origin absolute `/_image` `src` reaching the wrapper.
- **N3** `decodesAsImage` runs `sharp` on every captured image, and `deliveryFailed` is recorded but never reported on the approved side. Deferred: plan D4 specifies EmDash-side only and capture scale is test-sized. Promoting evidence: an approved-side delivery failure that needs distinguishing from `image-digest`.
- **N4** `implementation/report.md` says `swapped` "isn't asserted" — the test does assert `swapped === 2`. Wording slip, not material to correctness or verification.
- **N5** `test/unit/compare.test.ts` `page()` literals omit the new required `CapturedImage` fields; runtime defaults cover them but the file would fail strict `tsc` if ever included in a typecheck scope (it is not, per U2's run). Promoting evidence: adding the file to `skills:typecheck` scope.
- **N6** `client-acceptance.test.ts` still fails on main (same stale `write-profile` invocation) — pre-existing, unchanged here; follow-up seed material, already flagged in the report.

## Operator actions

None.

Last operation: review-A written, verdict nits.
