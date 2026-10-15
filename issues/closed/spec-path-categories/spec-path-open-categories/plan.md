# Plan: spec-path-open-categories

Open the deliverable, qa and context categories in `decideSpecPath`: any well-formed lowercase-and-dash segment in a known lane shape is accepted; logs keep the registry-backed category check; a new explicit `.spec/shared/deliverables/<category>/<name>/...` lane precedes the root category-first patterns; reserved root names are never read as categories; new-category writes carry a did-you-mean sibling advisory; the live write-lane scan gains subroutine `outputs_written` and blueprint literal `.spec/` probes (reads included). Base 92b9f3131, verified red below.

## Decisions

- **D1 — Registered categories ride as a required parameter.** `decideSpecPath(normalized, workspace, registeredCategories)` where `registeredCategories: ReadonlySet<string>` has no default. `validateSpecPath` builds the set from `getSkillRegistry()` categories (the same registry `decideSkillOutputPath` consults, `validate-orchestrator-work.ts:256-270`); `evaluateLiveWriteLaneProbe` reuses the registry the scan already loaded; `batch-lane.ts:71-77` `laneCheck` passes the registry's categories. `decideSpecPath` itself never reads the registry, disk or a global.
- **D2 — The category check survives only on `logs`.** In the matched-pattern branch of `decideSpecPath`: when `family === 'logs'` and the extracted category is not in `registeredCategories`, block with a message naming the log contract ("exact skill-name, category-matched registered output contract"). For `deliverables`, `qa` and `context` any `[a-z-]+` category passes. The check runs inside the matched branch because `protectedCoreViolation` runs only on no match.
- **D3 — Shared deliverables lane ahead of root.** `buildRootSpecPatterns` prepends `shared/deliverables/([a-z-]+)/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?` plus a `shared/deliverables/<cat>/<name?>/.gitkeep` form before `buildRootOutputPatterns`, so `shared` is never the root-lane category.
- **D4 — Reserved root names.** `['workspaces','shared','orchestrator','user','patches','browser-automation','data-led-pr-campaign']` (the structural first segments of `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` plus `workspaces`/`shared`/`user`): when a root category-first pattern matches with one of these as group 1, the match is skipped so existing protected-core/framework-owned handling applies.
- **D5 — Did-you-mean sibling advisory in `validateSpecPath`.** `SpecPathResult` gains optional `category` and `categoryParent` (workspace: `.spec/workspaces/<ws>/<family>/`; shared: `.spec/shared/deliverables/`; root: `.spec/` + the family name, both repo-relative). On allowed results with `category` set, `validateSpecPath` lists the parent under `rootSpecDir()`; if `<parent>/<category>` does not exist and a sibling dir sits at `levenshteinDistance <= 2`, an advisory names that sibling. Root siblings are dirs holding the same family subfolder, reserved names excluded. Missing/unlistable parent yields no advisory, never an exception (a throw in `index.ts:313-317` blocks the write). The advisory flows through the existing `index.ts:297` advisory path and does not replace the unmatched-path advisory.
- **D6 — Agent machinery deleted.** `loadKnownAgents`, `getKnownAgents`, `reloadKnownAgents`, `suggestAgentCorrection`, the module `PREFIX_TO_CATEGORY`, and the orchestrator.md parse go; `extractAgent`/`agent` wording becomes `category`; block/advisory messages say "category". Registry `PREFIX_TO_CATEGORY` (skill-registry.ts) stays as the single prefix map.
- **D7 — Scan probes.** `validate-write-lane-reachability.ts` gains probe kinds `subroutine-output` and `blueprint-path` alongside `declared-output`/`direct-log`. Inputs: `outputs_written[].path` of every `.claude/skills/*/subroutines/**/*.md`, and every literal `.spec/` path in `.claude/workspaces/*/blueprints/*.md` except `_template.md` (counted, never probed), labelled writer contract vs blueprint. Materialization: `[...]`, `<...>`, `{...}` and `*` become `dummy`, except `[YYYY-MM-DD]` → `2026-01-01`; folder mentions (trailing `/`) probe a fixed tail set in code — `.gitkeep`, `manifest.yaml`, `2026-01-01-probe.md`, `manifest.json` — covering gitkeep, manifest, dated-log and browser-run depths. Workspace per probe: the literal segment after `.spec/workspaces/` when it is not a placeholder, else the blueprint's own workspace dir for blueprint probes, else the fixture workspace. Placeholder-rooted paths (no literal `.spec/` segment, or a placeholder as the first segment under `.spec/`) are counted once in the result, never probed. Violations carry `source` (file, line) and the label; `WriteLaneCheckResult` gains a `placeholderRooted` count. `evaluateLiveWriteLaneProbe` routes the new kinds through `decideSpecPath(path, ws, categories)`; `.spec/shared/business/` blueprint paths land on the existing shared-business allowlist verdict, not the produces-declaration gate.
- **D8 — Serial-solo run.** Unit 2 calls `decideSpecPath` with the Unit-1 signature and evaluates open-category paths, so every wave holds one unit; A implements the plan with no workers (implement-issue serial-solo rule).

