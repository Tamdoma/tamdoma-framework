# Review A: offer-walk-binding (check.review)

Blind initial review; peer review not read. No debate artifacts exist (`debate: no`), as expected.

- Base: `633e9b22046d03d2540198eac737f433f8005951`
- Reviewed head: `b34bdc4e308058e10149981cbe7c12e58906751c`
- Diff: 16 files, +1103/−40. No `AREA.md` in the diff; no `issues/` paths on the branch.

## Verdict: nits

Every done criterion is met by genuine tests over real code paths, all blocking checks pass, design exclusions hold, and the two findings below are non-blocking.

## Criterion evidence (traced, not trusted)

1. Schema gains optional `bindings` (no `item_fields`, with the reason documented) and `project_binding`, no version bump; the gated `project_binding`-in-`bindings` post-check refuses undeclared keys and missing `bindings`; advertising frontmatter declares both and validates; 7/7 frontmatter tests.
2. `draft()` normalizes the bound project once; `--project` conflict throws `PROJECT_BINDING_CONFLICT`; unbound blueprint resolves identically (dedicated test on an unbound real blueprint).
3. Project keys resolve first with source `project_binding`; all four differing-source refusals share `assertProjectBindingAgrees`; real-manifest drafts diverge per slug per the plan's D10 reading (astro name, analytics slug, component-build `[project]` paths via the real registry, deploy clean no-op); overlay refusal covered.
4. Invalid trio (`../x`, `Offer A`, empty) refuses `BLUEPRINT_BINDING_INVALID` through the real CLI with seeded records plus state bytes and parsed hook-state unchanged.
5. Real walk to `completed` (parallelizable manifest close) retains records per D6; re-entry writes the receipt at the brief's exact workspace path before deletion, holding bindings, phase, workflow state, `finished: true`, every record's paths/times, and pre-entry step commits; post-entry hook-state holds none. The test fails if the write moves after deletion (null receipt, missing file).
6. Unwritable walks dir refuses `WALK_RECEIPT_WRITE_FAILED` with `state.md` bytes and parsed hook-state unchanged; perms restored in-test. Pre-write code mutates nothing (verified by reading `enterBlueprintChecked` ordering).
7. Same slug twice uses the full real path both times; second receipt file appears and first-file bytes are identical.
8. Re-entry clears both selection fields (existing lines, no selection-code change in the diff); the full offer list re-resolves from allowlist plus manifest description.
9. `### Later offer` names `/admin-select-blueprint advertising-landing-page` with a new `offer_slug` and the `enter-blueprint.ts ... --bind offer_slug=<slug>` command.
10. Typecheck clean, selftest 1970/0, parity 17/17, contracts ok, `hooks:verify` exit 0 (report evidence at this head; targeted reruns below confirm).

Writer/checker share one rule: both entry and resolver import `PROJECT_BINDING_VALUE_PATTERN` from `phase-actor.ts`; no second copy exists.

Docs: `admin-select-blueprint` claims (binding refusal, `selected_extension_ids: []` on entry, no log rows at selection) all still hold; no documented behavior changed.

## Reruns by this seat (reviewed head, no code change)

- `bun run hooks:typecheck` — clean
- `bun test --isolate ./.claude/hooks/tests/walk-receipt.test.ts` — 4/0
- `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` — 7/0
- `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` — 62/0
- `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` — 48/0
- `bun run hooks:parity` — 17/17; `bun run contracts:verify` — ok

Full-suite rerun not needed: no code changed since the report's green 1970/0 run at this head.

## Findings

### N1: `EffectiveBlueprintContext.projectBinding` is written but never read

`resolveDraftBlueprintContext` and `loadEffectiveBlueprintContext` populate the field, but `boundProjectValue` recomputes the key via `input.projectBinding ?? parseBlueprintProjectBinding(...)`, so each blueprint-mode `draft()` parses the same frontmatter up to 3 times through uncached `readFileSync`. Reason: dead field plus redundant I/O. Nit because drafts run at dispatch scale, not in a loop, and behavior is correct.

### N2: `completed_at as number` lacks its invariant comment

`buildWalkReceipt` casts `record.completed_at` with no comment stating the precondition (the caller refuses unfinished records first, and it is the only caller). Reason: a future caller could miss the precondition and emit receipts with dropped keys. Nit because the current call chain guarantees it.
