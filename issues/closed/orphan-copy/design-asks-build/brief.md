# Brief: design-asks-build

## What

On the website blueprints the composition validator runs the page data build in check mode over the whole set, as its last gate, and any finding stops the phase. `derive-page-data.ts` gets `--check` for it. Check mode judges everything it is given the input for, and leaves image slots alone until they hold a photo. The composer is told to write the alt text the build asks for.

## Why

Tamdoma/tamdoma-framework#1077. The candidate gate counts a line of copy as used when a ref names it. The build counts it when a prop takes it. So the gate passes a page with leftover copy, and the build stops much later with `ORPHAN_CONTENT`. Other build stops slip through the same way. The build already has a mode that writes nothing, and the design step never asks it.

## Done-criteria

In each criterion "the check" is `derive-page-data.ts --check`, "the gate" is `check-candidate-bindings.js`, and "the build" is a normal run of the same script, which writes page data.

1. Both pages in #1077 pass the gate, and the check exits 1 on each. It prints `ORPHAN_CONTENT` with the page, the writer file, the line and the copy. This holds for a custom page with an H3 no section binds and for a template whose `body` is bound to H3 slices. Binding the template's H3s to `items` makes the gate, the check and the build pass.
2. The check needs no project folder, writes nothing in the folders it reads and leaves no temporary folder behind when sets fail. When several sets fail it prints the findings of every one and exits 1. When all pass it exits 0. A normal run still stops at the first failing set and writes no later set.
3. The check takes the SEO plan into account. A hero that binds an H2 to its heading passes without `--meta-mapping` and exits 1 with it, because the plan's H1 replaces that line.
4. Given `--component-map`, the check refuses a shown list with no items on a component that declares no thin form, as the build does. Given `--page-plan`, it refuses a projection the plan holds no data for on that page, as the build does. Without those flags it passes them, as today.
5. The check passes an image slot that holds no photo yet. It refuses with `IMAGE_ALT_MISSING` a placed photo without alt text. It still refuses a gallery whose photos and images differ in number.
6. On the three website blueprints `composition-maps-finalize` carries `meta_mapping_path` and `page_plan_path`, and a drafted handoff for that phase passes validation with both. On those blueprints `composition-validator.md` runs the check with both and with the component map, after every gate that can send a composition back for repair, and stops on exit 1. It says how a `/.spec/` path is passed, and the command works with such paths. The landing blueprint keeps its marker walk, asks for no new input and runs no check.
7. `page-composition.md` asks for alt text on every photo the composer places, as the composition contract does, and its worked example has it.
