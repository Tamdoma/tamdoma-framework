# Brief: mockup-attribute-names

## What

One exported attribute rule in `.claude/skills/_shared/scripts/mockup-dependencies.ts` decides which HTML attributes are file references: the exact names `src`, `href`, `poster`, `action`, `srcset` and `xlink:href`, each preceded by whitespace inside a tag, plus `data-src` on a `<video>` element only. `mapMockupReferences` (dependency collection and import rewriting) and `localAssetRefs` in `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` both use it. In those attribute-name passes every other attribute, all other `data-*` included, is neither collected nor rewritten. (A,B) The separate `url(...)` pass over HTML text is unchanged. (A,B) Navigation classification (`navigationReference`) and the missing/outside refusals do not change.

## Why

Tamdoma/tamdoma-framework#395: Lens publish staging stopped with `MockupDependencyError UNRESOLVED: …/consent-settings is missing` because `<button data-action="consent-settings">` matched the unbounded `action=` pattern. The same suffix match reaches import, selection, freshness, review evidence and the mockup recorders. The framework's background-video contract (`.claude/skills/design-create-mockup/kit/video-playback.md`) puts the video file on `<video data-src>` and today reaches the dependency set only through that same accidental match, so a blanket data-* exclusion would drop it.

## Done-criteria

1. A variant whose markup carries `data-action`, `data-href`, `data-src` on a non-video element, `data-poster` and `data-srcset`, each naming a target that does not exist, passes `mockupDependencyFiles` without error, and none of those values appears in `readMockupDependencies` output. Shown failing on the base and passing after.
2. `mapMockupReferences` leaves every `data-*` attribute value other than `<video data-src>` byte-identical, while a root-absolute `src` and a root-absolute `<video data-src>` in the same file are both rewritten the same way. (A,B)
3. A `<video data-src="assets/videos/…">` target is collected by `readMockupDependencies` (status `present` when the file exists, `missing` when it does not) and by `localAssetRefs`.
4. `src`, `href`, `poster`, `action`, `srcset` and `xlink:href` keep today's results: resource loads are collected, `<a>`/`<area>`/`<base>`/page-relation `<link>` hrefs and `<form action>` stay navigation, and a missing resource still raises `UNRESOLVED`.
5. `localAssetRefs` given a page with `data-href="/x/"` and `data-action="consent-settings"` returns neither value in `staged` or `skipped`.
