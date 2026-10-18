# Reader order at the candidate head

Paths are relative to `.claude/`. The initial trace was read at `8cc3daf15`. Section 4 and the network-plan existence-check note are refreshed for the check.repair code in `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot`; other sections retain their initial trace line numbers. Steps and routes come from `workspaces/seo/blueprints/satellite-network-v2.md:21-48`.

Summary:

| Step | Order | First mutating operation |
|---|---|---|
| network-plan | pool existence checked before first write; remaining trace below | `skills/arch-define-entity/scripts/generate-persona.ts:433` |
| content-prep | shown (script); agent chrome copy checked after write by the gate | `skills/write-satellite-content/scripts/prepare-briefs.ts:731` |
| content-writing | agent step; `assemble-page.ts` shown | agent Write of `bodies/<slug>.body.md`; script `assemble-page.ts:591` |
| content-finalize | shown, including pages and update choices for every affected site | `skills/_shared/scripts/batch-lane.ts:656` (via `finalize-network.ts:443`) |
| content-review | agent step; `check-review-edit.ts` shown | `skills/write-review-copy/scripts/check-review-edit.ts:204` |
| content-verify | shown | `skills/write-satellite-content/scripts/verify-network.ts:1183` |

## 1. network-plan (`arch-plan-satellite-network`, route `plan`)

Entry point: `skills/arch-plan-satellite-network/scripts/network-plan.ts:1208` `main` -> `runPlan` (`:602`) -> `planSites` (`:669`). Command at `skills/arch-plan-satellite-network/SKILL.md:85`. Handoff path inputs: `network_config_path`, `control_root`, `artifact_root` (`SKILL.md:18-26`).

First mutating operation: `skills/arch-define-entity/scripts/generate-persona.ts:433` `writeJson(personaPath, persona)`, writing `<site>/01-persona/persona.json.plan-tmp`, called from `network-plan.ts:849` (`drawPersona`, first call `:864`) for the first affected site. `writeJson` does `mkdirSync` at `generate-persona.ts:217`.

Inputs read before that line:

1. Network config, `network-plan.ts:604` `JSON.parse(readFile)`, then `assertValidSatelliteConfig` (`:605`, schema check).
2. Ledger, existence check `:611` (`PLAN_LEDGER_MISSING`), read `:612` `JSON.parse` cast, config hash check `:614`.
3. Pool bytes, `poolHashes` `:166-174` (hashes raw bytes; a missing dir gives no hashes).
4. `00-network/providers.json`, `:624` `readJsonFile` (`:157`, JSON parse, halts `PLAN_PROVIDERS_INVALID` on a missing or bad file, no shape check).
5. `00-network/citations.json`, `:625` `readJsonFile` plus `assertCitations` (`:184`).
6. Skill data `parent-child-rules.json` `:683`, `editorial-identities.json` `:701` (`readJsonFile`).
7. Peer persona, sitemap and link plan, `peerState` `:290` existence check, `:292` `readJsonFile` (persona, IN-1 keeps it), `:293` `loadSitemap`, `:294` `loadLinkPlan`.
8. Contact pool `00-network/pools/slug-pools/contact/default.json`, `:733` existence check, `:736` `readJsonFile`.
9. Peer `03-ia/chrome-plan.json`, `:752-758` `JSON.parse` plus `parseChromePlan`.
10. Peer sitemaps again `:785` existence, `:786` `loadSitemap`. `00-network/pools/page-records.json` `:799-800` `readJsonFile`. Every config site's sitemap `:808-809` `loadSitemap` when present.
11. Smell bans `loadPoolSmellBans` `:795`.
12. Persona name pools, `generate-persona.ts:350-353` existence check via `validatePoolPaths`, `:416` and `:418` skill data, `:550` name pool read before `:433`.

Later reads in the initial trace:

