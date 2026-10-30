# Slot B: leaf-review disagreements

## F1. The 404 criterion conflicts with the instruction to interpolate plain copy as Markdown without escaping

`package-output-signatures/brief.md` criterion 3 requires the homepage link's label to equal `not_found.return_link`. Its design instead binds raw concatenation into `[return_link](/)` and explicitly excludes escaping. The chrome parser does not constrain these fields to Markdown-safe text.

A valid `return_link` of `Back](/wrong) [home` becomes two links, `Back` pointing to `/wrong` and `home` pointing to `/`. It does not produce the required label. This is a boundary contract conflict, not a request for another copy feature. Permit literal-text encoding when constructing the shared 404 source, or explicitly change the accepted-input contract. Reusing the old pooled interpolation does not satisfy the criterion for currently accepted inputs.

**Evidence:** primary code, inspected and probed 2026-10-29. `.claude/skills/_shared/libraries/chrome-copy.ts`, `parseChromeJson` and `requireNonBlankString`, accept that value. `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `markdownBodyToHtml`, renders the proposed concatenation as `<a href="/wrong" ...>Back</a> <a href="/" ...>home</a>`. A disposable `bun -e` call through those two actual functions reproduced this result without changing files. `site-package-render.ts`, `renderPackagePage`, passes the source body through `bodyWithPhotos`, which uses that Markdown parser.

## F2. The freshness leaf's absent-file limitation still relies on a prerequisite that the split expressly does not require

`package-chrome-freshness/design.md` calls the inability to distinguish missing chrome from the old EMPTY_SHA256 placeholder harmless “because the new renderer requires chrome.json.” The leaf can merge alone, and the renderer leaf also preserves chromeless rendering through older pinned bundles.

Therefore a package can be built **after** the freshness change through an older bundle with no chrome.json. Its correctly computed hash is EMPTY_SHA256. Adding chrome.json afterwards is a chrome-only input change, but the proposed skip still suppresses it. This contradicts the unqualified post-change-build guarantee in criterion 1 and the claim that only pre-change records remain exempt. The previously accepted exemption for old records does not resolve this new-record case.

Specify whether post-change chromeless builds also remain exempt, narrowing the guarantee accordingly, or choose a way to identify legacy records independently of the missing-file hash. Do not rely on the other leaf's requirement as the independent host leaf's proof.

**Evidence:** primary code, inspected 2026-10-29. `.claude/skills/_shared/libraries/build-record.ts`, `hashFileBytes`, returns EMPTY_SHA256 for a missing file; `staleBuildInputs` compares stored and current slots. `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `renderSiteRecorded`, calls `currentBuildInputHashes` after rendering without conditioning it on the selected renderer version. `dev-render-satellite/test/menu-photo-release.test.ts`, its recordless chromeless-package case, establishes the retained frozen-1.13.1 render path. The failure follows from applying the proposed skip to the actual missing-file hash.

## F3. Preserving arbitrary licence paths can overwrite preview artifacts

`package-output-signatures` promises that every declared licence ships at `<out>/<licence_path>` in both previews. Its only proposed path restriction is confinement inside the package. That does not reserve the generated output filenames.

A package-relative licence path `preview.css` collides with prepare mode's generated stylesheet. A licence path `tokens.css` collides with the other preview's generated stylesheet. In both cases the licence is copied first and then overwritten. Both paths satisfy the proposed no-absolute-path/no-`..` restriction. The implementer must choose whether to reject these manifests or use a separate notice namespace, and either choice changes the stated accepted-input or output-path contract.

Resolve the output namespace or reserved-path rule in the design. Distinct source licence paths alone do not establish the promised delivery of every notice.

**Evidence:** primary code, inspected 2026-10-29. `.claude/skills/_shared/libraries/site-design.ts`, `parseFont`, accepts any nonblank `licence_path`; `validateSitePackage` checks declared-file existence without reserving preview output names. `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `renderSitePackage` prepare branch, calls `copyPackageFonts` before writing `preview.css`; its `07-build/preview` branch calls the same copier before writing `tokens.css`. These writes conflict with the proposed preserved-path mapping.
