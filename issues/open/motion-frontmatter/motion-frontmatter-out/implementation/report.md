# Implementation report: motion-frontmatter-out

## Base and head

- Base: `bf8b485b5bbea521bb037ac38e97a86369cec8f0` (origin/main at implement end)
- Committed head: `ce5158a67e62d36b007b60d410096a5812474814`
- Refreshes: branch rebased `70c01326cb`→`3674ca9aca` before the first unit (no conflicts), then `3674ca9aca`→`bf8b485b5b` after the implementation commit (no conflicts); both touched only unrelated lanes (cf-workers-deploy, lens).

## Run mode

Serial-solo per plan D5: the single wave holds one unit, A implemented with no workers, no sub-briefs, no worker worktrees. No paid calls, no live resources.

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/skills/_shared/libraries/motion-vocabulary/index.js` | Product fix (D1, D2): `extractMarkupSourceRecords` detects leading frontmatter for kind `astro` only, empty frontmatter included, scans the template slice alone, produces no frontmatter `js` record, and rebases every extracted record through `embeddedRecord` on the original record so template lines/columns count from the file start. |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` | Test (commit `ef385bb0f3`): `html-leading-dashes-not-frontmatter` case locking D2. |
| `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` | Test (commit `ef385bb0f3`): `frontmatter` offset row deleted; its parse-error expectation is false once frontmatter is no longer parsed as JavaScript; reason rides in the commit message per plan D3. |
| `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` | Test wiring (commit `ef385bb0f3`): `frontmatter-driver` and `frontmatter-empty` added to the `--self-test` cases with expected exit 0. |
| `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver/`, `frontmatter-empty/` | Test (commit `ef385bb0f3`): criterion 1 and 2 fixture projects. |

No doc is affected: grep for `frontmatter` over the motion-vocabulary docs and the `dev-build-astro`/`dev-create-pitch` SKILL.md files finds claims only in owned code files. No AREA.md under 40-line constraint applies.

## Done-criterion proof

### Criterion 1 — fixture with `<script>` string constant and top-level return passes; base fails with `MOTION_JS_PARSE_ERROR`

- After: `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` on head `ce5158a67e` — exit 0, stdout `motion-coverage: ok`. Log: `implementation/check-c1-proof-final-1795911565725-3049614.log`.
- Before (base): same command on the base state — exit 1, stderr `MOTION_JS_PARSE_ERROR:index.astro:5:3:babel: 'return' outside of function. (4:2)`. Log: `implementation/check-c1-c2-base-red-final-1795910899997-2559212.log`.

### Criterion 2 — empty frontmatter gives the same result

- After: same CLI on `frontmatter-empty`, head `ce5158a67e` — exit 0, `motion-coverage: ok`. Log: `implementation/check-c2-proof-final-1795911566093-3049750.log`.
- Base state green as charted (`empty exit=0` in the same base log); regression guard whose violation demonstrations sit in plan.md (E1/E2 logs beside this report).

### Criterion 3 — template findings keep their location

- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` on head `ce5158a67e` — exit 0, `PASS motion vocabulary fixtures (77 corpus, 9 drift)`: `corpus/embedded-style-offset` still expects and gets 7:3, the `script` offset row passes unchanged, no `offset/frontmatter` row remains, and the D2-lock corpus case passes. Log: `implementation/check-c3-proof-final-1795911566703-3049957.log`.

## Configured checks

`akrogon verify` on committed head `ce5158a67e`: setup exit 0 (`check-setup-1795911572847-3052114.log`, ~2 s), cheap exit 0 (`check-cheap-1795911597987-3052114.log`, ~25 s) — `verify leaf ce5158a67e62d36b007b60d410096a5812474814: green`. Wall times well under a minute each; no command in this leaf is sized minutes or more. merge_checks not run by this seat — the land run owns them.

## Known limitations

- Criterion 2's fixture cannot distinguish "empty frontmatter recognized" from "not recognized" on its own: scanning over the inert bytes `---\n---` finds no records either way (recorded in plan.md for review). Its teeth are boundary correctness under recognition (E2) and driver visibility (E1).
- The design's exclusion stands: a `---` line inside a frontmatter template string ending the frontmatter early is pre-existing, unreported, not charted, and unchanged here.

## Incidents

- `akrogon run-check` queued silently for minutes twice because a merge batch land run held the framework repo; per the lifecycle rule this is a wait, not a failure. Proofs ran after the batch drained at 00:18:41Z. No retry needed; every recorded result is from a completed run.
- One stray `MOTION_JS_PARSE_ERROR` stderr line ordering in combined logs is stderr/stdout interleave, not a second failure.

## Unverified criteria

None. All three done-criteria proven green on the committed head; no blocked checks.
