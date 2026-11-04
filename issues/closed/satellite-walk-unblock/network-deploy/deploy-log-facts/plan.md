# Plan: deploy-log-facts

One writer beside `parseLogFacts` renders a log as facts frontmatter plus a free body, validates the rendered bytes through the same parser path the completion hook reads (schema, contradictions, dispatch-context checks via `logFactsContextForLogPath`), and only then writes the file. `run-network.ts` (DONE and FAILED writes) and the five `outputs.log_path` writes in `deploy-core.ts` go through it. Design note: the locked design names the writer's validation as "the same rule code the parser uses (or renders and then parses)"; the render-then-parse form is taken so there is exactly one rule definition and one validation call site.

## Decisions

- **D1**: `writeLogFacts(logPath, facts, body)` in `.claude/hooks/infrastructure/log-facts.ts`, async. `facts` is `{ skill, outcome, coverage, units, inventory, local_plans }` (`LogFacts`-shaped). It resolves the path with `resolveRepoPathField`, renders `---\n<yaml>---\n\n<body>`, parses the rendered content with `parseLogFacts(content, logFactsContextForLogPath(logPath))`, and writes `fs.mkdirSync(dirname, recursive)` + `writeFile` only when the parse holds. Refusals throw `UnresolvedLogFacts` unchanged (never a different error, never a partial write). Context lookup: writer-owned via `logFactsContextForLogPath`, so a log path with a dispatch record validates against the dispatched skill and unit ids at write time (lesson 2026-10-21: never prove with a null-context read).
- **D2**: YAML emitted with `js-yaml` `dump` (already a dependency through `frontmatter-utils`), keys in contract order `skill, result, coverage, units, inventory, local_plans` — `sortKeys: false` on an object literal. `coverage` renders `complete` or `{ residue: [...] }`; `units` renders `[]` or the list; `result` renders the outcome verbatim. No `status` key: contract makes it optional mirror, all producers write `result`.
- **D3**: Callers pass `skill: 'dev-cf-pages-deploy'`. Both scripts belong to that skill (the only skill whose dispatch spawns these scripts; `outputs.log_path` writes in `deploy-core.ts` and the `run-network.ts` run log share it) and no per-route name exists. Constant declared once in `deploy-core.ts`, exported for `run-network.ts`.
- **D4**: Callers pass `units: []` and `coverage: { kind: 'complete' }` unconditionally. Deploy lanes never carry `work.items`; a handoff that does makes the context check refuse at write time (loud stop over silently wrong facts, matching "unresolved facts are never treated as complete").
- **D5** (answers the design's "Open for the plan"): the skills typecheck resolves the hooks import — `test:migrate-deploy-workers:typecheck` (`tsc --moduleResolution bundler`) already compiles `deploy-core.ts`, and skill scripts already import `../../../hooks/infrastructure/` (`hook-state`, `phase-actor`, `paths`, `hash-canonical`). `run-network.ts` is not in a typecheck lane today; the leaf's run of `test:migrate-deploy-workers:typecheck` plus `bun test` compilation covers the new import.
- **D6**: The log body keeps the existing `DONE\n`/`FAILED\n` first line and `Log:`/status-note lines verbatim — "the existing text as the body". Existing assertions (`toContain("DONE")`, `toContain("FAILED")`) still hold; nothing else reads the body per the contract.
- **D7**: Tests extend existing files only: writer cases in `.claude/hooks/tests/log-facts.test.ts`, run-network cases in `test/network-deploy.test.ts`, deploy-core cases in `test/deploy-core.test.ts`. No new test file (a new skill test file would need a `package.json` `test:cf-pages-deploy` entry the brief does not name).

## Read-first

- `.claude/hooks/infrastructure/log-facts.ts` — parser, `UnresolvedLogFacts`, `logFactsContextForLogPath`, `renderLogFactsContract`; writer lands beside them.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`/`js-yaml` reuse; frontmatter delimiter shape.
- `.claude/skills/_shared/log-facts-contract.md` — the contract the writer enforces.
- `.claude/hooks/tests/log-facts.test.ts` — `require` harness, `openDeclaredOutputWindow` seeding (criterion-7 describe), `expectUnresolved`.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — the two terminal `writeFile(log_path, ...)` sites.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — five `outputs.log_path` writes: `finishLivenessFollowUp`, `finishActivatedDeploy`, hash-identical shortcut, normal tail of `runSingleSiteDeploy`, `runPerPitchDeploy` tail.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` — `setupNetwork`/`runNetworkDeploy` spawn env (`TAMDOMA_TEST_SPEC_ROOT` = fixture `.spec`); writer context in the subprocess reads an empty state (validated when the parent's seeded window is read in-process).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — `createFixture` (rebinds `TAMDOMA_TEST_SPEC_ROOT` to `<root>/.spec`), `log_path = <siteRoot>/09-deploy/deploy.log`.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — in-process `runPerSiteDeploy`/`runPerPitchDeploy` runs, pitch handoff shape.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile`/`resolveRepoPath`: `.spec`-relative handoff paths resolve under the (rebound) spec root; seeded handoffs live there.
- `learnings/history/2026-10-21-null-context-log-reader-masks-hook-rejection.md` — proof goes through the dispatch context.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test` file args need the `./` prefix.

## Interfaces

New, in `.claude/hooks/infrastructure/log-facts.ts`:

```ts
export interface LogFactsWrite {
  skill: string;
  outcome: Outcome;
  coverage: LogCoverage;
  units: LogFactsUnit[];
  inventory: string[];
  local_plans: string[];
}

export async function writeLogFacts(logPath: string, facts: LogFactsWrite, body: string): Promise<void>
```

Used (unchanged): `parseLogFacts`, `logFactsContextForLogPath`, `readLogFacts`, `resolveRepoPathField`, `openDeclaredOutputWindow`, `normalizeRepoRelative`, `rootSpecPath`.

## Waves

Every wave holds one unit → **serial-solo**: A implements the plan itself.

### Wave 1 — U1: writer + all call sites

- Owns: `.claude/hooks/infrastructure/log-facts.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (skill-name constant + five writes); `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (two terminal writes).
- Shared test resource: none (fixtures are per-test temp dirs; hook state is the preload sandbox).
- Prerequisites: none. `run-network.ts` and `deploy-core.ts` both depend on the writer in the same unit — the change is atomic; splitting it would land a caller without its writer.
- Docs affected: none — `.claude/skills/_shared/log-facts-contract.md` already permits "the write is rejected"; `dev-cf-pages-deploy/SKILL.md` "Handoff Requirements" governs the agent's reply text (`DONE\nLog: …`), not log-file bytes; no SKILL.md/AREA.md/README names the log-file format.

## Criterion → observation

### C1 — network DONE log resolves through the dispatch-context reader

- Test: `run-network log resolves DONE through the dispatch-context reader` (new, `network-deploy.test.ts`). Seed a `dev-cf-pages-deploy` window+dispatch whose `log_path` is the fixture's `network-deploy.log` and whose handoff JSON lives under the fixture spec root (no `work.items`). Run the real `run-network.ts` via the fixture spawn, then `readLogFacts(log_path, logFactsContextForLogPath(log_path))` asserts `outcome: 'DONE'`, `coverage.kind: 'complete'`, `units: []`.
- Before: same read throws `log-facts unresolved` (plain `DONE` text matches neither facts, old-format, nor JSON). After: resolves.
- Product failure caught: #511 — the dispatch closes `LOG_FACTS_UNRESOLVED` after a successful deploy.
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts -t "dispatch-context reader"` (repo root). Size: seconds.
- Rerun trigger: any change to `writeLogFacts`, the network write sites, `openDeclaredOutputWindow`/`skill_dispatches` shapes, or `contextFromHandoff`.
- Condition checks: D3 (skill) — a wrong `skill` makes the same test fail on the skill-mismatch unresolved path; covered by the test's context assertion, and red-case V1 (wrong skill name in the writer call) shown below. D4 (units) — see C4's context-refusal case.

### C2 — network FAILED log resolves to `result: FAILED`

- Test: `run-network failed log resolves FAILED through the dispatch-context reader` (new, `network-deploy.test.ts`). Same seed; the fixture's `site-failure` shape (dist drift) drives `NETWORK_INCOMPLETE`. Asserts exit 1, then the dispatch-context read gives `outcome: 'FAILED'`, `coverage.kind: 'complete'`.
- Before: `log-facts unresolved`. After: FAILED.
- Product failure caught: a failed run's log still cannot close the dispatch even to report the failure.
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts -t "failed log resolves"` (repo root). Size: seconds.
- Rerun trigger: the FAILED write site or the contradiction rule.
- Condition check: this test is the FAILED+complete legality case — a writer that over-applies contradiction rules (refusing `FAILED` with `coverage: complete`, which the contract explicitly allows) fails here. Red-case V2 (writer treating FAILED+complete as contradictory) shown below.

### C3 — deploy-core per-site and per-pitch logs resolve `DONE`

- Tests (new, `deploy-core.test.ts`):
  - `per-site deploy log resolves DONE through the dispatch-context reader` — `createFixture`, seed the window+dispatch for `<siteRoot>/09-deploy/deploy.log`, `runPerSiteDeploy` in-process, dispatch-context read asserts `DONE/complete/[]`.
  - `per-pitch deploy log resolves DONE through the dispatch-context reader` — same seeding against the pitch handoff's `done.log`, `runPerPitchDeploy`, same assertion. Covers the pitch write path; the remaining three satellite writes (`finishLivenessFollowUp`, `finishActivatedDeploy`, hash-identical) share the one writer by D1/D3.
- Before: `log-facts unresolved`. After: DONE.
- Product failure caught: #511's per-site/per-pitch twin — any dispatched site/pitch deploy cannot close.
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t "dispatch-context reader"` (repo root). Size: seconds.
- Rerun trigger: the five `writeLogFacts` call sites in `deploy-core.ts`.
- Condition checks: D3 — red-case V3 (wrong `skill` at the deploy-core call sites) fails this test. Writer-context condition — in-process runs seed the context, so a writer passing `null` context still passes C3; the units-refusal case under C4 pins the writer-resolves-context rule.

### C4 — every rendered log parses back under its dispatch context; contradictions refused unwritten

- Tests (new, `log-facts.test.ts`, `describe('writer: writeLogFacts')`):
  - `writeLogFacts renders facts that parse back through the dispatch-context reader` — seed window+dispatch with `work.items` `u1`; write `{skill, DONE, complete, units:[{u1, done, outputs, findings with colon+unicode}]}`; `readLogFacts(logPath, logFactsContextForLogPath(logPath))` round-trips every field.
  - `writeLogFacts refuses contradictory facts and writes nothing` — `outcome: PARTIAL` + `coverage: complete` throws `UnresolvedLogFacts` and `existsSync(logPath)` stays false.
  - `writeLogFacts refuses units that do not match the dispatch context` — seeded `unit_ids: ['u1']` + `units: []` throws unresolved naming `missing unit ids`; nothing written.
- Product failure caught: a writer that emits unparsable or contract-violating logs, or one that validates with a null context (would silently accept units mismatches a completion rejects — the 2026-10-21 lesson).
- Command: `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "writeLogFacts"` (repo root). Size: seconds.
- Rerun trigger: `writeLogFacts`, its YAML shape, or `parseLogFacts` contradiction/context rules.
- Condition checks: writer-resolves-own-context is proven by the units-refusal case — a `parseLogFacts(content, null)` writer passes schema but skips the context check; the case is red under that construction (V4 below). Contradiction-refusal case pins refuse-before-write (file absent after throw).

## Red cases for checked conditions (temp edits, discarded before the test commit)

At plan.synthesis each new test's intended red is the missing writer; that red is never compared. The checked-condition cases were shown red against a temporary real implementation (writer + call sites), then every product file was reverted before the test commit:

- **V1** (C1/D3): `run-network` writer call passes `skill: "dev-cf-pages"` → C2's test red at the dispatch-context read: `skill is "dev-cf-pages" but the dispatched skill is "dev-cf-pages-deploy"`. Recorded below.
- **V2** (C2/D4): writer refuses `outcome: FAILED` after parsing → C2's test red: the run's log never lands, `readLogFacts` hits ENOENT. Recorded below.
- **V3** (C3/D3): all five `deploy-core` call sites pass `skill: "dev-cf-pages"` → both C3 tests red at the write itself: the seeded context makes `writeLogFacts` throw the skill-mismatch unresolved before any bytes land (write-time validation proving the writer resolves its own context). Recorded below.
- **V4** (C4/D1): writer validates with `parseLogFacts(content, null)` → the units-refusal test red: the write resolves where `missing unit ids` was expected. Recorded below.

## Verification of this pass

- `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "writeLogFacts"` — all three cases red on base (writer absent) via `akrogon run-check --name log-facts-writer-red`.
- `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts -t "dispatch-context reader"` — C1/C2 red on base at the `readLogFacts` assertion via `akrogon run-check --name network-deploy-log-facts-red`.
- `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t "dispatch-context reader"` — C3 red on base at the same assertion via `akrogon run-check --name deploy-core-log-facts-red`.
- Tests committed on the leaf branch (`630f994ad`) before product code; the commit touches three existing test files → one `Test-Change:` trailer per file naming the added cases and that no existing expectation changed.

## Red-first evidence

All reds observed on base before any product code; logs under `implementation/`.

- C4 writer cases (`writeLogFacts` round-trip, contradiction refusal, units-context refusal): `check log-facts-writer-red: 1 implementation/check-log-facts-writer-red-1793516279473-905134.log` — all three fail, `writeLogFacts is not a function`.
- C1 (`run-network log resolves DONE through the dispatch-context reader`) + C2 (`run-network failed log resolves FAILED`): `check network-deploy-log-facts-red: 1 implementation/check-network-deploy-log-facts-red-1793516284030-907484.log` — both fail, `log-facts unresolved: log is in neither the facts format nor the old Coverage-line format` — the #511 failure itself.
- C3 (`per-site` and `per-pitch deploy log resolves DONE`): `check deploy-core-log-facts-red: 1 implementation/check-deploy-core-log-facts-red-1793516288231-909486.log` — same `log-facts unresolved` at both reads.
- V1 (wrong `skill` at the `run-network` write): `check v1-wrong-skill-red: 1 implementation/check-v1-wrong-skill-red-1793516448875-1029188.log` — C2 test red, `skill is "dev-cf-pages" but the dispatched skill is "dev-cf-pages-deploy"`. Discarded.
- V2 (writer refusing `FAILED`): `check v2-failed-refusal-red: 1 implementation/check-v2-failed-refusal-red-1793516437956-1015377.log` — C2 test red, log never written (ENOENT at the read). Discarded.
- V3 (wrong `skill` at the `deploy-core` writes): `check v3-wrong-skill-red: 1 implementation/check-v3-wrong-skill-red-1793516457403-1037207.log` — both C3 tests red inside `writeLogFacts` on the skill-mismatch unresolved. Discarded.
- V4 (writer validating with `null` context): `check v4-null-context-red: 1 implementation/check-v4-null-context-red-1793516428608-1004122.log` — the units-refusal test red (write resolved where refusal expected). Discarded.
- Temporary green check (implementation shape, pre-revert): all seven new tests plus the full `log-facts.test.ts` file (36 tests) passed before the revert — confirming the planned writer shape satisfies every planned assertion.
