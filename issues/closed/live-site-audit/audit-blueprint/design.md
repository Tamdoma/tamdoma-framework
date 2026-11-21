# Design: audit-blueprint

## Binding decisions, verbatim

### Signposts (issues/chart/live-site-audit/forks/signposts.md, original in issues/chart/verify-red-tests/forks/signposts.md; A's picks under full autopilot, not operator words)

4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
- 7a. Reason: smallest useful outcome; no paid call at charting (C, D). Standing dissent: B prefers 7b for #782.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order), 2 and 3 (operator and lead-agent locks; #782 holds none).

### Taken: forks/contracts.md (A, full autopilot)


A's pick under full autopilot, 2026-11-21, not operator words. The whole pick is slots/contracts-final-shape-v2.md items 1-10, with the v2 checks' remedies adopted as written (each is a one-rule fix inside an item, no new pick). Deciding signposts: 7a (smallest useful outcome inside existing machinery), 4a, 5a, 6a; built-in values removing over adding and price.

1. Q1 1a: skill `test-audit-live-site` (routes setup, pull, analysis) and blueprint `.claude/workspaces/seo/blueprints/live-site-audit.md`: preflight (`checkpoint: true`, `approval_required: true`), pull, analysis, manual user review; no shared-deliverable promotion. The approval shows the exact task files, the fetch list and one `--max-cost` per paid command from the skill's `data/settings.yaml` (with a source line); pull passes those values. Reason: an un-skippable approval before paid calls is a blueprint phase setting (`hook-state-checkpoint.ts` refuses SKIP only for `approval_required`), and the seed asks for a selectable blueprint. Rejected 1b (no blueprint selector, no un-skippable approval), 1c (nothing stops paid calls). Standing dissent B: 1b.
2. Q2 2a: pack only. Each pack row is compared with every office's `cid` and names the office matched, so a sibling office is never a competitor (D). States kept apart: no pack, pack without the office, failed task; `is_paid` labelled. The report header names organic rank as not measured and `arch-extract-competition-data` as the route that reads it. Rejected 2b: operator E1 and P25/P26.
3. Q3 3a simplified. Pack reads: for each office in `phrases.yaml` `offices[]`, `homepage.term` and each `services[].head_term` at that office's `read_place`, one task per distinct (term, location). On-page reads: live sitemap URLs intersected with `page-plan.yaml` `routes[].route`, comparing the URL pathname with one trailing slash removed on both sides, root kept (D Z1); literal phrase `routes[].keyword`; `-` or missing keyword routes listed as "no phrase planned"; planned-not-live and live-not-planned are evidence rows. L1 copies into the run folder's plan file each route's `keyword`, `services` and the office reached through its own `offices[]` or `parent.route`, plus each (office, service) `head_term` and `volume`; L2 writes them as evidence rows (D Z3). The model links a page to a volume only where a route has no office or several. Volume date is not computed; the header names the keyword run folder and says volumes are as recorded, not re-measured. Rejected 3b (a second phrase owner and an unobserved Ads level rule), 3c (duplicates `mapping/group-terms`). Standing dissent B: 3b.
4. Q4 4a: plain GET with an honest User-Agent (orchestrator "Browser Access" Tier 3) and `node-html-parser`; saved HTML with requested and final URL, status, content type, capture time; JSON-LD present, absent or unparseable; blocked or JS-shell pages are status rows. The fetch is one replaceable function. L2 writes one evidence row per fetched page carrying its saved file path, status and final URL (D Z4). Rejected 4b: no meta description or JSON-LD.
5. Q5 5a: desktop, depth 10. Inputs include the SERP locations list path; each office `read_place` resolves to exactly one `location_code` there, used for both `serp` and `business-info` (`place_id:<id>` from `facts/gbp-profiles.yaml`); a missing path, an unresolved name or a name with more than one distinct code halts at preflight showing the candidates (B F1 v2). Preflight also halts naming any office present in only one of `phrases.yaml` `offices[]` and `gbp-profiles.yaml` `offices[]` (D Z2). Rejected 5b: needs a paid observation.
6. Q6 6b: scripts write `evidence.json`; the analysis route's model writes each fix item with group, reason and one or more source row ids (B F2 v2); L2 writes every compared business-record value as a row carrying its record path. Function checks only: every cited row id exists, group is one of three, reason not blank. A record-settled difference names the surface to change; an unsettled one states the difference and asks. Zero items is valid. Rejected 6a: a per-item operator quality call.
7. Q7: `language_code` is read from the keyword run's manifest tasks. Preflight inputs: site URL, keyword run folder, IA run folder, business folder, SERP locations list path; all explicit paths, no `[workspace]` default. Rejected 7b.
8. Q8 8a: L1 plan and fetch; L2 evidence; L3 skill, blueprint, fix-list subroutine, record check and tracker entry, blocked by L1 and L2. L3's end-to-end proof starts with an empty answer folder and serves synthetic answers built from the committed recordings through the integration's existing test runtime (`setDataforseoRuntimeForTests`), so the real pull writes answers and manifests; a second pass over the filled folder proves $0 reuse (B F3 v2). Page HTML comes from committed files through the replaceable fetch. L2 replays each real recording under its own inputs; the `place_id:` request form cites P8, P11, P14. Rejected 8b (both leaves write one SKILL.md), 8c (mixes fixture-proven scripts with the model step).
9. Q9 kept with (c): one timestamped run folder per audit; a resume reuses saved answers at $0; missing, failed or unanswered tasks may need a new paid dispatch; plan and report state actual, skipped and uncertain charges from the manifests.
Reading of signpost 7a (A's): a thin blueprint over the existing commands and phase machinery is 7a's smallest useful outcome; 7b's "full new blueprint" is the seed's whole run (keyword discovery, Ads volume, organic rank, mobile depth 20), which this pick cuts.

10. Carried: one search point per office (`read_place`), named on every item; site URL from preflight; `arch-research-keywords` English-only limit recorded only (Off route).

Drawing kept with the pick:

```text
preflight (approval_required)      pull                 analysis              review
 L1 plan.ts                         serp, business-info   L2 evidence.ts         operator
  phrases + page-plan + records ->   --max-cost from       answers + pages +      reads fix list
  tasks, fetch list, caps, pages     settings.yaml         records -> evidence    (no per-item
                                                           L3 model -> fix list    quality stop)
                                                           + record check
```

### Standing design

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the fix list is a model choice (which differences matter, how to word the fix, which page carries which office volume where the plan gives no office). The model doing the analysis makes it and records it in `fix-list.json`; that record takes function checks only (cited row ids exist, group valid, reason not blank), never wording, length or item counts, and no per-item operator stop answers it (the manual review reads the finished list). The choice takes no test with an expected value and buys no paid call; it stays unproven until a real run, stated in the report. The end-to-end proof runs the real scripts and the real integration commands on the current head, with each outside stage served synthetic answers built from committed recordings and saved under the fingerprints of the plan's real task files (signpost 5a); it starts from an empty answer folder so the fresh pull is exercised, then proves reuse on a second pass. No machinery is built: `setDataforseoRuntimeForTests` is the integration's existing test transport.

### Held disagreements

- not a decision, the decision stands. Against contracts Taken 1 (new skill and blueprint): B holds that a new scope on `test-audit-technical-seo` avoids a second setup/collection/review lifecycle and that a separate run directory already keeps the packs apart (slots/contracts-rebuttal-B.md R4). Consequence if B is right: one more skill to maintain. Raised by B; unanswered by the operator.
- not a decision, the decision stands. Against contracts Taken 3 (reuse `phrases.yaml`): B holds that inherited English volumes and phrases can be mislabelled for a Croatian SERP and prefers an audit-owned query set measured with `search-volume` (slots/contracts-rebuttal-B.md R2). The pick reads `language_code` from the keyword run, so phrases and SERP reads share one language; a non-English project waits on `arch-research-keywords` supporting its language. Raised by B; unanswered by the operator.

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-live-site/SKILL.md`, `.claude/skills/test-audit-live-site/subroutines/` (setup, pull, analysis steps), `.claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts`, the skill's shape-tracker row (`scan-skill-shape.ts` tracker), `.claude/workspaces/seo/blueprints/live-site-audit.md`, tests under `.claude/skills/test-audit-live-site/test/` for criteria 1 to 4 and 6, run by the `test:audit-live-site` entry in `framework:verify:rest-d` that audit-plan or audit-evidence adds (A,D), and any skill registration the framework requires for a new skill (Open for the plan: which registries, following `.claude/workflow/skill-shape-contract.md` and the `meta-create-skill` skill).

Literal interfaces:
- Blueprint frontmatter after `technical-seo-audit.md`: `name: live-site-audit`, `workspace_package: seo`, phases `live-audit-preflight` (skill `test-audit-live-site`, route `setup`, `checkpoint: true`, `approval_required: true`), `live-audit-pull` (route `pull`), `live-audit-analysis` (route `analysis`), `live-audit-review` (`skill: manual`, `actor: user`, `checkpoint: true`).
- Skill inputs: `site_url`, `keyword_run`, `ia_run`, `business_dir`, `serp_list`, all explicit paths or URL with no `[workspace]` default (`handoff-resolver.ts` substitutes `[workspace]` from the active workspace, so a default would resolve into the seo workspace).
- Run folder handoff: the setup route writes the run folder path `plan-audit.ts` prints into its phase output; pull and analysis read that path, never a new timestamp. Open for the plan: the exact `handoff.outputs` field, following `test-audit-backlink-portfolio` setup to pull. (A,B)
- Pull: `bun run integration dataforseo serp --input <run>/tasks/serp.json --out <run>/answers --max-cost <plan.json serp cap>` and the same for `business-info`; a resume reruns the same commands into the same `answers/` (fingerprint reuse); missing, failed or unanswered tasks may dispatch again; before rerunning, the pull route prints the existing manifests' charges with the same reader as audit-evidence's charges row, and the analysis header states them for the finished run. (A,B)
- `fix-list.json`: `{ items: [{ id, group: pack|page|facts, change, reason, sources: [row id, ...] }] }`; `finalize-fix-list.ts --run <run>` checks it against `evidence.json` and writes `fix-list.md`.

### Run-folder layout (one definition, the same in all three leaf designs)

`<run>` = `.spec/workspaces/seo/deliverables/seo/live-site-audit/<site-slug>/<UTC timestamp>/`, created by the plan script, never reused for a new audit.

- `inputs.json` (audit-plan): site URL, keyword run folder, IA run folder, business folder, SERP locations list path, as given.
- `plan.json` (audit-plan): `language_code` (from the keyword run's manifest tasks); offices (`office`, `read_place`, `location_code`, `place_id`); office-service rows (`office`, `service`, `head_term`, `volume`) plus each office's `homepage.term`; route rows (`route`, `keyword` or `no phrase planned`, `services`, `office` from the route's own `offices[]` or its `parent.route` LOCATION route, else none, `status` live-and-planned | planned-not-live | live-not-planned); pack tasks (term, office, `location_code`); fetch list; per-command task count, expected spend (count × unit price) and cap (one fixed `--max-cost` per command from `data/settings.yaml` with its source line, never a computed product: `runTask` refuses at `charged() + price > maxCost`, and 39 × 0.002 in floating point refuses the 39th task). (A,B,D)
- `tasks/serp.json`, `tasks/business-info.json` (audit-plan): task files the integration commands read; one `serp` task per distinct (term, `location_code`), `device: desktop`, `depth: 10`, `language_code`; one `business-info` task per office, `keyword: place_id:<id>`, its `location_code`, `language_code`.
- `pages/index.json` and `pages/<n>.html` (audit-plan): per fetched URL the requested URL, final URL, status, content type, capture time and saved file (absent when nothing was saved).
- `answers/` (created empty by audit-plan, because `requireOutDir` in `integrations/dataforseo/shared.ts` refuses a missing `--out`; filled by the pull route): raw answers by fingerprint and one manifest per invocation. (A,B)
- `evidence.json` (audit-evidence): rows with unique ids.
- `fix-list.json` and `fix-list.md` (audit-blueprint): the analysis model's record and its rendering.

Keyword run input (the real `arch-research-keywords` layout, `subroutines/output/write-phrases.md`): `<keyword-run>/phrases.yaml` and `<keyword-run>/answers/manifest-*.json` in one folder. The committed Buffalo fixture keeps `run/` and `answers/` side by side, so proofs assemble a run folder from the fixture's `run/` files and its `answers/` folder; no reader accepts the fixture's split shape. (A,B,D)

Joins (one rule each): a `business-info` answer belongs to the office whose `facts/gbp-profiles.yaml` `place_id` equals the answer item's `place_id`; a `serp` answer belongs to the pack task whose term and `location_code` equal the manifest row's `task.keyword` and `task.location_code`. (A,D)

Consumers and preconditions:
- `plan-audit.ts` (audit-plan) and `build-evidence.ts` (audit-evidence) must exist at this leaf's base: blocked-by both.
- The blueprint's deliverable directory: Open for the plan: how `artifact_root` / `planning_root` map to `<run>`'s root `.spec/workspaces/seo/deliverables/seo/live-site-audit/<site-slug>/`, following `technical-seo-audit.md` "seo-analysis" without its shared-deliverable promotion (contracts Taken 1: no promotion).
- `resolveGateTransition` in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` refuses SKIP for `approval_required` phases; criterion 1 relies on it unchanged.

Exclusions: no promotion to shared deliverables and no `technical-seo-fix` consumer (Taken 1); no organic rank, mobile, keyword ideas, Ads volume or content parsing (Taken 2-5); no business-record write and no change to `business-write-gate.ts` (Taken 9 item b); no edit to `test-audit-technical-seo`; no live run (signposts N5 is the operator's first real audit after release).
