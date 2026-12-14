# reserved-dev-paths-staging — test census reason

Areas touched: `.claude/hooks` and `.claude/skills/test-verify`.

The reserved-dev-paths leaf adds no test case and no test file. The rise is
staging lines only: `.claude/hooks/tests/run-with-root-state-guard.test.ts`
grows by 9 lines so its flat sandbox rewrites the exclusions import to
`./reserved-dev-paths` and copies that module beside it, and its mirrored
temporary consumer library copies the module to its mirrored path;
`.claude/skills/test-verify/test/spaced-checkout.test.ts` grows by 1 line
adding the module to the spaced-copy CHAIN. Each line exists so an isolated
copy that stages the updater, the builder or the exclusions file still
loads after those files import reserved-dev-paths.ts. No expectation
changed, and no kept test already staged the new module.
