# Read and write table

Code at `8cc3daf15` in `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot-u6`. Code paths are relative to `.claude/skills/` unless they start with `workspaces/`. File patterns are relative to the network root `seo/satellite-network/<network_id>/`; control-root files (`ledger.json`, `content-handoffs/`) are marked `<control>/`.

Classes:

- `migrated`: read through a D9 loader (`loadSitemap`, `loadPersona`, `loadLinkPlan`, `loadDilutors`), or a write parsed with the D9 parser before writing.
- `already checked`: read or written with its own schema or shape check that existed before this leaf.
- `bytes only`: read, hashed or copied without a shape check (includes `JSON.parse ... as T` casts).
- `agent-read`: read by the agent, not by a script. Agent writes are marked `agent write` with the check that later reads them.

Order findings are in `reader-order.md`, including `## Non-pilot boundaries (R1)`.

## network-plan

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| network config JSON (`--config`) | R | `arch-plan-satellite-network/scripts/network-plan.ts:604` (+ `assertValidSatelliteConfig` `:605`) | already checked |
| `<control>/ledger.json` | R | `network-plan.ts:612` | bytes only (hash compared `:614`) |
| `00-network/pools/**` | R | `network-plan.ts:174` (`poolHashes`) | bytes only |
| `00-network/providers.json` | R | `network-plan.ts:624` (`readJsonFile`) | bytes only |
| `00-network/citations.json` | R | `network-plan.ts:625` (+ `assertCitations` `:184`) | already checked |
| `<peer>/01-persona/persona.json` | R | `network-plan.ts:292` (`readJsonFile`, IN-1) | bytes only |
| `<peer>/03-ia/sitemap.json` | R | `network-plan.ts:293`, `:786`, `:809` | migrated |
| `<peer>/04-content/link-plan.json` | R | `network-plan.ts:294` | migrated |
| `00-network/pools/slug-pools/contact/default.json` | R | `network-plan.ts:736` | bytes only |
| `<peer>/03-ia/chrome-plan.json` | R | `network-plan.ts:755` (+ `parseChromePlan` `:759`) | already checked |
| `00-network/pools/page-records.json` | R | `network-plan.ts:800` | bytes only |
| `<site>/03-ia/sitemap.json` (pre-run, affected) | R | `network-plan.ts:809` | migrated |
| name pools, name topics | R | `arch-define-entity/scripts/generate-persona.ts:550`, `:553` (existence `:350-353`) | bytes only |
| `<site>/01-persona/persona.json.plan-tmp` | W | `generate-persona.ts:433` (`validatePersona` `:432`) | already checked |
| `<site>/01-persona/persona-log.json.plan-tmp` | W | `generate-persona.ts:444` | bytes only |
| `<site>/01-persona/persona.json.plan-tmp` | R | `network-plan.ts:862` (`loadPersona`) | migrated |
| providers (sitemap draw) | R | `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:410` | bytes only |
| `<site>/01-persona/persona.json.plan-tmp` (sitemap draw) | R | `generate-sitemap.ts:282` (two fields, IN-5) | already checked |
| neighborhoods, QA, topics, geo scopes, page records, slug pools | R | `generate-sitemap.ts:519`, `:521`, `:531`, `:534`, `:538`, `:587` (existence `:274-278`) | bytes only |
| snapshot pointer | R | `workspaces/seo/satellite-network/lib/deployed-snapshot.ts:91` | bytes only |
| snapshot `03-ia/sitemap.json` | R | `network-plan.ts:903` | migrated |
| `<control>/ledger.json` (planned slugs) | W | `network-plan.ts:1012` -> `workspaces/seo/satellite-network/scripts/satellite-ledger.ts:233` (`assertLedgerSchemaValid` `:232`) | already checked |
| snapshot tree files (drift check) | R | `network-plan.ts:396` (`readJsonAt`), sitemap re-parsed `:415` | bytes only (sitemap: migrated) |
| `<site>/01-persona/persona.json.plan-tmp`, `persona-log.json.plan-tmp` | R | `network-plan.ts:1135`, `:1137` | bytes only |
| `<site>/01-persona/persona.json` | W | `network-plan.ts:1171-1172` (parsed `:1124`) | migrated |
| `<site>/01-persona/persona-log.json` | W | `network-plan.ts:1171-1172` | bytes only |
| `<site>/03-ia/sitemap.json` | W | `network-plan.ts:1171-1172` (parsed `:1027`) | migrated |
| `<site>/03-ia/chrome-plan.json` | W | `network-plan.ts:1171-1172` | bytes only |
| `<site>/02-schema/schema.json` | W | `network-plan.ts:1171-1172` | bytes only |
| `<site>/04-content/link-plan.json` | W | `network-plan.ts:1171-1172` (parsed `:1125`) | migrated |
| `<site>/04-content/dilutors.json` | W | `network-plan.ts:1171-1172` (parsed `:1126`) | migrated |
| `<site>/06-images/slot-plan.json` | W | `network-plan.ts:1171-1172` | bytes only |
| `<control>/ledger.json` (phase log) | W | `network-plan.ts:654`, `:661` (`appendPlanEntry` `:480`) | already checked |

