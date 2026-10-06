# Plan: cadence-canned-pins

## Brief/design conflict note

The brief's observed staleness is not live at base e612d10ee: both canned sets already match the five current template hashes, `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` runs 17 pass / 0 fail, and `bun run test:drip-cadence` exits 0 with a clean `git status`. The 09-28 and 09-29 commits synced both sets. What remains true at base: the replay set has no regenerate producer (only the drip set is written by `regenerate-fixture.ts`), `run-fixture.ts:105` regenerates before any staleness check so a stale tracked set is silently replaced, and no package script runs the canned pin. Per skill rule the design wins; the three done-criteria stand against the current base.

## Decisions

D1. The regenerate script is the single producer of both tracked canned sets. Extend `regenerate-fixture.ts` to also write `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/` with a second hand-written `cannedSuggestions` block matching today's tracked replay content verbatim (idea ids `site-1-*`, page ids `products-we-use`/`home`, dilutor `replace_url` `https://cottonwood-plumbing.example/`). Before writing the replay dir, `rmSync` it so stale hash-named files disappear. The engine's `<hash>.<site_id>.json` fallback stays untouched.

D2. The staleness check is a new script `.claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts`, sibling to `verify-prompts.ts`. For each of the five templates and each tracked canned dir it asserts: exactly the five `<sha256(template bytes)>.json` files exist (no extras, `*.site-*.json` leftovers count as extras for the drip dir only if untracked — read the dir listing, allow only the five expected names), each envelope's `prompt_template`/`prompt_hash` match, `suggestions` non-empty. Failures name the template and dir, exit 1, and print `run bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts`.

D3. `run-fixture.ts` keeps regenerate-first for the whole fixture but gates it: the first executable step runs the D2 verifier before `regenerate()` at :105, so stale canned pins fail the suite instead of being overwritten. Every later `regenerate()` call is unchanged — they restore mutated fixture state, not staleness.

D4. Two package script lines, both named `test:cadence-canned` and `test:satellite-update-replay-fixtures`:
- `"test:cadence-canned": "bun .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"`
- `"test:satellite-update-replay-fixtures": "bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts"` (`./` prefix per lesson: bare path is a name filter, runs zero tests green).

## Read-first

- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — writes drip fixture + canned set; lines ~214-318 hold `cannedSuggestions`.
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — :105 `regenerate()` before checks; `cannedPath` helper at :67 hashes templates.
- `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` — C1 naming/contract pin, C2 mix pins the replay set's content shape.
- `.claude/workflow/scripts/run-satellite-update-replay.ts:1516-1570` — replay consumer; `loadCanned` throws naming template+path when tracked set is stale.
- `.claude/skills/write-satellite-publish-cadence/scripts/verify-prompts.ts` — failure-list/exit-1 style to mirror.
- `package.json` — script block near `"test:drip-cadence"` (:113).
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `./` prefix rule.

## Needed interfaces

None new. The verifier uses `crypto`/`fs`/`path` like its siblings; the engine canned contract (`prompt_template`, `prompt_hash`, `model_used`, `suggestions`) is unchanged.

## Checklist

### Wave 1 (three units, disjoint paths, no shared test resource, no ordering)

U1 — `regenerate-fixture.ts` replay producer
- Owns: `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts`
- Add a second suggestions object for the replay set (transcribe the five tracked replay canned files verbatim) and write `<hash>.json` envelopes into `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/` after `rmSync`ing that dir; keep drip writing as is.

U2 — staleness verifier + suite gate
- Owns: `.claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts` (new), `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`
- New verifier per D2; in `run-fixture.ts` add `run([".claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"])` before the first `regenerate()`.

U3 — package scripts
- Owns: `package.json`
- Add the two lines in D4 near the other test scripts.

### Wave 2 — verification is the implement slot's proof step, not a code unit.

## Acceptance evidence

Criterion 1 (each set has exactly one canned file per template by current hash, produced by regenerate): run `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts`, then `git status --short` under both canned dirs is empty and `bun run test:satellite-update-replay-fixtures` is green (C1 checks filename set + envelope fields, C2 checks content shape). Proof size: seconds. Rerun trigger: any template or canned-set edit. Note: producer identity is proven by clean-tree determinism; an existing tracked file is evidence of a producer only if regen reproduces it byte-for-byte, which the clean status shows.

Criterion 2 (fixture suite leaves tracked files unchanged): `bun run test:drip-cadence` exits 0 and `git status --short` is empty. Seconds-to-minutes (suite spawns many child `bun` runs; ~1 min observed). Rerun: any `run-fixture.ts` or regenerate change.

Criterion 3 (one-byte template change → package-run check fails naming template; restored → green): `printf 'x' >> .claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md`; `bun run test:cadence-canned` fails naming `new-article` and both dirs; `git checkout -- <template>`; `bun run test:cadence-canned` passes. Record the red and green outputs in the implementation report. Seconds. Rerun: any verifier or template change.

Blocking checks (unchanged contract): `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` all pass at base and head — record both results. `bun run test:drip-cadence` and `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` pass.

## Docs

No agent or human doc is affected: `grep -rln 'canned-llm-output'` shows only code/test files, and SKILL.md does not mention the canned mechanism.

## Open limitations

- The verifier pins names, envelope fields and non-empty suggestions, not full canned-content semantics; content correctness for the drip set stays covered by the fixture suite's behavioural assertions, and for the replay set by `fixtures-verify` C2.
- `regenerate-fixture.ts` still deletes and rebuilds the whole drip fixture dir; tracked staleness elsewhere in that fixture is still regenerated over — out of this leaf's scope.
