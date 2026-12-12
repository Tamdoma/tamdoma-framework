---
name: arch-plan-satellite-network
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Initializes and plans a satellite network end to end with deterministic Bun scripts. The init route validates the network config, creates the ledger through createNetworkLedger with newLedgerHeader, and writes 00-network/persona-seeds.json. The plan route assigns each site a client-link placement (footer, rank, or home) per anchor-allocation.md, loops every affected site through the persona, sitemap, schema, link, and image-slot producers, writes artifacts to temp files renamed into place, and appends one network-plan phase_log entry per run.
model: claude-opus-5-5
effort: medium
tools: Read, Bash
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: network_config_path
      type: path
      description: "Satellite-network config JSON validated against satellite-network-config.schema.json."
    - key: control_root
      type: path
      description: "Network control root; the ledger lives at control_root/ledger.json."
    - key: artifact_root
      type: path
      description: "Network artifact root holding 00-network pools, providers, citations, and per-site folders."
  optional:
    - key: now
      type: string
      description: "ISO timestamp stamped into the ledger and generated_at fields; defaults to the current time and is excluded from input_hash."
routes:
  init: []
  plan: []
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS" --page 10`


# Plan Satellite Network

## Purpose

Drive a satellite network from config to planned artifacts with no model judgment on the deterministic path. Both routes are thin wrappers: the skill validates the handoff, runs one script, and reports the script's typed halts.

## Dispatch

This skill has no subroutines; routes name scripts, not subroutine targets. Resolve the route name from `handoff.route`, else the blueprint phase `route:` key, else `default`. An empty resolved route, `default`, or a name outside `init`/`plan` halts with `NEEDS_CLARIFICATION`.

