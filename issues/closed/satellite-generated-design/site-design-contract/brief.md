# Brief: site-design-contract

## What

One shared definition of the whole-site design package and one validator that the design save check and the network build both run. It covers the package layout (`05-design-system/site-design/`: `manifest.json` version 2, `site.css`, `chrome.html`, one template per page kind, `logo.svg`, `mark.svg`, `fonts/`), the palette per `theme_mode`, font faces with weight and style, binding grammar, page-kind coverage, SVG safety and the contact form rule. Design phase close accounts declared package files as unit outputs, with no fallback. One package hash covers every declared file. (B,C) This leaf proves the validator and phase close only. The first full real path (save check, frozen render, audit, phase close) runs in renderer-package-cutover, the first leaf that can render. (B)

## Why

Today a saved homepage design passes its checks and then halts at build: the saved palette accepts any brand key while the renderer knows only `accent`, `accentHover`, `onAccent` (#411); a dark-only design fails a token schema that always demands `light` (#414); `@font-face` rules carry no weight or style (#410); and the design phase cannot close because unit outcomes read a directory as a missing file, which a fallback hides (#413). Two rulebooks and a hidden failure path cause each of these.

## Done-criteria

1. A package whose palette uses a key outside the renderer's token key set is refused by the save check with the key and scheme named, and the same package fed to the build halts with the same rule id, because both import one key definition.
2. A dark-only package (`theme_mode: dark`) with only the dark scheme passes the save check, the token schema and the shared token loader (`satellite-tokens.mjs`, used by the token verifier and the OG image loader), which projects the scheme the mode names. A `both` package missing its dark scheme is refused naming the missing scheme. The validator checks text and surface contrast in every emitted scheme. (B,C)
3. Each font face in a valid package carries its weight and style, decoded from the Fontsource file name `<family>-<subset>-<weight>-<normal|italic>.woff2`, and a face whose name cannot be decoded is refused.
4. The save check refuses a package missing a template for a page kind the site's sitemap uses, a template that prints a binding outside the grammar, a template or SVG holding `<script>`, an event-handler attribute or an external reference, and a contact template without exactly one `<form>` holding named `name`, `email` and `message` fields; a contact `<form>` with no `action` passes. It also refuses a `logo.svg` or `mark.svg` without a `viewBox`, and a `mark.svg` holding `<text>`. (C)
5. `network-homepage-design` closes through the checked manifest path for a site whose package files are declared as outputs; an unreadable declared file is reported missing by name, and any other read error raises instead of reading as missing; the `advanceOrdinary` fallback in `closeDesignPhase` no longer exists.
6. The fixture chain runs a site-design stage whose output is a committed hand-written package labelled hand-written (one light, one dark-only), then a real save-check stage over it, in stage-table order. A broken fixture package halts the chain at the save-check stage. (B)
7. The package hash changes when any declared package file changes and stays the same when an undeclared file in the package folder changes. (B,C)