## content-prep

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| network config | R | `write-satellite-content/scripts/prepare-briefs.ts:642` (`readSatelliteConfig`, ajv `satellite-ledger.ts:276`) | already checked |
| `<control>/ledger.json` | R | `prepare-briefs.ts:643` (`satellite-ledger.ts:239`) | bytes only |
| `00-network/pools/**`, providers (smell gate) | R | `prepare-briefs.ts:659` -> `_shared/scripts/pool-smell.ts:140-146` | bytes only |
| `00-network/providers.json` | R | `prepare-briefs.ts:661` (`loadProvidersDossier`, `content-weaver-contract.ts:574-597`) | already checked |
| `<site>/03-ia/sitemap.json` | R | `prepare-briefs.ts:235` | migrated |
| `<site>/04-content/link-plan.json` | R | `prepare-briefs.ts:236` | migrated |
| `<site>/04-content/dilutors.json` | R | `prepare-briefs.ts:237` | migrated |
| `<site>/01-persona/persona.json` | R | `prepare-briefs.ts:238` | migrated |
| `<site>/04-content/weave-manifest.json` | R | `prepare-briefs.ts:346` | bytes only |
| `<site>/04-content/evidence/<slug>.json` | R | `prepare-briefs.ts:357` | bytes only |
| `<site>/04-content/pages/<slug>.md` | R | `prepare-briefs.ts:447`, `:488`, `:530` | bytes only |
| `<site>/04-content/update-choices/<cycle>/<idea>.json` | R | `prepare-briefs.ts:498` (+ `isValidChoiceFile`) | already checked |
| `<control>/content-handoffs/request.json` | R | `prepare-briefs.ts:128` | bytes only |
| `<control>/ledger.json` | W | `prepare-briefs.ts:731` (`assertLedgerSchemaValid`) | already checked |
| `<site>/04-content/update-choices/...` | W (rm) | `prepare-briefs.ts:751` | bytes only |
| `<site>/04-content/briefs/<slug>.json` | W | `prepare-briefs.ts:752` (`validateBriefSchema` `:861`) | already checked |
| `<control>/content-handoffs/request.json` | W | `prepare-briefs.ts:753` | bytes only |
| `_content-manifest.yaml` | R | `prepare-briefs.ts:761` | bytes only |
| `_content-manifest.yaml` | W | `prepare-briefs.ts:765` | bytes only |
| `_batch-assignments.yaml` (candidate, final) | W | `prepare-briefs.ts:772`, `:780`, `:809` | bytes only |
| `<control>/content-handoffs/round-N/objective.md` | W | `prepare-briefs.ts:789` | bytes only |
| `<site>/04-content/chrome.json` | W | agent write, `subroutines/phases/prep.md:46` | bytes only (agent write, checked by gate) |
| `<site>/01-persona/persona.json`, `<site>/03-ia/sitemap.json` (chrome sources) | R | `prep.md:46` | agent-read |
| network config (chrome gate) | R | `write-satellite-content/scripts/check-chrome-set.ts:62` (+ `:64`) | already checked |
| `<site>/03-ia/sitemap.json` (chrome gate) | R | `check-chrome-set.ts:32` | migrated |
| `<site>/04-content/chrome.json` (chrome gate) | R | `check-chrome-set.ts:42` (+ `parseChromeJson` `:48`) | already checked |