## Read-first

- `.claude/hooks/validation/validate-spec-path.ts` — pattern builders, `extractAgent`, `suggestAgentCorrection`, `protectedCoreViolation`, `decideSpecPath`, `levenshteinDistance` (~line 399).
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — `materializeOutputPath`, `checkSkillWriteLanes`, `evaluateLiveWriteLaneProbe`, `scanLiveWriteLaneReachability`.
- `.claude/hooks/validation/validate-orchestrator-work.ts:200-270` — `parseCanonicalLogPath`, `decideSkillOutputPath` (the log contract D2 names).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillRegistry`, exported `PREFIX_TO_CATEGORY` (:97), `SkillInfo.category`.
- `.claude/hooks/infrastructure/paths.ts` — `rootSpecDir`, `rootSpecPath`, `activeWorkspace`.
- `.claude/hooks/index.ts:84,296-300,313-317` — `validateSpecPath` wiring, advisory output, error-blocks-write.
- `.claude/skills/_shared/scripts/batch-lane.ts:30-77` — `laneCheck`.
- `.claude/hooks/tests/write-lane-reachability.test.ts` — probe/contract fixtures, live-scan test, negative path list (:346).
- `.claude/hooks/tests/validate-spec-path.test.ts` — temp-root `validateSpecPath` harness for advisory cases.
- `.claude/workflow/orchestrator.md:42-56` — the category table `loadKnownAgents` parsed.
- `learnings/LESSONS.md` — 2026-09-13 `bun test` `./`-prefix lesson; 2026-10-10 env-pin fixture lesson; 2026-09-12 leaf artifacts go to the authoritative checkout.

## Interfaces

```ts
// validate-spec-path.ts
interface SpecPathResult {
  allowed: boolean;
  message: string;
  advisory?: string;
  category?: string;        // matched deliverables/qa/context/logs category
  categoryParent?: string;  // repo-relative parent dir, trailing '/'
}
export function decideSpecPath(
  normalized: string,
  workspace: string | null,
  registeredCategories: ReadonlySet<string>   // required, no default
): SpecPathResult;