- Sitemap pool files and providers again, inside `generateSitemap` (`network-plan.ts:882`): existence check `skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:274-278` (`POOL_PATH_MISSING`), reads `:410` (providers), `:519`, `:521`, `:531`, `:534`, `:538`, `:587` (pools). A missing pool file halts after the persona temp file exists.
- Snapshot pointer and snapshot sitemap: `currentSnapshot` (`network-plan.ts:898`, `workspaces/seo/satellite-network/lib/deployed-snapshot.ts:88-91`) and `network-plan.ts:903` `loadSitemap`.
- Ledger state write `network-plan.ts:1012` `updateNetworkLedger` (planned slugs, rejections) runs before `checkDrift` reads the snapshot tree (`:412` `readJsonAt`, `:415` `parseSitemap`) and before the next affected site reads its pools.
- On any halt inside `planSites`, `runPlan` writes a `failed` phase-log entry (`:661`). That write is the halt record, not output built on the bad input.

Final artifacts: every `.plan-tmp` write plus rename of the eight per-site files is at `:1168-1172`, after all reads and after `parsePersona`, `parseLinkPlan`, `parseDilutors` (`:1124-1126`) and `parseSitemap` (`:1027`). A missing outside input never overwrites a final artifact. What it can leave is the persona temp pair under `<site>/01-persona/` and ledger slug records.

The current network-plan.ts calls assertPoolPathsExist for every affected site at lines 817-826, before the persona draw at line 876. This retains the script-side existence check D5 requires. Pool parsing and snapshot checks remain in the order traced above; this note does not claim that their full content was parsed before the temporary persona write. The C2 missing-citations probe still provides the named stop-before-write proof.

## 2. content-prep (`write-satellite-content`, route `prep`)

Entry point: `skills/write-satellite-content/scripts/prepare-briefs.ts:632` `main(network_id)`. Command at `subroutines/phases/prep.md:39`. Handoff path inputs `network_config_path`, `providers_path`, `network_root` (`prep.md:13-25`). The script takes only `network_id` and derives every path itself.

First mutating operation: `prepare-briefs.ts:731` `updateNetworkLedger` (only when ideas were rejected or planned). Without ledger ops it is `:751` `rmSync` of stale choice files, then `:752` `atomicWrite` of briefs (`mkdirSync` `:88`).

Inputs read before that line:

1. Page-brief schema at module load, `:80`.
2. Config, `readSatelliteConfig` `:642` (`workspaces/seo/satellite-network/scripts/satellite-ledger.ts:273-287`, ajv schema check).
3. Ledger, `readNetworkLedger` `:643` (`satellite-ledger.ts:238`, `JSON.parse` cast).
4. Pools and providers, `smellGate` `:659` -> `scanPools` (`skills/_shared/scripts/pool-smell.ts:140-146`, existence checks on pool dirs and files).
5. `00-network/providers.json`, `loadProvidersDossier` `:661` (`content-weaver-contract.ts:574-597`, existence plus shape check).
6. Per affected site, `siteInputs` `:672`: `loadSitemap` `:235`, `loadLinkPlan` `:236`, `loadDilutors` `:237`, `loadPersona` `:238`.
7. Open-cycle sites, `resolveSiteIdeas` `:688`: weave manifest `:346` (`JSON.parse` cast), evidence `:357` (`JSON.parse` cast), page bodies `:447`, `:488`, `:530` (`parseMarkdownDocument`), update choices `:498` (`isValidChoiceFile`).
8. Request record `content-handoffs/request.json`, `readRequest` `:720` (`:125-128`).

Reads after the first write are its own outputs or lane state: prior manifest stamp `:760-761`, outcome store via `unitStatus` and `unfinishedUnits` (`skills/_shared/scripts/unit-outcomes.ts:609`, `:625`), round dir `:924-925`. Order shown.

Agent part (`prep.md:44-48`): after the script, the agent writes `<site>/04-content/chrome.json`. `prep.md:46` tells it to source the file from `01-persona/persona.json` `editorial_identity` and the section-root `display_title` values in `03-ia/sitemap.json`. The chrome gate runs after the write: `chrome-copy-complete` (`verification-gates.json:6-12`) runs `check-chrome-set.ts`, which reads config `:62` (`assertValidSatelliteConfig` `:64`), ledger `:71`, `loadSitemap` `:32`, chrome.json `:39-42` and `parseChromeJson` `:48`. This gate is a check of the agent's own output, so its reads after the write are expected.

## 3. content-writing (`write-satellite-batch` writers)

