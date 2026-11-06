# Brief: owned-name-refusal

## What

When the snapshot updater refuses a consumer's own value on a root `package.json` dependency name the release declares, the refusal says why and what to do. It names the key, says the release owns that name at the repo root, and gives the routes out. For a dependency key: move the site's own dependencies into the site folder's own `package.json` (the layout framework-built sites already use), or set the root value to the release value. For a `scripts` key: rename the consumer script, or set the release value. One reason text serves both refusals of this case: the markerless "consumer value never shipped" and the marker-backed "newly claimed consumer name". What passes and what is refused do not change: the exit stays 1 and `--overwrite` still does not apply.

## Why

On MDConsultingNY/360wellness-v2 the site lives at the repo root and declares `astro ^5.7.0`, `@astrojs/sitemap ^3.3.0` and `sharp ^0.33.0`. The release declares `astro ^7.3.3`, `@astrojs/sitemap ^3.7.4` and `sharp ^0.35.4`. `framework:update --check` exits 1 with three "consumer value never shipped" lines, and the reporter had to read `root-files.ts` to learn the cause (Tamdoma/tamdoma-framework#565). Under the operator's Q39 ownership rule the refusal is correct: one root `node_modules` holds one version, and framework scripts need sharp 0.35 at runtime. What is missing is the cause and the route.

## Done-criteria

1. A markerless run over a consumer whose root `package.json` holds a differing never-shipped value for a release dependency name exits 1 and prints, for each such key, a refusal naming the key, the release's ownership of that name at the root, and both dependency routes.
2. A marker-backed run where a consumer adds a value for a name the incoming release newly declares exits 1 with the same reason text.
3. The same two cases on a `scripts` key print the key, the ownership and the script routes.
4. Every other outcome is unchanged: a shipped-value overlap still takes the release value, equal values are kept, consumer-only names stay, a both-sides change still stops with exit 2 and `--overwrite` still takes the release value there.
5. The existing factory-update fixtures pass.
