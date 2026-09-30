# Bound identities must survive path interpolation (2026-09-30)

## Case

Review B of `offer-walk-binding`, base `633e9b22046d03d2540198eac737f433f8005951`, head `b34bdc4e308058e10149981cbe7c12e58906751c`, found that a shared slug validator did not guarantee shared identity downstream.

## Evidence

`PROJECT_BINDING_VALUE_PATTERN` accepts `offer--a` and `offer-a-`. Real `draft()` resolves the literal `project_slug` to those exact bindings, but `interpolatePattern()` normalizes both `[project_slug]` paths to `offer-a`. Distinct accepted offers therefore share a candidate path. The 121 targeted tests pass because their bound slugs contain only single internal hyphens.

## Learning

For an already validated identity, compare every consumer's output with the original bytes. A shared validator cannot prevent collisions introduced by later normalization. Test accepted edge values as well as rejected values, including two distinct valid identities that a downstream transformation could collapse.
