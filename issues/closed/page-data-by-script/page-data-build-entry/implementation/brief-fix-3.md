# Worker brief fix-3: build entry media inputs, spec-root shape, map-before-publish, legacy mode, dead component-map fallback (check.fix repair, review items B F1/B F3/A F2/A F3 + part of B F2/A F1)

## 1. Goal

Repair the build entry chain so the production invocation shape works end to end. Plan corrections 1, 3, 4 and the runner-fallback half of correction 2 in `plan.md` `## Implementation notes — check.fix corrections, 2026-11-25` are the binding record. The reproduction tests are committed on the lane and red; your job is the product repair that turns them green WITHOUT editing any test.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts` — every test passes (currently 15):
   - all pre-existing criterion 1/2/3a/5 tests (must turn green — the lane head fails them on the production-shaped fixture)
   - `media producer inputs reach the entry (bundle lane) > an entry run with the producer inputs publishes and derives the reviewed asset`
   - `a reviewed assignment rebind reaches the built HTML > rebinding the slot to a different reviewed image shows the new image in the build`
   - `legacy lane > an entry run without writer and composition inputs builds without deriving`
   - `legacy lane > exactly one of writer-content and compositions is still INVALID_INPUT` (already green, must stay green)
2. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts` — 26 pass (docs unchanged in your scope; this is a regression guard)
3. `bun run hooks:typecheck` passes.
4. `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` and `bun test --isolate ./.claude/hooks/tests/extract-template-family-spine.test.ts` pass (the runner fallback removal must not break the recordings — they pass `--component-map` explicitly; verify).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — the chain owner
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — the derivation runner (`--component-map` fallback at ~line 195-197)
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — frozen dependency; read `PublisherInput`, `planMedia`/`publishMedia` staleness, the `map` command surface. You may NOT edit it.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — the producer invocation contract ("`--spec-root` is the repository root")
- `.claude/hooks/tests/page-data-build-entry.test.ts` — the committed repro tests: READ them first, they define exact behavior
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` — items B F1, B F3 and "Handed to A"

## 4. Change list and needed interfaces

You own exactly:
- `.claude/skills/dev-build-astro/scripts/build-entry.ts`
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`

Required repairs (judge the smallest correct diff against the repro tests):

a. **spec-root shape.** The publisher treats `--spec-root` as the repository root and resolves `.spec/shared/...` beneath it. The entry's default resolution (`findSpecRoot` or whatever exists) currently hands over the `.spec` directory itself. Fix the default to the directory *containing* `.spec` — the repro fixture lays out `<root>/.spec/shared/...` and invokes the entry with no `--spec-root`.

b. **Producer input forwarding.** The entry must accept `--bundle-root <path>` and `--map-path <path>` (both already publisher inputs) and forward them — plus the already-accepted `--design-system` — to BOTH media invocations below. `--offer-slug` continues to skip the media step entirely.

c. **Map before publish (rebind).** The media step runs the publisher's `map` command with the entry's full producer inputs immediately before `publish` in the same step. A changed assignment manifest must reach the build instead of dying on `SITE_MEDIA_MAP_STALE`. The publisher is frozen: you cannot change its staleness semantics, so the entry refreshes the map itself — that is the design intent (derivation consumes what publish committed). Keep the step name/ordering contract (`media-publish` still precedes `page-data-derivation`; the map run happens inside the media-publish step or as part of it — keep emitted step names stable since tests may pin them; check the test file).

d. **Legacy mode.** `--writer-content` and `--compositions` become optional in combination: both absent = legacy mode (media step and CSP/build run; the derivation step is skipped — log/emit accordingly); exactly one present = `INVALID_INPUT` halt as today. `--offer-slug` semantics unchanged. A legacy project with no `.spec` ancestor must still build (media step with no resolvable spec root: judge from the publisher's behavior — an absent pool means an empty plan; confirm by running the legacy repro).

e. **Dead component-map fallback.** In `derive-page-data.ts` delete the `<project>/component-library/_component-map.json` existence fallback: nothing in the real pipeline writes there, and every invocation site now passes the flag explicitly. Composition runs without `--component-map` must keep halting `INVALID_INPUT` (the extractor already enforces this). The meta-lookup fallback stays (the prepass genuinely writes that path).

Do NOT edit any documentation in this brief — call-site docs and blueprint bindings are the next worker's scope.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — red tests mean your repair is wrong; return a mismatch with evidence if you believe a test is wrong.
- Do NOT edit `site-media-publisher.ts` (frozen per plan), `extract-template-family.ts`, or any doc file.
- Do NOT skip the media step in website mode or weaken the publish staleness halt.
- Never run `git stash`; set work aside as a WIP commit and `git reset --soft <creation commit>` before returning, making one commit total.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the repro tests; implement (a), (b), (d), (e). Run the full test file once to see where you stand.
2. Implement (c) — map before publish. Iterate on the test file until all 15 pass.
3. Run the docs test, both spine suites, and the typecheck.

Advisory size: 2 files, under 60 turns. The test file spawns real astro builds (~1s each, 300s per-test timeouts); expect a full run of the file to take several minutes — budget for it and run it in the foreground with a long timeout.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts
bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts
bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts
bun test --isolate ./.claude/hooks/tests/extract-template-family-spine.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Never `akrogon verify`.

## 8. Done-when, evidence and report

All criteria green, one commit on top of your worktree's creation HEAD (read it with `git rev-parse HEAD` before starting), reported back with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
