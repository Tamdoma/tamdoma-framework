# Data format map: slot D

2026-11-16. Read only. No paid call, no Google load, no env file. Other slots' data-format files not read.

Short forms:
- `KW` = `.claude/skills/arch-research-keywords`. `KR` = `KW/scripts/keyword-research.ts`. `BF` = `.claude/skills/admin-add-business-records/scripts/business-facts.ts`.
- `CR` = `scripts/competition-reads.ts` of the read skill in the competition worktree.
- `WFK` = `.claude/skills/arch-create-wireframe/kit/contracts.md`. `BP` = `.claude/workspaces/website/blueprints/local-business-website.md`.
- Leaves under `issues/open/`: `krs` keyword-research-skill, `kig` keyword-intent-geo, `crs` competition-read-skill, `isr` ia-skill-revamp, `we` wireframe-evidence, `wsr` wireframe-skill-revamp, `spn` seo-planning-narrow. `b` = brief.md, `d` = design.md, `p` = plan.md.
- `CL` = the Buffalo client project's `.spec/`.

## 1. Inventory

### Files per project

| Code | File | Format | Writer | Reader |
|---|---|---|---|---|
| F1 | `shared/business/services/<service>.md`, `locations/<office>/*.md` | Markdown, `## Facts` bullets | records skill, operator | `KR:214` takes the service key from the file name |
| F2 | `shared/business/facts/{gbp-profiles,services,market,trust}.yaml` | YAML, strict check (`BF:82-85`) | records skill | keyword skill, IA |
| F3 | `locations/<office>/geo-areas.md` | Markdown bullets or table, no schema | records skill | `KR:311-323`, local-facts pass, writer |
| F4 | `shared/business/voc/research.md`, `facts/local.md` | Markdown, the frontmatter is the record | model, then a check script | writer, IA (`isr`) |
| F5 | `deliverables/architecture/keywords/` (`BP:762`): `plan.yaml`, `candidates.yaml`, `phrases.yaml` | YAML, shape in `KR` | scripts | scripts, read skill |
| F6 | same folder: `groups.yaml` | YAML | model (`KW/SKILL.md:113`) | `check-groups.ts`, `build-phrases.ts` |
| F7 | same folder: `answers/*.json`, task JSON | DataForSEO JSON | integration | `KR:431-441` |
| F8 | `deliverables/architecture/competition/`: `reads/<id>.yaml` | YAML, `READ_SHAPE` (`CR:76-89`) | `save-page.ts` | IA, wireframe evidence |
| F9 | same folder: `reads-plan.yaml`, `report.yaml`, `stop.yaml` | YAML | scripts | scripts. `report.yaml` has no reader and no parser (`CR:339-350`) |
| F10 | `deliverables/architecture/ia/<project>.md`, `navigation.md` | Markdown, frontmatter, text tree | model | wireframe, SEO, writer |
| F11 | IA page plan (contract, `isr d:11`) | YAML, no file name given | model, script check | wireframe leaves, SEO, writer |
| F12 | IA competitor marks (contract) | shape open (`isr d:388`) | model | `we` |
| F13 | Evidence: parse list, digest, index, topic map, counts (contract) | names and folder open (`we d:344`) | scripts, topic map by model | `wsr` |
| F14 | `wireframes/<stem>.md`, `wireframes/briefs/<stem>.yaml`, `briefs/<stem>/<route-key>.yaml` (contract, `wsr b:7-8`) | Markdown, YAML | model cards, finalize script | writer, checks, design, dev |
| F15 | `meta-mapping.md`, `schema-recommendations.md` (`spn b:7-8`) | Markdown tables | model | checks |

### Where the five things live

| Code | Thing | Today | In the contracts |
|---|---|---|---|
| F16 | Keyword group (service) | Key = record file name (`KR:214`). `groups.yaml` `assignments` (`KR:505`). `phrases.yaml` `offices[].services[]` (`KR:550`). | `kig` adds `provider` to `groups.yaml`. |
| F17 | Keywords | `candidates.yaml` `terms`. `groups.yaml`. `phrases.yaml` `services[].terms`, a plain list. `pages[].queries` (`KR:553`). | Page plan `serp.query`. Read `query`. |
| F18 | Volume | Per term: only in `answers/*.json` (`KR:422`). `phrases.yaml` holds the head term's volume only. | `kig` adds `grouped_volume` and `geo_areas[].volume`. The page plan stores none. |
| F19 | Required sections | Old wireframe skill: tier `[consensus]` per template type (`WFK:48`), `_section-source-map/<stem>.yaml` (`WFK:82-98`). | `must_include[]` per section in the brief (`wsr b:8`). |
| F20 | Prohibited sections | Old wireframe skill: tier `[avoid]` (`WFK:51`). | `banned_topics[]` per page in the brief (`wsr b:8`). Evidence count `punished` (`we d:344`). |

