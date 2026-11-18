# Data format map, slot C

Status key: C = code built today, F = future leaf contract, B = Buffalo test project on disk. `<business>` = `/.spec/shared/business/`; `<ws>` = `/.spec/workspaces/[workspace]/`.

## Findings: inventory

F1 Source business records, written before research.
| Files | Writer -> readers | Data held |
|---|---|---|
| `<business>/{services,solutions,industries,products}/<slug>.md`, list files such as `categories.md` | record lane / operator -> keyword, IA, wireframe | Offering (keyword group) names. Slug is the filename. B: `services/ants.md:1` is a heading plus sourced fact bullets; `services/categories.md:5` puts mice and rats under "Rodents", while keyword plan holds mice, rats and rodents as separate offerings (framework fixture `phrases/buffalo/run/plan.yaml:6`). |
| `<business>/locations/<office>/{info,services,geo-areas}.md` | records -> keyword, local facts, IA | Office facts and geo-area rows. Current parser reads these files directly (.claude/skills/arch-research-keywords/scripts/keyword-research.ts:323). B has all three files per office. |
| `<business>/facts/gbp-profiles.yaml`, optional `facts/services.yaml`, optional `facts/market.yaml` | business-facts-records (F, merged) -> keyword, IA | Office place id, categories, `office_type`, `read_place`; service aliases and always/never-page exceptions; market model (business-facts-records/brief.md:7). B: none of these three files exist; the same office facts sit as prose bullets in `locations/buffalo-ny/info.md:3`. |
| `<business>/facts/trust.yaml` | trust-facts-record (F) -> wireframe | Confirmed trust items and disclosures by page type (trust-facts-record/brief.md:5). B: absent. |
| `<business>/voc/research.md`; `<business>/facts/local.md`; drafts at `<ws>/deliverables/writing/write-research-voc/*-draft.md` | write-research-voc (C) -> writer, IA fact gate | YAML frontmatter is the record; body is a summary. Local facts method defines this at .claude/skills/write-research-voc/libraries/local-facts.md:76. B holds final and draft copies side by side. |

F2 Keyword run files. One run folder, canonical output `architecture/keywords/phrases.yaml` (.claude/skills/arch-research-keywords/SKILL.md:32).
| File | Writer -> readers | Groups / keywords / volume |
|---|---|---|
| `plan.yaml` (C) | `plan-keywords.ts` -> skill scripts | Offering slugs, record phrases, seeds, offices, geo rows. Shape at keyword-research.ts:124. |
| `ideas-tasks.json`, `volume-tasks.json`, future `geo-volume-tasks-<n>.json` (C/F) | scripts -> DataForSEO integration | Keyword lists per Ads location code. |
| `answers/keyword-ideas-*.json`, `answers/search-volume-*.json`, `answers/manifest-*.json` (C) | integration -> keyword scripts | Only place per-term monthly series, CPC and bids survive. The script parser keeps keyword, code and `search_volume` only (keyword-research.ts:422). |
| `candidates.yaml` (C) | `cut-ideas.ts` -> grouping model | Flat list of term strings. No group, no volume. |
| `groups.yaml` (C; gains `provider` map in keyword-intent-geo) | grouping model, checked by `check-groups.ts` -> `build-phrases.ts` | Keyword groups: offering slug -> term strings, plus `unfit` with reasons (keyword-research.ts:505). No volume. This is the only place group membership is stated once. |
| `phrases.yaml` (C) | `build-phrases.ts` -> competition, IA | Per office: services with `head_term`, head `volume` only, `unknown_volume`, and `terms` as strings sorted by volume; homepage; towns (geo_areas under keyword-intent-geo); `pages: [{page, queries}]` with synthetic keys `home`, `city/<city>/<slug>`, `service/<slug>` (keyword-research.ts:550). Group terms are copied again per office. Volume rank is encoded as list order, not data. |
| `targeted/<office>/` same set (C) | targeted route -> `merge-office.ts` | One office is recomputed, then spliced into the base `phrases.yaml`. |

