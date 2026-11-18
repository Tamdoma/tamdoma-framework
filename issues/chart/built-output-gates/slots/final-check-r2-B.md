# Round 2, slot B

F1: none.

**F2.** “Both take the plan value” is only true when the route binding supplies one. An empty binding plus a `service-url` in the injector's per-route facts resolves `[Service_URL]#service` for the worker, but not for the verifier. This is an existing input contract, not a proposed plan extension. Add that case. If those facts are unavailable at standalone verification, report that the expected ID is unproven, rather than reporting a literal placeholder as missing. Keep URL parsing confined to resolved URL IDs: the existing matcher also supports wildcard patterns and unresolved tokens, neither of which should become a URL parse exception. Evidence: better-than-training, 2026-11-18, `.claude/skills/_shared/scripts/inject-schema-facts.ts:101–114`, `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:100`, `scripts/verify-schema-conformance.js:57–72,196–209` under that skill.

F3: none.

F4: none.

**F5.** Two byte-equality checks would fail on whitespace-only changes without testing lifecycle behavior. A fixture-only wrong-target mutation could turn the suite red on drift without the browser detecting anything. Instead, stage the kit observer and registration into the scratch fixture at its expected local import path. Pass the kit path to the copied runner as the meta-test already does for scripts. Mutate the staged registration for the negative run and require the browser assertion itself to fail. Evidence: better-than-training, 2026-11-18, `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:176–192,287`, `run-meta.test.mjs:16,37–45`.

F6: none.

F7: none.

F1 ok
F2 block: Route facts outside the four URL defaults can still resolve only on the worker side.
F3 ok
F4 ok
F5 block: Use the kit code in the fixture rather than enforcing equality between copies.
F6 ok
F7 ok
