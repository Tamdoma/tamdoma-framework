# Leaf review, Slot B

2026-10-29. Disagreements only. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fe0cd6a0-0d0f-448d-a85c-63d74f96c053/scratchpad/leaves/website-page-weight/`. Live source was checked at `fb8c73e5381aafa14300934cff2084d754c8732b`.

## L1. The photo design adds an unapproved source-only fallback

`photo-width-candidates/design.md:34` says a decode failure keeps the largest file only, following satellite behavior. That exception is absent from Taken and contradicts the leaf's requirement to produce candidates for published photos above the specified widths. It also leaves the required dimensions undefined when metadata decoding itself fails.

Remove the fallback and propagate the decode failure with the photo identity. Keeping a successful source-only result requires a new binding exception and a corresponding observable criterion. The existing satellite exception does not authorize changing this website contract.

Evidence: T3, draft `photo-width-candidates/brief.md:7` and done-criterion 1 at `:19`, plus `design.md:34`, read 2026-10-29. T1, `issues/chart/website-page-weight/forks/page-weight.md`, Taken Q1 at `:52` and correction C F1 at `:60`, read 2026-10-29, require candidate generation and dimensions without that exception. The operator's supplied coding rules also prohibit adding an unrequested fallback.

## L2. The proposed wiring proof checks prepared output, not the promised producer behavior

`photo-width-candidates` done-criterion 2 requires image-prop wiring to copy candidates and dimensions from a map entry, including the singular alias. Its design assigns that proof to one added `test:image-prop-wiring` fixture. That command does not run the wiring phase: it writes `fixture.data` directly into the destination data file and then invokes the composition verifier. The verifier currently neither reads the media map nor checks candidate/dimension equality. A manually prepared successful output cannot establish that the changed wiring instructions produced it.

The ownership list includes the fixture runner and instructions, but omits the actual verifier module if the intention is to enforce the new fields there. The design also explicitly excludes model calls and declares no grant, so it supplies no alternative proof through the instruction-driven producer.

Revise the criterion and proof together. Either prove the owned instruction contract and enforce the resulting map-to-image invariant through the real verifier, including a missing-field failure, or provide an authorized proof through the actual wiring producer. Do not count a fixture that supplies the desired result in advance as proof that wiring copied it. Adding a field-copy implementation merely to manufacture that proof would change the settled architecture and needs its own decision.

Evidence: T3, draft `photo-width-candidates/brief.md:20`, `design.md:27` and `:31`, and its empty `readiness.yaml` grants, read 2026-10-29. T3, live `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js`, `materializeFixture`, writes `fixture.data` unchanged; `runVerifier` invokes `verify-composition-coverage.js`. Live `scripts/lib/composition/image-prop-wiring.js`, `validateImagePropWiring`, checks aliases, source labels, path safety and asset existence, not map metadata. Live `subroutines/phases/image-prop-wiring.md`, Steps 3 and 5, contain the producer instructions. All checked 2026-10-29. T3 process rule, `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, requires proof at the real boundary and a deliberate break for new behavior.
