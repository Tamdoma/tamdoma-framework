# Final-Shape Check (Slot B): satellite-content-lane

Disagreements only against `slots/final-shape-proposal.md` and the five forks' `## Taken` sections, checked on current `main` (`bc8ea67550`).

## D1 — F2 (`script-outcome-home.md`): Frontmatter-less script logs break `validate-log-route.ts` and silently disable `pretool-skill.ts`'s DONE-log collision guard

- **Evidence:**
  - `.claude/hooks/validation/validate-log-route.ts:validateLogRoute` (`:76-154`, called from `.claude/hooks/index.ts:109`) intercepts every `Write`/`Edit` to a canonical skill log path (`isSkillLogPath`) and calls `parseLogFacts(content, null)` (`:111`) and `parseLogFacts(content, context)` (`:146`) on the written markdown bytes.
  - `.claude/hooks/pretool/pretool-skill.ts` (`:382-395`) checks whether `outputs.log_path` already holds a `DONE` log by calling `extractFrontmatter(fs.readFileSync(resolvedLogPath, 'utf8'))` directly — not `parseLogFacts` or `readLogFacts`.
- **Consequence:** Under F2's binding mechanism ("Facts live only in the sidecar for script-written logs; the log keeps the free body" + "every direct `parseLogFacts` reader reads through `readLogFacts`"):
  1. When the `content-verify` agent follows `verify.md` and writes session notes to the frontmatter-less log body, `validateLogRoute` throws `UnresolvedLogFacts` and **blocks the write** (`[tamdoma][BLOCK][log-route][log-facts-unresolved]`).
  2. For every script-backed skill calling `writeLogFacts` (`verify-network`, `verify-rendered-review`, `prepare-rendered-review`, `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `dev-cf-workers-deploy`, `dev-cf-workers-setup`), `pretool-skill.ts:387` sees `frontmatter === null` and **silently stops blocking duplicate dispatches over an already-DONE log**.
- **Required adjustment:** Both `validate-log-route.ts:validateLogRoute` (skip `parseLogFacts(content, ...)` when a valid script-owned sidecar exists for `filePath`) and `pretool-skill.ts:383-395` (read DONE status through `readLogFacts` rather than raw `extractFrontmatter`) must be included in Leaf 2's binding mechanisms.

## D2 — F2 (`script-outcome-home.md`): `writeLogFacts` lacks a `handoff_id` source off-hook, and `batch-lane.ts:repair` runs `matchHaltSignal` on the agent's prose log before reading facts

- **Evidence:**
  - `.claude/hooks/infrastructure/log-facts.ts:writeLogFacts` (`:502-508`) takes `(logPath, facts, body)` with no `handoffId`, and `LogFactsContext` (`:54-59`) has no `handoff_id` field. `logFactsContextForLogPath` (`:447-466`) resolves a handoff only from live `.hook-state.json`, which is absent in direct CLI / fixture runs (`verify-network.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts`).
  - `.claude/skills/_shared/scripts/batch-lane.ts:repair` (`:463-468`) runs `if (matchHaltSignal(gateLog) !== null) fail('GATE_LOG_HALTED:' + logField)` on the raw markdown log **before** reading log facts (`:465`).
- **Consequence:**
  1. Without either an explicit optional `handoffId` parameter on `writeLogFacts` (or deriving it from `handoff.id` in script callers that already hold the handoff, plus adding `handoff_id` to `LogFactsContext` and `contextFromHandoff`), `writeLogFacts` cannot stamp `handoff_id` in fixture tests or non-hook runs, and `skill-completion.ts:369` / `batch-lane.ts:465` cannot pass the dispatch's id to check for a mismatch.
  2. Leaving `matchHaltSignal(gateLog)` (`batch-lane.ts:464`) active when a script sidecar exists lets any agent session note quoting a halt code (e.g., documenting a prior round's `HALT:`) still trip `GATE_LOG_HALTED`. When a script sidecar exists, `batch-lane.ts:repair` must skip `matchHaltSignal` on the agent-owned markdown body.

## D3 — F5 (`batch-scratch-dir.md`): `batch-lane.ts sync` cannot remove per-batch scratch directories

- **Evidence:**
  - `.claude/skills/_shared/scripts/batch-lane.ts:sync` (`:929-982`) takes only `<manifest> [--units <id>,...]`.
  - Manifests (e.g., `prepare-briefs.ts:renderManifest`, `:1144-1167`) store unit rows only — never batch handoff IDs (`<handoff id>`). `sync` reads no handoffs and no `.hook-state.json`.
  - Repair rounds (`batch-lane.ts:repair`, `:433-665`) emit repair handoffs against `repairs.json` and **never call `batch-lane.ts sync`**.
- **Consequence:**
  1. `batch-lane.ts sync` has no way to map `<manifest>` to `.temp/batch-scratch/<handoff id>/` without scanning unrelated handoff dirs or `.hook-state.json`, and wiping all batch scratch dirs during a mid-round `sync --units` would delete active sibling batches' scratch mid-flight (reproducing `#880`).
  2. Repair-round scratch dirs (`...-r2-b1`) never get cleaned up because `sync` never runs on repair rounds.
- **Required adjustment:** Remove `.temp/batch-scratch/<handoff id>/` in `.claude/hooks/posttool/skill-completion.ts:completeDispatchResult` (which already receives the exact completing `handoff` carrying `outputs.scratch_dir` on create, rewrite, and repair completions alike), or at `advance-phase.ts` phase close for that phase's completed handoffs — not in `batch-lane.ts sync`. Also have `pretool-skill.ts:511` include `outputs?.scratch_dir` when pre-creating declared output directories so the folder exists at worker start.

## D4 — F1 (`required-facts-landable.md`): Binding mechanism omits `siteRegionNames` from `check-editorial-direction.ts`

- **Evidence:**
  - The three duplicated ternaries being extracted into `buildSiteProperNounAllowlist` (`prepare-briefs.ts:258-260`, `verify-network.ts:406-408`, `home-display.ts:60-62`) do **not** include `siteRegionNames(config, siteId)` (`.claude/workspaces/seo/satellite-network/lib/pool-paths.ts:119-123`); `regions` is merged separately later inside `buildPageProperNounAllowlist` (`page-brief.ts:101`, `verify-network.ts:635`, `home-display.ts:81`).
  - `required-facts-landable.md` `## Taken` says the refusal line tells the operator to add a real region to `geography.service_area` in the network config, yet its binding bullet names only `buildSiteProperNounAllowlist` for `check-editorial-direction.ts`.
- **Consequence:** If implemented literally without unioning `siteRegionNames(config, siteId)`, an operator adding `"North Fulton"` to `config.geography.service_area` (following the refusal line's own instruction) will still be rejected by `check-editorial-direction.ts`.
- **Required adjustment:** State explicitly in F1's binding mechanism that `check-editorial-direction.ts` checks `required_facts` against `buildSiteProperNounAllowlist(...)` unioned with `siteRegionNames(config, siteId)` (or include `regions` in `buildSiteProperNounAllowlist` and drop the separate `regions` argument from `buildPageProperNounAllowlist`).

## D5 — Split / shared-file note (`final-shape-proposal.md` line 26): Leaves 4 and 5 overlap on `context-build.ts`, not `write-satellite-batch/SKILL.md`

- **Evidence:** Under F4 (which moved the hash-command replacement into Leaf 4) and F5 (which injects `outputs.scratch_dir` guidance into the rendered batch worker context for every batch skill per Signpost 4a), Leaf 5 should touch `.claude/skills/_shared/scripts/context-build.ts:buildContext` — not `.claude/skills/write-satellite-batch/SKILL.md`.
- **Consequence:** The shared merge-order file between Leaves 4 and 5 is `context-build.ts`, not `write-satellite-batch/SKILL.md`. Naming `write-satellite-batch/SKILL.md` for Leaf 5 risks a skill-local edit that misses the other 10 batch skills (violating Signpost 4a).