// validate-write-lane-reachability.ts
type WriteLaneProbeKind = 'declared-output' | 'direct-log' | 'subroutine-output' | 'blueprint-path';
interface WriteLaneProbe {
  kind: WriteLaneProbeKind;
  path: string;             // materialized
  contract: WriteLaneContract;
  declaration?: ProducesEntry;
  source?: { file: string; line: number };
}
interface WriteLaneViolation {
  code: WriteLaneViolationCode;
  skill: string;            // skill name or '<blueprint>'
  path: string;
  label?: 'writer contract' | 'blueprint';
  source?: { file: string; line: number };
}
interface WriteLaneCheckResult {
  violations: WriteLaneViolation[];
  placeholderRooted: number; // counted, never probed
}
checkSkillWriteLanes(contracts, laneEvaluator, extraProbes?: WriteLaneProbe[]): WriteLaneCheckResult
```

## Waves

### Wave 1

- **U1 — Open categories in the decision core.**
  Owns: `.claude/hooks/validation/validate-spec-path.ts`, `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/tests/validate-spec-path.test.ts`, `.claude/hooks/tests/activate-before-scaffold.test.ts`, `.claude/hooks/tests/batch-assignment-staging.test.ts`, `.claude/hooks/tests/formspark-offer-path.test.ts`, `.claude/hooks/tests/unit-execution-lanes.test.ts`, `.claude/hooks/tests/validate-deploy-accounts.test.ts`, `.claude/hooks/tests/batch-scripts.test.ts` (signature call sites only).
  Implements D1–D6. Prerequisite: none.

### Wave 2

- **U2 — Subroutine and blueprint probes in the live scan.**
  Owns: `.claude/hooks/validation/validate-write-lane-reachability.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`.
  Implements D7. Prerequisite: U1 (the required `registeredCategories` parameter and the shared-deliverables lane must exist before the scan's probes can pass).

Shared test resource: none across units; both verify through `bun test` files under `.claude/hooks/tests/`. Every wave holds one unit → serial-solo; A implements with no workers.

## Done-criteria verification

| # | Criterion | Proof command | New test / intended red on base | Size | Rerun trigger |
|---|-----------|---------------|---------------------------------|------|---------------|
| 1 | Each #231-blocked path blocked on base, allowed after | `bun test ./.claude/hooks/tests/validate-spec-path.test.ts`; `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` | `spec-path open-category lanes` cases asserting `decideSpecPath(...).allowed` on `workspaces/seo/deliverables/seo/…`, `workspaces/strategy/deliverables/audit/…`, `shared/deliverables/{seo,design,voice}/…` — base: all 5 verified `allowed === false` (probe, 2026-10-13) | seconds | any pattern-builder edit |
| 2 | Unused category accepted with no list edit in root/workspace deliverable, qa, context shapes and shared deliverables lane | same files | fresh-name (`neverused`) cases across the four lane shapes — base: all `allowed === false` (probe) | seconds | pattern or category logic edits |
| 3 | Log path with category outside registry categories still blocked, message names log contract | same files | `decideSpecPath('.../logs/neverused/skill/2026-01-01-x.md', ws, CATS)` blocked, message contains the log-contract wording — base: blocked but message says "Unknown agent", no contract naming | seconds | logs-family check edits |
| 4 | Traversal, cross-workspace, malformed framework-owned/shared-infra/lane paths stay blocked; valid stay allowed; reserved names never categories | `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` (existing negatives); `.spec/not-real/deliverables/…` flips to allowed; `.spec/{workspaces,user,orchestrator}/deliverables/…` blocked; `.spec/shared/deliverables/…` allowed | reserved-name cases — base: `.spec/shared/deliverables/…` blocked (probe) | seconds | protected-core or reserved-name edits |
| 5 | `desing` next to `design` → allowed + advisory naming `design` in workspace, shared and root layouts; no advisory in the six negative cases | `bun test ./.claude/hooks/tests/validate-spec-path.test.ts` (fixture dirs under `TAMDOMA_TEST_SPEC_ROOT`) | `sibling category advisory` cases — base: no `category`/`categoryParent` fields, `advisory === undefined` | seconds | advisory or result-shape edits |
| 6 | orchestrator.md parse and both hardcoded lists gone; messages say "category" | `! grep -nE 'loadKnownAgents|getKnownAgents|reloadKnownAgents|suggestAgentCorrection|orchestratorPath' .claude/hooks/validation/validate-spec-path.ts`; log-block message asserts | grep — base: all present; message wording asserts — base: "agent" | seconds | module cleanup edits |
| 7 | Blocking selftest probes subroutine `outputs_written` and blueprint `.spec/` paths, fails with source file+line on a block; deliberate blocks in a subroutine and a blueprint each turn it red; placeholder-rooted + `_template.md` counted once; probes labelled | `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts`; `akrogon run-check --name 'selftest' …` | `live scan probes subroutine and blueprint paths` — base: no probe kinds, no `placeholderRooted`, blueprint `.spec/shared/deliverables/seo/…` paths unprobed | seconds | probe collection or evaluator edits |

Blocking leaf checks: `checks.test_changed`, `checks.selftest`, `checks.cheap` as configured (`akrogon run-check --name '<x>' …`). `framework:verify` (merge_checks.verify) is merge-stage only.

## Planned tests (committed before product code)

`.claude/hooks/tests/validate-spec-path.test.ts` — append cases; temp-root `.spec` fixture dirs, `validateSpecPath` for filesystem-dependent advisory cases, `decideSpecPath` (3-arg) for pure cases; per-file `const CATEGORIES = new Set(Object.values(PREFIX_TO_CATEGORY))` from `skill-registry`:

1. `#231 blocked paths now allowed`: the three workspace/shared paths (seo, audit, shared seo/design/voice) assert `allowed === true`. Covers C1.
2. `unused category name accepted in every lane shape`: `neverused` in workspace `deliverables/qa/context`, root `deliverables/qa/context`, shared `deliverables`. Covers C2.
3. `log lane keeps the category check`: `logs/neverused/<skill>/<date>-x.md` blocked with message naming the log contract; `logs/administration/…` allowed. Covers C3.
4. `reserved root names and protected surfaces`: `.spec/workspaces/deliverables/x/y.md`, `.spec/user/deliverables/x/y.md`, `.spec/orchestrator/deliverables/x/y.md` blocked; `.spec/shared/deliverables/nevercat/x.md` allowed. Covers C4 (with existing traversal/cross-workspace negatives).
5. `sibling category advisory`: fixture `.spec/design/deliverables/` (+`/qa`, `/context`) then `validateSpecPath('.spec/desing/deliverables/x/y.md')` → allowed, advisory names `design`; same for `.spec/workspaces/website/deliverables/desing/…` and `.spec/shared/deliverables/desing/x.md`. Negatives: write into existing `.spec/design/`; `zztop` with no close sibling; `desing` sibling existing only in another layout or another workspace; missing `.spec` parent → no advisory. Covers C5.
6. `category wording`: blocked log message contains "category", not "agent". Covers C6.

