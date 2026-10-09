Fixtures for site-media-publisher.test.ts. Tests copy site-src/ into a tmp
project's src/ (check + data-rewrite cases); the asset identities they name
(assets/photos/home/hero.webp, assets/css/site.css, assets/logo.svg,
assets/fonts/inter.woff2) come from the test's generated bundle, and
src/data/hero.json names the generated pool source_path. site-src-extra/
holds a page copied in only by the unproven-URL test.
