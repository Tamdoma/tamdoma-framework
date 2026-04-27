# Mockup Checkpoint Evidence

## Condition 1: Scanner Excerpt

`design-create-mockup` reports `lines: 183`, `size: ok`, `exempt_via: null`, and all shape checks report `ok` in the post-migration scanner run.

## Condition 2: Singular Residue

`rg -n "subroutine:|subroutine_inputs:|INVALID_HANDOFF: subroutine required" .claude\skills\design-create-mockup` returned zero hits.

## Condition 3: Whole-Skill Phase Routes

- `phases/whole-skill-homepage-variants`: use when homepage variant exploration has both `chosen_variant_path` and `composition_maps_path` absent.
- `phases/whole-skill-page-mockups`: use when page mockup composition has both `chosen_variant_path` and `composition_maps_path` present.

The catalog text makes the two routes mutually exclusive on `chosen_variant_path` plus `composition_maps_path` presence.

## Condition 4: Preserved Frontmatter

The `libraries:` block still contains the four original `default_load: true` entries:

- `libraries/design-dna.md`
- `libraries/motion-patterns.md`
- `libraries/gsap-patterns.md`
- `libraries/animation-strategy.md`

`_schema_version: "3.0.0"` and `context_loading.mode: legacy_full` are unchanged.

## Condition 5: Line Count

`(Get-Content .claude\skills\design-create-mockup\SKILL.md).Count` returned `183`, which is <= 500.

## Condition 6: Direct Mode Paper Handoffs

### Handoff 1

Inputs given: `handoff.objective = "explore homepage variants for finance vertical"`, `handoff.subroutines` omitted, `chosen_variant_path` absent, `composition_maps_path` absent.

Subroutine selected: `phases/whole-skill-homepage-variants`.

Rationale: objective requests homepage variant exploration and the mode-discrimination inputs for page composition are both absent.

### Handoff 2

Inputs given: `handoff.objective = "compose page mockups from chosen variant"`, `handoff.subroutines` omitted, `chosen_variant_path` present, `composition_maps_path` present.

Subroutine selected: `phases/whole-skill-page-mockups`.

Rationale: objective requests page mockup composition and both locked-aesthetic mode inputs are present.

## Verification Result

Post-migration scanner gate passed for `design-create-mockup`; `bun run hooks:typecheck` and `bun run framework:verify` exited 0. Broader verification is recorded in `cross-skill-verification-evidence.md`.
