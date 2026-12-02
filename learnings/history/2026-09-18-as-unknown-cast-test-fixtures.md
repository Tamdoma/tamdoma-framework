# `as unknown` casts on test fixtures silence contract drift

Date: 2026-09-18
Case: go-live-public-resolution review

## Evidence

`test/deploy-core.test.ts` casts the `readinessDependencies` return (`as unknown as CustomDomainReadinessDependencies`) and ~10 `classifyReadiness` inputs (`as unknown as Parameters<typeof classifyReadiness>[0]`). The casts were needed because inline literal types widen (`verdict: string`, optional fields), but they also disable excess-property and required-field checking against the contract.

## Learning

A fixture cast through `unknown` compiles forever: if `CustomDomainReadiness` gains or renames a required field, the fixtures keep typechecking while no longer matching the emitted shape, leaving schema validation as the only net. Prefer a typed helper signature or `satisfies` so the compiler, not the schema test, catches fixture drift first.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/972
