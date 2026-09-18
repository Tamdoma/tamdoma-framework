# Naming convention

## Question
Q6. Keep `<Type> - <Subject>` naming advisory in generation, or make it an import gate that renames existing resources?

### Carries
- #20 consumer added a `NAME_SHAPE` regex gate and `triggerNamePrefixes`.

## Findings
- practitioner (B): Julius Fedorovicius, Analytics Mania naming conventions, read 2026-09-18: naming helps operators, is not GTM syntax.
- better-than-training (B): Merge conflicts key on names (Google guide above), so renaming creates duplicates instead of replacing.
- Recommendation (both): advisory convention in generation, stable identities on re-import, no regex acceptance gate. A migration, if ever wanted, carries an explicit old-to-new mapping.

## Taken
Operator 2026-09-18: "6a - But make it as enforceable as it it can be without being deterministic too much. I don't want to overcomplicate it. Look at our core values. This is important but not that important to increase the mental model and the complexity. But I would still like it to happen most of the time, if not all of the time."
Advisory, applied by default: the generator always emits convention names, so generated containers follow it every time; the verifier warns on deviation and never fails an import. No rename migration, no regex gate. Foreclosed: blocking gate.
