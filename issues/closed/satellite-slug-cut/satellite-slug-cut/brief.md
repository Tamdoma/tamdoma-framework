# Brief: satellite-slug-cut

## What

A satellite page slug never ends in a dash, and there is one `slugify` instead of three copies.

## Why

`slugify` trims dashes, then cuts at 50 characters, so a cut that lands on a word break leaves a dash at the end and the sitemap refuses the slug (#1049). The same bug sits in three copies.

## Done-criteria

1. `slugify('Dr Jane Exampler Smiths, Foot and Ankle Specialist of Springfield')` gives `dr-jane-exampler-smiths-foot-and-ankle-specialist`.
2. Page planning, brief preparation and content verify all use the one `slugify`. (B)
