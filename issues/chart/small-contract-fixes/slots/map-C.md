# Territory map: small-contract-fixes (slot C)

## 1. Current state on main (`HEAD 01b06a57e2`)

- **#949 reproduces live:** `bun .claude/hooks/infrastructure/handoff-resolver.ts draft dev-cf-workers-deploy --mode blueprint --blueprint local-business-website --phase deployment-go-live --workspace website` emits `"inputs": { "workspace": "website" }` (`handoff-resolver.ts:745-750` unconditionally assigns `mergedInputs.workspace = input.workspace`; `:1213-1215` enforces `assertWorkspaceBindingAgrees`). `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` sets `"unevaluatedProperties": false` on `review_deploy` (`:33`), `bring_up` (`:122`), and `go_live` (`:143`), defining `workspace` only on `prep` (`:46,:65`).
- **#952 reproduces by direct code read:**
  - `integrations/seo-spider/shared.ts:697-704` (`summarizeCrawl`): `urlCount` is raw `internal_all.csv` row count (counts `0 Name Not Resolved` rows); `errorCount` sums only 4xx/5xx CSV rows.
  - `integrations/seo-spider/shared.ts:56,730` (`CrawlManifest`, `writeManifest`): `status` is typed and hardcoded as `'complete'`.
  - `integrations/seo-spider/shared.ts:1145-1151` (`executeCrawlAndFetch`): unconditionally calls `writeLatestPointer`, overwriting `latest.json` even on a zero-reach crawl.
  - `integrations/seo-spider/commands/pull.ts:50-51` and `commands/resolve.ts:19-20`: both hardcode `ok: true` after `executeCrawlAndFetch`.
  - `integrations/seo-spider/shared.ts:1275-1538` (`runDoctorChecks`): 10 steps (`env`..`disk-space`), zero VPS outbound DNS or HTTP check.
  - Existing unit tests (`integrations/tests/seo-spider-shared.test.ts`, `seo-spider.test.ts`): 57 pass in 47ms (`test:integrations`, wired in `framework:verify:rest-a`).

## 2. #949 — Ownership of accepted handoff inputs