F3 Competition run files (partly built, worktree). Canonical output `architecture/competition/report.yaml` (arch-extract-competition-data/SKILL.md:28).
| File | Writer -> readers | Data held |
|---|---|---|
| `reads-plan.yaml` | `plan-reads.ts` -> reader loop | Planned reads with id `slug(place)--slug(query)`, query, place, uule, office, page keys, URLs; unread reads with reason (competition-reads.ts:62). |
| `pending/<read-id>.json`, `stop.yaml` | `save-page.ts` -> same loop | Raw page-1 output in transit; CAPTCHA stop. Transient, not evidence. |
| `reads/<read-id>.yaml` | `save-page.ts` -> IA marks, wireframe evidence | Query, place, status, time, page keys, results `{position, page, host, path}` (competition-reads.ts:75). Future: page-1 titles. |
| `report.yaml` | `report-reads.ts` -> IA, operator | Counts and the current reads by id, file and page (competition-reads.ts:339). This is the index that says which read files are evidence. |

F4 IA files. Current IA writes one Markdown tree; the page plan and marks are contracts not yet built.
| File | Writer -> readers | Keywords / sections |
|---|---|---|
| `architecture/ia/<project>.md` (C) | arch-create-ia -> operator, wireframe, audit | Frontmatter plus five-column tree. Last tree column is a quoted keyword string per page. B: the same 701-line file also holds Page Summary, a Keyword Plan in prose, per-page section tables and template section lists (buffalo-exterminators.md:167, 219, 520). Sections therefore live in IA today. |
| `architecture/ia/navigation.md` (C) | IA -> design, dev | Navigation structure. B holds it beside the tree. |
| Page-plan YAML beside the tree (F) | IA -> wireframe, SEO planning, audit | One entry per expanded route: role, locks, upward link, `serp {query, location}`, `office_type`, geo entries (ia-skill-revamp/design.md:11). No filename is named in the contract yet. |
| Competitor marks and title suggestions (F) | IA model -> wireframe-evidence, operator | Marks per saved position (ia-page-detail-drop/brief.md:5); suggestions show at the IA stop. The marks file name and shape are explicitly left to ia-skill-revamp's plan (wireframe-evidence/design.md:120). Suggestion storage is not named either. |

F5 Wireframe and SEO preparation files (F unless noted).
| File | Writer -> readers | Required / prohibited |
|---|---|---|
| Parse list, digests, script index, topic maps, counts; raw `answers/content-parsing-*.json` + manifests | wireframe-evidence scripts -> wireframe skill | Digest, index, topic map and counts shapes are literal at wireframe-evidence/design.md:344. File names and locations are "open for the plan" in the same line. Counts carry `punished`, `inconclusive`, `not_offered` per topic per read. |
| Topic evidence cards beside digests | wireframe page units -> finalize | Per read, topic map plus directive, resolution brief and must-include text (wireframe-skill-revamp/design.md:101). |
| `wireframes/<stem>.md` | wireframe finalize -> writer, design, dev | Required sections: the public section list per stem, format unchanged (wireframe-skill-revamp/brief.md:7). Section ids are existing kebab-case IDs (arch-create-wireframe/kit/contracts.md:29). |
| `wireframes/briefs/<stem>.yaml`, `wireframes/briefs/<stem>/<route-key>.yaml` | finalize script -> write-content prep | Per section: directive, must-include topics, blocks, word ceiling, locks. Page-level `banned_topics[]` with reason and counts; borrowed bans get `borrowed: true` (wireframe-skill-revamp/brief.md:8). This is the only place "prohibited sections" become data, and they are topics, not sections. |
| `wireframes/_section-source-map/<stem>.yaml` | finalize -> brief assembly, shared reader | Section-to-topic traceability. |
| `meta-mapping.md`, `schema-recommendations.md` | SEO planning -> write-content, test-verify | Per page title, meta, H1; schema tied to section ids and facts (seo-planning-narrow/brief.md:5). Machine-read Markdown, parsed by `parseMetaMapping`. No keyword field. |
| Batch unit specs and `manifest.yaml` under `context/architecture/` (C, current wireframe skill) | wireframe prep -> batch workers | Work state, not research evidence (arch-create-wireframe/SKILL.md:132). |

