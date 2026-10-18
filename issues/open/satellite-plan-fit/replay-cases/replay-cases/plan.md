# Plan: replay-cases

## Decisions

- D1. The research skill declares its finalize route as a named `routes.finalize` entry in `.claude/skills/arch-discover-providers/SKILL.md` frontmatter: `[finalize/build-providers-file, finalize/build-pools-file]`. Answers the design's open question: `routes:` is the declaration surface (`skill.schema.yaml:190-198`; `context-build.ts` resolves `routes[routeName]`); a `finalize/` prefix filter on `default` would never produce a handoff `route` value, violating `phase-route-unknown` (`validate-handoff-schema.ts:1258`). Note for review: SKILL.md sits outside the design's enumerated owned surfaces and is added here because nothing else declares routes.
- D2. `readSkillRoute(consumerRoot, skill, route)` in `satellite-replay-consumer.ts` reads a route's entry list from that consumer's SKILL.md via `extractFrontmatter` (`../../hooks/infrastructure/frontmatter-utils`), throwing when the skill, frontmatter or route is absent. Shared reader; no copied list. Design scoping note for review: the lib is touched beyond the named `fixtureRoot` lines because both drivers need the one reader.
- D3. Live driver: exported `buildResearchHandoff(consumerRoot, paths, networkId)` builds the research handoff doc with `route: 'finalize'` and an objective assembled from `readSkillRoute` entries (`'run <e1> then <e2> …'`); `runReplayPrefix` writes it. `PHASES.network-research.describe` updated to name the finalize route.
- D4. Update driver: exported `researchFinalizeObjective(consumerRoot, networkId)` assembles the same objective from the route; exported `sessionHandoffDoc(ctx, handoffId, input)` factors the existing doc literal and adds `route` only when `input.route` is set. First-build session (:1272) passes the objective and `route: 'finalize'`.
- D5. Cycle research session (`run-satellite-update-replay.ts:1711`) gets no `route:`: the design names only the first-build objective (:1272). Note for review: it still names the two subroutines in prose.
- D6. Live driver gains `--fixture-root <dir>` on the full-run path: `parseReplayArgs` extends the existing flag scan, resolves the value absolute, validates `<root>/control/satellite-network-config.json` and `<root>/00-network/` exist before any consumer is built (fail names the missing path), and threads `fixtureRoot` through `runReplay` -> `runReplayPrefix` -> `seedFixtureNetwork(consumer, undefined, { fixtureRoot })`. `--fixture-root` with `--print-plan` fails: print-plan builds outputs from `RECORDED_00_REL` (`:127`) which a custom root would not hold. Trial subcommands unchanged.
- D7. Serial-solo: one unit, no workers (implement-issue rule for a single-unit run).

## Read-first

- `.claude/workflow/scripts/run-satellite-live-replay.ts` (objective `:1135`, handoff `:1129-1145`, `main` `:1970-2004`, `argValue` `:198`, `fail` `:193`, PHASES `:173-186`, USAGE `:140-160`)
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (`runSessionPhase` `:1200-1240`, first-build objective `:1272`, `readPinnedTier` `:346`, cycle objective `:1711`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`FixtureSeedOptions` `:50`, `seedFixtureNetwork` `:235-275`)
- `.claude/skills/arch-discover-providers/SKILL.md` (`routes:` frontmatter `:53-61`)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `isFrontmatterError`)
- `.claude/hooks/infrastructure/subroutine-registry.ts` `resolveRouteEntries` `:155-167` (precedence: override -> phase route)
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` (existing seed default proof)
- `.claude/hooks/tests/satellite-live-replay-cases.test.ts` (new criterion tests)

## Interfaces

- `seedFixtureNetwork(consumer, config?, { fixtureRoot })` — `fixtureRoot` defaults to the plumbing fixture; unchanged signature.
- Handoff `route` key — validated against `fm.routes[route]` (`validate-handoff-schema.ts:1243-1260`); `inject-context` loads the route's subroutine docs (`context-build.ts:184-228`).
- `extractFrontmatter(text)` — parsed YAML or `{_error}`.

## Checklist

Wave 1 (serial-solo, all in this leaf):

| # | File | Change |
|---|---|---|
| 1 | `.claude/skills/arch-discover-providers/SKILL.md` | add `routes.finalize` = the two finalize subroutines |
| 2 | `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` | add `readSkillRoute` |
| 3 | `.claude/workflow/scripts/run-satellite-live-replay.ts` | `--fixture-root` + `parseReplayArgs`, `buildResearchHandoff` + `route`, describe text, USAGE lines |
| 4 | `.claude/workflow/scripts/run-satellite-update-replay.ts` | `sessionHandoffDoc` + `route`, `researchFinalizeObjective`, first-build call site |
| 5 | `.claude/hooks/tests/satellite-live-replay-cases.test.ts` | committed at plan.synthesis |

Docs: `.claude/workspaces/seo/satellite-network/runbook.md` gains one line under the live-replay block for `--fixture-root`; no agent doc affected.

## Verification

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. No option seeds today's network | `parseReplayArgs([]).fixtureRoot === undefined`, so `seedFixtureNetwork`'s default (plumbing fixture) governs; the existing consumer test then proves seeded bytes equal the plumbing fixture's | `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` plus `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` | seconds | option parse or seed default change |
| 2. Fixture root without control config/`00-network` fails before any session | driver subprocess exits non-zero before consumer creation; stderr names `<root>/control/satellite-network-config.json` and `<root>/00-network` | same test file, subprocess case | seconds | preflight or flag parse change |
| 3. Handoffs name the declared route, read never copied | `doc.route === 'finalize'` in both builders; objective strings contain every `readSkillRoute` entry and pick up a changed route (scratch `finalize/judge-fit` case); repo SKILL.md route resolves | same test file, three cases | seconds | route or handoff doc change |
| 4. One full replay at head passes to pending human gate | `<evidence>/receipt.json` (`label: live`, `source_revision` = leaf head), `network-human-gate` pending in extension events, checker `{"pass":true}` | `bun .claude/workflow/scripts/run-satellite-live-replay.ts` then `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt <evidence>/receipt.json`; record revision, date and both commands in the implementation report | hours | leaf head or plumbing fixture change |

No `merge_checks` added; `checks.cheap` remains the only repo check the brief names implicitly through implementation. Restart boundary for the slow run: a failed full replay restarts from scratch at `main` (no `--from-stage` on the live replay); evidence under `.temp/satellite-live-replay/<sha12>/`.

## Planned tests (red at base)

`bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` — `check replay-cases-criteria-red: 1` (log `implementation/check-replay-cases-criteria-red-1792310538182-1477689.log`), 6/6 failing:

- `parseReplayArgs` undefined (criteria 1+2 parse)
- subprocess rejects `--fixture-root` as unknown flag (criterion 2)
- `readSkillRoute` undefined (criterion 3 reader)
- `buildResearchHandoff` undefined (criterion 3 live handoff)
- `researchFinalizeObjective`/`sessionHandoffDoc` undefined (criterion 3 update handoff)
- `--print-plan` conflict message absent (criterion 2/flag semantics)

Committed on branch `replay-cases` at `b3abc398` before product code.
