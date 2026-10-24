# Sub-brief 2: design-satellite-homepage scripts

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-design-route-u2`
Plan ref: `plan.md` D4–D10, implementation notes N1/N2/N5/N6/N7/N8. Brief done-criteria 3 (script half), 4, 5, 6, 7.

## 1. Goal

Create the four scripts under `.claude/skills/design-satellite-homepage/scripts/` — `design-prep.ts`, `check-homepage-directions.ts`, `fetch-font.ts`, `record-design-step.ts` — so the phase-prep classification, directions validation, open-licence font fetch and spend/time logging criteria hold.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — all 7 cases pass.
2. `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts --test-name-pattern 'accepts|refuses'` — the 4 script cases pass (the gate-file case is unit 1's, do not run it as your proof).
3. `bun test ./.claude/skills/design-satellite-homepage/test/fetch-font.test.ts` — all 3 cases pass.
4. `bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — both cases pass.

## 3. Read-first list

- The four test files under `.claude/skills/design-satellite-homepage/test/` — they are the contract; read them fully first (never edit).
- `.claude/skills/design-satellite-homepage/test/fixtures/fontsource-fraunces.json` + `fontsource-metropolis.json` + `fraunces-license.txt` + `fraunces-latin-400-normal.woff2`.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkConfigPath`, `networkLedgerPath`, `networkArtifactRoot`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites(ledger, config)` (lines ~92-97).
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — `DESIGN_MIN_RENDERER` (~line 80), `binding-repair.json` shape `{site, binding, evidence, missing}` where `missing` ∈ `copy|photo|design` (~lines 143-160).
- `.claude/skills/_shared/libraries/homepage-design.ts` — manifest schema (`revision`, `repairs_used`).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `EffortEvidenceRecord` (~lines 80-110).
- `.claude/hooks/posttool/skill-completion.ts` — `assistantUsage` (~line 240).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchHandoffJson` handoff shape (~lines 70-118) and `batchItems` path-rebase convention (~lines 108-135).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `renderManifest`/`yamlScalar`/`PLAIN_SCALAR` (~lines 877-910).
- `.claude/hooks/infrastructure/paths.ts` + `.claude/skills/_shared/libraries/repo-paths/index.ts` — `specPath`, `rootSpecDir`, `TAMDOMA_TEST_SPEC_ROOT`.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (create all under `.claude/skills/design-satellite-homepage/scripts/`):

### design-prep.ts

CLI: `bun design-prep.ts <network_id> [--root <artifact_root>]` (default artifact root = `networkArtifactRoot(network_id)`; `--root` exists for tests). Config/ledger resolve via `networkConfigPath`/`networkLedgerPath` in production; under `--root`, read `<root>/network.json` for `{network_id, sites[]}` and treat every config site as affected (the fixture carries no ledger).

Outputs (under `<root>/00-network/`):
- `homepage-design-prep.json` — `{needs_display_copy: string[], needs_photo_gate: string[], design_handoffs: string[], network_plan_handoff: string|null, display_copy_handoffs: string[], blocked: string[]}` (last three = handoff file names).
- `homepage-design-manifest.yaml` — batch-lane manifest: `blueprint: satellite-network-v2`, `output_dir: /seo/satellite-network/<id>` (repo-relative, leading slash), `units_per_batch: 1`, `updated: <iso>`, `units:` — write it with the PLAIN_SCALAR/column-0 style of `renderManifest` (copy that small helper, ~15 lines, do not import the whole file). Staged rule (plan N1): when `<root>/00-network/homepage-directions.json` is ABSENT, units = `[{unit_id: 'network-plan', unit_type: 'network-plan', path: '00-network/homepage-directions.json', spec_path: '00-network/homepage-design-specs/network-plan.yaml', status: 'pending'}]` only; when directions exist, units = this run's emitted site units.
- `homepage-design-handoffs/network-plan.json` — emitted only when directions are absent. Handoff shape: `{$schema: 'handoff-v1', id: 'homepage-design-<id>-plan-1', mode: 'blueprint', skill: 'design-satellite-homepage', blueprint: 'satellite-network-v2', phase: 'network-homepage-design', route: 'network-plan', objective: 'Write homepage directions for network <id>.', inputs: {network_id, manifest_path: <repo-rel manifest>, directions_path: 'seo/satellite-network/<id>/00-network/homepage-directions.json', network_config_path: <repo-rel config>}, verified_inputs: ['manifest_path','directions_path','network_config_path'], outputs: {deliverable_dir: 'seo/satellite-network/<id>/00-network/', log_path: '.spec/workspaces/seo/satellite-network/<id>/design-logs/homepage-design-<id>-plan-1.md'}, work: {items: [{unit_id: 'network-plan', unit_type: 'network-plan', path: 'seo/satellite-network/<id>/00-network/homepage-directions.json', spec_path: 'seo/satellite-network/<id>/00-network/homepage-design-specs/network-plan.yaml'}]}}`. Also write the spec file `00-network/homepage-design-specs/network-plan.yaml` with `{unit: 'network-plan', industry: <config.client.industry>, site_ids: <affected site ids>, directions_path, output: '00-network/homepage-directions.json'}` — wait, the spec contract the plan pins is `{unit: 'network-plan', industry, site_ids[], directions_path, output}`; keep those exact keys.
- Site handoffs `<root>/00-network/homepage-design-handoffs/<site_id>.json` — same shape, `route: 'default'`, `work.items[0] = {unit_id: <site_id>, unit_type: 'site', path: 'seo/satellite-network/<id>/<site_id>/05-design-system/homepage-design', spec_path: 'seo/satellite-network/<id>/00-network/homepage-design-specs/<site_id>.yaml'}`, `inputs` = `{network_id, manifest_path, directions_path}` — plus `inputs.repair = {kind: 'design', items: <reason strings>}` on repair units. Spec file `00-network/homepage-design-specs/<site_id>.yaml`: `{unit: 'site', site_id, industry: <config.client.industry>, direction: <this site's direction from homepage-directions.json>, home_body_path: '07-content/home/body.md', home_display_path: '04-content/home-display.json', photos_path: '07-assets/photos.json', output_dir: '05-design-system/homepage-design'}` and on repair units `repair: {reasons: <array>, revision: <prev+1>, repairs_used: <prev>}`. Wait — test `VALID_SPEC` pins `home_body_path: 07-content/home/body.md`, `home_display_path: 04-content/home-display.json`, `photos_path: 07-assets/photos.json` verbatim; use them exactly.
- `display-copy-handoffs/<site_id>.json` for `needs_display_copy` sites — `skill: 'write-satellite-content'`, `route: 'display-copy'`, `phase: 'network-homepage-design'`, `mode: 'blueprint'`, `inputs: {network_id, site_id, network_config_path: <repo-rel config>, network_root: 'seo/satellite-network/<id>', providers_path: 'seo/satellite-network/<id>/00-network/providers.json', manifest_path: <repo-rel manifest>}`, `outputs.log_path: '.spec/workspaces/seo/satellite-network/<id>/design-logs/display-copy-<site>-1.md'`, `work.items: [{unit_id: site_id, unit_type: 'site', path: 'seo/satellite-network/<id>/<site_id>/04-content/home-display.json', spec_path: ''}]`.
- `renderer-upgrade.json` — `{to_version: <DESIGN_MIN_RENDERER imported from homepage-design-render.ts>, site_ids: <every site with an emitted design handoff>}`.
- `homepage-design-blocked.json` — array `{site, revision, reasons, at: <iso>}` for exhausted repairs (may be `[]` when none; write it always so the operator surface is stable).

Classification per affected site (in order):
1. `<site>/05-design-system/homepage-design/binding-repair.json` present → read `missing`: `copy` → `needs_display_copy`; `photo` → `needs_photo_gate`; `design` → repair candidate (see allowance below). Consume the file: rewrite it adding `consumed_at: <iso>` once a handoff is emitted for it.
2. `<site>/05-design-system/design-review-request.json` present → repair candidate; consume it the same way with `consumed_at`.
3. `site_id` in `00-network/homepage-design-request.json` `operator_named_sites[]` → create (redesign) unit, emitted even when a design exists; the spec carries `repair: {reasons: [], revision: <prev revision+1>, repairs_used: 0}` — wait, plan D5 says "the worker writes repairs_used: 0, revision: prev+1" for operator redesigns; encode that as `revision: prev+1, repairs_used: 0` on the spec's repair object so the worker writes a fresh allowance.
4. No `<site>/05-design-system/homepage-design/manifest.json` → create unit (no repair object on the spec; `revision: 1, repairs_used: 0` is the worker's default for absent repair).
5. Otherwise → skipped, no handoff.

Allowance: a repair candidate (steps 1–2) whose manifest `repairs_used >= 1` emits no handoff and lands in `homepage-design-blocked.json`. A repair spec's `revision` = current manifest `revision + 1`, `repairs_used` = current manifest `repairs_used` (the worker adds 1).

Skip emitting a site handoff a second time when `<site>.json` already exists in `homepage-design-handoffs/` with an unconsumed twin (idempotent re-runs: same inputs → same files).

### check-homepage-directions.ts

CLI: `bun check-homepage-directions.ts <directions.json> <config.json>`. Exit 0 silently on valid; exit 1 naming the failing site/rule on any refusal:
- Parse both files. `directions`: array of `{site_id, direction}`.
- `config.sites[].site_id` set must equal the directions `site_id` set; a missing/extra id fails printing the offending id (test asserts `site-2` appears in output for the non-covering case).
- Every `direction` normalized (lowercase, collapse whitespace) must be distinct; duplicates fail printing `duplicate` and the sites.
- Denylist tokens: split `config.client.name`, each `config.sites[].business_name_override`, and each `config.sites[].domain.preferred_name` on non-alphanumeric; tokens ≥2 chars, lowercased. A direction containing a token (case-insensitive, word-boundary match) fails printing the site_id and the token (test asserts `site-1` appears for the client-token case).
- Config parse errors → exit 1 with the path.

### fetch-font.ts

CLI: `bun fetch-font.ts <family_id> <role> <fallback> [design_dir]`. `<role>` ∈ `heading|body`; `<fallback>` = CSS fallback stack string (e.g. `Georgia, serif`); `[design_dir]` optional, `DESIGN_FONT_OUT_DIR` env overrides (tests use it).

- Metadata: `GET https://api.fontsource.org/v1/fonts/<family_id>` → JSON. `license` not in `{OFL-1.1, Apache-2.0}` → refuse exit 1 printing the licence and family BEFORE any write (message must contain `licence`). A 404/error → retry once with a stderr warning naming the URL and status, then raise the last error with URL, status and body (external-API rule). Fixture seam: env `DESIGN_FONT_FIXTURES_DIR` set → read `<dir>/fontsource-<family>.json` instead of fetching (recorded replay; tests point at `test/fixtures/`).
- Licence gate passes → files land under `<design_dir>/fonts/<family>/`: every `woff2` for `defSubset` (download `cdn.jsdelivr.net/npm/@fontsource/<family>@<npmVersion>/files/<family>-<defSubset>-<weight>-<style>.woff2` for weights[]×styles[]) — plus `LICENSE` from the package root (`cdn.jsdelivr.net/npm/@fontsource/<family>@<npmVersion>/LICENSE`; in fixture mode copy `<dir>/<family>-license.txt` — wait, the fixture name is `fraunces-license.txt`, so fixture mode reads `<dir>/<family>-license.txt`). Download failures retry once with warning then raise with URL/status/body. In fixture mode copy `<dir>/<family>-<defSubset>-<weight>-<style>.woff2` — the fixture carries `fraunces-latin-400-normal.woff2`, so fetch every matching `<family>-*-*.woff2` file in the fixture dir and skip ones absent (a missing fixture file is just not fetched; the real path still fails loudly). Keep it simple: in fixture mode list files named `<family>-*.woff2` in the dir; copy each.
- Idempotence: when `<design_dir>/fonts/<family>/` already exists and holds ≥1 `.woff2` + `LICENSE`, do nothing except print the manifest entry (test: second run with empty fixture dir must exit 0 — the script must not consult the API/files at all).
- sha256 every written/existing `.woff2` + LICENSE (files[] entries: the `.woff2` files; `licence_path`: `fonts/<family>/LICENSE`), then print ONE JSON object to stdout — the manifest `fonts[]` entry `{family, role, fallback, source: 'fontsource', version: <npmVersion>, licence, licence_path, files: [{path: 'fonts/<family>/<name>', sha256}]}`. stdout must be pure JSON (test `JSON.parse(result.out)` — keep all warnings/logs on stderr).

### record-design-step.ts

CLI: `bun record-design-step.ts --handoff <path> --step <plan|design|repair|display-copy> --site <id|-> --revision <n|null>`. Log path: `DESIGN_LOG_PATH` env override (tests), else `<artifact_root>/00-network/homepage-design-log.jsonl` — wait, the network root isn't a flag; resolve it from the handoff's own `work.items[0].path`/`inputs.manifest_path`... — simpler and matching the test: the env names the log file; production caller passes `DESIGN_LOG_PATH`? No — plan D9 says "appends ... to `00-network/homepage-design-log.jsonl`". Resolve: `--network <id>` optional arg; the orchestrator passes it (`--network <id>` → `<artifact_root>/00-network/homepage-design-log.jsonl`); without it fall back to `DESIGN_LOG_PATH` env, error exit 2 when neither resolves. Update brief-1's SKILL.md contract text only if you need — no, keep it: the SKILL.md line already shows `record-design-step.ts --handoff <path> --step <step> --site <id> --revision <n>`; document `--network <id>` in its usage and keep the lane text as-is (the orchestrator adds the flag; the usage string teaches it).

- Read `specPath('orchestrator','effort-evidence.jsonl')` (import `specPath` from `.claude/hooks/infrastructure/paths` — the `TAMDOMA_TEST_SPEC_ROOT` env makes tests hermetic) and pick the LAST record whose `handoff_path` matches the `--handoff` basename... wait — match on the normalized handoff path: normalize `--handoff` via `normalizeRepoRelative`/`repoRelativePath` and match `record.handoff_path` exactly, else suffix-match on basename. Extract `session_id`, `transcript_path`, `agent_id`, `dispatch_id`.
- Read `specPath('orchestrator','.hook-state.json')`, find the `attempt_records` entry whose `handoff_path` matches; `elapsed_ms = completed_at - opened_at`.
- Read the transcript JSONL at `transcript_path`; sum `message.usage.input_tokens`/`output_tokens` per `message.model` over `type: 'assistant'` entries; price with in-file table `{ 'claude-opus-5-5': {input: 15, output: 75}, 'claude-sonnet-5-5': {input: 3, output: 15} }` $/M tokens; `total_cost_usd` = sum, rounded to 6 decimals.
- Append `{site, step, revision: <number|null>, total_cost_usd, elapsed_ms, session_id, agent_id, handoff_path}` as one JSONL row to the log.
- No matching effort-evidence record → exit 1 with `evidence` in the message (test asserts). Usage errors → exit 2.

## 5. Do-not

- Do not edit any test file or fixture — a red planned test is a mismatch.
- Do not write SKILL.md, subroutines, or `verification-gates.json` (unit 1), or `check-design-instructions.ts` (unit 1), or anything outside `scripts/` (blueprint, drivers, package.json are units 3/4).
- Do not fetch the network at test time — all API access goes through the fixture seam; production fetches only inside `fetch-font.ts`.
- Do not add dependencies; use `node:` modules, `js-yaml` (already a dep), and the named imports.
- Exception: a revised brief from A authorizes changes; otherwise return a mismatch with evidence.

Reasons restated: tests are A-owned proofs; unit boundaries keep waves parallel; the fixture seam is the standing recorded-output rule.

## 6. Ordered steps

1. `design-prep.ts` (criteria 1).
2. `check-homepage-directions.ts` (criterion 2).
3. `fetch-font.ts` (criterion 3).
4. `record-design-step.ts` (criterion 4).
5. Run each targeted command green.

Size: ~4 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name design-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`
- `akrogon run-check --name homepage-directions -- bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts --test-name-pattern 'accepts|refuses'`
- `akrogon run-check --name fetch-font -- bun test ./.claude/skills/design-satellite-homepage/test/fetch-font.test.ts`
- `akrogon run-check --name design-step-log -- bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts`

Cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All criteria green; commit on the worktree's current branch with message `feat(homepage-design-route): design phase scripts (prep, directions, fonts, spend log)` and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
