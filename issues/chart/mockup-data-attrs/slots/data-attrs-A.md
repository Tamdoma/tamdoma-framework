# data-attribute-refs: A notes

## Pick

Left boundary on every attribute pattern in `mapMockupReferences` (`src|href|poster|action` and `srcset`), so no `data-*` attribute matches, plus one named resource form: `data-src` on a `<video>` element. Reason: the framework's own background-video contract (`.claude/skills/design-create-mockup/kit/video-playback.md` lines 7, 17, 23, 42) puts the delivered video file on `data-src` only, and today that file reaches the dependency set only because the unbounded `src=` match also hits `data-src=`. `media-intake-spine.test.ts:1048` states that reliance ("deferred data-src via the same src= match"). Cost: one element-scoped rule beside `navigationReference`.

## Rejected

- Reporter's patch (boundary only, every data-* ignored): drops the background video from the publish set, the select-mockup import closure (`mockup-import.ts` `copyClosure`) and freshness hashing. Lens then shows the poster only and the imported snapshot lacks the video.
- Boundary plus `data-src`/`data-srcset`/`data-poster` as resources on any element: a JS hook such as `<div data-src="/x/">` fails again with UNRESOLVED; no framework contract emits those forms off `<video>`.

## Evidence

- better-than-training · `mockup-dependencies.ts` lines 41-60 read 2026-10-26 · unbounded patterns at 53 and 56.
- better-than-training · `kit/video-playback.md` read 2026-10-26 · background video binary on `data-src` only.
- better-than-training · HTML Standard, custom data attributes (https://html.spec.whatwg.org/multipage/dom.html#embedding-custom-non-visible-data-with-the-data-*-attributes) · data-* is private page data, so a generic scanner cannot know its meaning; only a contract the framework owns can.
- better-than-training · `stage-publish-set.ts` `localAssetRefs` · used only for the generated gallery `index.html` (line 116), stages existing non-HTML files only and skips missing ones, so a data-* hook never fails there.

## Pitfalls

- Video drops silently: removed by a done-criterion that a `<video data-src>` file stays in `readMockupDependencies` output and in the import closure.
- `srcset` left unbounded (`data-srcset`): removed by applying the boundary to both patterns.
- JS branch `\bsrc\s*[:=]` also matches `data-src=` inside JS strings: out of scope; #395 is HTML and no failure is reported.

## Question not asked

None.
