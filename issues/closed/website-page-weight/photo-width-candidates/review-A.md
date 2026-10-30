# Review A: photo-width-candidates

Base `ce138ba63478e5b7c7b2ef732d08e257042187dc`, reviewed head `58333d96c9c256cc26d1ae6a1639589139171f80` (4 commits: criterion tests, publisher, component+docs, gate).

## Verification evidence (from report.md + kept logs, on reviewed head)

- `check smp: 0` — 45/45 publisher tests including all five criterion-1 cases.
- `check spine: 0` — 20/20 consumer suite unedited.
- `check remote-image: 0` — all assertions incl. Media/MediaPhone and unchanged remote/local forms.
- `check hero-first-paint: 0` — all cases incl. `media-plain`/`media-offer-plain` refusals and static-http pin.
- `check wiring: 0` — 19 fixture rows.
- `akrogon verify` on reviewed head → `verify leaf 58333d96c9…: green`.

## Diff review

- **Publisher** (`8cfd9c1f`): probe runs after byte verification in both lanes (tamper fails `SITE_MEDIA_DERIVATIVE_MISSING` before candidates — pinned by test); `#<w>w` identities flow through `resolveDestinations`/`files`/dedup/sweep as ordinary items and are skipped only in `entries`; dupe candidates inherit the winner's destination via `byBytes`, so a byte-identical photo's entry lists the same candidate urls (matches D3); `.webp` dest collisions still throw `SITE_MEDIA_NAME_COLLISION`; encode is deterministic so the stale-map recompute stays stable; EXIF orientation handled for dims and via `.rotate()` for pixels; `metadata().width` absent ⇒ no candidates (guard inside the loop); non-photo kinds untouched.
- **Component** (`6f74d9af`): `new URL` throw-vs-null split cleanly separates remote from `/media`; `sizes` emission preserved (Shopify path keeps `srcset ? sizes : undefined` semantics via `plainImg.sizes` being set only on the srcset branch — verified: `plainImg = {src, srcset, sizes, …}` on Shopify, `{src, width, height}` on other remotes); `phoneSrc` validated against `candidates[].url`; the `<picture>` wraps the identical `<img>` (same attrs incl. eager/high under `priority`).
- **Gate** (`58333d96`): private server/MIME/resolver deleted; `serveStatic` 404-status preserves `loadRoute` refusal; map walk covers root + `offers/*/` and skips unparseable maps; img matching compares authored `src` pathname to `entry.url` and offered urls to `candidates[].url` — `sizes`/`currentSrc` never read (pinned by `media-plain` failing while carrying `sizes`); dedup key `route|selector|src` reports once per image per route; refusal emitted at pass-B first read only after sentinel checks.
- **Docs**: `site-media-map.md`/`site-media-publish.md` state the shape, naming, error code; `image-prop-wiring.md`/`contracts.md` state the copy rule + satellite exclusion + alias; `component-build.md` states the `/media` requirement, doubled-hero, `phoneSrc` chooser and no-preload rules; `performance-checklist.md` names the phone-source exception and drops both 200KB statements (Rule 3 sole budget); `post-build-gate.md`/`verification-gates.json` name the new code. No AREA.md in diff; `docs/reference-index.md` pointers unchanged (same paths).
- `registerHooks` shim is guarded (`typeof` checks both functions), applies to plain node only, no-op under bun; mirror case covers the node path.

## Findings

**Nits** (deferred, non-blocking):

- N1 — `phoneSrc` passed with an absolute-URL remote `src` is silently ignored (validated only in the `/media` branch). Reproduction: `<OptimizedImage src="https://…" phoneSrc="/media/x.webp">` emits the remote form and swallows the prop. Deferred because the prop is a site-media concept and the wiring contract only produces it on map-resolved images; promotion evidence: a real caller reaching this misuse (e.g. a section passing a remote hero with phoneSrc) or a component contract deciding silent props are a defect.
- N2 — a non-absolute string `src` without `candidates` emits `<img>` without requiring `width`/`height`, weakening the component header's "Prevents CLS by requiring dimensions" claim for that form. Deferred because the only sanctioned caller (image-prop-wiring per `component-build.md`) always copies `width`/`height` verbatim, and the emitted page is still gate-checked; promotion evidence: a built route shipping a map-resolved img without dimensions.

## Verdict: `nits`
