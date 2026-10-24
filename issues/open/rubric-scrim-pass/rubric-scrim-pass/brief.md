# Brief: rubric-scrim-pass

## What

The rendered-satellite-review rubric's P1 "Text over photos" rule passes hero-background text on the renderer's pinned `.hero-scrim` (black rgba(0,0,0,.65) backing, white foreground) when the PNG shows all text clearly readable, still fails any other translucent or non-pair surface, and keeps section-background text on the opaque stamped pair only. The committed rendered-review recordings are re-recorded on the new rubric.

## Why

The rubric fails any translucent scrim (Tamdoma/tamdoma-framework#381), while the satellite renderer from 1.10.3 onward places hero text on exactly that scrim, so a literal reading fails every photo hero and the review outcome depends on whether the reviewer reads the rule literally.

## Done-criteria

1. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 2 "Judge P1", bullet "Text over photos", states as separate clauses: (a) hero-background text passes on the opaque stamped pair, meaning the PNG shows the opaque `bg-surface-card` surface fully covering the text and the emitted markup carries that wrapper with the surface's foreground roles as stamped in tokens `semantic.colors.<scheme>.surface_foreground`; (b) hero-background text also passes on the renderer's `.hero-scrim` with its rgba(0,0,0,.65) backing and white foreground, and this pass alone additionally requires the PNG to show all text clearly readable; (c) any other translucent or non-pair surface fails the page at that width; (d) section-background text passes only under (a)'s conditions, in a clause that names the placement and the surface together. (B: test file moved to design) (C: opaque conditions and readability scope)
2. The scrim class and backing value the rubric names agree with the class the renderer emits and the single scrim value the colour allowlist accepts, and changing the rubric, renderer or allowlist side alone makes the leaf's own agreement test fail. (B)
3. The committed rendered-review recordings for the `stub` and `distinct-15` cases are fresh recordings made at a revision carrying the new rubric, run one after the other because each rebuilds the single trusted consumer folder `.temp/proof-34b/consumer` under its `consumer.flock` lane lock, and the existing recording replay passes on them. Fresh recordings are needed because the property is the reviewer model's verdict under the new rubric text, which recordings made under the old rubric cannot show. Unproven by these recordings: neither case holds a `.hero-scrim` page, so they prove the strict half and no regression, not the scrim pass itself. (A,B,C)
