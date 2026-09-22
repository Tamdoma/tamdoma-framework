# Review A: provider-dossier

- Base: `e75bc9a6147f0e7624f1b2f78bb826083c2672b3`
- Reviewed head: `921e2dc3c` ("provider-dossier: arch-discover-providers skill and network-provider-discovery phase")
- Debate: `no` — no positions/rebuttals exist, as expected.

## Verification evidence

Rerun in the worktree (report evidence was recent but confirmed):

- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`: 18 pass, 0 fail.
- `bun run test:satellite-network-blueprint`: 24 PASS, 0 FAIL (incl. `nineteen-phase-walk`).
- `bun run skills:scan`: compliant=83, failures=0.
- `bun run test:satellite-network-paths`: ok.
- `AKROGON_BASE=e75bc9a61 bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warns in untouched files).
- AREA.md path check: all 16 paths named in `.claude/skills/AREA.md` exist from repo root.
- Live probe: `curl` to `bing.com/search?q=plumbing+in+Austin` returns 200 with 10 `b_algo` result containers — real results, not a bot page. DDG lite/html return 202 challenge.

## Doc surface

- `.claude/skills/arch-discover-providers/SKILL.md` + subroutines + quickref: new docs, reviewed against D1–D5; consistent (handoff inputs, routes.default order, halt surfacing, no ranking math in skill).
- `.claude/workspaces/seo/blueprints/satellite-network.md`: phase inserted between `foundation-init` and `per-site-persona`, `checkpoint: false`, no parallel flags; PCC-SAT-028 row unique and blocking.
- `.claude/workspaces/seo/satellite-network/runbook.md`: row 2 added, rows renumbered to 19, one Failure Modes row naming both provider halts.
- `phase-input-map.json`: `network-provider-discovery` → `["satellite-network-config.json"]` per D6.
- `docs/reference-index.md`: no skill-level index entries exist for any `arch-*` skill; no pointer needed.

## Findings

### F1 — Fix: C3 live-search evidence missing (done criterion unmet)

C3 and plan checklist item 25 require one real `arch-discover-providers` invocation on a fixture config with the observations file kept under `test/evidence/`. Report's "Unverified criteria" section states none was recorded and no `test/evidence/` file exists in the diff. The report's bot-wall claim is partially stale: Bing answers real result pages over plain `curl` from this environment today (verified above), so a fix worker can produce real observations by executing the documented `discovery/search-providers` procedure manually, or the operator can run the skill in a WebSearch-capable harness and drop the resulting `provider-observations.json` under `test/evidence/` with cited result URLs.

### N1 — Nit: `--operator-ranking` file is not shape-validated

`main()` casts the parsed JSON to `OperatorRanking` unchecked. A structurally wrong but valid-JSON file (e.g. `null`, or missing `evidence`) crashes `rankWithOverride` with a raw `TypeError` instead of `HALT: PROVIDERS_SCHEMA_INVALID`. Plan D10 only requires validating the two input schemas, so this is a robustness gap, not a criterion miss; a one-line `typeof`/`Array.isArray` guard in `main` or `rankWithOverride` would close it.

## Verdict

`fix` — F1 is an unmet done criterion (C3 / checklist item 25). N1 is advisory only.

---

## Re-check after check.fix (round 1)

- Repair diff: `921e2dc3c..1dfe30aa4` (7 files, +915/-1).
- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`: 19 pass, 0 fail.
- Live CLI reproduction on the evidence file: `HALT: CLIENT_NOT_RANKABLE: Austin: client Acme Plumbing has no google_rating value under criterion google_rating` — matches `run-2026-09-22.log` verbatim.
- Evidence integrity: all 31 non-client `source_url` values appear in `queries-2026-09-22.txt` (Brave Search, 6 queries, 20 results each); every observation field carries `source_url` + `observed_at`; ratings honestly `null` (Brave exposes no rating data).
- Correction to my earlier probe: Bing's `b_algo` containers hold only Bing-internal hrefs (0 external URLs) — the report's wall claim for Bing was right; Brave was the reachable engine. Lesson file updated accordingly.

### Findings status

- F1 — resolved. Real search evidence recorded under `test/evidence/` with cited result URLs; the live run's `CLIENT_NOT_RANKABLE` halt is honest output (fictional client, no rating data), not fabricated success.
- N1 — resolved. `rankWithOverride` now shape-guards `operator_ranking` (non-object, non-array `evidence`, non-object entries, bad `direction`) → `HALT: PROVIDERS_SCHEMA_INVALID`, covered by `operator-ranking-malformed.json` + test.
- Bonus fix in the repair: runbook "phase 17" → "phase 18" for `per-site-deploy` (stale number from the renumber; correct now).

### New defects introduced by the repair

None.

## Verdict

`ready` — both prior findings resolved, no new defects.

---

## Merge (slot A)

- Rebase target: `origin/main` `6361cfee9` (old base `e75bc9a61`; upstream added `content-weave-ban-inputs`, `layout-plan-retirement`, `qa-transition-pools`).
- Prior reviewed head: `1dfe30aa4`; resolved head: `a85540c0e`.
- Conflicts resolved keeping both true sides:
  - `orchestrator-wrapper.ts`: upstream `.claude/`→repoRoot rule merged into exported `resolvePhaseInputPath` alongside the `00-network/` rule; `phaseInputPaths` stays exported and delegates.
  - `orchestrator-wrapper.test.ts`: merged import line; kept upstream content-weave tests and our `resolvePhaseInputPath` test.
  - `runbook.md`: our phase-2 row + renumber kept with upstream's content-weave note; stale "phase 17" → 18.
  - `range-diff e75bc9a61..1dfe30aa4 origin/main..HEAD`: only conflict-resolution deltas (import merge, rule merge, runbook renumber).
- Post-rebase checks (`AKROGON_BASE=6361cfee9`):
  - `bun run hooks:parity`: 17 pass, 0 fail.
  - `bun run contracts:verify`: `contracts: ok` (pre-existing warns only).
  - `bun run hooks:selftest`: 1544 pass, 0 fail, 101 files.
  - Note: `satellite-config-gate.test.ts` + `orchestrator-wrapper.test.ts` run together fail 4 tests on clean `origin/main` too (pre-existing cross-file pollution); each file passes alone.