### Duplicates and disagreements

- F21 The head term is stored in up to 8 places: `services[].head_term`, `pages[].queries`, `homepage.term`, `plan.yaml` `head_terms`, the IA tree's keyword cell, page plan `serp.query`, read `query`, the brief's citation. After a one-office merge the hub pages are not recomputed (`KR:657`), so two of them can already disagree.
- F22 One office has two keys. Office entries use the folder name (`buffalo-ny`). Page keys use the city slug (`city/buffalo/ants`). The read planner finds the office by slugifying the city (`CR:160`).
- F23 One service has three field names: `service` (`KR:550`), `slug` (`kig d:323`), `offering/<service>` in page keys.
- F24 A page has three keys: the phrases page key, the IA route, the wireframe `stem` plus `route-key`. No file stores the link from a page plan entry to its read id. It can only be rebuilt from `serp.query` and `serp.location`.
- F25 Required and prohibited have three vocabularies: `[consensus]`/`[avoid]`, `must_include`/`banned_topics`, and the operator's "required sections"/"prohibited sections". The operator's words are in no file.
- F26 Unknown keys: business records refuse them (`BF:82-85`). Keyword and read files let them pass silently (`KR:71-72`). A typo in a key is dropped without an error.
- F27 No research file has a version field. State files use `_schema_version`.
- F28 `CL` has no keyword file, no saved read and no wireframe. Its IA is the old form: a text tree with one keyword per page and no volume, 113 pages. Its town lists disagree: 26 `geo-areas.md` bullets, 28 places in `facts/local.md`.
- F29 Read data is copied: `id, query, place, uule, pages` are in `reads-plan.yaml` and in each read file (`CR:322-332`).

## 2. Patterns to reuse

| Code | Pattern | Where | Fits |
|---|---|---|---|
| P1 | Plain YAML, shape declared in the script, written whole by a script | `KR:42-73`, `CR:62-89` | Every script-written research file. My pick for all of F5-F14. |
| P2 | Operator record with allowed keys and a check script with error codes | `BF:58-85`, `check-business-facts.ts` | Every operator fix (see D4). |
| P3 | `{value, source}` settings | `KW/data/settings.yaml:1` | Limits and bands. Already used. |
| P4 | Frontmatter as the record | `voc/research.md`, `facts/local.md` | Not for these files. `facts/local.md` in `CL` has 3,701 lines of frontmatter. |
| P5 | JSON Schema with `writeYamlAtomic` | `_shared/libraries/atomic-write/index.ts:37` | Not here. It would be a second schema style beside P1 in the same skills. |

One change to P1: make `object` refuse unknown keys, as P2 does (F26).

## 3. Forks for the operator

- D1 One file or one file per phase.
  - O1 One project file. Four skills then rewrite each other's data, and a failed phase can damage finished work.
  - O2 One file per phase, one owner each, joined by shared keys, each fact stored once. Pick. It is today's layout with the copies removed.
  - O3 O2 plus a generated combined table. A new file kind with no reader. Rejected.
- D2 Keys.
  - O1 Keep parsing page strings (`CR:160`). Breaks when a city or service slug changes form.
  - O2 Four keys, one field name each, stored on every entry that needs them: `service` (record file name), `office` (folder name), `page` (IA route once IA has run), `read` (read id). Page entries in `phrases.yaml` gain `office` and `service`. Page plan entries gain `service`, `office`, `read`. Pick.
  - The service key is not the URL slug. In `CL` the record is `ants.md`. No reader may build a URL from it.
- D3 Where volume lives.
  - O1 Only in `answers/*.json` (today). Nobody can read or fix it, and every new reader depends on the vendor's JSON.
  - O2 On each term in `phrases.yaml`: `terms: [{term, volume}]`. Pick. A script fills it from the answers on every build, so it cannot drift.
  - O3 In the page plan too. A second copy. Rejected. The page plan points to `service` and `office`.
