# Brief: gallery-brand-required

## What

Every Lens mockup publish (round 1 and loop rounds) generates its gallery `index.html` from a complete presentation: six brand values (accent, on_accent, background, surface, text, font_family) that the handoff writer takes from the project's design-system `tokens.yaml`. `generate-gallery.ts` refuses a missing or partial set, and its built-in palette and font defaults and the hard-coded white chip text are deleted. A named non-system gallery font is delivered to the gallery and checked by the existing font-delivery gate. The four blueprints with a `lens-client-review` phase name the presentation as a phase input.

## Why

Tamdoma/tamdoma-framework#401: korvat's round 1 gallery shipped with the generator's default blue/white palette because `gallery_presentation` was optional, nothing asked for it, and each missing token was filled silently.

## Done-criteria

1. `generate-gallery.ts` given a presentation with all six brand values writes a gallery whose accent, chip text, background, surface, text and font are exactly those values, and the generator source holds no fallback value for any of them.
2. `generate-gallery.ts` given no presentation, or a presentation missing any one of the six values, exits non-zero naming every missing field and writes no `index.html`.
3. `connectors/publish` declares `gallery_presentation` a required input with the six brand values, and its Step 2 command always passes `--presentation`; a publish handoff without a complete presentation halts `INVALID_HANDOFF` before the gallery is generated.
4. The `lens-client-review` phase Input of the ecommerce, local-business and national-brand website blueprints and the advertising landing-page blueprint names `gallery_presentation`, resolved by the handoff writer from the project's design-system `tokens.yaml`, with the source token path of each value written to the execution log.
5. A staged gallery whose font_family names a non-system family with no delivered resources fails the publish Step 2.9 font-delivery gate with `FONT_INPUT_MISSING`; a gallery whose named family is delivered, or whose font_family is a system stack, passes. The gallery still carries no `<script>` tag.
