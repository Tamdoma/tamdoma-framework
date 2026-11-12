# Worker brief U1 — `planRun` extraction in `prepare-briefs.ts`

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: `/home/ivan/.akrogon/worktrees/framework/content-prep-forecast-u1` (detached at `7c9f00c51b`). Run `bun install --frozen-lockfile --backend=copyfile` there once before tests.

## 1. Goal

Implement plan decisions D1, D2, D3, D9 in `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: split `main`'s compute phase into an exported pure `planRun`, split the prune enumeration into `pruneTargets`, and thread an optional `planRoot` plan-input resolver — while `main` keeps producing byte-identical output.

## 2. Acceptance criteria

1. `planRun(networkId: string, opts?: { planRoot?: string }): Promise<PlannedRun>` is exported and performs no filesystem write, no `rmSync`, no `renameSync`, no `atomicWrite` and no ledger mutation.
2. `main` after the refactor calls `planRun` then applies it in today's exact order: write `link-rank-windows.json`, ledger ops via `updateNetworkLedger`, `pruneSiteContent` per keep-set site, resume-gated choice deletes + brief writes + `request.json`, `_content-manifest.yaml` render (stale `updated:` stamp preserved), `_batch-assignments.candidate.yaml`, `unfinishedUnits`, `NO_UNITS` early return, round dir + objective, `fitRegroup`, `batchLaneMain` create. Exit codes and stdout/stderr text unchanged.
3. `pruneTargets(siteRootAbs: string, keepSet: ReadonlySet<string>): string[]` is exported, returns the absolute paths the five-dir scan would delete (bodies `.body.md`, pages `.md`, evidence `.json`, briefs `.json`, briefs/repairs `.json`, skipping `dilutor-choice-` briefs), and `pruneSiteContent` reduces to iterating `rmSync` over `pruneTargets`.
4. `planFile(planRoot | undefined, absPath: string): string` resolves `planRoot`-relative override: `join(planRoot, <absPath relative to artifactRoot>)` when that file exists, else `absPath`. These reads and only these go through it: per-site `03-ia/sitemap.json`, `04-content/link-plan.json`, `04-content/dilutors.json`, `01-persona/persona.json`, `04-content/editorial-direction.json` (every use: `siteInputs`, the ranked-window inventory loop, `windowsBySite`), plus `00-network/citations.json` and `00-network/<FACTS_FILENAME>` (topic facts). Never applied: `providers.json`, pools, ledger/config, `04-content/pages`, `04-content/evidence`, `04-content/weave-manifest.json`, `04-content/briefs` (incl. `briefWindow`/`writtenWindow`), the outcome store.
5. `PlannedRun` carries at least: `networkId`, `artifactRoot`, `controlRoot`, `relBase`, `affected: string[]`, `covered: Map<string, boolean>` (site → `cycle === null || firstBuild`, i.e. sitemap-driven), `units`, `briefWrites: { specPath: string; absPath: string; content: string }[]`, `keepSets`, `choiceDeletes`, `ledgerOps`, `requestUnits`, `requestId`, `fingerprint`, `smellFailures: string[]`, `windowsDoc` (the `link-rank-windows.json` object minus `generated_at`), `ledger`, `siteGeos`. `requestUnits`/`requestId`/`fingerprint` are computed inside `planRun` (D9). `generated_at` is stamped by apply at write time. `smellFailures` replaces `smellGate`'s internal stderr print: `planRun` collects the formatted failures; `main` prints them and returns 1 exactly as today when non-empty.
6. `specPath` in `briefWrites` is the declared spec path already on the unit (`relBase + '/' + siteId + '/04-content/briefs/' + slug + '.json'`), paired with the `absPath` write target `main` uses today.
7. A placeholder `.claude/skills/write-satellite-content/scripts/forecast-content.ts` exists ONLY to satisfy the test file's static import. It exports `forecastContent(networkId: string, opts?: { planRoot?: string }): Promise<never>` implemented as `throw new Error('forecast-content: not implemented')` and `main(args: string[]): Promise<number>` returning 1 with a stderr `not implemented` line. A later unit replaces it entirely. Include the comment `// Placeholder for U3; replaced wholesale.`
8. Targeted proofs green: the baseline test passes (byte-identical run) and the whole `prepare-briefs.test.ts` file shows no regression beyond the four pre-planned forecast reds that fail only through the placeholder's `not implemented`.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — the file you edit. `main` starts at the `// ---------- main ----------` marker.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `content-forecast` describe at file end shows the locked interface (`emit: {unit_id, path}[] | null`, `delete: string[] | null`, `covered: boolean`, `--plan-root` CLI flag).
- `issues` plan for this leaf is NOT in your worktree; this brief carries every binding fact.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — style contract.
- Existing pattern to copy: `main`'s own ordering is the source of truth; move code, don't rewrite logic.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` and the new placeholder `.claude/skills/write-satellite-content/scripts/forecast-content.ts`. No other paths.

Consumed by wave-2 unit U3: `planRun`, `PlannedRun`, `pruneTargets`, and `briefWrites[].specPath`. Keep those names and shapes verbatim — U3 builds `inputBytes: ReadonlyMap<string, Buffer>` keyed by `specPath` and calls `unfinishedUnits(artifactRoot, { blueprint: 'satellite-network-v2', output_dir: '/' + relBase, units: requestUnits }, { inputBytes })` (the third parameter lands in a sibling unit U2; your worktree does not have it — do not call it, do not add it).

Type shapes (copy into the file):

```ts
export interface PlannedBriefWrite { specPath: string; absPath: string; content: string }
export interface PlannedRun {
  networkId: string;
  artifactRoot: string;
  controlRoot: string;
  relBase: string;
  affected: string[];
  covered: Map<string, boolean>;
  units: ManifestUnit[];
  briefWrites: PlannedBriefWrite[];
  keepSets: Map<string, ReadonlySet<string>>;
  choiceDeletes: string[];
  ledgerOps: { siteId: string; rejections: { ideaId: string; reason: RejectReason; detail: string }[]; plannedSlugs: { ideaId: string; slug: string }[] }[];
  requestUnits: ManifestUnit[];
  requestId: string;
  fingerprint: string;
  smellFailures: string[];
  windowsDoc: Record<string, unknown>;   // minus generated_at; apply stamps it
  ledger: NetworkLedger;
  siteGeos: Map<string, { city: string; region: string; country: string; suppliedFacts: SuppliedFacts | undefined }>;
}
export function planFile(planRoot: string | undefined, artifactRoot: string, absPath: string): string
export function pruneTargets(siteRootAbs: string, keepSet: ReadonlySet<string>): string[]
export async function planRun(networkId: string, opts?: { planRoot?: string }): Promise<PlannedRun>
```

`siteInputs` gains a `planFile`-style read step; give it an `opts`/resolver parameter rather than a positional `planRoot` if that reads cleaner — either is fine, keep the signature minimal.

## 5. Do-not, reasons and exceptions

- Do NOT edit `unit-outcomes.ts` — U2 owns it in a parallel worktree; concurrent edits conflict.
- Do NOT touch test files — a red or wrong planned test returns a mismatch to A, never a test fix.
- Do NOT reorder `main`'s writes, rename exported helpers used elsewhere, or change printed output; criterion 1 is byte-for-byte reproduction.
- Do NOT let `planRun` write `link-rank-windows.json` or stamp `generated_at` — that's what makes the forecast write-free.
- Do NOT implement the real forecast — the placeholder exists only so the committed test file compiles/loads; U3 replaces it.
- Do NOT add docstrings beyond what the moved code already carries; match the file's terse comment style (explain invariants, not mechanics).
- If the interface or split forces a bigger change than expected, return a mismatch naming the conflict and smallest correction rather than improvising scope.

Restated: scope is prepare-briefs.ts refactor + placeholder only; everything else returns a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `main` end-to-end; mark every statement compute vs write. Write `planFile`, `PlannedRun`, `planRun`; thread `planRoot` into `siteInputs` + inventory + facts/citations reads.
3. Extract `pruneTargets`; rewrite `pruneSiteContent` as the rm loop.
4. Rewrite `main` as arg-parse → `planRun` → apply; keep `readRequest`/resume, `updated:` stamp, `unitStatus` render call, `unfinishedUnits(artifactRoot, {...})` call and batch flow identical.
5. Add the placeholder `forecast-content.ts` (acceptance 7).
6. Run the two targeted commands (section 7); iterate until green criteria 1–6, 8.
7. Commit with message `feat(content-prep-forecast): extract planRun, pruneTargets and plan-root resolver` on top of `7c9f00c51b`; return the commit id.

Advisory size: 1 file edited substantially + 1 placeholder file, under 40 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree root:

- `akrogon run-check --name u1-baseline -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'content run baseline'`
- `akrogon run-check --name u1-suite -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`

For u1-suite the expected result is: every test green except the four `content-forecast` tests that fail through the placeholder (`not implemented` / `forecast says so`/`answers`/`leaves` failing on the stub error). The baseline test must be green. A red outside those four is a real regression — repair it.

## 8. Done-when, evidence and report

Done when: planRun/pruneTargets/planFile are exported with the locked shapes; `main`'s apply order and output bytes are unchanged; the placeholder exists; both commands ran with expected results; one commit exists on the detached HEAD.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <hash>