## content-writing

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| `<site>/04-content/briefs/<slug>.json` (`spec_path`) | R | `write-satellite-batch/SKILL.md:69` | agent-read |
| `<site>/04-content/pages/<slug>.md` (`path`, review and repair) | R | `write-satellite-batch/SKILL.md:69` | agent-read |
| `<site>/04-content/bodies/<slug>.body.md` | W | agent write, `SKILL.md:73` | bytes only (agent write, read by `assemble-page.ts:268`) |
| `<site>/04-content/evidence/<slug>.json` (draft) | W | agent write, `SKILL.md:73` | bytes only (agent write, checked by `assemble-page.ts:319-330`) |
| `<site>/04-content/update-choices/<cycle>/<idea>.json` | W | agent write, `SKILL.md:94` | bytes only (agent write, checked by `isValidChoiceFile` in finalize) |
| `<site>/04-content/chrome.json` (chrome repair) | W | agent write, `SKILL.md:93` | bytes only (agent write, checked by verify `:665`) |
| `<site>/04-content/briefs/<slug>.json` | R | `write-satellite-content/scripts/assemble-page.ts:251` (+ `validateBriefSchema` `:252`) | already checked |
| `<site>/04-content/bodies/<slug>.body.md` | R | `assemble-page.ts:268` | bytes only |
| `<site>/04-content/evidence/<slug>.json` (draft) | R | `assemble-page.ts:285`, `:319` (field checks `:320-330`) | already checked |
| `<site>/04-content/pages/<slug>.md` (existing) | R | `assemble-page.ts:409`, `:534` | bytes only |
| `<site>/04-content/pages/<slug>.md` | W | `assemble-page.ts:591` (`validateFrontmatterSchema` `:552`) | already checked |
| `<site>/04-content/evidence/<slug>.json` (final) | W | `assemble-page.ts:592` (`validateEvidenceSchema` `:567`) | already checked |

## content-finalize

Current repair trace, paths relative to `.claude/`:

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| config and ledger | R | `write-satellite-content/scripts/finalize-network.ts:386-387` | config already checked, ledger state |
| evidence and brief JSON | R | `finalize-network.ts:393` via `loadSite` | parsed before write |
| `_content-manifest.yaml` selected units | R | `finalize-network.ts:395` | selected work checked before write |
| link plan and dilutors | R | `finalize-network.ts:399-401` | migrated loaders |
| sitemap and page markdown | R | `finalize-network.ts:402` via `slugOrder` and `manifestEntry` | sitemap loader, page frontmatter and output schema checked before write |
| update choices and judged page bodies | R | `finalize-network.ts:425` via `resolveCycleSite` | existing choice and body-hash checks before write |
| swapped dilutors | pre-write parse | `finalize-network.ts:430` | migrated writer parse |
| `_content-manifest.yaml`, outcome store | R/W | `finalize-network.ts:443` via batch-lane sync | first mutation, after all outside-input preflight |
| weave manifest, refusals JSON/Markdown | W | `finalize-network.ts:451-453` | precomputed, schema checked |
| dilutors | W | `finalize-network.ts:455` | precomputed, parsed |
| ledger state | R/W | `finalize-network.ts:459` | existing locked state writer |

