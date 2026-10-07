# Brief 3 — inject-context locked route lists (plan D6 part 2)

## 1. Goal

Update `.claude/hooks/tests/inject-context.test.ts` so the locked subroutine lists match the new route split: `data-extraction-prep` is now 7 entries without `prep/offer-reservation`, and a new case pins `offer-data-extraction-prep`'s 8 entries including `prep/offer-reservation`. Implements plan D6(2).

## 2. Acceptance criteria

1. Existing test `dev-build-astro data-extraction-prep route emits its locked subroutine list` (~:614-627) expects exactly: `phases/environment-check`, `phases/setup`, `phases/tailwind-setup`, `phases/font-setup`, `phases/content-collections`, `prep/shared-data-prepass`, `prep/compute-content-batch-assignments` (7 entries, same order minus offer-reservation). Keep the `mockup-analysis` negative assertion.
2. A new test pins `offer-data-extraction-prep`: emit that route and assert the full list `phases/environment-check`, `phases/setup`, `phases/tailwind-setup`, `phases/font-setup`, `phases/content-collections`, `prep/offer-reservation`, `prep/shared-data-prepass`, `prep/compute-content-batch-assignments`. Use the file's own helpers — `writeBlueprintHandoff` accepts a `route` override (:48-63): `writeBlueprintHandoff(root, { blueprint: 'website/local-business-website', phase: 'development-data-extraction-prep', skill: 'dev-build-astro', route: 'offer-data-extraction-prep' })`. If a blueprint-phase pin is cleaner (advertising-landing-page's phase now declares `route: offer-data-extraction-prep`), use `writeBlueprintState(root, 'landing-pages/advertising-landing-page')` + `writeBlueprintHandoff` with `blueprint: 'landing-pages/advertising-landing-page'`, `phase: 'development-data-extraction-prep'` — verify the ALP file at `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:99-103` actually declares it before choosing this form; the sibling unit U4 changes that line in parallel, so prefer the `route` override form to avoid cross-unit flakiness.
3. All existing tests in the file keep passing.

## 3. Read-first list

- `.claude/hooks/tests/inject-context.test.ts` — `mkSpecRoot` (:31), `writeBlueprintState` (:41), `writeBlueprintHandoff` (:48), `runBlueprintStdout`/`runBlueprintRoute`/`sectionTitles` (:567-604), the locked-list test (:614)
- `.claude/skills/dev-build-astro/SKILL.md` — routes map (:255-275) — the offer route already exists on this worktree's HEAD
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- Owns: `.claude/hooks/tests/inject-context.test.ts` only.
- Interfaces: `runBlueprintStdout(phase, skill?)` returns injector stdout; `sectionTitles` extracts `## Subroutine: <name>` titles. No new helpers needed unless copying the existing test block wholesale.

## 5. Do-not

- Do not edit SKILL.md, the validator, or any other test file. Reason: owned by sibling units. Exception: a revised brief.
- Do not weaken the locked lists to substring/contains checks. Reason: the whole point is an exact pinned order. Exception: none.
- Do not change or delete other existing assertions. Reason: they pin live behavior. Exception: a cited failure proving the expectation was already wrong.
- Return a mismatch with evidence if the helpers don't behave as described. Exception: a revised brief authorizes it.

Reasons and exceptions restated: only this test file, exact pinned lists, no weakening; deviations need a revised brief.

## 6. Ordered steps

1. Read the read-first files.
2. Update the `data-extraction-prep` locked list (criterion 1).
3. Add the `offer-data-extraction-prep` locked-list test (criterion 2, prefer the `route` override form).
4. Run `bun test ./.claude/hooks/tests/inject-context.test.ts` — all pass.
5. Run the Commands section check.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
```

Plus iterating: `bun test ./.claude/hooks/tests/inject-context.test.ts`

## 8. Done-when, evidence and report

Done when both locked lists are pinned and green. Commit only `.claude/hooks/tests/inject-context.test.ts` on this worktree's HEAD with final trailer `Test-Change: .claude/hooks/tests/inject-context.test.ts updated data-extraction-prep locked list (dropped prep/offer-reservation) and added offer-data-extraction-prep locked list; route split in SKILL.md changed live behavior; only the one locked-list expectation changed`. Report the commit SHA and the before-failure output (the old list failing on 7 entries) as evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
