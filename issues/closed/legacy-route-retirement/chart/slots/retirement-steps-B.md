# Retirement steps: independent round B

Stop admitting legacy rebuilds now. Keep the exact tool closure needed by identified in-flight runs. Migration and deletion are separate outcomes. The current v2 route can render existing routes, but it is not yet a proven legacy-network importer.

Read 2026-09-28. Paths below are relative to `/home/ivan/Work/infra/tamdoma/framework` unless absolute. No other retirement-steps slot was read. No build, deployment or consumer mutation was performed.

## Findings

### F1 · Known networks are not a current execution inventory

| Network | Evidence of legacy use | Current in-flight status |
|---|---|---|
| `my-aesthetic-doctor-2026-q3` | `issues/seeds/69-satellite-network-per-site-build-is.md:23` records a legacy build on September 24. `issues/seeds/85-dev-anonymize-dom-fails-or-silently.md:9` records all ten Astro builds and a consumer-local anonymizer patch on September 26. | Unknown. These reports do not prove a build is still running today or that every site deployed. |
| `hoboken-nj-aesthetics-2026-q3` | `issues/seeds/73-satellite-image-prompts-carry-no-subject.md:17` and `issues/seeds/74-satellite-builds-use-the-image.md:38` identify the old blueprint and ten built sites. | Unknown. Localhost review and built dists do not prove production activation or an active run. |

The authoritative control root is `.spec/workspaces/seo/satellite-network/<network_id>/`. Site artifacts live at `seo/satellite-network/<network_id>/<site_id>/` (`.claude/workspaces/seo/satellite-network/README.md:58`). Inspect each network's ledger, config, phase log, orchestrator execution records, current artifact hashes and deployment receipts together. `_schema_version: 0.3.0` selects the legacy build contract and `0.4.0` selects the renderer contract (`.claude/skills/_shared/libraries/build-record.ts:34`). A ledger state alone is not proof of a live process or of production bytes.

Searches under `/home/ivan/Work` found framework fixtures and old consumer teardown fixtures, but no current ledger/config for either reported network. A directory-name scan under that root also found neither network. These searches do not cover other machines or establish that the two reports exhaust the fleet. Before granting completion exceptions or deleting tools, the operator must identify the consumer roots and supply a current inventory from their owning hosts. This is a concrete missing input, not a reason to invent “none in flight.”

### F2 · Live instructions still authorize new legacy work

