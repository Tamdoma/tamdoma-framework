# Worker brief U3 — `forecast-content.ts` read-only entry

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: `/home/ivan/.akrogon/worktrees/framework/content-prep-forecast-u3` (detached at `19d1baa8a0`). Run `bun install --frozen-lockfile --backend=copyfile` there once before tests.

## 1. Goal

Implement plan decisions D5–D8 in `.claude/skills/write-satellite-content/scripts/forecast-content.ts` (replacing the placeholder wholesale): the read-only content redo that shares `planRun` with `prepare-briefs.ts`'s `main` and answers, per site, which units the real run would emit and which files it would delete.

## 2. Acceptance criteria

1. Exported `forecastContent(networkId: string, opts?: { planRoot?: string }): Promise<ContentForecast>` performs no filesystem write, delete, rename or ledger mutation anywhere — it calls `planRun` and read-only evaluators only.
2. `main(args)` accepts `<network_id> [--plan-root <dir>]`; wrong usage prints `usage: forecast-content.ts <network_id> [--plan-root <dir>]` to stderr and returns 2; it prints the `ContentForecast` as `JSON.stringify(forecast, null, 2) + '\n'` on stdout and returns 0; thrown errors print the message to stderr and return 1 (same pattern as `prepare-briefs.ts`'s `import.meta.main` block).
3. Shape (locked by the committed tests):

```ts
interface ForecastSite { site_id: string; covered: boolean; emit: { unit_id: string; path: string }[] | null; delete: string[] | null }
interface ContentForecast { network_id: string; request_id: string; sites: ForecastSite[]; refusal?: { kind: 'pool-smell'; failures: string[] } }
```

4. Semantics:
   - `sites` lists every `config.sites` entry in config order (config is on `plan.ledger`-adjacent state — get it via `readSatelliteConfig(networkId)` or the plan's `siteGeos` keys, whichever is in config order).
   - `covered` comes from `plan.covered` (true = `cycle === null || firstBuild`, sitemap-driven); a site absent from `plan.affected` or with `covered === false` reports `covered: false`, `emit: null`, `delete: null`.
   - `request_id` is `plan.requestId` (or recompute `requestIdFor` over `{ blueprint: 'satellite-network-v2', output_dir: '/' + plan.relBase, units: plan.requestUnits }` — identical either way).
   - The unfinished set is `unfinishedUnits(plan.artifactRoot, { blueprint: 'satellite-network-v2', output_dir: '/' + plan.relBase, units: plan.requestUnits }, { inputBytes })` where `inputBytes = new Map(plan.briefWrites.map(w => [w.specPath, Buffer.from(w.content, 'utf8')]))`. Import `unfinishedUnits` from `../../_shared/scripts/unit-outcomes`.
   - For each covered site, `emit` lists `{ unit_id, path }` for its `requestUnits` (grouped by `unit.group === siteId`) whose `unit_id` is in the unfinished set, in `requestUnits` order.
   - For each covered site, `delete` lists `pruneTargets(join(plan.artifactRoot, siteId), plan.keepSets.get(siteId))` converted to `plan.artifactRoot`-relative forward-slash paths (e.g. `site-1/04-content/pages/page-02.md`), sorted lexicographically.
   - If `plan.smellFailures.length > 0`, return `{ network_id, request_id: plan.requestId, sites: all sites covered:false emit:null delete:null, refusal: { kind: 'pool-smell', failures: plan.smellFailures } }`.
5. Imports available in the worktree at `19d1baa8a0`: `planRun`, `PlannedRun`, `pruneTargets`, `PlannedBriefWrite` from `./prepare-briefs`; `unfinishedUnits` with the `opts.inputBytes` third parameter from `../../_shared/scripts/unit-outcomes`; `relative`/`join` from `node:path`; `networkArtifactRoot`/`readSatelliteConfig` if needed (already imported by prepare-briefs — reuse its exports only if re-exported, otherwise import from their own modules).
6. All four `content-forecast` tests green: `content run baseline`, `forecast answers the real run per site`, `forecast leaves every file byte-identical`, `forecast says so for a site with an open update cycle`. The whole `prepare-briefs.test.ts` file: 59 pass, 0 fail.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/forecast-content.ts` — the placeholder you replace (22 lines).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `planRun` (~line 700), `PlannedRun` (~line 680), `pruneTargets`, `planFile`; the `// ---------- main ----------` block shows how apply consumes the plan.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `unfinishedUnits` signature at ~line 714.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `content-forecast` describe at file end (~line 3040 on): locked shapes, `runForecast` CLI calls, expected emit/delete values per arm.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — style contract.
- Existing pattern to copy: `prepare-briefs.ts`'s `main`/usage/`import.meta.main` block.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/scripts/forecast-content.ts` only (the placeholder file, rewritten whole).

Interfaces you consume (do not redefine):

```ts
export interface PlannedBriefWrite { specPath: string; absPath: string; content: string }
export interface PlannedRun {
  networkId: string; artifactRoot: string; controlRoot: string; relBase: string;
  affected: string[]; covered: Map<string, boolean>; units: ManifestUnit[];
  briefWrites: PlannedBriefWrite[]; keepSets: Map<string, ReadonlySet<string>>;
  choiceDeletes: string[]; ledgerOps: ...; requestUnits: ManifestUnit[];
  requestId: string; fingerprint: string; smellFailures: string[];
  windowsDoc: Record<string, unknown>; ledger: NetworkLedger;
  siteGeos: Map<string, { city: string; region: string; country: string; suppliedFacts: SuppliedFacts | undefined }>;
}
export function planRun(networkId: string, opts?: { planRoot?: string }): Promise<PlannedRun>
export function pruneTargets(siteRootAbs: string, keepSet: ReadonlySet<string>): string[]
export function unfinishedUnits(manifestDir: string, manifest: { units: unknown[]; blueprint?: unknown; output_dir?: unknown; request_manifest_path?: string }, opts?: { inputBytes?: ReadonlyMap<string, Buffer> }): Set<string>
```

`ManifestUnit.path` is already network-root-relative (`site-1/04-content/pages/slug.md`) — copy it into `emit[].path` verbatim.

Site list source: `readSatelliteConfig(networkId)` from `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger` returns `SatelliteNetworkConfig` with `sites: { site_id }[]` in config order — same call `planRun` makes.

## 5. Do-not, reasons and exceptions

- Do NOT write, delete or rename any file inside `forecastContent` — criterion 4 is a whole-tree byte-identity check plus an empty-TMPDIR check; `planRun` is already write-free.
- Do NOT edit `prepare-briefs.ts`, `unit-outcomes.ts` or any test file — a red or wrong planned test returns a mismatch to A, never a test fix.
- Do NOT change the locked shape (field names `covered`/`emit`/`delete`, `emit[].path`, null-not-[] for uncovered sites) — the committed tests assert it.
- Do NOT emit for uncovered sites or delete for them — the answer must say it cannot answer (nulls), not guess.
- Do NOT mutate the ledger, read `updateNetworkLedger`, or touch `controlRoot` — the forecast never writes `request.json`.
- If `planRun`'s shape or the `unfinishedUnits` signature differs from section 4 in a way that blocks you, return a mismatch naming it instead of improvising.

Restated: one file, read-only, locked shape; everything else returns a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Rewrite `forecast-content.ts`: `forecastContent` → `main` → `import.meta.main` block.
3. Run the four targeted commands (section 7) individually — bun honors one `-t` per invocation.
4. Run the whole file once for the 59-pass sweep.
5. Commit with message `feat(content-prep-forecast): read-only forecast entry` on top of `19d1baa8a0`; return the commit id.

Advisory size: 1 file (~100 lines), under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree root:

- `akrogon run-check --name u3-baseline -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'content run baseline'`
- `akrogon run-check --name u3-answers -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'forecast answers'`
- `akrogon run-check --name u3-nowrite -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'forecast leaves'`
- `akrogon run-check --name u3-covered -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'forecast says so'`
- `akrogon run-check --name u3-suite -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`

All green; the suite run ends 59 pass 0 fail.

## 8. Done-when, evidence and report

Done when: `forecastContent`/`main` exist with the locked shape and semantics; no writes anywhere; all five commands green; one commit on the detached HEAD.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <hash>