- D4 Hand edits or script recompute.
  - O1 Edit output files by hand. A rerun overwrites them (`KR:83-87`, `KW/SKILL.md:113`), and the 8 copies in F21 drift.
  - O2 Two kinds of file. Sources: operator records, API answers, saved reads, model answers (`groups.yaml`, IA marks, topic map, cards). Derived: everything a script builds from sources. A fix goes into a source, then the scripts rebuild at $0. Pick.
  - Gap under O2: a pinned head term is a handoff input (`kig d:323`). A full rerun loses it. Pick: store accepted pins in the operator record `facts/services.yaml`, beside `aliases` (`BF:18`).
  - Gap under O2: a hand fix in `groups.yaml` is lost when the model regroups. Today's durable route is `aliases`.
- D5 How required and prohibited are stated and sourced.
  - O1 Keep `must_include` and `banned_topics`. Costs nothing. The operator's words stay out of the files.
  - O2 Name them `required` and `prohibited` in the brief, same item shape for both: `{topic, reason, reads, counts, borrowed}`. The `topic` key is the same string in topic map, counts, cards and brief. Pick. `wsr` and `we` are unbuilt, so the rename is free now.
  - Open in both: no contract says where the operator's own required or prohibited section goes. A finalize rerun rebuilds briefs (`wsr b:27`). By D4 it belongs in a record.
- D6 Versions across projects.
  - O1 No version field. Derived files are rebuilt, and a strict check refuses an old shape with a rerun hint (`spn d:200` already plans this). Source shapes only gain optional fields. Pick.
  - O2 `_schema_version` in every file. Readers then branch per version.
  - O3 Migration scripts. A new mechanism.
- D7 Open shapes to settle in this fork: IA marks (`isr d:388`) and evidence file names and folder (`we d:344`). Pick: marks keyed by `read` and `position`. Evidence in its own folder under `deliverables/architecture/`.

## 4. Pitfalls over time

- R1 Hand edits lost on rerun: `phrases.yaml`, `groups.yaml`, briefs. Covered by D4.
- R2 Operator decisions sit inside a deliverable. The `CL` IA holds a decision table (`Code | Decision | Why | Cost accepted`). A new IA run replaces the file. They must move to records first.
- R3 `CL` reruns keyword research, reads and IA from the start. Its old IA keywords will not match the new phrases, and the plan check refuses a `serp.query` that is not among the row's phrases (`isr d:11`).
- R4 Saved Buffalo reads lack `office` and `titles`. They must stay readable as history, so new read fields are optional (D6).
- R5 A read file's own `pages` list is frozen at read time (F29). After a pin or a merge it is stale. Readers must join through `reads-plan.yaml`.
- R6 Recorded keyword runs: the replay requires `plan.yaml` and `candidates.yaml` to equal the recordings. Any key rename there forces a paid re-record. Changes to `phrases.yaml` alone do not.
- R7 Renaming a service record file changes the key everywhere. `groups.yaml` then fails `GROUPS_INVALID` (`KR:515`). That failure is correct. Keep it.
- R8 Place names are written by three parsers: `KR`, the local-facts model, the IA. `CL` already shows 26 against 28 (F28).
- R9 Leaves already built: `krs` is merged, `crs` is partly built. D2 and D3 change `phrases.yaml`, which `CR` reads (`plan-reads.ts:19`).

## 5. Contracts that change

| Code | Leaf | Change |
|---|---|---|
| C1 | `kig` | Volume on each term (D3). `office` and `service` on page entries (D2). Unknown keys refused (F26). Pins stored in the record (D4). One name, `service`, not `slug` (F23). |
| C2 | `crs` | Reads the new page fields, no string parsing. New read fields optional (R4). `report.yaml` gets a shape or goes. |
| C3 | `isr`, ia-page-detail-drop | Page plan file name. `service`, `office`, `read` on entries. Marks shape (D7). |
| C4 | `we` | File names and folder (D7). `topic` key (D5). |
| C5 | `wsr` | `required` and `prohibited` (D5). Home for operator overrides. |
| C6 | `spn`, wireframe-readers-move | Key names only. |

Should `kig` wait: yes, but only for D2 and D4. Those touch `plan.yaml` and `groups.yaml`, which the recorded runs pin (R6), and `kig` has 6 paid runs and $5. D3, D5, D6 and D7 do not touch recorded files, so `kig` need not wait for them.

## Not checked by me

Leaf line references for `isr`, `we`, `spn` and `kig d:323` come from a Haiku map. I spot-checked `KR:78, 214, 550, 553`, `KW/SKILL.md:113`, `BP:762`, `WFK:44-98`, `wsr b:8` and the leaf states.

## Most important

D4 decides the rest. If fixes go into sources and scripts rebuild the derived files, then D1, D3 and D6 follow, and nothing needs a version or a migration. `kig` should wait for D2 and D4 only.
