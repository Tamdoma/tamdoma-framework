# Brief: bun-test-exit-cleanup

## What

`.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` and `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` remove their temp roots in `afterAll`. The dead `process.on('exit')` lines in `validate-handoff-schema.test.ts` (two) and `context-embed.test.ts` (one) are deleted. They sit beside working teardown. `validate-handoff-schema.test.ts` registers its route-fixture cleanup before it writes into the checkout. (A,B,C,D,E)

## Why

#671: `bun test` never fires `process.on('exit')` or `beforeExit`, so cleanup registered there never runs. Three files leak a temp root per run. Slot B saw 20 leaked roots after one green run. One leaking file was copied in on 2026-11-18.

## Done-criteria

1. One `bun test` run of the three leaking files, with a private `TMPDIR`, leaves no temp root behind and passes. A run of a scratch probe file that registers cleanup only on `process.on('exit')` does leave one, which is the mechanism the fix avoids. Proof: `TMPDIR=<scratch> bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`, with the leaf report listing `<scratch>` before and after both runs. The probe is not committed. (A,B,D,E)
2. The five edited files hold no `process.on('exit')` or `beforeExit` cleanup, and each still passes. Proof: the diff; `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/context-embed.test.ts` passes, plus criterion 1's run. (A,B,C,D,E)
3. A setup failure in `validate-handoff-schema.test.ts` after its first route-fixture write into the checkout still removes that fixture. Proof: in a disposable checkout, a planted throw after the first write, run once, leaves the fixture directory absent when the process exits; the leaf report shows it. The planted throw is not committed. (A,B,E)