Agent step. `skills/write-satellite-batch/SKILL.md` has no scripts directory. Its writes are agent Write calls: the body `<site>/04-content/bodies/<slug>.body.md` and the evidence draft at `evidence_path` (`SKILL.md:73`), choice files at `output_path` (`:94`), chrome.json for chrome repairs (`:93`), and the log (`:98`).

Inputs the SKILL tells the agent to read before writing: `SKILL.md:69` "Turn 1" reads every path named by `batch.reads` (`:37-40`): `spec_path` (the brief) for create, `spec_path` and `path` for review and repair. The injected context (`:53-62`) carries the quickref and subroutines. `:67` and `:96` forbid other reads.

Script part: `assemble-page.ts` (`SKILL.md:88`), entry `skills/write-satellite-content/scripts/assemble-page.ts:606` -> `assemble` `:247`. First write `:591` `atomicWrite(pagePath)`, then `:592` evidence. Reads before it: schemas at load `:61-69`; brief existence `:248` and body existence `:249`; brief `readJson` `:251` plus `validateBriefSchema` `:252`; body `:268`; evidence draft `:285`, `:315`, `:319` with field checks `:320-330`; existing page `:293`, `:409`, `:534`; frontmatter, evidence and manifest-entry schema checks `:552`, `:567`, `:587`. Order shown.

## 4. content-finalize (`write-satellite-content`, route `finalize`)

Entry point: `skills/write-satellite-content/scripts/finalize-network.ts:376` `main(network_id)`. The first mutating operation is batch-lane sync's manifest rewrite, called at line 443. All affected sites finish the `outputs` preflight at lines 392-441 before that call.

Outside inputs loaded and checked before sync:

1. Writer schemas at module load (lines 63-69).
2. Content manifest existence (line 384); selected page units via selectedPageSlugs (line 395), and manifest/outcome-store reads inside sync before its write.
3. Config and ledger via readSatelliteConfig/readNetworkLedger (lines 386-387), then affectedSites.
4. Every affected site's evidence and briefs through loadSite (line 393). No evidence for selected page work fails before sync.
5. Link plan and dilutors through their writer-owned loaders (lines 399-401), sitemap through slugOrder/loadSitemap (line 402).
6. Every page used by manifestEntry, including markdown frontmatter and kind, before building and validating the weave manifest (lines 402-416). Refusals are validated at lines 417-420.
7. Every pending update choice and referenced page body through resolveCycleSite (lines 422-425). Hash checks and existing choice validation run here. Optional absent or invalid choices retain their existing pending outcome behavior.
8. A changed dilutors document is computed with applyDilutorSwaps and parsed before serialization (lines 426-430).

Only precomputed strings and outcomes reach the writer loop at lines 450-467. It writes weave-manifest.json, refusals.json and refusals-explained.md, optionally dilutors.json, then applies outcomes through updateNetworkLedger. The ledger writer reopens its own state under its existing lock. atomicWriteIfChanged reads the destination bytes to avoid an unchanged rewrite. Neither operation reloads outside page or choice inputs.

Execution proof: the new expected-work case passes when an invalid page kind stops before `_content-manifest.yaml` changes. Existing finalize-network tests still pass for valid and null choices, overlapping swaps, source changes, no-work sites and reruns. Check evidence is appended to review-B.md under check.repair.

## 5. content-review (`write-review-copy`, route `satellite`)

Agent step with one script. Handoff path inputs: `phase_handoff_path`, `previous_phase_handoff_path`, `writer_brief_path`, optional `business_data_path`, `voc_research_path` (`skills/write-review-copy/SKILL.md:20-38`). The blueprint sets `writer_brief_path` to the satellite quickref (`satellite-network-v2.md:42-43`).

Inputs the SKILL tells the agent to read before any write: Step 0 the handoff (`SKILL.md:99-100`); Step 1 both phase handoffs and the writer brief section (`:104`); Step 2 the lane's voice and fact sources before the copy (`:108`). The satellite lane names them (`subroutines/lanes/satellite.md:9-13`): `network_root` from the previous handoff, the quickref `## Writing brief`, the page-kind subroutine, each brief `<site>/04-content/briefs/<slug>.json` (voice), evidence `<site>/04-content/evidence/<slug>.json` (claim bindings).

