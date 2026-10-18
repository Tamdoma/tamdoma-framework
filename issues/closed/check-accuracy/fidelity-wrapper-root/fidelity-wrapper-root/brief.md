# Brief: fidelity-wrapper-root

## What
The fidelity check's library authority compares the built component with the element inside the `comp-*` wrapper that carries the declared `data-section`, for tag and class, as the component contract builds it. A missing or ambiguous root fails.

## Why
The contract puts `comp-*` ids on a wrapper `div` around the semantic root, and the check compares the wrapper's tag and class with the built `section`, so every correct section fails as a tag mismatch (#287).

## Done-criteria
1. A library whose `comp-*` wrapper div holds the matching semantic root, with extra showcase classes on the wrapper, passes against the built component.
2. Changing the built root's tag, or removing a required class from it, fails.
3. A wrapper with no descendant matching its declared root value, or with two, fails naming the component. A nested block carrying a different `data-section` value does not make the root ambiguous (A,B).
4. The variant-intent exception and the existing fidelity recording keep their current results.