F6 Duplicates and disagreements.
- F6a Keywords exist in five shapes: raw answer rows (JSON), candidates (flat strings), groups (slug -> strings), phrases (strings per office plus head), IA tree cells and page-plan `serp.query`. Only raw answers hold every term's volume. A hand fix in any one copy disagrees with the rest silently.
- F6b Volume meanings differ per place: raw null = no Ads data; phrases `volume` = head term only; grouped volume = collapsed sum (read-scope F4); geo volume = main term at the geo area's own code (F10). Same field name `volume` will mean three different quantities in `phrases.yaml` after keyword-intent-geo.
- F6c Page identity changes mid-pipeline: synthetic page keys (`city/buffalo/ants`) before IA, URL routes (`/services/ant-control/`) after IA, route-keys in brief filenames, read ids built from place plus query. No single join key survives from phrases to briefs. The page plan is the only planned bridge and it has no source-page field yet.
- F6d B's records predate the facts pattern: no `facts/gbp-profiles.yaml`, `facts/services.yaml`, `facts/market.yaml` or `facts/trust.yaml`; categories and read places are prose. The merged keyword skill cannot run on B as it stands. It halts for the records lane first (business-facts-records/brief.md:27).
- F6e B's IA disagrees with the taken read-scope shape: 56 pest-by-town pages and geo pages for all 25 areas including neighbourhoods (buffalo-exterminators.md:167). F10 makes geo pages fact-gated by volume and creates no pest-by-town matrix. This is a decision conflict, not a file conversion.
- F6f No canonical research file carries a schema version or build date. Phrases and reads are strict-parsed with no version field (keyword-research.ts:554, competition-reads.ts:73). Local facts and VOC at least carry `built` dates. Saved Ads answers are reused at $0 on reruns, so volume data can be silently old.

## Patterns that already fit

- P1 Script-owned pure YAML with a strict shape parser in the owning skill's script: phrases, reads, reports. Field-path errors on read; atomic writes. This is the strongest existing pattern for machine-joined data.
- P2 YAML frontmatter as record plus Markdown body, checked by a script: VOC and local facts (check-local-facts.ts:164). Fits sourced facts a human reads. Does not fit per-term tables.
- P3 Create-only business records with one check script: `admin-add-business-records` writes once and halts if the file exists (SKILL.md:70). Fits client facts and operator exceptions. Does not fit recomputed research.
- P4 JSON for vendor data and machine envelopes: DataForSEO answers, integration manifests with task fingerprints and saved-answer reuse, handoff JSON (`$schema: handoff-v1`). Raw evidence should stay exactly as returned.
- P5 Human Markdown deliverable plus YAML sidecar for machine facts: the taken page-plan design (ia-skill-revamp/design.md:11), and stem lists plus brief YAML. Keeps operator reading and script joining separate.
- P6 Named defaults as `{value, source}`: keyword settings YAML (settings.yaml:1) and the planned wireframe defaults JSON (wireframe-evidence/brief.md:12).
- Fit: standardize on P1 for research data that scripts join, P2/P3 for client and outside facts, P4 for raw vendor evidence, P5 for human deliverables. One syntax for everything would fight at least two of these working patterns.

## Material forks for the operator

O1 One research file per project, or one canonical file per phase?
Options: (a) one `research.yaml` holding groups, phrases, reads, sections and bans; (b) per-phase canonical files at fixed paths, each owned by one skill; (c) (b) plus a generated index.
(a) breaks phase ownership: every skill rewrites one file, targeted reruns risk clobbering other phases, raw SERP evidence bloats it, and git diffs stop being reviewable. (c) adds a second source of truth that can disagree with the files it indexes.
Pick (b). Standardize the conventions and the paths (keywords, competition, ia, wireframes under `deliverables/architecture/`), not the file count. `report.yaml` and `phrases.yaml` already act as their phases' indexes.