First mutating operation: Step 3 (`SKILL.md:113`), `skills/write-review-copy/scripts/check-review-edit.ts:204` `writeFileSync(recordPath)`. Before it the script reads constants `:36`, `:39` and scans the target `recordLane` `:112-129` (bodies `*/04-content/bodies/*.body.md`, pages `*/04-content/pages/*.md`). `scan` throws when no file matches (`:47-50`), so a missing `network_root` stops before `:204`. Order shown.

Later writes are agent edits of bodies and evidence drafts (`satellite.md:19-20`), then `assemble-page.ts` (section 3) and `finalize-network.ts` (section 4) rerun (`satellite.md:24`, `:32`). The finalize rerun uses the preflight order in section 4.

## 6. content-verify (`write-satellite-content`, route `verify`)

Entry point: `skills/write-satellite-content/scripts/verify-network.ts:1098` `main(network_id, gate_handoff_path)`. Command at `subroutines/phases/verify.md:42`. Handoff path inputs `network_config_path`, `providers_path`, `network_root`, `gate_handoff_path` (`verify.md:13-27`).

First mutating operation: `verify-network.ts:1183` `atomicWrite` of a repair brief (`mkdirSync` `:215`). On halt or with no flagged bucket the first write is the log `:1218-1222`, then findings `:1247`.

Inputs read before that line, all inside the try at `:1120-1150`:

1. Gate handoff `readHandoff` `:1106` (`:229-242`, parse plus `id` check).
2. Weave schema at load `:95`.
3. `loadInputs` `:1121` (`:266-277`): `readSatelliteConfig` (schema), `readNetworkLedger` (cast), `loadProvidersDossier` (shape check).
4. Per affected site, `loadSite` `:1124` (`:288-340`): `loadSitemap` `:293`, `loadPersona` `:294`, `loadLinkPlan` `:295`, weave manifest existence `:297`, parse `:300`, schema `:304`, planned-pages reconcile `:310-313` (`PLANNED_PAGES_MISSING`).
5. `checkPage` `:406`: pages `:409-415`, evidence `:432-434` (cast).
6. Chrome gate `checkChrome` `:649-665` (`parseChromeJson`), update choices `:778-780`, briefs `:362-364`.
7. Peers: `peerRepeatSource` `:911-920` (weave manifest cast, errors give no source), `chromeSource` `:688-690` (`parseChromeJson`).

A halt in any read sets `verdict = 'halt'` (`:1155`) and skips the repair-brief writes (`:1168`). The log and findings writes after a halt record the halt (findings go to a temp dir, `:1243-1250`). Order shown.

## Non-pilot boundaries (R1)

Method: the removed check (`git show 07eda7897:.claude/hooks/validation/validate-handoff-schema.ts`, `validatePathInput` `:858-881`, dispatch `:1009-1020`) required every `type: path` input, and every `array` with `items_type: path`, to exist on disk. It exempted `path_class: workspace-artifact-root`, `path_class: write-destination`, in-phase keys, absent-by-decision keys and `deliverable_dir`. I listed the `type: path` inputs in the frontmatter of every `SKILL.md` and subroutine (48 skill folders). For each skill that has scripts, I traced the scripts that receive those inputs from their entry point to the first write. The six pilot steps are excluded. Skills with no scripts are agent-only and were not traced. Four parallel read-only passes did the tracing. I opened every `path:line` below myself unless marked `low confidence`.

Boundaries found (script writes before it reads the input):