| Surface | Current authority or behavior | Required change now |
|---|---|---|
| Runbook entry and phase table | `.claude/workspaces/seo/satellite-network/runbook.md:6`, `:12`, `:44`, `:45` select v1 and dispatch Astro plus anonymization. | Make v2 the normal entry. Mark the old phase table as completion-only for the recorded exceptions. |
| Explicit rebuild and resume promise | Same runbook `:106–114` orders cleaning and rebuilding old output. Line 156 says old networks stay on v1 with unchanged executable support. Lines 85–86 prescribe retries of build and anonymization. | Replace the general permission with the retirement cutoff and named completion scope. Do not tell a migrated or frozen network to delete its rollback output. |
| Old locks | `issues/chart/satellite-network-simplify/forks/legacy-retirement.md:20` keeps old-contract support. `issues/chart/satellite-update-loop/forks/update-loop.md:15` says legacy 0.3.0 networks stay on the old path. | Append explicit supersession and link this decision. Preserve historical answers rather than rewriting history. Keep Q43 renderer pins and Q44 discard guarantees. |
| Old leaf contract | `issues/open/satellite-network-simplify/satellite-route/legacy-scoped-style/brief.md:6`, `:9`, `:23` still prescribe clean legacy rebuilds. Its design owns that runbook procedure. | Record that the rebuild permission is superseded. Do not undo its already-shipped scoped-style protection while completion runs still need it. Chart and leaf-history edits belong at the registered root, not inside an implementation branch. |
| v1 blueprint and discovery | `.claude/workspaces/seo/blueprints/satellite-network.md:55`, `:62` remain executable. Its connection rows at `:143–165` advertise the old chain. `admin-select-blueprint` leads to checked entry through `.claude/workflow/scripts/enter-blueprint.ts:15`. | Retain the manifest for admitted completion runs, but refuse new v1 entry. The shared entry owner is `.claude/hooks/infrastructure/hook-state-checkpoint.ts:555`. A warning banner alone is not an admission boundary. |
| Wrapper and handoffs | `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:57`, `:301` retain legacy phase handling and the Astro handoff resolver. `phase-input-map.json` feeds the legacy wrapper. | Keep these for completion, but apply the same cutoff at legacy reentry/build dispatch. Cover an already-selected v1 session, not only blueprint selection. |
| Skills and direct maintenance commands | `.claude/skills/dev-anonymize-dom/SKILL.md:47`, `:53` invite general post-build use. `admin-satellite-resume` and its `scripts/force-reset.ts` can reenter phases. `admin-satellite-republish/scripts/republish.ts:3` transitions a live site back toward publication. `admin-satellite-help` links the runbook. | Say completion-only where appropriate and enforce the cutoff at mutating legacy entrypoints. Distinguish publishing an already-built admitted artifact from starting another build. Status, rejection, teardown and evidence inspection remain available. |
| Audit and deploy contract readers | `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:44` needs the old summary/report and recorded anonymizer hash. The renderer branch starts at line 60. Shared build-contract selection is versioned. | Keep legacy readers until admitted runs finish and migrations have verified receipts. Never fake a renderer build record or merely relabel a ledger. |
| Supporting documentation and tests | Workspace `README.md:119`, `:156`, v2 blueprint `:110`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, wrapper tests and `v2-resume.test.ts` still describe or prove retained v1 execution. | Update descriptions and test the distinction between rejected new entry and allowed recorded completion. Retire executable v1 test expectations only at deletion. |

Do not delete shared website tools such as `dev-build-astro` or image skills merely because satellite v2 no longer uses them. The retiring destination names the anonymizer and v1 satellite blueprint. Audit other callers before deleting any shared helper. Framework updates can remove files absent from the new release through `checkout --no-overlay` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:852`). Keeping an old Git commit somewhere does not ensure a running consumer still has its required scripts or local patches.

### F3 · Existing URL rendering is possible, automatic migration is not

The phase called `network-plan` belongs to `arch-plan-satellite-network`, not a skill named `network-plan` (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:20`). Its normal plan regenerates persona and sitemap from config and pools (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:555`, `:570`). It constructs the output sitemap from the new draw plus appended ideas (`:635`). Deployed-snapshot drift checks run only when a snapshot exists (`:766`). `currentSnapshot` returns null when its pointer is absent (`.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:85`). That is not protection for an old network with no v2 snapshot.

The renderer has useful import seams. It uses the ledger domain before the configured preferred name (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:118`). It matches existing sitemap `url_path` entries to Markdown frontmatter, requires schema payloads and rejects orphan content (`scripts/site-dist.ts:245`). It writes output paths from those source paths and emits sitemap URLs from the same inventory (`:434`, `:444`). Thus valid existing artifacts can retain domains and routes without slug generation. This is conditional compatibility, not proof that either real legacy network satisfies the required artifact schemas or rendering semantics.