`.claude/hooks/tests/write-lane-reachability.test.ts` — signature update on ~30 `decideSpecPath` calls; `.spec/not-real/deliverables/example/file.md` moves from blocked-cases to allowed-with-advisory; `nearAgent` assertion drops the did-you-mean-agent expectation (helper deleted); append:

7. `live scan probes subroutine outputs_written and blueprint literals`: `scanLiveWriteLaneReachability()` returns `violations: []` and `placeholderRooted > 0`; `checkSkillWriteLanes(contracts, evaluator, extraProbes)` seeded with a deliberately blocked subroutine-output probe and a deliberately blocked blueprint-path probe each yields a violation carrying `source.file`, `source.line` and the label. Covers C7.
8. `folder mentions and placeholder counting`: a `…/runs/<run-id>/` folder probe passes via the tail set; a `[deliverable_dir]/…` declaration and a `.spec/[cat]/…` pattern increment `placeholderRooted` without probing. Covers C7.

Other signature call sites updated in place: `activate-before-scaffold` (literal `new Set(['administration'])` — its fixture registry holds only `write-content`), `batch-assignment-staging`, `formspark-offer-path`, `validate-deploy-accounts`, `batch-scripts` (the eight-category set from `PREFIX_TO_CATEGORY`), `unit-execution-lanes` (its local map), `validate-spec-path.test.ts` (existing `decideSpecPath` calls).

Intended reds verified on base 92b9f3131 (probe, 2026-10-13): all seven listed paths return `allowed === false` under the current `decideSpecPath`; `loadKnownAgents`/`getKnownAgents`/`reloadKnownAgents`/`suggestAgentCorrection`/`orchestratorPath` all present; `PREFIX_TO_CATEGORY` duplicated in `validate-spec-path.ts` and the `unit-execution-lanes` test.

