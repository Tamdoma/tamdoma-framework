# Retirement steps: round C

Read 2026-09-28 against framework HEAD 58f3701ef, `akrogon config`, `herdr agent list` and the live-replay leaf. Carries honoured: legacy-route 1a, Q40-44 pinned renderers, no re-slugging of published routes.

## 1. Which networks are on the legacy route

- Two networks are named in the reports. `my-aesthetic-doctor-2026-q3` (#69, #70, #85, 17 mentions in `issues/seeds/`) and `hoboken-nj-aesthetics-2026-q3` (#73, #74, 7 mentions). Lock Q12 recorded "old-contract networks exist" without naming them (satellite-network-simplify `forks/legacy-retirement.md` Taken).
- In-flight state from the reports only. my-aesthetic-doctor finished `per-site-dom-anonymize` on 2026-09-26 with the operator's uncommitted local anonymizer patch (#85 Observation). hoboken finished `per-site-build` and was under localhost review on 2026-09-25 (#73). Neither report says whether `per-site-audit` or `per-site-deploy` ran. #70 shows my-aesthetic-doctor site-1 built with `site_url` lainjectableinsight.com, so its domains were planned.
- Where it is recorded: in each consumer repo, not in the framework. The workflow state carries `blueprint: satellite-network` and `blueprint_version: 1.0.0` (`validate-phase-sequence.ts:598-607`, blueprint-route brief criterion 6). The ledger carries `_schema_version: 0.3.0`, which every reader uses as the contract switch (`_shared/libraries/build-record.ts:3,34`, `audit-core.ts:313-314`, `run-network.ts:184`, `admin-satellite-approve/scripts/resolve-gate.ts:180`).
- Neither consumer repo is on this machine. `find /home/ivan` for either network directory returned nothing, and `akrogon config` registers only akrogon, framework and pi-extensions. The inventory of old networks and their deploy state is a human prerequisite. The operator names them and their ledger status before any migration leaf opens.

## 2. Every live surface that says legacy rebuilds are supported

| Surface | What it says | Change now |
|---|---|---|
| `.claude/workspaces/seo/satellite-network/runbook.md:106-114` | Legacy Old-Contract Rebuild: remove `07-build/`, rerun build, anonymize, audit on this release. "#53 stays open for any old output not rebuilt." | Replace with: no legacy rebuild starts. A build already past `per-site-build` finishes on the operator's local anonymizer patch. Every other old network waits for the migration command. #53 closes with the tools. |
| `runbook.md:156` | "Networks already running under satellite-network.md stay on v1. The legacy manifest, wrapper, phase-input map and per-site CLIs are unchanged." | Keep the tools sentence, since in-flight builds need them. Replace "stay on v1" with "resume only to finish an in-flight build, then migrate". |
| Lock Q12 Taken (`satellite-network-simplify/forks/legacy-retirement.md`) | Anonymizer stays until every old network is deployed on legacy. | Already superseded by legacy-route 1a. Record the supersession line in that fork file so a later reader does not follow Q12. |
| legacy-scoped-style brief criterion 8 (merged) | Repeats the runbook rebuild step. | Nothing. The leaf is merged, and the runbook edit above retires the text it pointed at. |
| v1 manifest `blueprints/satellite-network.md:3,56,62` | version 1.0.0 with `dev-build-astro` and `dev-anonymize-dom` phases. | Nothing now. blueprint-route criterion 1 requires the manifest byte-identical and criterion 6 tests legacy resume. `test-satellite-network-blueprint.ts` validates both manifests (v2 md:110). Deletion is the last step. |
| Skills `dev-build-astro` (`SKILL.md:400`), `dev-anonymize-dom` (`SKILL.md:53`), `write-network-link-plan` (v1:41), `design-fill-image-slots` (zero v2 references) | Each still runs as a legacy phase. | Nothing now. Q12 finding: #45's updater deletes absent framework-owned paths from consumers, so deleting a skill breaks an in-flight network on its next update. |
| Dispatch `validate-parallel-execution.ts:240-244,292` | Blocks `per-site-build` unless the handoff carries `parallel_override` with reason, authorized_by and applies_to_round. | Nothing. The override is the sanctioned path for the one remaining in-flight build. No repair, per 1a. |
| `orchestrator-wrapper.ts:85-93`, `phase-input-map.json`, `admin-satellite-resume/SKILL.md:9,40` | Resume a 1.0.0 network on its own phase list. Refuses `live` and `handed_off` sites. | Nothing now. These finish in-flight builds. |
| Readers `audit-core.ts:313-314`, `dev-cf-pages-deploy/.../preflight/index.ts:44-55`, `write-satellite-publish-cadence/SKILL.md:65`, update-loop Q40 "Legacy 0.3.0 networks stay on their old path" | Legacy contract branch chosen by ledger 0.3.0. | Nothing now. The branch dies when the last 0.3.0 ledger is upgraded. |

So "what changes now" is prose in two places plus one fork note. No code, no deletion, no hook change. New networks already enter v2 through `runbook.md:154` and `/admin-select-blueprint satellite-network-v2`. Whether `enter-blueprint.ts` should refuse `satellite-network` for a network with no recorded state was not inspected beyond its refusal comments (`enter-blueprint.ts:4-12`), so it stays an optional guard.

## 3. Can v2 take an existing network without re-slugging

- Domains: yes. Config supports `domain_mode: existing_domains` (`satellite-network-config.schema.json:736`) and per-site `mode: existing` (`:986`). Purchase adopts an owned zone through `adoptExistingZone` (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts:746`). update-replay's brief criterion 1 already runs every site in mode `existing`.
- Routes: no. `network-plan.ts:572-578` draws every sitemap from persona, `providers_path` and pools, deterministically from the seed. No input takes an existing sitemap. Searches for "existing sitemap", "keep_slugs", "preserve slug" and "import sitemap" in `arch-plan-satellite-network` and `arch-differentiate-satellite-anatomy` found nothing. topical-page-planning `INTAKE.md:40` records that re-running the planner on a network that predates `network-provider-discovery` re-slugs everything.
- The snapshot path does not help. `network-plan.ts:580-583` reads `03-ia/sitemap.json` from a deployed snapshot only to reject idea slug collisions, and `:343-364` halts `PLAN_DRIFT` when the drawn set differs from it. A snapshot exists only for renderer deploys. `run-network.ts:102-135` rebuilds a missing snapshot from a build record, and legacy sites have an anonymizer summary instead (`preflight/index.ts:44`). So a legacy site has no snapshot and would get a fresh draw.
- Ledger: no upgrade path. `build-record.ts:3` says "no fallback between contracts", and a search for a 0.3.0 to 0.4.0 upgrade in `_shared/libraries`, `satellite-network/lib` and skill scripts found nothing.
- Content: depends on routes. Legacy pages were written by `write-satellite-content` at an older release. They can be reused only for slugs the new plan reproduces, and the plan does not reproduce them today.
- Persona: v2 regenerates the persona from the seed, which invents the business name (drain rebuttal C, `generate-persona.ts:104-113` at 2708b59f1). A migrated site must keep its published name, so the persona also needs a pin.
- Missing, in order: a plan input that pins routes to an existing sitemap (slugs, parents, sections) and the persona to the published one, a 0.3.0 to 0.4.0 ledger upgrade, a snapshot bootstrap from the legacy deployed dist, and a redirect map for any route the operator chooses to drop.
- live-replay today: `state.yaml` phase `implement`, seat B `wA:pBV` working since 11:47Z. `issues/log.jsonl` shows failed 03:56Z on pool smell, resumed 09:47Z, failed 10:25Z on dilutor provenance, resumed 10:47Z, failed 10:57Z on `client_link` schema (report blocker #3), resumed 11:47Z after brief-plan-projection merged at 11:35Z. The report says the leaf code is complete and run 9 is pending. Even a pass proves plan through review only. `design.md:44` excludes purchase, deploy and approval. The deploy path is proven only by update-replay, which is at `plan.synthesis` and blocked by cadence-apply, update-discard and live-replay.

## 4. Who moves each network, and what proves "moved"

- Networks are consumer data outside this repo, and deploy is cost-bearing and operator-owned (`design.md:44`). The framework can ship the tool and the check. The operator runs it per network.
- Recommended shape: one framework leaf ships a migration command and its proof on a 0.3.0 fixture ledger. The runbook gains one step per network: run the command, review at the gate, deploy. No leaf per network, because a framework leaf cannot touch a consumer tree and each run needs the operator at the gate anyway.
- "Moved" is proven by five checks. Route parity: the URL set of the legacy deployed `sitemap.xml` equals the v2 build's `sitemap.xml`, and every page carries a self-referencing canonical (`check-sitemap-and-robots.ts` checks shape only, so parity is new). Persona parity: business name unchanged. Ledger at 0.4.0 with a build record per site, so `ledgerBuildContract` returns renderer. Snapshot present: `currentSnapshot` non-null after deploy. Audit and gate pass under the renderer contract. Any dropped route has a 301 in the redirect map.
- Source outside the repo: Google Search Central, "Site move with URL changes", accessed 2026-09-28. Map every old URL, use server-side permanent redirects, give each new URL a self-referencing canonical, submit the new sitemap, keep redirects at least a year, monitor index coverage. Route parity makes the redirect map empty, which is the cheapest compliant outcome.

## 5. Options and recommendation

**Q1. What changes now.**
- O1 Prose only. Runbook rewrite at `:106-114` and `:156`, a supersession line in the Q12 fork, #53 marked "closes with the tools". Tools, manifest, hook and readers stay. Recommended. Source: blueprint-route criterion 1 and 6 and #45 make any deletion now a regression for in-flight builds.
- O2 O1 plus a guard in `enter-blueprint.ts` that refuses `satellite-network` 1.0.0 for a network with no recorded state. Small, but not inspected in this round.
- O3 Delete now. Foreclosed by the carry and by #45.
- Pitfall for O1: prose does not stop an agent that resumes an old network by runbook habit. The `admin-satellite-resume` skill still resumes a 1.0.0 phase list, so the runbook must say which single build is allowed to finish.

**Q2. Who moves each network and how it is checked.**
- O1 One migration leaf in the framework plus an operator runbook step per network. Recommended. Source: section 3 gaps are all framework code, and section 4 shows the run itself is operator-owned.
- O2 A leaf per network. Rejected. Consumer data is outside the repo, and akrogon leaves are worktrees of this repo.
- O3 Runbook step only, hand-amend sitemaps. Rejected. `INTAKE.md:40` shows that path re-slugs, which the carry forbids.
- Pitfalls: the migration leaf must land route and persona pins in `network-plan.ts`, which content-batch, plan-script and update-replay tests exercise, so it touches merged v2 code. Migrated sites pin the current renderer version (Q43). v2 ships no raster photos, so migrated sites lose their images, which is the #73 and #74 outcome the operator already accepted for v2.

**One leaf, several, or blocked.** Three, in order.
- Leaf 1 retirement-notice: Q1 O1. Ready now, no dependency, no code.
- Leaf 2 legacy-migrate: route and persona pin input, ledger upgrade, snapshot bootstrap, parity check, fixture proof on a 0.3.0 ledger, runbook step. Blocked on live-replay merging. It should also carry `blocked-by: update-replay` if the operator wants the deploy path proven before the first real network moves. Human prerequisite: the operator's inventory of old networks and their ledger state.
- Leaf 3 legacy-retire: delete `dev-build-astro`, `dev-anonymize-dom`, `write-network-link-plan`, `design-fill-image-slots`, the v1 manifest, wrapper, phase-input map, per-site CLIs, and the legacy branch in the five readers. Rewrite blueprint-route's byte-identical and resume tests and `test-satellite-network-blueprint.ts`. Human prerequisite: the operator confirms every named network is migrated. #45's updater then removes the paths from consumers on their next update, which is the intended effect.

Practitioner: Martin Fowler, Strangler Fig Application, accessed 2026-09-28. Replace at the seams, run old and new side by side, remove the legacy last. The three leaves follow that order, and the seam is the ledger contract switch that already exists.

## Searches that found nothing

- A consumer directory for either network anywhere under `/home/ivan`.
- A sitemap import or slug-preserving input in `arch-plan-satellite-network` and `arch-differentiate-satellite-anatomy`.
- A ledger upgrade from 0.3.0 to 0.4.0 in `_shared/libraries/build-record.ts`, `satellite-network/lib` and skill scripts.
- A route or sitemap parity tool in `.claude/skills` (only `check-sitemap-and-robots.ts`, shape only).
- A `deprecated` or `retired` field in any skill manifest or `SKILL.md`.
- Any report sentence stating that either old network was deployed.
