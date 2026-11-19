# Map: seo-audit-pipeline, slot A

Read at HEAD e2592cf56, 2026-11-18.

## 1. Reproduction at head

- #687 reproduces. `map-sitemap-membership.ts:255-258` marks a member linked when any `Hyperlink` row has an internal source other than itself. It reads neither `Follow` nor the source page's robots. The 13 cases in `test/sitemap-membership.test.ts` cover self-links (`:298`) and short link exports (`:320`), none nofollow.
- #693 is mostly fixed at head. Commit 25ea36ea5 (#661, 2026-11-18) replaced "Append a structured consumer record to the selected pack's `promotion.yaml`" with "Record the consumption outcome in the workspace run state and logs" (`.claude/workspaces/website/blueprints/technical-seo-fix.md:117-120`). Release 04fea969 already contains 25ea36ea5 (`git merge-base --is-ancestor`), so the run in the report read the old text from the consumer's `.spec/schema.md`. `admin-select-blueprint` writes that copy at selection time (`SKILL.md:5`), and I found nothing that refreshes it on update (low confidence). What is left at head: `shared-promotion.ts:343` still writes `consumers: []`, and no `.ts` reader of `consumers` exists outside a carry comment (`:468`). The field has a writer and no reader.
- #700 reproduces. `verify-redirect-continuity.ts:218` runs `JSON.parse(stripJsonComments(...))`. A TOML path throws with no catch, and `:447` calls it whenever `--wrangler-config` is set. Bun 1.4.4 `Bun.TOML.parse` parses a synthetic `wrangler.toml` with `[assets] directory` into `{"assets":{"directory":"./dist"}}` (run under /tmp/seo-audit-a, 2026-11-18). The Doctor Lanna checkout's `website/` is empty, so the real file was not read.
- #701 reproduces. `spider-findings-ingest.md` Process steps 3-8 ask the agent to run about 28 registry handlers. Only the completeness preflight, page inventory and sitemap membership are scripts. `scripts/lib/ingest-registry.ts` already parses the registry tables for the drift test and the preflight (`test/seo-findings-ingest.test.ts:8`).

## 2. Mechanism

- #687: the orphan rule never read the follow signal. Screaming Frog's `Follow` column is a link-level flag (SF docs, "Internal Nofollow Inlinks Only": "Pages that only have rel="nofollow" links to them"; read 2026-11-18). Page-level nofollow sits in `internal_all.csv` `Meta Robots 1` / `X-Robots-Tag 1` (present in all three fixtures). Whether SF also sets `Follow=false` on links from a meta-nofollow page is unobserved: the G2b fixture has 0 nofollow pages and only 6 `Follow=false` rows, all external YouTube links. Reading both signals works under either SF behavior.
- Stale prose copy beside #687: the `sitemaps` handler note in `spider-findings-ingest.md` still says the orphan rule is "`Internal:All` `Inlinks` is 0", which is the pre-#683 rule. That is a second copy of the mapper's rule, and it has drifted.
- #693: blueprint intent copied into consumer state (`.spec/schema.md`) and executed from the copy. A record field (`consumers`) has a writer and no reader.
- #700: an input assumed to have one format. The writer `dev-cf-workers-deploy` emits `wrangler.jsonc`. The subroutine accepts "any existing" config (`redirect-continuity.md:25,44`).
- #701: a prose spec executed by an agent where the answer is mechanical (the Finding Model says "do not assign severity"). The registry is already machine-read for two checks but not for the transform.
- Shared root: #701 and the #687 prose drift share one root, a rule written in prose and hand-copied instead of living in the one script that runs it. #700 and #693 are separate point defects.

## 3. Systems

