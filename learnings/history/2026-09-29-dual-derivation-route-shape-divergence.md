# Independent expected-value derivations diverge per route shape (2026-09-29)

## Case

canonical-gates `verify-sitemap.js` gained `expectedPageUrl(rel, site, base)` deriving each built file's canonical URL independently of the helper. The same file's route is also derived by the finalizer's `routeForHtml` (`dist/a/b/index.html` → `/a/b`) for sitemap parity. For nested `index.html` the two derivations disagree: parity expects loc `site/a/b`, head check expects `site/a/b/index`.

## Evidence

- `kit/pattern-sitemap-finalizer.cjs` `routeForHtml`: `relative.endsWith('/index.html')` → `/${relative.slice(0, -'/index.html'.length)}`.
- `scripts/verify-sitemap.js` `expectedPageUrl`: strips only terminal `.html` except root/base index.
- Unreachable today because `build.format: 'file'` never emits nested `index.html` and raw `public/` HTML is already blocked by parity — but the disagreement is silent until that format changes.

## Learning

When a gate derives expected values twice for the same object (once for route identity, once for URL equality), diff the two derivations across every path shape the record can hold — not only the shapes the current build config produces. A shape both derivations must treat identically needs one shared mapping or a paired derivation table, not two independently correct-looking functions.