O2 Where do keyword groups and per-term volume live for downstream readers?
Options: (a) keep groups in `groups.yaml` and volumes only in raw answers; downstream joins them; (b) phrases services carry term objects `{term, provider, volume, unknown_volume}` per office, making `phrases.yaml` self-contained; (c) a new normalized `keywords.yaml` listing each term once with volumes by office.
(a) forces IA to read the keyword run internals, which the title-suggestion volume lookup already needs and no handoff names today. (c) is cleanest as data but adds a file every reader must join and a second writer for group membership.
Pick (b). `groups.yaml` and raw answers stay provenance inside the keyword run. `phrases.yaml` becomes the only file competition and IA read for terms and volumes. Monthly series and bids stay in raw JSON only; downstream never needs them after the collapse.

O3 Join keys from groups to pages to sections.
Options: (a) keep today's string keys throughout (synthetic page keys, slug-built read ids); (b) structured natural keys; (c) generated UUIDs.
(c) kills hand fixing and diff readability. (a) works inside keyword plus competition but breaks at IA, where routes replace page keys.
Pick: offering slug (record filename) and office slug stay canonical. Before IA, keep the existing synthetic page key. The page plan becomes the one bridge: each entry carries `route` plus `source_page` (the synthetic key, where one exists). After IA, route is the page key everywhere, as brief route-keys already assume. Read ids stay computed from place plus query; the competition `report.yaml` index, not a directory scan, says which read is current. Sections keep stem plus existing kebab `section_id` (contracts.md:29). Topics stay normalized text scoped to one read; no global topic taxonomy now.

O4 How are required sections stated?
Options: (a) IA owns section lists per page, as in B today; (b) stem lists own required sections, briefs own per-page required topics; (c) page plan carries section requirements.
(a) is what ia-page-detail-drop deletes because only the old wireframe skill read it. (c) duplicates the stem list one phase earlier, before evidence exists.
Pick (b), which is the taken serp-wireframing shape: a section is required by being in the stem list; a topic is required by `must_include` in the brief; a GBP lock is required by its brief lock entry naming a host section. Trust disclosures stay in `facts/trust.yaml` by page type, enforced by the prep gate.

O5 How are prohibited sections stated and sourced?
Options: (a) a list of prohibited section names per page; (b) banned topics with evidence counts, as contracted; (c) both.
(a) loses the reason. A section is never banned in the abstract; a topic is banned on a page because page 2 holds it and winners do not, or because the client does not offer it.
Pick (b), with the source made explicit per entry: `banned_topics[]` items carry topic, decision (`punished` or `not_offered`), the four counts, and the read id they came from; borrowed bans carry `borrowed: true` with the stem counts; a dropped lock stays a separate `omission_waivers` entry. Client-side prohibitions (not offered, no pricing) belong in records (`facts/services.yaml` exceptions), never as evidence bans.

O6 Hand edits versus script recompute, and where operator fixes live.
Options: (a) allow hand edits to generated files; (b) generated files are never edited, fixes enter as source records or one-run handoff inputs; (c) a durable overrides file per run.
(a) is lost on the next rerun and invisible to checks. (b) loses an accepted title-suggestion pin on a full keyword rerun, since today it exists only as a handoff input and in the merged phrases output.
Pick (b) plus one durable home for operator decisions: `facts/services.yaml` gains the pinned head term per service and office, beside the alias and page exceptions it already holds (business-facts-records/brief.md:8). The keyword targeted route reads it; a full rerun respects it. `groups.yaml`, marks and cards stay model outputs that may be corrected inside one run before the next script step, but are not durable.

O7 Versioning across projects.
Options: (a) no version, strict parsers fail on change; (b) integer `version` on each cross-phase YAML; (c) external JSON schema files as the contract.
(c) duplicates the TypeScript shapes that already are the contract. (a) has already produced one silent break class: `towns` becomes `geo_areas` and old readers fail with a field error that names no migration.
Pick (b) for phrases, reads plan, saved reads, report, marks, page plan, evidence index/counts and briefs. Parsers refuse an unsupported version naming the owning leaf's migration. No version on raw vendor JSON (the API body carries its own) or on frontmatter fact files (they carry `built` and route).

