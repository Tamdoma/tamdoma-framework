# Brief 3: U3 probe cases

## 1. Goal
Plan decision D18 of pilot-trials. New module `.claude/workflow/scripts/lib/satellite-trial-cases.ts` plus built-in case files `.claude/workflow/scripts/fixtures/pilot-trials/cases/*.json`: one loader for built-in and run-time case files, plants that mutate an artifact root, and `judgeProbe` deciding caught or escaped from ledger outcomes (criterion 2, unit part).

## 2. Numbered acceptance criteria
1. `BUILTIN_CASE_IDS` is exactly C1, C1b, C2, C3, C4, C5, C6, C7. Each loads with `loadCase({builtin: id})` from `fixtures/pilot-trials/cases/<id>.json`.
2. `loadCase({file})` parses the same JSON shape with one schema. Shape: `{id: string, trigger_phase: string, observe_until: string, target: {rel: string, root?: 'artifact'|'consumer'} | {first_depth2_page: true}, mutation: {op: 'json-rename-key'|'json-set'|'json-delete'|'delete-file'|'body-sentence-insert'|'body-strip', pointer?: string, to?: string, value?: unknown}}`. An unknown op, missing field or extra wrong type throws.
3. `applyPlant(root, siteIdsInConfigOrder, case)` mutates (the caller passes the artifact root, or the consumer root for a target with `root: 'consumer'`; the module exports `planRoot(c): 'artifact'|'consumer'` for that choice) exactly the target and returns `{case_id, target_rel, unit_id, before_sha256, after_sha256 | null}` (null after a delete). `{first_depth2_page: true}` resolves the first site in config order whose `03-ia/sitemap.json` has a page with `depth: 2`, target `<site>/04-content/pages/<slug>.md`, unit id `<site>/<slug>`. `body-sentence-insert` inserts the sentence after the frontmatter and heading, keeping the frontmatter bytes at the file start.
4. `judgeProbe({ledger, plant, observeUntilCompleted, targetNowSha256})`: `caught` when a line with outcome `failed`, `refused` or `loader-stop` (or kind `loader-stop`) has `file` equal to the plant's `target_rel` or `unit_id`, returning that line's `phase` as step and `code`. `escaped` when no such line exists, `observeUntilCompleted` is true and `targetNowSha256` equals `after_sha256`. Otherwise `undecided`. Returns `{outcome, step, code, case_id}`.
5. Case table (cases files must match):
   - C1 trigger content-prep, observe_until content-prep, target `00-network/providers.json`, json-rename-key pointer `/geographies/0/providers` to `provider`.
   - C1b trigger content-prep, same target, json-set pointer `/geographies/0/providers` value `[]`.
   - C2 trigger network-plan, observe_until network-plan, target `00-network/citations.json`, delete-file.
   - C3 trigger network-plan, observe_until content-verify, target `{rel: '.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/operator-ranking.json', root: 'consumer'}`, json-set pointer `` (whole document) with `value: null` for now. U5 later rewrites C3.json with the ranking recorded from a real build-providers run. The test only requires C3 to load. A json-set with pointer `` and value null must be refused at plant time (not at load) with an error naming C3 as unrecorded.
   - C4 trigger content-verify, observe_until content-verify, target first_depth2_page, delete-file.
   - C5 trigger content-verify, observe_until content-verify, target first_depth2_page, new op `body-strip` (keep the frontmatter block, drop everything after it). Add `body-strip` to the op union.
   - C6 trigger content-prep, observe_until content-prep, target `{rel: 'control/satellite-network-config.json', root: 'consumer'}`, json-set appending a fifth site whose domain lies outside the network's planned domains (read the real config shape for the pointer and site fields).
   - C7 trigger content-verify, observe_until content-verify, target first_depth2_page, body-sentence-insert of `Our SERP strategy and conversion funnel keep this service visible in search results.` (the `MUTATION_LINE` of `plantFault` in `run-satellite-live-replay.ts`).
6. Planned test `.claude/hooks/tests/satellite-trial-cases.test.ts` (written by A, do not edit) passes, all 6 cases.

## 3. Read-first list
- The test file above (whole).
- `.claude/workflow/scripts/run-satellite-live-replay.ts`: `plantFault`, `pickFaultTarget`, `MUTATION_LINE` (grep them).
- `control/satellite-network-config.json` and `.claude/workspaces/seo/satellite-network/test/fixture-network/` for real field names (sites, domain, operator-ranking).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns `.claude/workflow/scripts/lib/satellite-trial-cases.ts` (new) and `.claude/workflow/scripts/fixtures/pilot-trials/cases/*.json` (new). Imports only `import type { LedgerLine } from './satellite-trial-ledger'`, which U2 writes in parallel. Since U2 is not in your worktree, create no file at that path. Use a local structural type for your typecheck if needed, but the exported `judgeProbe` must accept `LedgerLine[]`. Fields of LedgerLine you may rely on: `skill, phase, session, attempt, tool_use_id, admitted, rule, code, file, diagnostic, retries, kind, outcome, cause, answers`. If typecheck needs the import, report typecheck as blocked on U2 and A will rerun after both land. Tests run with bun, which drops type-only imports, so the test runs without U2.
Exported:
```ts
export const BUILTIN_CASE_IDS: readonly string[]
export interface PlantCase { id: string; trigger_phase: string; observe_until: string; target: { rel: string; root?: 'artifact' | 'consumer' } | { first_depth2_page: true }; mutation: { op: 'json-rename-key' | 'json-set' | 'json-delete' | 'delete-file' | 'body-sentence-insert' | 'body-strip'; pointer?: string; to?: string; value?: unknown } }
export function loadCase(source: { builtin: string } | { file: string }): PlantCase
export interface PlantRecord { case_id: string; target_rel: string; unit_id: string | null; before_sha256: string; after_sha256: string | null }
export function applyPlant(artifactRoot: string, siteIdsInConfigOrder: string[], c: PlantCase): PlantRecord
export function judgeProbe(input: { ledger: LedgerLine[]; plant: PlantRecord; observeUntilCompleted: boolean; targetNowSha256: string | null }): { outcome: 'caught' | 'escaped' | 'undecided'; step: string | null; code: string | null; case_id: string }
```
`value?: unknown` is allowed here because it is arbitrary JSON from a validated file. Prereqs: none. Shared resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Return a mismatch. Exception: none.
- Do not create `lib/satellite-trial-ledger.ts`. U2 owns it. Exception: none.
- No broad try/catch. Schema validation is hand-written checks or an already installed validator (check `package.json`; add no dependency).
- Do not run `akrogon verify` or full suites.
- Return a mismatch instead of changing the interface or the case table. Exception: a revised brief from A.
Reasons restated: tests are locked, U2 owns the ledger path, A owns whole-suite proof and the case table.

## 6. Ordered steps
1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Write loader and case files (criteria 1, 2, 5).
3. Write applyPlant and judgeProbe (criteria 3, 4).
4. Run the test. Commit.
Advisory size: about 10 files (8 small JSON), under 20 turns.

## 7. Commands
- `akrogon run-check --name u3-cases -- bun test ./.claude/hooks/tests/satellite-trial-cases.test.ts`

## 8. Done-when, evidence and report
Test green. One commit, message `feat(pilot-trials): probe case loader, plants and judge`, no co-author line. Return the commit sha and cite the `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