### Step 0: Load Handoff

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.network_config_path`, `handoff.inputs.control_root`, `handoff.inputs.artifact_root`, and optional `handoff.inputs.now`.
4. Halt with `MISSING_INPUT` when a required handoff input is absent. `MISSING_INPUT` is only for absent handoff inputs. A sitemap, persona, link plan or dilutors loader stop (`<X>_MISSING`, `<X>_UNREADABLE`, `<X>_INVALID`) is a failed step that reports its code, file and field, with no operator question.
5. Only one plan run may be active per network; the scripts take no run-level lock, so a second concurrent plan can interleave artifact writes.

## Route init

`scripts/init.ts` validates the config (`SATELLITE_CONFIG_INVALID` names the failing `instancePath`), compares handoff binding when supplied (`NETWORK_BINDING_MISMATCH`), then: absent ledger creates it via `createNetworkLedger` + `newLedgerHeader()` with one `network-init` phase entry and writes `00-network/persona-seeds.json`; a ledger with no update cycle keeps the live-vs-ledger `CONFIG_HASH_MISMATCH` halt naming both hashes, while a ledger with cycle history accepts the drift (the ledger `config_hash` is the seed of record everywhere else) and instead halts `LEDGER_CONFIG_HASH_INVALID` naming `config_hash` when it is missing or non-string. On a fresh ledger, a site whose effective domain (`effectiveSiteDomain`) is `deferred` or empty halts `PLANNED_DOMAIN_UNBUILDABLE`. Before that domain check, a fresh ledger refuses each site with no `business_name_override` whose `working_title` fails the persona name rule (`WORKING_TITLE_INVALID`) or clashes with another site's override or title (`WORKING_TITLE_CLASH`), naming the site(s) and title before any hosting request or write; an overridden site's title is never checked. A fully live/handed-off network with no open cycle halts `NO_UPDATE_TARGET`. A fresh ledger also freezes hosting through the team hosting ledger (`tamdoma-hosting-ledger` D1): init validates the config, checks every site's effective domain, resolves each explicit `per_site_overrides[].overrides.cf_hosting_label` pin against the ledger accounts (an unknown or disabled label halts `INVALID_HOSTING_LABEL`; two pins sharing one `account_id` halt `INIT_HOSTING_ACCOUNT_COLLISION` before any write), then makes one atomic D1 `assign` batch ordering pinned sites first, whose every candidate and pin excludes accounts held by an unreleased same-repo (`<owner>/<repo>/`) row or resolved through a sibling network's config; a failed batch with a sibling-held enabled account halts `INIT_HOSTING_CLIENT_COLLISION` naming the sibling and its accounts (`INIT_HOSTING_POOL_EXHAUSTED` only when no sibling holds an enabled account). Each stored row becomes an `infrastructure.cf_hosting_pool` entry upserted by label, and the label merges into the site's `per_site_overrides` entry without replacing its other fields, so every site ends with one `cf_hosting_label` resolving to a distinct `account_id`. The labeled config is schema-validated, published by temp file + rename, and hashed, so the ledger `config_hash` covers the labeled config, and the ledger records `hosting_network_key` = `<owner/repo>/<network_id>` derived from the consumer repo's git origin. `INIT_HOSTING_POOL_EXHAUSTED` now means the ledger had no enabled account left for the request, `INIT_HOSTING_ACCOUNT_COLLISION` is retained as a post-write check after the labeled pool resolves, and stored rows that do not match the request halt `INIT_HOSTING_ASSIGN_CONFLICT`; these halts write nothing. An existing ledger keeps its checks unchanged and adds a non-blocking `INIT_HOSTING_SHARING` stderr line per `account_id` shared by two or more sites.

After hosting assignment and in-memory labeled-config validation, fresh init checks every assigned account's token before any Registrar call, then checks the new-mode planned names. A missing token, rejected name, failed call, or unreadable reply halts `EARLY_CHECK_FAILED` before the labeled config, persona seeds, or ledger are written. The halt lists the problems, including each missing variable's account label and sites. Add missing tokens and rerun init. For a rejected name, edit the site's config `preferred_name` and rerun init. The hosting assignments remain held, and the rerun adopts the same accounts.

Run:

```bash
bun .claude/skills/arch-plan-satellite-network/scripts/init.ts --config <network_config_path> --control-root <control_root> --artifact-root <artifact_root> [--now <iso>] [--handoff-network-id <id>]
```

The project `.env` and `.env.local` supply the ledger credentials (`TAMDOMA_LEDGER_CF_ACCOUNT_ID`, `TAMDOMA_LEDGER_D1_TOKEN`); the ledger env is required only on the fresh path, since an existing ledger never touches D1. The project `.env` and `.env.local` supply the per-account `CF_<acct8>_API_TOKEN` Registrar tokens the early check and the purchase command read. Pass `--handoff-network-id` when the dispatching blueprint carries a bound `network_id`. Exit 0 prints the ledger path; exit 1 prints the typed halt.

## Route plan

`scripts/network-plan.ts` requires the ledger from init (`PLAN_LEDGER_MISSING`) and, while the ledger records no update cycle, the same config hash (`CONFIG_HASH_MISMATCH`); before the hash check it routes on the shared liveness test `networkLiveStatus` in `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — a site counts as live on a completed `09-deploy` entry or a current snapshot (an invalid snapshot errors, never reads as not-deployed), and any configured site holding `09-deploy/deploy_pending.json` counts the network live as an unfinished deploy. A pending deploy, or a live network with no recorded cycles, refuses `PLAN_NETWORK_LIVE` before any write — no staging, no ledger entry. A live network with cycle history keeps the update path below. Everything else replans fresh for every configured site: the full calculation is staged first (personas under a temp stage dir, all files in memory), then the commit runs in order — the early `update_cycles` drop as one ledger mutation (`withdrawn_dilutors` kept verbatim; its URLs are filtered out of every slug's eligible set so a withdrawn URL never returns to the pick), `.plan-tmp` renames site by site, every planned site's `04-content/update-choices/` delete, the `network-plan` entry — so a killed run reruns to the same recorded plan. `--preview` runs the same route and the same calculation with zero writes and prints a plain-text report instead of the ledger path: `route:`, a `site <id>` block per planned site (`name:`, `address:`, `pages:` diffs against the recorded sitemap), the `content redo:` emit/delete forecast run against the staged files and the proposed ledger, `links waiting:` when the eligibility binding is stale, `dropped records:` for the early records the fresh run removes, and `result: no change` when nothing would move; no money values ever print; once cycle history exists the ledger `config_hash` is the draw seed of record (a missing or non-string one halts `LEDGER_CONFIG_HASH_INVALID` naming `config_hash`) and an update run first refuses edits that would move a deployed identity: per affected site it re-derives the recorded `02-schema/schema.json` `_identity_binding_hash`, compares the used `persona_id` to the recorded persona and the effective domain to the ledger-recorded domain as canonical hostnames, and halts `PLAN_UPDATE_INPUT_REFUSED` naming the site and class (binding, persona, domain or client-link origin) before any mutation. A `client_target_url` (or a changed `client.primary_site` fallback) on another origin than the recorded link plan's `client_url` refuses the same way, naming the site. The site address fed into `02-schema/schema.json` `site.base_url` comes from `siteAddress` in `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — the ledger's recorded `sites[].domain.name` when one is recorded, else `effectiveSiteDomain` with its override rule; a populated but invalid recorded name halts `LEDGER_DOMAIN_NAME_INVALID` naming the site and value before any plan file is written. On a fresh plan it first places every config site per `anchor-allocation.md`: review sites rank, the first `ceil(sites/5)` non-review sites of the seeded `|footer-site` order take footer (`INSUFFICIENT_FOOTER_CANDIDATES` when short), the rest take home; a rank site without a `topn_list` page halts `RANK_TOPN_PAGE_MISSING`, a home site without a `home` page halts `HOME_PAGE_MISSING`. Anchor types come from `assignSiteAnchors` over the site count (one link per site); unplaceable mixes halt `ANCHOR_MIX_UNPLACEABLE`. An update run places nothing and assigns no anchors: each affected site keeps its recorded link plan — the deployed snapshot's `04-content/link-plan.json`, or the site root's own saved file when the snapshot tree holds none (a never-deployed site included) — with `client_url` and every `client_link.url` replaced by the site's `client_target_url ?? client.primary_site`, and each body-placed page's `anchor_text` and `body_link_planning.suggested_anchor` taking the words its deployed snapshot page publishes for the client host (the kept plan's URL host or the target's, subdomain-aware; no such link keeps the recorded words, more than one refuses `PLAN_UPDATE_INPUT_REFUSED` naming site and page, footer links keep the plan words); placement and `anchor_summary` stay as recorded, so retargeting a live network's client link replans without re-derived anchors. The same run stages in memory only the removal of top-level keys the evidence schema does not list from every retained page's `04-content/evidence/*.json` and writes those files in the commit phase after the plan renames, so `--preview` and a refused run leave evidence byte-identical. Pages an earlier update appended stay listed once in the kept plan. For each site in `affectedSites` order it runs persona, sitemap, schema (`renderSiteSchema`), link emission (`allocateSiteLinks`), and slot planning (`planImageSlots`), writes `01-persona/persona.json`, `01-persona/persona-log.json`, `03-ia/sitemap.json`, `02-schema/schema.json`, `04-content/link-plan.json` (schema_version 0.2.0: footer sites carry the identical footer link on every drawn page, rank sites one branded body link on `rank_topn_slug`, home sites one body link on the homepage), `04-content/dilutors.json`, and `06-images/slot-plan.json` through `.plan-tmp` files renamed into place, and appends one `network-plan` entry whose `input_hash` covers config, pool bytes, citations, providers, and effective ideas, and whose `output_hash` covers every written file. A site halt appends one `failed` entry naming the site and exits non-zero; resume is a rerun. Open-cycle ideas append pages after drawn pages with dilutors only (no client link); `applied` dilutor outcomes land via `applyDilutorSwaps`; snapshot-covered schema, slot-plan and dilutor page entries that differ beyond recorded swaps halt `PLAN_DRIFT` (the kept link plan is never drift-compared); handed-off targets halt `UPDATE_SITE_HANDED_OFF`. A pending `new_article` records its authored `idea.slug` verbatim as `planned_slug`, verified by an `assertValidPageRecord` value check and a folded-title plus exact-slug collision sweep over every pool record in `00-network/pools/page-records.json`, every sitemap page on every config site, and every other pending `new_article` in the cycle; any hit rejects the idea `TITLE_COLLISION` with detail `<site_id>: <slug> collides with <holder>`, except a replay whose idea_id already holds identical slug/title/subject/group in a deployed `applied` entry, which reuses its `planned_slug`. A non-`/` parent rule parents the page on the first drawn page of that kind carrying the idea's group; zero matches halt `PLAN_IDEA_UNPLACEABLE` as `<site_id>: <idea_id>: group <group>` and a missing parent rule halts `PLAN_IDEA_UNPLACEABLE` as `<site_id>: <idea_id>: <page_kind> has no parent rule for <site_type>`; a `/` rule keeps parent `/`. Appended sitemap pages persist `record_id` = slug and `subject`, plus `group` for `article` only. Editorial identities are reserved like persona cells: a pre-scan reads every non-affected peer persona once, peer `editorial_identity.identity_id`s feed `identity_blacklist` in config order, and each affected site's drawn id is pushed as drawn; when an affected pick lands on a reserved peer id the site redraws once with the full pre-scanned peer set appended, and a surviving collision halts `identity_pool_exhausted`. An update run keeps a snapshot-covered affected site's persona: the recorded `01-persona/persona.json` and `persona-log.json` stage verbatim after a parse under the current persona schema, a recorded cell disagreeing with the shared draw preview halts `PLAN_DRAW_MISMATCH` naming the site, a configured `business_name_override` differing from the recorded `business_name` halts `PLAN_KEPT_OVERRIDE_MISMATCH` naming the site, and the recorded `identity_id` joins the reserved set before any fresh draw so a fresh site never takes it. The same snapshot coverage decides the draw: an affected site whose current snapshot holds `03-ia/sitemap.json` does not redraw — its drawn pages are the snapshot's minus the slugs its emitted cycle ideas re-append, and its record ids and QA identities are reserved before any fresh draw whatever its config position — while an affected site without snapshot sitemap coverage draws fresh, and `PLAN_DRIFT` still compares schema, slot-plan and dilutors for every site (never the kept link plan). Each affected site's brand name is, in order, its `business_name_override`, its recorded persona name (snapshot, else `01-persona/persona.json` in the artifact root), or its `working_title` when that passes the persona name rule and clears every reserved name, all reserved before any draw; a refused title draws a name on a ledger with no update cycle, recording one `network-plan-name-draw` `skipped` entry naming the code, title and drawn name before the completed `network-plan` entry, and fails the site `WORKING_TITLE_INVALID` or `WORKING_TITLE_CLASH` once update cycles exist. The planner checks contact capacity ahead of editorial identity capacity before drawing any sites. It halts with `CONTACT_PAIRS_EXHAUSTED` if the configured site count exceeds the drawable contact pair count. If the sites fit the contact pool and outnumber the entries in `.claude/skills/arch-define-entity/data/editorial-identities.json`, it halts with `identity_pool_exhausted`. Each error names the site count and the relevant pool size. Two runs on the same inputs, including a fixed `--now`, produce byte-identical outputs and the same `output_hash`.

Run:

```bash
bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config <network_config_path> --control-root <control_root> --artifact-root <artifact_root> [--now <iso>] [--preview]
```

Finish an interrupted replan by running the plan command again before continuing the walk. If a killed writer left `ledger.json.lock`, the operator removes that lock only after confirming no writer is active, then reruns the plan.

## Output

`init` and a writing `plan` print the network ledger path on success; `--preview` prints the report described above. `init` writes the ledger and `00-network/persona-seeds.json`; `plan` writes the eight per-site artifacts above and reads the research fit judgment at `00-network/dilutor-eligibility.json`, which a fresh plan cannot run without (a bound fit file missing the chosen client-link words for a listed site refuses `PLAN_FIT_MISSING_WORDS` naming that site, before any link plan is written; redoing `finalize/dilutor-fit` clears it); a cycle-free recorded rerun applies the same gate against the pages this run emits (the emitted-title projection), so replan research freezes the fit under `--pages plan` before re-entering. That rerun also re-derives each affected site's `04-content/link-plan.json`/`dilutors.json` through the fresh allocation path and keeps the recorded bytes when the masked pair (no `generated_at`/`verified_at`) matches, replacing both files together when it does not. Ledger mutations go through `updateNetworkLedger` in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`; instruction-level ledger writes use `satellite-ledger-cli.ts` beside it.

Every pool-dependent draw (persona cell, contact pair, the sitemap group draw with config-order record and QA identity exclusions, per-page dilutor counts, new_article resolution) is owned by `previewSiteDraws` in `.claude/skills/_shared/scripts/site-draws.ts`: one read-only calculation that `plan` consumes for writes and pool-capacity checks read for answers.

## Validation Checklist

- [ ] Handoff was read and `$schema: handoff-v1` validated before any script ran.
- [ ] The resolved route was `init` or `plan`; anything else halted `NEEDS_CLARIFICATION`.
- [ ] Exit 0 printed the ledger path; non-zero carried a typed `HALT:` code.
- [ ] `plan` was run after `init` and only once at a time per network.
- [ ] A rerun on the same inputs wrote nothing new or reproduced identical bytes.

## Quality Criteria

Good runs leave byte-deterministic artifacts, one phase_log entry per invocation, and no site state claimed after a halt. Bad runs write outside the temp-and-rename pattern, stamp wall-clock values not derived from `--now`, or treat a `failed` entry as completion.
