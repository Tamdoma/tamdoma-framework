# Chart: build-gate-port

## Destination

The Buffalo walk's build-gate fixes are canonical on framework main. Variant parity checks only what the mockup owns, and a carried selector missing from dist names its owner, design-create-components (#809). The CSP compile and its freshness check find every `csp-embed-*.json` note in the project root, `--embed` is removed from every caller, and a `data:` source is accepted for a `font` note only (#810; the font half closes on a0b0d4ef78). The Tailwind guide's custom utilities are `@utility` rules that compile with variants on the kit's pinned Tailwind, and a carried heading inside `.prose` takes `not-prose` (#811).

Seeds: #809 #810 #811

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): copy; original in parked-needs
- [Seed decision #809](forks/seed-809.md): taken at import 2026-11-22 (carried)
- [Seed decision #810](forks/seed-810.md): taken at import 2026-11-22 (carried)
- [Seed decision #811](forks/seed-811.md): taken at import 2026-11-22 (carried)
- [Gate registration](forks/gate-registration.md): A's pick, keep: parity and CSP freshness enter the registry on build-verify
- [`data:` embed sources](forks/data-font.md): A's pick, font only
- [Leaf review corrections](forks/leaf-review.md): A's pick after B and C's review and focused check

## Open forks

none

## Fog

## Off route

- Parity and CSP freshness on the `default` and page-assembly-finalize routes: both gates are registered on build-verify only, because `chosen_variant_path` is optional and `forms_path` unbound on those routes (forks/gate-registration.md, forks/leaf-review.md P6, E5).
- Refusing every unknown build-entry flag: a mistyped flag on the default and page-assembly-finalize routes is still ignored (forks/leaf-review.md E1).
- `data:` embed sources for kinds other than font (forks/data-font.md).

## Pending steps

none

## Mode record

- mode 2026-12-03T19:20:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: on full autopilot, split from parked-needs at its shared opening map; handed #795 #809 #810 #811 #848 #855 #856 #858; consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high)
- mode 2026-12-03T19:21:09Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: handover 2026-12-03T19:21:09Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/door-reset.log: handed build-gate-port (#809 #810 #811), research-isolation (#856), worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T19:21:35Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl: continue full autopilot (handover 2026-12-03T19:21:09Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-12-03 door messages`
- signposts: A — original in parked-needs/forks/signposts.md
- route: lifecycle
- base: truthful-gates/slots/leaves/parity-mockup-scope, csp-embed-notes, tailwind-v4-guide (waiting on N3 since 2026-11-22; N6 supplies it)
- consultant: B t4xg (claude claude-fable-5-2 medium) and C t4xh (agy gemini-4-neon-high high) active; no drops; no restart at entry (the shared parked-needs map covered this chart and they worked no other chart since)
- seed decisions carried: #809, #810, #811 (taken at import 2026-11-22); no later decision section; seed text checked equal at the handoff pull 2026-12-03
- charting proofs: walk parity diff green on main (118 s), six walk fixtures synthetic, CSP and gate-binding tests 88 pass, pinned Tailwind compile (forks/gate-registration.md, forks/seed-811.md)
- handoff review (A, autopilot): registered repo framework; three standalone issues; no grants, no paid launches, no live runs; seats default, no slots block; no report closed; leaf review B and C, focused check B and C (forks/leaf-review.md)
- handed off: parity-mockup-scope (#809), csp-embed-notes (#810), tailwind-v4-guide (#811) in issues/open, 2026-12-03, no blocked-by
- usage: build-gate-port - operator wait 22.8 min, operator turns 1; A=72354, B=40119, C=unmeasured output (outcome partial)

## Left open

- none

Handed off 2026-12-03