O8 Superseded and stale evidence.
Options: (a) delete replaced reads; (b) keep all read files, index names current ones; (c) archive folder per run.
Pick (b). Reads are paid evidence and the stability comparison already depended on keeping attempt 3 and 7. The rule to state everywhere: readers load reads through `report.yaml`, never by scanning `reads/`. Add `built` (run date) to `phrases.yaml` and `report.yaml` so stale volume and stale reads are visible without opening logs.

## Risks over the work's lifetime

R1 Re-recording cost: keyword-intent-geo already forces fresh keyword, competition and IA recordings. Any format change after it lands forces the same three recordings again, plus spine fixture churn in stages its `stages.json` freezes by hash.
R2 Buffalo's saved reads (attempts 2, 3, 7, in implementation/evidence/) have 80-character paths and no titles. No script can upgrade them. They stay valid only as the stability comparison F9 cites. Any format that required titles on all reads would orphan them as anything else.
R3 Renaming an offering record file changes its slug and breaks groups, phrases, merge history and targeted splices at once. Slugs are load-bearing keys today; a rename is a migration, not an edit.
R4 A pinned head term or a hand-corrected group that lives only in a handoff or a generated file disappears on the next full rerun, with no error. This is live today in the F2 acceptance path.
R5 B needs the records lane before any new phase runs: GBP profiles, market and trust facts do not exist, and its IA embodies pre-read-scope decisions (F6e). The IA spine Buffalo fixture already uses the new record shapes, so fixture success will not prove B can run.
R6 Two skills writing the same fact (writer-found facts to `facts/local.md` under F10, beside the local-facts pass) can split one file's ownership. F10 names no writer-time leaf yet (CHANGES in the leaf drafts flags it as deferred), so today the pass is the only writer. Keep it that way until that leaf exists.

## Leaf contracts that change, and sequencing

- keyword-intent-geo: phrases term objects (O2), `version` and `built` (O7, O8), durable pins read from `facts/services.yaml` (O6). It should wait for this fork's decision. It is the leaf that rewrites `phrases.yaml` and re-records all three keyword fixtures, and it is still at plan stage (state.yaml: `plan.synthesis`). Building it first means paying that re-record twice for O2 alone.
- business-facts-records (merged): `facts/services.yaml` schema gains pinned head terms (O6). Merged leaves cannot reopen, so this rides in keyword-intent-geo or in the same new-leaf pattern the operator approved for it (approvals/read-scope-plan.md:5).
- competition-read-skill: read and report `version` and `built`, report-as-index rule (O7, O8). It is blocked by keyword-intent-geo, so it waits in practice either way. Its branch work is not wasted: the read shape changes are additive fields.
- ia-skill-revamp: page-plan `source_page` bridge and version (O3, O7); marks file name and shape, still open for its plan, should be fixed by this fork instead of invented there.
- ia-page-detail-drop: only through the page-plan and marks shapes above. No independent change.
- wireframe-evidence: file names and locations for parse list, digests, index and counts are open in its contract today (design.md:344). This fork should name them once under the wireframing deliverable dir, in YAML per pattern P1, raw content-parsing answers staying JSON.
- wireframe-skill-revamp: brief banned-topic entries gain explicit source read ids (O5); otherwise its schema already matches this map.
- seo-planning-narrow: no change under my picks. `meta-mapping.md` stays Markdown because `parseMetaMapping` and the templates already own that contract. Converting it to YAML would be format purity buying nothing.
- serp-wireframe-e2e and wireframe-readers-move: no contract change, but both consume the brief schema, so O5 must land before wireframe-skill-revamp records its fixture runs.

Wait or build: keyword-intent-geo waits. The decision is cheap now and expensive after its re-recordings. Everything downstream of it is already blocked behind it, so waiting costs calendar time only on that one leaf.
