# Review A: package-output-signatures

Base reviewed: `bee577fdb5` (origin/main). Head reviewed: `3b2d9b8150`.
Diff scope: 20 files — styles.ts, site-dist.ts, site-package-render.ts,
site-design.ts, render-sites.ts, SKILL.md, renderers/1.13.4/*,
renderer-expectations/1.13.4.json, runtimes.json, 5 test files, chain
audit-evidence manifest.

## Evidence

- `akrogon verify` on `3b2d9b8150`: green (fresh checkout, all checks).
- `check sig-final: 0` — all 13 criterion tests at RENDERER_VERSION.
- `check sig-c7-expect: 0` and `check expect-143: 0` — recorded
  expectations reproduce every shipped version on Bun 1.4.4 and 1.4.3.
- `check sig-c7-dirs: 0` — no earlier frozen dir modified.
- `check photos-final / fm-final / cl-final / pkg-final: 0`.
- Diff inspected against D1–D10 and C1–C7 directly:
  - D2: the four banner lines removed; package css still appended
    verbatim last.
  - D3: `loadSiteInputs` reads chrome.json unconditionally with
    `INPUT_MISSING` via `readJsonFile` before any dist write;
    `SiteInputs.chrome` non-optional; `packageNav` is `nav_routes` +
    `nav_labels` only, `menu_label` unconditional, `sectionRoots`
    gone. `nav_routes!` is justified: the field is optional in
    `ChromeJson` but required by `{kind:'routes'}` parse.
  - D4: `packageNotFoundSource` exported and called from both
    `renderSitePackage` and `checkPackagePagesRender`; `mdLiteral`
    escapes ASCII punctuation and collapses line-end space runs — the
    `](/)` anchor is the sole real link, matching the pooled 1.11.3
    mapping (title=heading, meta=body, body + return link).
  - D5: `loadPhotos` adds `slug: entry.page`; `copyPhotosToAssets` names
    `<slug>.<hash16>.<ext>` and `<slug>-<w>w.<hash16>.webp`.
  - D6: `og:type website` + `og:site_name` on every page incl. the 404;
    favicon `og:image` removed; `og:image` from the page's first
    hero-image/hero-background photo with dims; `og:image:alt` only when
    `decorative === false` (photos schema requires non-empty alt for
    non-decorative, so no empty alt can leak).
  - D7: licences copy to `outDir/licence_path` deduped per call for dist
    and both previews; `parseFont` refuses non-normalized,
    backslash, `..`-escaping, absolute or non-`fonts/` paths and
    collisions with declared `fonts/<basename>` outputs, naming
    `fonts[i].licence_path`.
- Docs: SKILL.md updated at the three affected sentences (required
  chrome.json, licence_path destinations, "New sites use 1.13.4").
  `write-satellite-content` / `design-satellite-homepage` chrome.json
  references describe the writer-side contract and stay accurate. No
  `AREA.md` in the diff.
- Plan `## Implementation notes` records `<V>` → 1.13.4 after the sibling
  merge; the runtimes-append and evidence re-capture are documented in
  `implementation/report.md` with both failing and passing runs.

## Findings

Nits (deferred, no test):

- N1 — `parseFont` accepts `licence_path: "fonts/"` (normalized and
  prefixed), which then fails at `copyFileSync` with a raw EISDIR rather
  than a named `SITE_PACKAGE_MANIFEST` refusal. Deferred: degenerate
  authored edge; the criterion covers the two named refusal classes.
  Evidence to promote: a real manifest authoring a directory-shaped
  licence_path reaching render.
- N2 — `sig-c2-pinned` covers frozen 1.13.1/1.13.2; frozen 1.13.3
  (sibling version, same optional-chrome behavior) is not pinned-tested.
  Deferred: the regression class is already covered by two frozen legs;
  a 1.13.3 leg would prove nothing new.

No Fixes. No operator actions.

## Verdict

nits — implementation matches the plan and criteria; all checks green on
the reviewed head.
