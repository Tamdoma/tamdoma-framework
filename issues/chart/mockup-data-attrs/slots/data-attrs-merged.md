# data-attribute-refs: merged notes

Sources: [A](data-attrs-A.md), [B](data-attrs-B.md).

## Options

- Boundary on both HTML patterns (`src|href|poster|action` and `srcset`) in `mapMockupReferences`, so `data-*` suffixes never match; navigation classification and missing/outside refusals unchanged. (A,B)
- Boundary form: `(?<![\w-])` lookbehind, the reporter's verified patch, keeps `xlink:href` (prefix ends in `:`) and drops `imagesrcset`. (A) Positive whitespace separator, exact names only, drops `xlink:href` and `imagesrcset` unless listed. (B)
- `data-src` on `<video>` stays a file reference: `kit/video-playback.md` puts the background video file on `data-src` only, and `media-intake-spine.test.ts:1048` relies on "deferred data-src via the same src= match". (A) B raises the same reliance as R4/Q2 and leaves the exception open. (B)
- Reporter's patch alone (line 53 only, every data-* ignored): rejected, leaves `data-srcset` and drops the background video. (A,B)
- `data-src`/`data-srcset`/`data-poster` as resources on any element: rejected, a `<div data-src="/x/">` hook fails again. (A)
- HTML parser rewrite: rejected, adds parsing and serialization work beyond the defect. (B)

## Second scanner `localAssetRefs` (`stage-publish-set.ts` lines 40-43)

- Same two suffix defects. Used for the gallery `index.html` (line 116), `check-review-evidence.ts:127`, `record-mockup-video.ts:1103` and `record-mockup-bundle.ts:768`. (B; A verified the recording callers) The recording callers fail a variant on any skipped reference, so `data-href="/x/"` there is a root-absolute skip and fails the recording. (A)
- B: apply the same boundary correction there. (B) A first held it off route (gallery index only, missing refs skipped). (A) A now agrees it is the same defect class on a variant-reading path. (A,B)

## Evidence

- `mockup-dependencies.ts:53,56` unbounded; `mockup-import.ts:49,56` collection and rewriting share the mapper. (A,B)
- `integrations/lens/shared.ts:623,743,775` upload validation checks complete parsed names; no change needed there, so no Lens seed. (B)
- `record-mockup-video.ts:776,792` has its own bounded `data-src` check for background video. (A,B)
- HTML Standard: data-* is private page data. (A, and B in the opening map)

## Pitfalls and what removes them

- Background video drops from publish, import and freshness sets: kept by the `<video data-src>` rule and a done-criterion.
- `data-srcset` still collected: boundary on both patterns.
- Two scanners drift again: one exported attribute rule used by both.
- Real missing assets accepted: refusals unchanged.

## Differences

- Boundary form (A lookbehind, B separator).
- Whether the `<video data-src>` rule is part of this leaf (A yes, B open).
- `xlink:href` / `imagesrcset` coverage (B Q3).