| Skill | Input key | First write | First read of input | Effect |
|---|---|---|---|---|
| `dev-build-emdash` (launch) | `conversion_receipt_path` (`subroutines/launch/launch.md:23-24`) | `dev-build-emdash/scripts/launch-core.ts:502` (launch.json), then `:519` opens the Access gate (remote), `:607` prep handoff, `:608` runs prep | `launch-core.ts:612` | Worst case. A missing receipt fails after a remote gate change and a prep run. |
| `dev-build-emdash` (launch) | `registry_path`, `deploy_config_path` | `launch-core.ts:490-491` (mkdir of evidence and handoff dirs) | `launch-core.ts:493-494` | Minor. Leaves empty dirs. |
| `dev-build-redirects` (propose-map) | `existing_url_inventory_path` (`subroutines/phases/propose-map.md:8-9`), `pages_root` | `dev-build-redirects/scripts/propose-map.ts:37` (rewrites canonical decisions JSON, called from `:73`) | `propose-map.ts:45` (inventory), `:47` -> `redirect-contract.ts:155` (pages_root) | Decisions JSON is rewritten before the run fails. |
| `dev-build-redirects` (review-and-freeze) | `existing_url_inventory_path`, `pages_root` | `dev-build-redirects/scripts/review-and-freeze.ts:34` (same `materializeMappingDecisions`) | `review-and-freeze.ts:36` -> `propose-map.ts:45`, `:47` | Same as propose-map. |
| `admin-emdash-fleet` (schedule-install) | `fleet_path` (`subroutines/phases/schedule-install.md:8-9`) | `admin-emdash-fleet/scripts/run-schedule-install.ts:116-117` (systemd units), `:122` enables timers | none in this script. The started service reads it (`:124`) | A missing fleet file leaves installed, enabled timers. |
| `dev-render-satellite` (run) | `audit_evidence_dir` (`SKILL.md:28-30`, `subroutines/phases/run.md:18-19`) | `dev-render-satellite/scripts/render-sites.ts:232` (render request), ledger row `:605` | `test-audit-satellite-network/scripts/audit-core.ts:1149` via `runPerSite` `render-sites.ts:633`. `evidencePaths` `:400-411` only joins paths | Test-only input. Dist output and a ledger row stay on disk. |
| `dev-build-emdash` (add-offer) | `composition_maps` | `dev-build-emdash/scripts/add-offer.ts:159` (check JSON) | `add-offer.ts:608` | Minor. Stale check file. |
| `dev-build-emdash` (convert) | `analytics_config_path` | `write-profile.ts:251` via `lib/step-record.ts:93-94` | `run-gates.ts:67` | low confidence (not opened by me). |

Near cases outside the rule, all low confidence: `test-audit-backlink-portfolio` `record-prior-list.ts` writes `prior.yaml` (`lib/prior-disavow.ts:121`) without opening `--manifest`. An earlier step checks it. `test-audit-design-impeccable` `apply-review-repair.ts:186` writes before the agent reads `path`. `dev-lens-connector` provision writes `session.json` before publish uses `variants_dir`, ordered by the agent across subroutines.

Inputs that now fail silently instead of halting (no partial write, but no stop either): `dev-build-astro` `verify-script-execution.js:287-293` (missing `analytics_config_path` gives a noop pass), `site-media-publisher.ts:174`, `:255`, and `dev-build-emdash` `lib/block-mapping.ts:158` (missing dirs read as empty). Low confidence.

Clear (input read or checked before first write, or no script receives a path input): `dev-build-astro`, `dev-cf-workers-setup`, `dev-cf-workers-deploy`, `dev-cf-pages-deploy`, `admin-emdash-fleet` (other routes), `test-audit-satellite-network`, `test-audit-technical-seo`, `test-verify`, `test-audit-design-impeccable`, `test-audit-journey-strategy`, `test-audit-backlink-portfolio`, `write-satellite-publish-cadence`, `admin-satellite-network-decommission`, `cast-satellite-status-report`, `cast-draft-changelog`, `arch-discover-providers`, `arch-differentiate-satellite-anatomy`, `design-create-mockup`, `design-create-components`, `design-create-design-system`, `arch-create-wireframe`, `arch-create-analytics-config`, `write-content`, `write-research-voc`, `dev-lens-connector`, and the `_shared` subroutines `prep/manifest-init`, `prep/parse-team-csv`, `prep/unit-spec-generation`, `media/resolve-assets` (agent-only).

Side finding: some outputs are declared plain `type: path` with no `path_class`, for example `arch-discover-providers` `output_path`, `admin-satellite-network-decommission` `archive_root`, and `design-create-mockup/SKILL.md:26`. The old check made them exist in advance even though the scripts create them. Thinning admission removes that false block.