- Stock: ingest transforms. Each run creates one and deletes it, so 0 persist. Inflow is one rewrite per `seo-analysis` run at about 270K tokens and 14 min. Comparisons across runs need a replay check, which is a balancing loop that costs a full extra run.
- Stock: prose rules about the link graph, in two places (registry note and mapper). The mapper changed (#683). The note did not. This is the copy-drift loop.
- Stock: recorded `claude -p` ingest sessions (`kit/fixtures/recordings/*`, captured by `capture-page-inventory-ingest.ts`). Each change to agent-run ingest prose is a model-facing input change. It needs a paid re-record or it leaves stale recordings. Moving ingest into a script takes ingest out of that loop for good, because a script's output is proven by running it.
- Dead record: `consumers: []`, written at every promotion and read by nobody. Under 2a, cut it, or leave it because it is harmless.
- Cut rather than add: delete the stale orphan sentence from the registry note and point it at the mapper. If #701 becomes a script, the Process steps 3-8 prose shrinks to one command line.

## 4. Forks

- F-orphan (#687). Which links count as followed? Options: (a) a link counts only if its row has `Follow` true and the source page's `Meta Robots 1` or `X-Robots-Tag 1` has no `nofollow`/`none`. Otherwise the member is a `sitemap_only_orphan`, with a fact naming the nofollow-only cause. (b) Add a separate `nofollow_only_inlinks` fact and keep orphan for zero rows. (c) Read only `Follow`. Pick (a) with one added fact, because triage already handles orphans and one category beats two. (c) misses page-level nofollow if SF leaves `Follow` true. Risk: a `Follow` column missing on an older SF version. The registry lists `Follow` as optional for `links-inlinks`, so the mapper needs a defined answer when it is absent. Pick: report `link_export_incomplete`-style data gap, never a silent pass (5a).
- F-ingest (#701). How does ingest become deterministic? Options: (a) one `ingest-findings.ts` reading the parsed registry (`lib/ingest-registry.ts`) plus per-handler mappers, with Process steps 3-8 replaced by one command. (b) Script only the high-volume relationship handlers. (c) Keep agent ingest but commit the session script. Pick (a). Judgment notes in the registry ("placeholder text", "thin-content", "dead-end candidates", "obvious AMP patterns") are not mechanical. They either become literal facts (values, counts, duplicates by exact value) or move to triage, which is model work. This is its own question.
- F-ingest-proof. How is the script proven without a paid run? It runs on the committed fixtures (G2b full, triage-rule-edges, internal-all-robert) and the existing mechanical consumers (`build-page-inventory.ts`, `map-sitemap-membership.ts`, `check-ingest-input-completeness.ts`) accept its output. Does triage need a fresh recording? Its input data changes from agent-built to script-built `findings.json`. A fresh call needs a grant row (none today, N9). Pick: no done-criterion runs triage. The leaf records triage recordings as stale-by-input under standing design and names what stays unproven, unless the operator grants a re-record (late need if a criterion needs it).
- F-wrangler (#700). Options: (a) parse by extension: `.toml` with `Bun.TOML.parse`, `.json`/`.jsonc` with the existing strip, anything else a verifier error in the report. A parse failure becomes a report error, not a throw. (b) Ask for a JSON copy. (c) Drop `validateWrangler`. Pick (a). `validateWrangler` owns a real property (no Worker entry, assets dir = dist, no `run_worker_first`) that nothing else checks before deploy.
- F-consumers (#693). Options: (a) close #693 as delivered by 25ea36ea5 and delete the unread `consumers: []` field. (b) Close only. (c) Build a consumer writer. Pick (b) plus record the schema.md copy drift. Deleting the field touches promotion records in consumer repos, and #684 reads the same record, for no gain. (c) adds a writer for a record nobody reads, which 2a and 3a refuse.
- Leaf split (7a): leaf `followed-orphans` (#687, includes the stale registry sentence) and leaf `wrangler-toml` (#700) are independent. Leaf `ingest-script` (#701) owns the registry prose. It overlaps #687's sentence, but file overlap does not order work. #693 closes at charting with no leaf.

## 5. Pitfalls

- Orphan change flips recorded outputs. Removed by a free charting proof: run the mapper before and after on every recorded fixture. G2b has no nofollow sources, so output should be identical and no re-record is needed.
- Committed fixtures with real client hosts. New nofollow cases use synthetic `example.test` rows (hard limit).
- TOML features `Bun.TOML.parse` rejects. Removed by turning the parse error into a report error with the path.
- Ingest script silently diverging from triage's expected categories. Removed by the existing "every emitted category is covered by triage" rule becoming a script check that reads the triage rule table: one source, with a named owner.
- Closing #693 while consumer sites still run old `.spec/schema.md` copies. Recorded only. It belongs to installed-site recovery, not this chart.

## 6. Outside the intake

- `.spec/schema.md` is a selection-time copy of the blueprint that is never refreshed (low confidence). Any blueprint fix misses sites already mid-run. Recorded for the operator.
- #684 (same `promotion.yaml`) is not in the open seeds list. Not inspected further.