- **Current split:** `handoff-resolver.ts:1170` already computes the canonical receiving manifest (`resolveReceivingManifest` -> `SKILL.md` `inputs:` variants/optional/required + active route subroutines' `inputs:`/`outputs_written`). Three of 83 schemas close `inputs` via skill-side Ajv: `dev-cf-workers-deploy/data/deploy-handoff.schema.json` (`workspace` on `prep` only, matching `dev-cf-workers-deploy/SKILL.md:20-50`), `cast-draft-changelog/data/handoff.schema.json` (`additionalProperties: false`, no `workspace`), and `dev-lens-connector/data/lens-connector-handoff.schema.json` (`additionalProperties: false`, no `workspace`).
- **Actual readers of `inputs.workspace`:**
  1. Skills/variants that declare `workspace`: `dev-cf-workers-deploy` `prep` (`SKILL.md:30`), `admin-create-resume-state` (`SKILL.md:75,80`), `dev-build-astro/subroutines/analytics/apply-config.md:26`, `dev-cf-workers-setup`.
  2. Hook `outputs_written` `[workspace]` substitution (`validate-handoff-schema.ts:309`, `deliverable-verification.ts:130,212`), which is why `#451` (`937d0f2eb4`, `handoff-resolver.test.ts:3081` T4) needed `inputs.workspace` on `dev-build-astro` `page-assembly-prep` (`forms-provision` declares `outputs_written: /.spec/workspaces/[workspace]/...`).
- **Options:**
  - **A (Producer gates `inputs.workspace` write to manifest-accepted or `outputs_written`-needed — pick, signpost 5a):** Keep `--workspace` for `[workspace]` interpolation (`handoff-resolver.ts:251,292`) and keep `WORKSPACE_BINDING_CONFLICT` whenever `inputs.workspace` is already present (existing handoff or overlay), **but write `inputs.workspace` only when the active receiving manifest declares `workspace` OR an active route subroutine's `outputs_written` references `[workspace]`**. Fixes `dev-cf-workers-deploy` (`go_live`/`bring_up`/`review_deploy`), `cast-draft-changelog`, and `dev-lens-connector` at the single producer with zero schema widening; preserves T4/T5. *Risk:* a skill that reads `inputs.workspace` without declaring it in `SKILL.md` or `outputs_written` stops receiving it (which is the right contract: undeclared inputs should be declared).
  - **B (Move `workspace` onto top-level envelope `handoff.workspace`):** Cleanest long-term, but breaks `handoff-v1`, `validateHandoffEnvelope`, `deliverable-verification.ts`, `admin-create-resume-state`, `dev-cf-workers-deploy` `prep`, and consumer handoffs — disproportionate blast radius.
  - **C (Widen `deploy-handoff.schema.json` to allow `workspace` on every branch):** Violates signpost 5a; leaves `cast-draft-changelog` and `dev-lens-connector` broken under `--workspace` and forces every future closed schema to carry an unused `workspace` key.

## 3. #952 — Derived crawl outcome, consumers, and doctor

- **Single derived rule at `integrations/seo-spider/shared.ts`:**
  - Parse `internal_all.csv`'s `Status Code` column (handling UTF-8 BOM + quoted CSV) inside `summarizeCrawl` (`:697-704`) to count HTTP-reached URLs (`statusCode >= 100`, distinct from status `0` / empty / missing file).
  - Derive `manifest.status: 'complete' | 'failed'` in `writeManifest` (`:730`, plus a failure reason / `reached_url_count` or `status_zero_count`): `'failed'` when `urlCount === 0` or zero rows returned an HTTP status (`>= 100`).
  - Guard `writeLatestPointer` (`:1145-1151`): advance `latest.json` **only** when `manifest.status === 'complete'`, so a failed crawl keeps its run directory + `manifest.json` as evidence without clobbering `latest.json` (which `commands/project.ts:15` and downstream audits read).
  - Derive `ok: result.manifest.status === 'complete'` in **both** `commands/pull.ts:51` and `commands/resolve.ts:20`. `integrations/_runner.ts:207-208` already sets `process.exitCode = 1` whenever `result.ok === false`, so callers get structured JSON (paths + failure reason) and non-zero exit.
- **Second copy & downstream consumers:**
  - Downstream scripts already enforce `manifest.status === 'complete'`: `ingest-spider-findings.ts:603`, `build-redirect-inventory.ts:415`, `generate-internal-all-robert-fixture.ts:55`, `spider-findings-ingest.md:78,243`.
  - `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:37-44` (C2) only checks `latest.json`/`manifest.json`/`raw/` existence in prose — update C2 to require C1 `ok: true` / `manifest.status === 'complete'` rather than duplicating CSV status-0 parsing in the skill.
- **Doctor DNS/HTTP step (signpost 5a + Needs N1):**
  - Fixing the outcome check eliminates false-success permanently (even when DNS breaks *between* doctor and pull, or fails only for the target host). A doctor DNS step only avoids one wasted crawl dispatch and requires live VPS SSH env (**N1**, pending). Per `signposts.md` `## Needs`, cut the doctor step while N1 stays pending (outcome check only).

## 4. Material forks

1. **F1 (#949 fix boundary):** A (producer writes `inputs.workspace` only when declared in active receiving manifest or referenced in active route `outputs_written`) vs B (envelope field) vs C (widen closed schemas). **Pick: A.**
2. **F2 (#949 variant timing when `deploy_action` is unresolved):** When drafting `dev-cf-workers-deploy --phase deployment-go-live --workspace website` without `deploy_action` in the overlay, `deploy_action` is `MISSING` so no variant is active yet. **Pick:** do not inject `inputs.workspace` until an active variant/manifest/route needs it; once `deploy_action: prep` is supplied (via phase inputs or overlay), `activeRequiredEntries` includes `workspace` and populates it from `--workspace`. *Risk if reversed:* injecting `workspace` whenever *any* variant declares it would still inject it into `go_live` drafts!
3. **F3 (#952 doctor DNS step under pending N1):** Cut doctor step now (fix outcome check only per `signposts.md` `## Needs` + 5a) vs block on N1 for a remote Windows `Resolve-DnsName` check. **Pick:** cut doctor step while N1 is pending; leave a clean hook/note if N1 is later granted.
4. **F4 (#952 failed crawl return shape & `latest.json`):** Return `{ ok: false, ... }` (preserving structured JSON + non-zero exit via `_runner.ts:207` and keeping `manifest.json` on disk without moving `latest.json`) vs throwing an error before `writeManifest`. **Pick:** write `manifest.json` with `status: 'failed'`, leave `latest.json` unchanged, and return `ok: false` (exit 1) from both `pull` and `resolve`. *Risk of throwing early:* loses diagnostic `manifest.json` and `raw/` evidence on disk.

## 5. Pitfalls over the work's lifetime

- **`handoff-resolver.ts:1182,1213` unconditionally assuming `inputs.workspace` exists:** Line `1182` pushes `cli_arg` provenance and line `1213` calls `assertWorkspaceBindingAgrees(draftHandoff.inputs!.workspace, draftInput.workspace)` whenever `draftInput.workspace !== undefined` — both will throw/misreport once non-accepting skills omit `inputs.workspace`. *Removal:* gate `:745`, `:1182`, and `:1213` on the same helper (keep conflict check if `inputs.workspace` is already present via existing handoff or overlay!).
- **Doc drift in `.claude/workflow/orchestrator/handoff-drafting.md:59`:** states `"A supplied --workspace writes inputs.workspace"`. *Removal:* update line 59 in the same leaf so writer/doc and code share one contract.
- **Breaking T4 (`handoff-resolver.test.ts:3081`) on `dev-build-astro` `page-assembly-prep`:** `forms-provision` needs `inputs.workspace` for `outputs_written` `[workspace]` substitution even though `page-assembly-prep`'s required `inputs:` omits `workspace`. *Removal:* include active route `outputs_written` `[workspace]` check in the producer helper and keep T4/T5 green.
- **Missing `resolve.ts` when fixing `pull.ts`:** `integrations/seo-spider/commands/resolve.ts:19-20` calls the same `executeCrawlAndFetch` and also hardcodes `ok: true`. *Removal:* derive `ok` from `result.manifest.status === 'complete'` in both commands.
- **CSV parsing edge cases in Screaming Frog `internal_all.csv`:** UTF-8 BOM (`\uFEFF"Address"`), quoted fields containing commas, and missing `Status Code` header. *Removal:* reuse a proper CSV row/header parser (strip BOM, handle quotes) and treat missing/unparseable `Status Code` with 0 valid HTTP codes as unreachable.

## 6. Proposed split into leaves

Two completely independent, parallelizable leaves (zero shared files):
1. **`resolver-workspace-scoping` (`#949`):** Gate `inputs.workspace` injection in `.claude/hooks/infrastructure/handoff-resolver.ts` to skills/variants whose active receiving manifest declares `workspace` or whose active route `outputs_written` references `[workspace]` (keeping `--workspace` interpolation and `WORKSPACE_BINDING_CONFLICT`); update `handoff-drafting.md:59`; prove with `dev-cf-workers-deploy` `go_live`/`bring_up`/`prep`, `cast-draft-changelog`, `dev-lens-connector`, and `hooks:selftest` (T4/T5).
2. **`seo-spider-crawl-outcome` (`#952`):** Derive `manifest.status` (`'complete' | 'failed'`) from HTTP-reached rows in `internal_all.csv` in `integrations/seo-spider/shared.ts`, skip `writeLatestPointer` on `'failed'`, return `ok: false` (exit 1) from both `pull.ts` and `resolve.ts`, align `whole-skill-crawl.md` C2, and prove locally in `integrations/tests/seo-spider*.test.ts` (status-0-only, empty CSV, mixed status-0 + 200 pass, and `latest.json` preservation).