Observed reds on the test commit a2754d12b (`bun test --isolate`, 2026-10-13):
- `write-lane-reachability.test.ts`: 23 pass / 8 fail — `#231 blocked paths…` (all 5 `allowed === false`), `unused category names…` (`allowed === false`), `log lanes keep…` (message says `Unknown agent`, no contract wording), `live scan probes…` (`result.placeholderRooted` undefined), `blocked subroutine and blueprint probes…` (unknown probe kinds produce no labelled violations), `placeholder-rooted declarations…` (`placeholderRooted` undefined + `[deliverable_dir]` unmaterializable violation), `unmatched consumer spec paths…` (old `Did you mean agent` advisory still emitted), `protected spec core…` (reserved-name `.spec/user/deliverables/…` allowed, `.spec/not-real` moved out of the blocked list).
- `validate-spec-path.test.ts`: 9 pass / 2 fail — `sibling category advisory names…` (`BLOCKED: Unknown agent "desing"`), `missing category parent…` (blocked, no advisory).
- `activate-before-scaffold`, `batch-assignment-staging`, `formspark-offer-path`, `unit-execution-lanes`, `validate-deploy-accounts`, `batch-scripts`: all pass with the new 3-arg call sites (extra arg ignored on base).
- `batch-scripts.test.ts` one-off 5s timeout on `subject_identity rides manifest` observed once, rerun clean at 37.6s — flaky, not leaf-caused.

## Acceptance notes / limitations

- Reserved names are the structural first segments plus `workspaces`, `shared`, `user` (design list, verbatim).
- `DECLARATION_UNMATERIALIZABLE` stays for produces patterns that cannot materialize under the new rules; `/.spec/[slug]/file.md` becomes counted (placeholder first segment), so the existing code-4 test case is rewritten or dropped at implementation with a `Test-Change` trailer.
- The did-you-mean suggestion on unmatched paths (`Did you mean agent "design"`) is removed with `suggestAgentCorrection`; the sibling advisory replaces it.
- `activate-before-scaffold` keeps a two-entry fixture registry; it passes a literal `administration` set, not the live registry.
- Orchestrator.md's Skill-Category Mapping table stays as human documentation; only the code parse is removed.
- An allowed write with an unresolvable parent dir produces no advisory rather than failing the write.

## Implementation notes

- 2026-10-13 (A, implement): `.spec/user/<family>/...` structural paths reached the broad `user/.+` lane once the reserved-name skip pushed them past root category-first patterns, but the planned `.spec/user/deliverables/dev/x.md` block requires them blocked. Decision: the `user` lane pattern gained `(?!deliverables/|qa/|logs/|context/)` lookahead in both scopes so structural content inside `user/` keeps falling to protected-core handling; freeform `user/` writes are unaffected.
- 2026-10-13 (A, implement): `validateSpecPath` resolves an inactive-workspace namespaced path against registered workspace packages (`.claude/workspaces/<name>/manifest.yaml`) so a write validates against the workspace it names when `.spec` state is absent; unregistered namespaces keep the namespace violation. `decideSpecPath` remains disk-free; the refinement lives in the hook entry.
- 2026-10-13 (A, implement): `WriteLaneProbe` carries optional `workspace` (probe context defaults to the fixture workspace) and `folderOf` (folder mentions probe the fixed tail set as one group; the mention is reachable when any tail is allowed). Folder tails named in code are `.gitkeep`, `manifest.yaml`, `manifest.json`, `2026-01-01-probe.md` and a `logs/`-lane-shaped `development/dummy/2026-01-01-probe.md`.
- 2026-10-13 (A, implement): `laneCheck` now validates against the fixture's own skill registry, so two pre-existing synthetic fixtures that ran `batch-lane` with an empty or non-matching registry needed repair: `step-commit.test.ts` renamed its `u4-skill` fixture worker to `test-u4-skill`, and `check-gate-run-receipts.ts` seeds the real `test-verify` SKILL.md into the replay tree beside the repair worker.

## Docs affected

`.claude/workflow/orchestrator.md` — no content change (the table stays; only the code parse goes away). `handoff-schema.md:775` already names the shared-deliverables lane. One line: no agent or human doc requires content edits beyond what the units list.
