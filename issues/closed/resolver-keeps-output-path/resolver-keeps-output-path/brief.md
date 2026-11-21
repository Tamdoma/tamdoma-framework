# Brief: resolver-keeps-output-path

## What

Each producer's own-output path input (`output_path` on design-create-mockup, design-create-design-system and design-create-components) is declared `path_class: write-destination`. The handoff resolver keeps such a value when it does not exist yet: `requiresVerification` is false for a write-destination entry and `checkOverlayEntryPath` skips the on-disk existence check for it, while path security still applies. Inputs that must already exist stay checked.

## Why

Drafting a producer with an overlay `output_path` that the skill is about to create returned AMBIGUOUS `invalid_overlay_missing_on_disk` and wrote the handoff without the key, on every first producer run (Tamdoma/tamdoma-framework#741).

## Done-criteria

1. Drafting each of design-create-mockup, design-create-design-system and design-create-components with an overlay `output_path` naming a directory that does not exist resolves the key into the drafted handoff with no AMBIGUOUS field and no pre-spawn glob verification for it. Today the key is dropped (charting-proofs P4). Proof: the leaf's own resolver test, red first.
2. The same draft with a `..` or out-of-tree `output_path` is still refused by the path-security check, and a consumed `type: path` input that is missing on disk is still AMBIGUOUS `invalid_overlay_missing_on_disk`. Proof: the same tests.
