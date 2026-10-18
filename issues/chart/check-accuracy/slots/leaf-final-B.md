# Slot B final-shape check: check-accuracy

Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ca/`. Evidence paths are relative to `/home/ivan/Work/infra/tamdoma/framework`.

- F1: agree.
- F2: agree.
- F3: agree.
- F4: agree.
- F5: agree.
- F6: agree.
- F7: agree.
- F8: agree.
- F9: Remaining disagreement. `component-loader/design.md:16` and `component-loader/brief.md:13` make `src/components` the universal base. The cited producer explicitly overrides that base when `offer_slug` is bound: `.claude/skills/dev-build-astro/subroutines/phases/component-build.md:60`, `:71` writes components under `src/offers/<slug>/components`, and `:174` forbids writes to shared directories. A valid matched offer component would therefore resolve under the wrong root. **Exact change wanted:** define nonempty `astroComponent` paths relative to the explicitly bound component root. State the producer's two bases: `<project>/src/components` normally and `<project>/src/offers/<slug>/components` for an offer-scoped build. Carry that distinction into the caller contract and the matched-file proof at `component-loader/design.md:26`. Keep missing-root failure and the parameterized loader. The extracted-entries caller wiring can remain owned by its dependent leaf.
- F10: agree.
- F11: agree.
- F12: agree.
- F13: agree.
