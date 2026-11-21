# Design: audit-evidence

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

Interpretation for this leaf: the script decides only what has one right answer: `cid` equality, manifest row states, field presence, JSON-LD parse state, literal case-insensitive phrase presence (stated as "found / not found word for word", never "page does not target"), record values copied with their paths, and manifest charge sums. It never judges whether a difference matters, whether two formats name the same phone or address, or which side is true; those are the analysis model's choices (audit-blueprint). Proof is the leaf's own tests: real recordings replayed under their own task inputs (signpost 5a, recordings tied to their captured inputs), plus synthetic answers and pages for states the recordings lack (no pack, failed task, unparseable JSON-LD, 403 page). The recordings L2 uses hold no review, author or profile-name field (D, jq 2026-11-21) and are read in place, never edited; synthetic fixtures carry no review text or reviewer names. (A,D) No machinery is built.

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-live-site/scripts/build-evidence.ts` (and helper modules beside it), its tests and fixtures under `.claude/skills/test-audit-live-site/test/`, and the `package.json` entry `test:audit-live-site` in the `framework:verify:rest-d` stage, which runs every test under that folder; whichever of audit-plan and audit-evidence lands first adds it. (A,D)

Literal interfaces: CLI `bun .claude/skills/test-audit-live-site/scripts/build-evidence.ts --run <run>`; writes `<run>/evidence.json` as `{ rows: [{ id, kind, ... }] }` with `kind` one of `pack`, `listing`, `record`, `page`, `page-field`, `phrase-on-page`, `route`, `office-service`, `charges`; every row id unique and stable for the same inputs. Open for the plan: the exact per-kind fields beyond those the done-criteria name.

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
- Reads `plan.json`, `pages/index.json`, saved pages and `inputs.json` written by audit-plan (blocked-by is not needed: tests build the run folder from fixtures in the same layout; audit-blueprint's end-to-end proof joins the two).
- Reads answers only through `answers/manifest-*.json` (`Manifest`, `ManifestTaskRow` in `integrations/dataforseo/shared.ts`: `state`, `fingerprint`, `file`, `cost`, `totals.cost_state`); a fingerprint answered in an earlier manifest and `reused` later resolves to its answered row.
- Reads business records named by `inputs.json` business folder. Record sources: address, postcode and phone per office from `locations/<office>/info.md` `## Facts` bullets (each ending in "(source: ...)"), phone and categories from `facts/gbp-profiles.yaml`; the Buffalo fixture has no hours, website or payment record, so those fields print "no record" there and their compare proof uses a synthetic record. (A,D)
- audit-blueprint's `finalize-fix-list.ts` resolves fix-item sources against `evidence.json` row ids.

Exclusions: no fix item, priority, wording or truth call (audit-blueprint's model step, contracts Taken 6); no organic rank (Taken 2); no write under `/.spec/shared/business/` (Taken 9 kept item b); no outside call.
