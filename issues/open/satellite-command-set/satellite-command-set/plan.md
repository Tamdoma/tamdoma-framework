# Plan: satellite-command-set

Synthesis of `brief.md` + `design.md` against live head `72abc1ff8d` (AKROGON_BASE). No brief/design conflicts found; design exclusions (`admin-satellite-help` content, `runbook.md` list) are honored and nothing else is touched.

## Decisions

- D1 — Public set derivation: `readdirSync('.claude/skills')` for folders matching `admin-satellite-*`, each folder's `SKILL.md` parsed with `extractFrontmatter`; a skill is public iff `frontmatter['user-invocable'] === true`. Result: 12 skills today, `admin-satellite-network-decommission` excluded (no `user-invocable` line). Scan runs against the temp-root symlink, same CWD-relative pattern the file already uses.
- D2 — Front-matter validity is part of `admin-satellite-skills`: an `admin-satellite-*` folder whose `SKILL.md` is missing, unparseable, or whose front-matter `name !== folder` is named in the `frontmatter=` detail and fails. The `name === folder` assertion applies to the derived public set (D), but a malformed or namespace-claiming file that never reaches the public set is surfaced rather than silently excluded (a folder without a valid file could not hold `user-invocable: true`).
- D3 — Header parity, `operator-header-parity` result: import `renderNetworkHeader` (already exported) and call it with a synthetic `NetworkState` (`network_id`, `network_state`, `teardown`, `generated_at`, `config`, `sites: []`, `risks: []`, `partial_render.sites: []`). Slice the `<nav aria-label="Operator commands">…</nav>` region of the returned HTML, extract `/[a-z0-9][a-z0-9-]*` tokens, dedupe, strip the leading `/`. No source-text search (B,D).
- D4 — Primary alias (resolves the design's open question): each public skill's first front-matter `aliases` entry matching `/^satellite-/`, resolved through `getSkillByName(name)` so registry alias resolution is exercised (design's named read). Exactly one `satellite-*` alias per public skill is required: zero → `unresolved=<skill>` detail fail; two or more → `ambiguous=<skill>` detail fail. All 12 current skills satisfy this.
- D5 — Parity is set equality in both directions: header tokens minus primary aliases → `missing=<cmd>` named one per command; primary aliases minus header tokens → `extra=<cmd>` named one per command. Either direction fails the test, satisfying criterion 2.
- D6 — Result wiring: `validateStatusHeaderBehavior` becomes the Result-returning parity check above; `validateCoordinationRegistry` takes it as a parameter and uses `!result.pass` for registry row 4 (the row contract "status header links every satellite alias" is preserved); the parity `Result` is also pushed into `run()`'s results so a break fails by command name. `discoverability` keeps its result name but asserts only that each public skill's primary `satellite-*` alias resolves via `getSkillByName` (the `admin-satellite-help` content assertion is dropped — excluded by design).
- D7 — Deletions: `satelliteSkillNames`, `satelliteAliases`, the `missing`/`missingAliases` existence filters in `validateSkills` (tautological — the set is derived from existing folders), the `headerSource` read of `render-network-header.ts`, and `import { getSkillByName }` is kept (D4/D6 still use it); `existsSync`-based imports remain needed elsewhere.
- D8 — Lesson retirement in two commits: commit 1 = test rewrite; commit 2 = LESSONS.md line-58 removal + history-file `Applied <date> by <commit-1 hash>: the blueprint test derives satellite commands from skill front matter`. The hash is real at write time, matching repo precedent (`f54f7f6a` then `bba32976` re-pin pattern at merge is the merge seat's concern, and the design records `merge=union` on LESSONS.md for the rebase check).

## Read-first paths

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — the only product file; edits at lines ~119-149 (hand lists), ~266-270 (`validateStatusHeaderBehavior`), ~437-446 (`validateSkills`), ~700-705 (`validateDiscoverability`), the `validateCoordinationRegistry` row-4 branch (~575), `run()` results assembly, imports.
- `.claude/skills/cast-satellite-status-report/scripts/render-network-header.ts` — exported `renderNetworkHeader`; `operatorCommands` is private, judged only through the render.
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` — `NetworkState` interface for the synthetic render input.
- `.claude/skills/admin-satellite-*/SKILL.md` — front matter shape: `name`, `aliases` (first `satellite-*` is primary), `user-invocable`.
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName` name+alias resolution.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError` (already imported).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveInClaude` resolves through the temp-root `.claude` symlink (confirms CWD-relative scanning is correct inside `main()`).
- `learnings/LESSONS.md` line 58; `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md` — retirement targets.
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md` — row 4 probe name stays `validateStatusHeaderBehavior`.

## Needed interfaces (all exist; nothing new exported)

- `renderNetworkHeader(state: NetworkState): string` — pure render, no side effects on import (`gather-network-state` only runs under `import.meta.main`).
- `extractFrontmatter(text) → Frontmatter | FrontmatterError | null`; `isFrontmatterError`.
- `getSkillByName(name) → SkillInfo | null` (`.aliases: string[]`).
- `NetworkState` — synthetic object needs `network_id`, `network_state`, `teardown`, `generated_at`, `config.{industry,city,region,package_size,package_tier,cross_link_mode}`, `sites`, `risks`, `partial_render.sites`.

## Checklist

Serial-solo run: every wave below holds exactly one unit, so A implements directly (no workers).

### Wave 1 — U1: test rewrite

Owns `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. No shared test resource (fixture temp roots are per-run; other validator sections untouched). Applies D1-D7:

- [ ] Delete `satelliteSkillNames` and `satelliteAliases`.
- [ ] Add public-set derivation + `validateOperatorHeaderParity` (or retitled `validateStatusHeaderBehavior` returning `Result`) per D3-D5.
- [ ] `admin-satellite-skills`: derived set + `frontmatter=` (name-equals-folder and validity, D2); drop `missing`/`missingAliases`.
- [ ] `coordination-registry-probes` row 4 consumes the parity Result (D6).
- [ ] `discoverability`: primary-alias resolution only (D6).
- [ ] `run()` pushes the parity Result; unused imports pruned.

### Wave 2 — U2: lesson retirement

Owns `learnings/LESSONS.md` (line 58) and `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md` (one appended `Applied` line naming commit-1's hash). Depends on U1 for the cited hash.

Docs: one line each — `learnings/LESSONS.md` loses line 58; `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md` gains the `Applied` line. No agent doc (README, runbook, help-skill lists) is affected per design exclusions.

## Criterion proofs

| # | Criterion | Observation proving it | Size | Rerun trigger |
|---|-----------|------------------------|------|----------------|
| 1 | Blueprint test passes on unmodified tree with `admin-satellite-republish` in the derived set, no hand list | `bun run test:satellite-network-blueprint` exit 0 at leaf head; parity/skill check details enumerate the derived 12-skill set including `satellite-republish`; `satelliteSkillNames`/`satelliteAliases` absent from the diff. Boundary: the test's own check results over live front matter + rendered nav. Catches: a dropped or added operator command, header drift. | ~2-4 min (measured: full run incl. enter-blueprint subprocess) | any `admin-satellite-*/SKILL.md` front matter, `render-network-header.ts`, or the test itself |
| 2 | New public skill missing from header fails by name; header-only command fails by name | Two uncommitted-edit runs in the worktree, output kept and quoted in `implementation/report.md`: (a) synthetic `.claude/skills/admin-satellite-planbreak/SKILL.md` with `name: admin-satellite-planbreak`, `user-invocable: true`, one `satellite-planbreak` alias → run fails, `operator-header-parity` detail contains `missing=satellite-planbreak`; (b) restore (a), append `/satellite-headeronly` to `operatorCommands` in `render-network-header.ts` → run fails, detail contains `extra=satellite-headeronly`; then restore. Boundary: same run as criterion 1. Catches: enumeration drift in either direction. | ~2-4 min each | same as criterion 1 |
| 3 | LESSONS.md line gone; history file carries `Applied` | The leaf diff itself (criterion's own proof is the diff; no command). | seconds | never |

Deliberate-break status at plan.synthesis: the planned checks do not exist at head, so criterion-2's red runs cannot execute at planning — they are scheduled as implement-stage uncommitted edits with output recorded in `implementation/report.md` beside criterion 2 (brief's own proof text). Baseline green run recorded at plan: `check blueprint-baseline: 0` — `implementation/check-blueprint-baseline-1795007434887-2218580.log` (17 PASS, `admin-satellite-skills`/`discoverability` still consult the hand lists: the baseline proves the leaf is needed and green-proofed, nothing more).

## Per-condition violation cases

Each decision vs. the conditions its criterion states:

- D1 set completeness (criterion 1/2 — a new public skill must enter the set): breakable only in the new derivation code; case = criterion-2 break (a) (synthetic skill enters the derived set, parity names it). Deferred to implement stage — code absent at plan.
- D2 flag filtering (a non-public folder must not leak into the set): `admin-satellite-network-decommission` is the live negative case today; its absence from the derived set is named in the check detail (`public=` enumeration) on every green run — observable without a break.
- D5 both-direction parity (criterion 2): break (a) covers the missing-in-header direction, break (b) the header-only direction. Deferred to implement stage.
- D3 rendered-not-source judging: implicit in the construction — `operatorCommands` is private; the check can only fail on what renders. No independent break planned beyond (a)/(b).
- D4 primary-alias selection: today's 12 skills each carry exactly one `satellite-*` alias, so the selection rule cannot be broken without inventing a contract the design leaves open; `ambiguous=`/`unresolved=` details fail loudly if a future skill violates the invariant.

No live, paid, or credential-gated operation is planned: `env_names: []`, `grants: []`, all surfaces are local reads plus `bun` test runs. No new proof machinery needed (proof = `bun run test:satellite-network-blueprint` + git diff). No model-choice criteria.