Init does not perform a ledger conversion. An existing ledger with the matching config hash is returned unchanged (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:103–118`). Changing only `_schema_version` would switch audit/deploy contracts without establishing renderer evidence. The first render defaults to the current renderer when no build record exists (`dev-render-satellite/scripts/render-sites.ts:143–155`). Migration therefore needs an explicit initial pin, not an accidental version selected by whichever release executes it.

Missing work is a bounded migration/import path. It must preserve domain ownership and hosting identifiers, exact published routes, content and metadata, convert or validate legacy artifacts, establish valid v2 ledger and deployment baselines, and bind new build/audit/review evidence to those bytes. It must bypass fresh sitemap/content generation for imported pages. Review-prep entry alone cannot do this because it assumes a built candidate. Do not buy the domains again or overwrite evidence of the currently deployed legacy build.

### F4 · live-replay is still a gate, but its old failed status is stale

At this read, `issues/open/satellite-network-simplify/satellite-route/live-replay/state.yaml:2` says `implement`. Its latest labelled-run table records run 9 failing prep validation on `client_link.body_link_planning` (`implementation/report.md:191`). The unverified criteria at line 209 still include reaching the gate and the live receipt. The report's older “Run 6 got furthest” prose conflicts with its later run table. Do not repeat it as the current state.

There is no passing end-to-end receipt established by these records. Passing live-replay is necessary under Taken, but it will prove the v2 fixture route, not compatibility with a legacy network's URLs and content. Migration needs its own real-network proof afterward.

## Q1 · What should stop new legacy rebuilds now?

Research: **operator**, legacy-route Taken on 2026-09-28. **better-than-training**, F1–F2, especially runbook line 156 and checked blueprint entry. These separate a retirement announcement from enforceable admission.

- **A, recommended:** Ship the cutoff separately from deletion. Inventory the exact existing runs, record which may finish and their pinned tool closure, then refuse new v1 entry and legacy rebuild/reentry outside that recorded scope. Update every live instruction in F2. Preserve those admitted tools and evidence until completion.
- **B:** Change the instructions now and rely on the operator to prevent new rebuilds. Keep all tools until migration ends. This is simpler code but cannot claim that dispatch prevents new legacy work.

Pitfalls: Define “in flight” by recorded run and artifact identity at the cutoff, not by the network existing at any time. Otherwise a paused network can receive indefinite new builds. An already-selected v1 session bypasses an entry-only restriction. A frozen old consumer release also bypasses a newly merged guard until its owner applies the cutoff. Missing inventory blocks exception approval and deletion, not drafting the retirement instructions.

## Q2 · How should existing routes enter v2?

Research: **better-than-training**, F3. The renderer consumes existing paths, while planner generation and ledger init do not form a migration. **primary external guidance**, Google recommends copying and testing before switching infrastructure while keeping URLs unchanged. See S2.

- **A, recommended:** Build one narrow import-and-validation path that preserves the existing route/content inventory and establishes v2 evidence. Keep imported pages out of fresh planning. Prove it on one named network before applying it elsewhere.
- **B:** Reconstruct each network's v2 inputs manually under an operator runbook. Require the same parity checks and explicit ledger transition, with no hand-edited success receipts. This avoids a reusable importer only if the real inventory proves the cases small enough.

Pitfalls: Do not rerun `network-plan` and hope deterministic seeds reproduce legacy slugs. Do not treat a render-only success as a full migration. Legacy rasters, links, schema and page kinds may require conversion. Preserve meaning and approved content while allowing the renderer's chosen layout. Separate any content rewrite or route change from retirement.

## Q3 · Who owns each network move?

Research: **operator**, the two reports identify different networks and consumer-local patches. **practitioner**, Cartwright, Horn and Lewis recommend dividing retirement into deployable parts with actual completion. See S1.

- **A, recommended:** One shared framework migration-support leaf, then one bounded migration task per real network in its owning consumer repo. Each network gets a named owner, rollback baseline and acceptance receipt. The operator supplies host access and approves production activation through the existing gate.
- **B:** One migration leaf owns all inventoried networks. It can reuse the importer but remains incomplete until every network passes, and mixed credentials and rollback states widen its scope.
- **C:** Operator runbook execution per network, with no per-network code leaf where no code change is needed. Require saved receipts and a checklist owner just as for A.

Pitfalls: Do not open pretend code leaves whose only deliverable is editing framework issue state or external production data. Use operator execution tasks when that is the actual work. Handed-off sites are not implicitly writable migration targets. Resolve their ownership before including them. Per-network tasks may run independently after the shared mechanism and first migration proof, subject to the existing account/deploy constraints.

## Q4 · What proves a network has moved?

Research: **better-than-training**, the contract selector at `build-record.ts:34`, renderer path binding at `site-dist.ts:245`, and pinned versions at `render-sites.ts:143`. **primary external guidance**, Google calls for testing pages, assets and functionality before cutover and verifying service afterward. S2.

- **A, recommended:** Require a saved before/after receipt. Freeze the live sitemap plus known redirect and non-sitemap routes before migration. Compare exact domain and path sets against the staged candidate. Check HTTP status, canonical, indexability, internal links, schema, retained content and essential interactions. Run v2 audit and rendered review, record the explicit renderer pin and candidate hashes, obtain approval, then verify the same URLs and deployment identity on the live domain. Record a valid v2 baseline and a tested rollback to the old deployment.
- **B:** Accept a successful v2 build and audit plus matching sitemap URL sets. This is cheaper but does not prove that those paths serve correctly, content survived, or production switched to the checked artifact.

Pitfalls: The live sitemap is a baseline, not a complete site inventory. Do not normalize away slash or case differences that change routing. A local dist is not deployment evidence. Keep old serving assets available until cutover succeeds. Passing this migration gate does not erase any still-open legacy defect in an unconverted site's production output.

Reply `1-A 2-A 3-A 4-A`, or numbered free text.

## Delivery shape and prerequisites

- **D1 · Cutoff leaf now.** Framework admission and current instructions. Chart-lock and old leaf-contract supersession are operator/root documentation work alongside it. This need not wait for live-replay. Its exception list does require current consumer inventory.
- **D2 · Shared migration support.** Import, contract conversion and parity evidence. It can be developed and tested while live-replay proceeds. Production migration waits for a passing live-replay receipt and its own imported-network proof.
- **D3 · Network moves.** Separate consumer tasks for `my-aesthetic-doctor-2026-q3`, `hoboken-nj-aesthetics-2026-q3`, and any additional networks revealed by inventory. Exact leaf count cannot be settled from the available reports.
- **D4 · Final deletion leaf.** Remove the v1 satellite blueprint, anonymizer and exclusive compatibility code only after every completion exception and migration is reconciled. Keep shared website tooling. Update dispatch, registry references, contract readers and executable tests consistently. Do not make deletion depend only on a calendar date or live-replay passing.

## Sources and empty searches

**S1 · practitioner:** Ian Cartwright, Rob Horn and James Lewis, [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/), published 2024-03-05, read 2026-09-28. Their first-hand modernization experience supports incremental delivery with explicit retirement outcomes. Applied here, the natural unit is a network with its own activation and rollback evidence.

**S2 · primary documentation:** Google Search Central, [Changing your hosting](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes), updated 2025-12-10, read 2026-09-28. It supports testing a copied site, preserving URL identity, checking assets and functionality, removing staging crawl blocks at cutover and confirming the replacement serves correctly. It does not validate this framework's migration code or require changing hosting providers.

**S3 · operator and primary code:** the named intake, current Taken decision, runbook, old Q12, update-loop decisions, blueprint manifests, planner, renderer, ledger, updater and live-replay files cited above. Read 2026-09-28.

**S4 · searches and limits:** searched visible and ignored files under `/home/ivan/Work` for runtime `ledger.json` and satellite-network config files. Found test/control fixtures but no runtime records for the two reported networks. Searched their exact directory names under local consumer trees with no match. Searched planner/init and snapshot code for migration behavior. No legacy-import command was established. Live domains and sitemaps were not enumerated or fetched because a current domain inventory was unavailable. The standalone `network-plan` skill path does not exist because it is a phase of `arch-plan-satellite-network`. None of these empty searches proves that remote networks or in-flight runs do not exist.

## Challenge check

The main risk is declaring retirement from framework source alone while consumer releases keep rebuilding. The second is confusing path-preserving rendering with migration of ledger and deployment authority. The inventory gap and live-replay gate remain explicit. The recommendation adds only the migration machinery needed to preserve deployed identity, then deletes the legacy path after measured completion.
