#!/usr/bin/env bash
# ad hoc: static approved dist = the test helper offer-hub-publish.ts buildApprovedDist recipe:
# pristine fixture + autumn-promo static pages, minimal astro config, <script is:inline> rewrite,
# astro build with SITE=<origin pinned in dist-static/.build-origin.json> (workers.dev: the static site
# and the route files were built with it; preview-compare needs like with like). Needs the project node_modules symlink.
set -euo pipefail
U7=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.temp
F=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-build-emdash/test/fixtures/add-offer
rm -rf "$U7/approved" && mkdir -p "$U7/approved"
cp -r /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-build-emdash/test/fixture/. "$U7/approved/"
rm -rf "$U7/approved/dist"
cd "$U7/approved"
ln -s "$U7/proj/node_modules" node_modules
cat > astro.config.mjs <<'EOC'
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE,
  integrations: [svelte()],
  vite: { plugins: [tailwindcss()] },
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'directory', assets: '_assets', inlineStylesheets: 'auto' },
  compressHTML: true,
});
EOC
# Astro bundles a plain <script>; the static fixture was built with these scripts untouched.
find src -name '*.astro' -print0 | xargs -0 sed -i 's|<script>|<script is:inline>|g; s|<script src="/gtm.js|<script is:inline src="/gtm.js|g'
mkdir -p src/offers && cp -r "$F/src/offers/autumn-promo" src/offers/
mkdir -p public/offers && cp -r "$F/public/offers/autumn-promo" public/offers/
mkdir -p src/pages/autumn-promo/v
cat > src/pages/autumn-promo.astro <<'EOP'
---
import BaseLayout from '../layouts/BaseLayout.astro';
import data from '../offers/autumn-promo/data/pages/autumn-promo.json';
import CompHero from '../components/comp-hero.astro';
import CompSectionBody from '../components/comp-section-body.astro';
import CompSectionGallery from '../components/comp-section-gallery.astro';
const story = data.sections.story;
const gallery = data.sections.gallery;
const images = gallery.images.map((image) => ({ slot: image.slot, mediaPath: { src: image.media_path, alt: image.media_path_alt } }));
---
<BaseLayout title={data.meta.title} description={data.meta.description}>
<CompHero />
<CompSectionBody heading={story.heading} body={story.body} blocks={story.blocks} />
<CompSectionGallery images={images} items={gallery.items} blocks={gallery.blocks} disclaimer={gallery.disclaimer} />
</BaseLayout>
EOP
cat > "src/pages/autumn-promo/v/[variant].astro" <<'EOP'
---
import BaseLayout from '../../../layouts/BaseLayout.astro';
import { variants } from '../../../offers/autumn-promo/variants';
import data from '../../../offers/autumn-promo/data/pages/autumn-promo.json';
import CompHero from '../../../components/comp-hero.astro';
import CompSectionBody from '../../../components/comp-section-body.astro';
import CompSectionGallery from '../../../components/comp-section-gallery.astro';
export function getStaticPaths() {
  return Object.keys(variants).map((variant) => ({ params: { variant } }));
}
const variant = variants[Astro.params.variant as string];
const story = data.sections.story;
const gallery = data.sections.gallery;
const images = gallery.images.map((image) => ({ slot: image.slot, mediaPath: { src: image.media_path, alt: image.media_path_alt } }));
---
<BaseLayout title={data.meta.title} description={data.meta.description}>
<CompHero heading={variant.heading} ctaText={variant.ctaText} ctaHref={variant.ctaHref} />
<CompSectionBody heading={story.heading} body={story.body} blocks={story.blocks} />
<CompSectionGallery images={images} items={gallery.items} blocks={gallery.blocks} disclaimer={gallery.disclaimer} />
</BaseLayout>
EOP
SITE=$(bun -e 'console.log(JSON.parse(await Bun.file(process.argv[1]).text()).site)' "$U7/proj/dist-static/.build-origin.json") ./node_modules/.bin/astro build
ls dist dist/autumn-promo dist/autumn-promo/v