## content-review

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| phase handoff, previous phase handoff | R | `write-review-copy/SKILL.md:99`, `:104` | agent-read |
| `write-satellite-content/kit/quickref.md` `## Writing brief` | R | `SKILL.md:104`, `subroutines/lanes/satellite.md:10` | agent-read |
| `write-satellite-content/subroutines/targeted/page-kind-<kind>.md` | R | `satellite.md:11` | agent-read |
| `<site>/04-content/briefs/<slug>.json` | R | `satellite.md:12` | agent-read |
| `<site>/04-content/evidence/<slug>.json` | R | `satellite.md:13` | agent-read |
| `*/04-content/bodies/*.body.md`, `*/04-content/pages/*.md` | R | `write-review-copy/scripts/check-review-edit.ts:123`, `:127` (`scan` `:47-50`) | bytes only |
| `<log stem>.before.json` | W | `check-review-edit.ts:204` | bytes only |
| `<site>/04-content/bodies/<slug>.body.md` | W | agent write, `satellite.md:19` | bytes only (agent write, checked by assemble) |
| `<site>/04-content/evidence/<slug>.json` (draft) | W | agent write, `satellite.md:20` | bytes only (agent write, checked by assemble) |
| assemble and finalize reruns | R/W | `satellite.md:24`, `:32` | as in content-writing and content-finalize |
| `<log stem>.before.json` | R | `check-review-edit.ts:207` | bytes only |
| edit log `outputs.log_path` | W | agent write, `SKILL.md:128-130` (Step 5) | bytes only (agent write) |

## content-verify

