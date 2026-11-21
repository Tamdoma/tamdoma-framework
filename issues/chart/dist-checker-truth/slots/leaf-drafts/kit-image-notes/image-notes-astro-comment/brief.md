# Brief: image-notes-astro-comment

## What

In `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, the trailing template-body `<!-- USAGE NOTES ... -->` block opens with `{/*` and closes with `*/}`; the text between is unchanged and the frontmatter JSDoc `<!-- -->` lines stay. The remote-image test fixture site loads the kit build-origin integration, and `dev-build-astro/test/remote-image/run.js` checks the built page for the notes and runs the leak gate on it.

## Why

Astro passes template-body HTML comments into built HTML, so every site that copies the template ships the developer notes after each image, and `markdown-leak-dist` blocked finalize on them (#764). Builders are pointed at this template by `component-build.md` and `prohibitions.md`, so the kit is the producer.

## Done-criteria

1. #764 Done when, first clause ("a site built from the kit template has no `USAGE NOTES` comment in `dist/`"): the built HTML of the remote-image fixture page, which imports the real kit template, contains no `USAGE NOTES`. Red on main (nine occurrences).
2. #764 Done when, second clause ("`verify-markdown-leak.js` reports no `html-comment-leak` from it"): the checkout's `dev-build-astro/scripts/verify-markdown-leak.js`, given that fixture site and its dist, exits 0 and prints no `html-comment-leak`. (D X1, B F6)
3. In the template, the only changed lines are the notes' opening and closing delimiters.
4. The fixture's local, remote and media images keep their emitted image attributes (src, srcset, sizes, width, height, loading) as on main. (B F6)
