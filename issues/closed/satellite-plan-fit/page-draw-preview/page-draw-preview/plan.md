# Plan: page-draw-preview

Debate off (`debate: no`); synthesized directly from brief and design.

## Decisions

D1. Module home: `.claude/skills/_shared/scripts/site-draws.ts` (answers the design's open question). `_shared` is the established home for cross-skill code (`pool-smell.ts` is imported by both network-plan and build-pools) and the only home that lets `arch-plan-satellite-network` and `arch-discover-providers` import without a cross-skill relative path. The module's test lives beside the planner suite at `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` because its proofs exercise `runPlan`.

D2. The preview replays the real code paths, never re-derived math: `assignPersonaCell` for the persona cell, `generateSitemap` for the sitemap/group draw, and the `digestMod(slug + '|' + seed, range)` expression for per-page dilutor counts. Zero drift is by construction because the check and the planner run the same functions.

D3. `GenerateInput` gains an optional `persona` field (type `PersonaRef`, exported). `generateSitemap` uses `input.persona ?? loadPersona(persona_path)`; `validateInput` requires `persona !== undefined || persona_path.length > 0`. The `requiredPoolCounts(input, cell)` caller shape is unchanged. This is the only edit to generate-sitemap.ts and is what keeps the preview write-free (criterion 4).

D4. `previewSiteDraws(args: { config; config_hash; artifact_root; ledger: NetworkLedger | null })` is async and returns a `DrawPreview`:
```ts
type DrawStatus = 'drawn' | 'failed' | 'blocked' | 'peer';
interface PreviewFailure { code: string; detail: string; dependent: boolean; need?: number; have?: number; error: Error }
interface RecordDraw { record_id: string; page_kind: string; group: string; slug: string }
interface SiteDrawResult {
  site_id: string; status: DrawStatus;
  persona_cell?: PersonaCell;
  sitemap?: Sitemap;                    // drawn pages only (pre-append)
  record_draws?: RecordDraw[];
  dilutor_counts?: Record<string, number>;
  dilutor_shortage?: { needed: number; available: number };
  failure?: PreviewFailure;
  independent_failures?: Array<{ code: string; detail: string }>;
  appended?: SitemapPage[]; idea_decisions?: IdeaDecision[]; cycle_id?: string | null;
  seed?: string; geography?: SiteGeography; snapshot?: { meta: unknown; tree_root: string } | null;
}
interface DrawPreview { status: 'certified' | 'uncertified'; missing_inputs: string[]; run_failures: PreviewFailure[]; sites: SiteDrawResult[] }
```
`idea_decisions` is `Array<{ kind: 'planned_slug' | 'outcome'; idea_id: string; slug?: string; outcome?: IdeaOutcome }>` for the site's open cycle entry, replayable through `setPlannedSlug`/`setIdeaOutcome`.

D5. Site iteration mirrors the planner exactly. Fresh network (`ledger === null` or last cycle null): every config site draws in config order; personas feed `archetype_blacklist`, record_ids feed `excluded_record_ids`, contact slug/pair draws (the moved `drawContactSlug`/`drawContactPair` logic) feed their blacklists. Update (open cycle present): `affectedSites` picks the drawn set; every non-affected site is a `peer` whose `01-persona/persona.json` cell and `03-ia/sitemap.json` contact + record state feed the blacklists in config order — a missing peer file returns `status: 'uncertified'` with `missing_inputs` naming the absolute path (criterion 5); an unparsable peer file throws (mirroring the live scan's raw error).

D6. Failure taxonomy: `assertPoolPathsExist` runs per site before sequential draws into `independent_failures` (never blocks). In the sequential pass, the first error thrown by `generateSitemap` marks the site `failed` with `dependent: true` (need/have lifted from `SitemapGenerationError.details` when present) and every later `affected` site `blocked` with no draw fields — later sites are never computed against an undepleted pool. A `LinkAllocatorError` `INSUFFICIENT_AUTHORITIES` from dilutor need is `independent`: the site keeps its draws and records `dilutor_shortage`; simulation continues. Pre-loop checks (`assertIdentityPoolFits`, `CONTACT_PAIRS_EXHAUSTED`, `CONTACT_POOL_MISSING`, `CONTACT_POOL_TOO_SMALL`, `UPDATE_SITE_HANDED_OFF`) land in `run_failures`.

D7. Update-path emitted pages: the new-article resolution block and `appendedPages` move verbatim from network-plan.ts into site-draws.ts. The preview applies decisions to an in-memory `structuredClone` of the ledger (never `updateNetworkLedger`, never `writeFile`) so `effectiveIdeas`, pending-collision maps and `plannedTaken` match the live run; `appended` pages get counts after drawn-page counts. `collisionTitles`/`collisionSlugs` are built in the module from `page-records.json` plus every existing config-site sitemap (live `existsSync` skip rule); `snapshotSlugs` come from `currentSnapshot`. network-plan consumes `idea_decisions` (applies them for real in pass-1 order) and `appended` directly, so emitted parity is constructional.

D8. network-plan.ts calls `previewSiteDraws` once, after its existing peer scan / `assertPoolPathsExist` loop / `planChrome` / handed-off gate and before pass 1, then consumes `sitemap`, `appended`, `idea_decisions`, `snapshot`, `seed`, `geography` from the drawn entries. Order rationale: a check-side 'uncertified' can never fire in plan (its only cause — a missing peer persona or sitemap — halts earlier at `PLAN_PEER_INPUT_MISSING`); a site `failed` rethrows `failure.error` with `planSiteId` set; `run_failures` rethrow in preview's order; `blocked` is unreachable (a `failed` site throws first). Deleted from network-plan.ts: `drawContactSlug`, `drawContactPair`, `appendedPages`, the resolution block, the `drawnRecordIds`/`peerRecordIds`/blacklist bookkeeping, and the per-site `generateSitemap` call. Pass 2 (schema, links, slots, staging, drift, renames, deliverables, ledger entry) is untouched, which preserves byte-identity of every written file.

D9. `dilutor_counts` covers drawn + appended slugs only; `dilutor_shortage` reports `INSUFFICIENT_AUTHORITIES` totals without computing URL picks. `digestMod` is exported from link-allocator.ts so the expression is shared, not copied. Persona cells for `peer` entries carry `brand_archetype`/`temperament` only (`persona_id` is derivable but peers' recorded cells are what the blacklist needs).

D10. Criterion-1 evidence: a committed baseline `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` — normalized sha256 of all 134 artifact-root files after one `runPlan` on the pilot-trials plumbing snapshot, recorded at BASE `fabb2d1b` with `--now 2026-10-17T00:00:00.000Z`. The artifact/control root path normalizes to `ROOT` before hashing (persona-log.json embeds it; ledger.json's `output_hash` digests the unnormalized root, so the ledger gets a semantic completed-entry check instead). Already recorded: deterministic across two fresh roots. The byte-identity claim rests on D8 keeping every write path unchanged and D7/D5 making the adopted draws constructionally identical; `network-plan.test.ts`'s existing 22 tests cover the regression surface.

## Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (draw loop `:830-960`, resolution block, pass 2)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`jointSelection`, `buildPages`, `generateSitemap`, `requiredPoolCounts`)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`allocateDilutors` per-page counts `:190`)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`assignPersonaCell`, `personaId`, `hashIndex`, `assertIdentityPoolFits`)
- `.claude/skills/_shared/scripts/pool-smell.ts` (import shape precedent)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`affectedSites`, `effectiveIdeas`, `openCycleSite`, `setPlannedSlug`, `setIdeaOutcome`)
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` (`currentSnapshot`)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`networkPoolPaths`, `siteRegion`, `geoKey`)
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` + `test/network-plan.test.ts` (harness conventions)
- `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` (plumbing fixture; `manifest.json` revision fcdfb5ae)
- `issues/chart/satellite-plan-fit/forks/capacity-check.md` (locked semantics)

## Interfaces

- `previewSiteDraws(args)` → `DrawPreview` (D4), async, read-only; throws only on peer-file parse failure in update mode.
- `GenerateInput.persona?: PersonaRef`; `export type PersonaRef`.
- `export function digestMod(input: string, modulus: number): number` (link-allocator).
- `IdeaDecision` records consumed by network-plan's `updateNetworkLedger` mutation.

## Units

| Unit | Wave | Owns | Depends on |
|---|---|---|---|
| U1 | 1 | `.claude/skills/_shared/scripts/site-draws.ts` (new), `generate-sitemap.ts` (persona input), `link-allocator.ts` (digestMod export) | — |
| U2 | 2 | `network-plan.ts`, `arch-plan-satellite-network/SKILL.md` (one-line draw-ownership note) | U1 (imports previewSiteDraws, IdeaDecision) |

Tests already written at plan time by A: `test/site-draws-preview.test.ts` + `test/fixtures/plumbing-plan-baseline.json` — no worker edits them except to fix a defect A's own review confirms.

Run shape: serial-solo (each wave holds one unit) → A implements the plan itself.

## Done-criterion → proof

| # | Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Plumbing fixture outputs byte-identical before/after | all 134 artifact files match `plumbing-plan-baseline.json` normalized hashes + completed ledger entry | `bun test --timeout 120000 --test-name-pattern "criterion 1" ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` | minutes | any change to network-plan.ts, site-draws.ts, generate-sitemap.ts, link-allocator.ts |
| 2 | Function's draws = written draws | per site: persona_cell vs persona.json fields, sitemap canonical-equal to sitemap.json, record_draws vs record_ids, dilutor_counts vs dilutors.json lengths | same file, pattern `"criterion 2"` | minutes | same surfaces |
| 3 | Shrunk pool → site-1 drawn, site-2 need/have failure, site-3/4 blocked, plan halts `PAGE_RECORD_GROUP_CAPACITY` | statuses + `failure.need`/`have` + plan error + failed ledger entry naming site-2 | same file, pattern `"criterion 3"` | minutes | same surfaces |
| 4 | Function writes no file | control + artifact trees' normalized hashes identical before/after `previewSiteDraws` | same file, pattern `"criterion 4"` | seconds | same surfaces |
| 5 | Update without state inputs → uncertified naming it | `status === 'uncertified'`, `missing_inputs` contains the removed peer persona path; certified control run | same file, pattern `"criterion 5"` | minutes | same surfaces |

All commands are direct `bun test` invocations through `akrogon run-check`; runner exists at BASE (`bun test`), no new proof machinery. Red record: `check site-draws-preview: 1` — load failure `Cannot find module '../../_shared/scripts/site-draws'` (module intentionally absent before product code; counts as red for every criterion since the file cannot run).

Regression: `bun test ./.claude/skills/arch-plan-satellite-network/test/` (existing suite covers pass-1/pass-2 semantics the refactor touches) via `akrogon run-check --name 'network-plan-suite'`.

## Affected docs

- `arch-plan-satellite-network/SKILL.md`: one line in the plan-route paragraph naming site-draws.ts as the draw owner (line ~80 describes draws inline today; stays accurate, gains the owner pointer).
- No other agent/human doc names the moved internals; `arch-differentiate-satellite-anatomy/SKILL.md` describes outputs, not internals — unchanged.

## Implementation notes

2026-10-17: as planned, `digestMod` is exported from `link-allocator.ts` and the preview derives `dilutor_counts` plus the shortage comparison from the same per-page formula `allocateDilutors` uses, so counts match the written allocation by construction without drawing citation URLs.

## Risks

- R1. Resolution simulation must be a verbatim move; any drift between sim-ledger decisions and live mutations breaks emitted-page parity. Mitigation: D7's constructional consumption (plan applies the preview's own decisions) plus T1's full-byte baseline.
- R2. `structuredClone` of the ledger per preview is O(ledger); fine at network scale.
- R3. `record_draws` omits slug-route draws from the reported surface (per brief) but the sitemap carries them transitively for consumers.

## Open limitation

- The preview cannot certify an update whose state inputs are absent by definition (that is criterion 5's contract, not a gap).
- `independent_failures` covers pool-path presence only; pool-parity owns richer capacity checks (e.g. `requiredPoolCounts` per-route sizing) when it wires the check.