| File pattern | R/W | path:line | Class |
|---|---|---|---|
| gate handoff | R | `write-satellite-content/scripts/verify-network.ts:232` (+ `id` check `:237`) | already checked |
| network config | R | `verify-network.ts:267` (`readSatelliteConfig`) | already checked |
| `<control>/ledger.json` | R | `verify-network.ts:268` | bytes only |
| `00-network/providers.json` | R | `verify-network.ts:271` (`loadProvidersDossier`) | already checked |
| `<site>/03-ia/sitemap.json` | R | `verify-network.ts:293` | migrated |
| `<site>/01-persona/persona.json` | R | `verify-network.ts:294` | migrated |
| `<site>/04-content/link-plan.json` | R | `verify-network.ts:295` | migrated |
| `<site>/04-content/weave-manifest.json` | R | `verify-network.ts:300` (+ `validateManifest` `:304`) | already checked |
| `<site>/04-content/pages/<slug>.md` | R | `verify-network.ts:415`, `:348`, `:871` | bytes only |
| `<site>/04-content/evidence/<slug>.json` | R | `verify-network.ts:434`, `:887` | bytes only |
| `<site>/04-content/chrome.json` | R | `verify-network.ts:656` (+ `parseChromeJson` `:665`) | already checked |
| `<site>/04-content/briefs/*.json` | R | `verify-network.ts:364` | bytes only |
| `<site>/04-content/update-choices/<cycle>/<idea>.json` | R | `verify-network.ts:780` | bytes only |
| `<peer>/04-content/weave-manifest.json` | R | `verify-network.ts:920` | bytes only |
| `<peer>/04-content/chrome.json` | R | `verify-network.ts:690` (`parseChromeJson`) | already checked |
| `<site>/04-content/briefs/repairs/<slug>.json` | W | `verify-network.ts:1183` | bytes only |
| verify log (`outputs.log_path`) | W | `verify-network.ts:1222` | bytes only |
| `findings.json` (gate run dir or temp) | W | `verify-network.ts:1247` | bytes only |
| `repairs.json` | W | `verify-network.ts:1248` (`gateRepairsMain emit`) | bytes only (low confidence: emit's own checks not traced) |

## Readers outside the segment (D9 leaves them alone)

All are `bytes only or not migrated`. None calls a D9 loader. The first read of each artifact is listed.

| Reader | File read | path:line | Class |
|---|---|---|---|
| `test-audit-satellite-network/scripts/audit-core.ts` | `<control>/ledger.json` | `:335` | bytes only or not migrated |
| | `<site>/04-content/weave-manifest.json` | `:549` | bytes only or not migrated |
| | `<site>/01-persona/persona.json` | `:565` | bytes only or not migrated |
| | `<site>/04-content/link-plan.json` | `:1010` | bytes only or not migrated |
| | `<site>/03-ia/sitemap.json` | `:872` | bytes only or not migrated |
| | `<site>/04-content/dilutors.json` | `:1091` | bytes only or not migrated |
| | `<site>/02-schema/schema.json` | `:1540` | bytes only or not migrated |
| `dev-render-satellite/scripts/site-dist.ts` | `<site>/01-persona/persona.json` | `:227` | bytes only or not migrated |
| | `<site>/03-ia/sitemap.json` | `:231` | bytes only or not migrated |
| | `<site>/02-schema/schema.json` | `:236` | bytes only or not migrated |
| | `<site>/04-content/link-plan.json` | `:241` | bytes only or not migrated |
| | `<site>/04-content/chrome.json` | `:307` | bytes only or not migrated |
| | `<site>/03-ia/chrome-plan.json` | `:333` | bytes only or not migrated |
| | `<site>/04-content/briefs/<slug>.json` | `:379` | bytes only or not migrated |
| | `<site>/04-content/pages/*.md` | `:399` | bytes only or not migrated |
| `write-satellite-publish-cadence/scripts/run-drip-cadence.ts` | `<control>/ledger.json` | `:775` | bytes only or not migrated |
| | `<site>/03-ia/sitemap.json` | `:811` | bytes only or not migrated |
| | `<site>/01-persona/persona.json` | `:825` | bytes only or not migrated |
| | `<site>/04-content/weave-manifest.json` | `:417` | bytes only or not migrated |
| | `<site>/04-content/pages/*.md` | `:429` | bytes only or not migrated |
| `admin-satellite-network-decommission/scripts/link-resolution.ts` | `<site>/04-content/link-plan.json` | `:185` | bytes only or not migrated |
| | `<site>/03-ia/sitemap.json` | `:218` | bytes only or not migrated |
| `_shared/libraries/satellite-site-capture.ts` | `<site>/03-ia/sitemap.json` | `:144` | bytes only or not migrated |
| | `<site>/04-content/pages/*.md` | `:195` | bytes only or not migrated |
| `cast-satellite-status-report/scripts/gather-network-state.ts` | `<control>/ledger.json` | `:125` | bytes only or not migrated |
| | `<site>/01-persona/persona.json` | `:211` | bytes only or not migrated |
| `design-create-design-system/scripts/generate-satellite-tokens.ts` | `<site>/01-persona/persona.json` | `:370` | bytes only or not migrated |
| `dev-render-satellite/scripts/favicon-assign.ts` | `<site>/01-persona/persona.json` | `:119` | bytes only or not migrated |
| `dev-render-satellite/scripts/variant-assignment.ts` | `<site>/03-ia/sitemap.json` | `:137` | bytes only or not migrated |

Several of these keep their own partial checks (for example `site-dist.ts:246-251`, `gather-network-state.ts:266` ajv, `link-resolution.ts:186-193`). Some tolerate a missing or broken file: `audit-core.ts:551` catch, `run-drip-cadence.ts:276-284`, `link-resolution.ts:61-70`. The rows for this section came from a delegated read; lines `audit-core.ts:549`, `:872`, `site-dist.ts:227`, `:231`, `link-resolution.ts:185`, `gather-network-state.ts:211`, `generate-satellite-tokens.ts:370`, `favicon-assign.ts:119`, `variant-assignment.ts:137`, `run-drip-cadence.ts:811`, `satellite-site-capture.ts:144` were opened and confirmed. The rest are low confidence.
