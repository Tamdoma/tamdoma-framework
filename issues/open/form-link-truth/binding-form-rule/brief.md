# Brief: binding-form-rule

## What

#748 item 1. Form-ness comes from the binding, and only component-required form props are swept.

- `design-create-compositions/scripts/lib/candidate-binding.js` `checkBinding`: `isForm` is true when an action or submit prop (`ACTION_PROP`, `SUBMIT_PROP`) is in `binding.shown` or `binding.props`. The Props sweep keeps only action/submit props the component marks required (`required` from `_shared/libraries/component-loader`), skips `outside`, and runs whatever `isForm` says. The CTA comment states the rule.
- `design-create-compositions/test/action-check-fixtures/cases/form-unwired` and `marker-missing-submit`: their bindings show the props their expected findings name (Buffalo's two input edits); expected failures unchanged.

Observable outcome: a hero component with optional form props for some variants passes where its section shows no form.

## Why

#748: `isForm` read the component's Props and the sweep required every action/submit prop to be bound, so every hero failed on the optional alias it did not use (115 `blank-shown action`, 32 `blank-shown submitLabel` on correct data). The sweep is also the only rule catching a required form prop left unbound, so it is narrowed, not deleted (forks/contracts.md pick 4).

## Done-criteria

1. #748 Done when: an optional `action?`/`submitLabel?` on a component that a binding never shows gives 0 findings, and a shown, blank `submitLabel` still fails, through `check-candidate-bindings.js` and through `dev-build-astro/scripts/check-extracted-entries.js`. Proof: a `form-optional-unshown` case in `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` and a case in `bun run test:check-extracted-entries`, the unshown case failing on main.
2. A component-required `action` that the binding neither shows, binds nor declares `outside` fails `blank-shown`. Proof: the action-check fixture runner.
3. A formless binding of a form-capable component with a valid href and an absent paired label fails under the link rule. Proof: the action-check fixture runner, failing on main.
4. `form-unwired` and `marker-missing-submit` keep their expected findings. Proof: the action-check fixture runner.
5. The replays that run the live binding checker over recorded compositions and entries keep their verdicts; a flipped verdict is returned to the operator, never a recording edit (A,D; leaf-review-D P7). Proof: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/binding-checks.test.ts ./.claude/hooks/tests/landing-composition.test.ts`.
