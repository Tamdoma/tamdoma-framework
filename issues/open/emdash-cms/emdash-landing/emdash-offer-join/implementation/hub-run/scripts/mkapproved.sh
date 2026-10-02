#!/usr/bin/env bash
# ad hoc: static approved dist = static baseline commit + autumn-promo static pages, built with astro (recipe of test/helpers/offer-hub-publish.ts)
set -euo pipefail
U7=/var/tmp/akrogon-1000/emdash-offer-join-f0ee7f4284af/u7
F=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-build-emdash/test/fixtures/add-offer
rm -rf "$U7/approved" && mkdir -p "$U7/approved"
BASE=$(git -C "$U7/proj" log --reverse --format=%H | head -1)
git -C "$U7/proj" archive "$BASE" | tar -x -C "$U7/approved"
cd "$U7/approved"
ln -s "$U7/proj/node_modules" node_modules
cp -r "$F/src/offers/autumn-promo" src/offers/ 2>/dev/null || { mkdir -p src/offers && cp -r "$F/src/offers/autumn-promo" src/offers/; }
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
SITE=https://offer-test.tamdoma.ai ./node_modules/.bin/astro build
ls dist dist/autumn-promo dist/autumn-promo/v
