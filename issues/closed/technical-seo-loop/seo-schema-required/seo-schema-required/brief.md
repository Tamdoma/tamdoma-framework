# Brief: seo-schema-required

## What

Fix verify (`test-verify` remediation route) fails when a built page the fix touched holds a JSON-LD node whose type is in `schema-value-rules.yaml` `business_types` and lacks a property that file's `incomplete_entity` lists as `required` for that group. One script in `.claude/skills/test-verify/scripts/` checks named routes of a built site; `remediation-coverage.md` INTEGRITY CHECK runs it over the affected routes. The JSON-LD walker in `dev-build-astro/scripts/verify-schema-conformance.js` moves to a shared library that file already imports, and both import it.

## Why

A fix added a `Physician` node with identity fields only; verify checked the `@type` string, passed, and Google's Local Business check rejected the deployed page for a missing `address`, costing a second fix-and-deploy cycle (#928). The rule data (`address`, `name`, Google-sourced) and a JSON-LD walker both exist; nothing joins them at verify.

## Done-criteria

1. Over a built site, the script exits non-zero and names route, type and missing property when a named route holds a node of a listed type without a `required` property (a `Physician` without `address`; a nested `employee` node without `address`), and exits zero when the property is present, including when a reference stub's full node with the property sits elsewhere on the same page under the same `@id`. A JSON-LD block on a named route that does not parse exits non-zero naming the route (B). Routes not named are not checked. Proof: the script's own test over fixture dist folders.
2. `remediation-coverage.md` INTEGRITY CHECK runs the script over the affected routes after the build, and a non-zero exit is a FAIL with the script's output. Proof: the reviewing seat reads the subroutine step.
3. `verify-schema-conformance.js` keeps its verdicts while importing the walker from the shared library instead of defining it. Proof: `bun run test:schema-conformance`, `.claude/hooks/tests/gate-route-binding-replay.test.ts` and `.claude/hooks/tests/schema-spine.test.ts` pass unchanged (B).
