# Brief: action-function-checks

## What
The CTA-terminal rule (rule 17, CTA_TERMINAL_MISSING) goes, with no universal presence rule in its place. Every action the approved design shows is checked for function on every dispatched family page:
- Links keep their label and target as a pair, targets resolve, and activation reaches the destination.
- Phone and email values match the business source.
- Forms reuse the form-integration stages.
- Conditional actions are checked where their condition applies.

It consumes:
- From candidate-binding-check: the shown-action set recorded in each candidate binding, learned from approved evidence before output.
- From finished-site-review: the rendered review's missing-needed-action finding. It replaces the function the CTA-terminal rule protected.

## Why
#140: a fixed "CTA last" rule halts approved designs that place actions elsewhere. Meanwhile broken targets, placeholder links and unwired forms can pass.

## Done-criteria
1. A page with an early form followed by details passes. A page whose only action is in the hero passes. A policy page without a sales CTA passes.
2. A missing approved action, a placeholder target, a broken internal link or fragment and an unwired form each fail with a named finding routed to its producer. A real fragment target passes.
3. A phone or email action whose value differs from the business source fails.
4. A form action is checked through the form-integration structure, provenance, consented-delivery and browser stages, with no provider call in composition finalize. Unproven delivery is recorded as unverified, not as an unwired form.
5. A required conditional action missing after its condition resolves fails. An optional action absent under its condition passes.
6. CTA_TERMINAL_MISSING and rule 17 no longer appear in composer guidance or validation, and the composer never adds a closing CTA on its own.
7. Landing pages keep their wireframe conversion path checks.
8. The action check stage (9) runs in the composition spine (`bun run hooks:selftest`). (B)
