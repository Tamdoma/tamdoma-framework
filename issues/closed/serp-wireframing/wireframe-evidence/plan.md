---
slug: wireframe-evidence
phase: plan.synthesis
slot: A
base: ca2bd08a5d7b90a266f184d1098908537e977ece
written: 2026-11-17
run: serial-solo
---

# Plan: wireframe-evidence

Deterministic Bun scripts turn the saved Google reads and IA competitor marks into a capped parse list, content-parsing digests, per-read usable counts and per-topic counts. No model runs. The only outside stage is DataForSEO `content-parsing`, recorded once per fixture and replayed.

## Read first

1. `docs/reference-index.md` (IA spine line), `.claude/hooks/tests/fixtures/ia-spine/README.md` (stages 1-4: inputs, recordings, restart boundaries).
2. `.claude/hooks/tests/ia-spine.test.ts`: helpers `run`, `tempDir`, `readYaml` (lines 1-130), stage 4 constants and `IA_CASES` (2163-2235), stage table test (211-219).
3. `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: `readMarks` (130-144, private today), `MarkClass`, `readPagePlan`, `runIaCli`.
4. `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`: `readReport`, `readSavedRead`, `SavedRead`/`SavedResult` (host without `www.`, pathname only, `page`, `position`).
5. `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: shape library (`object` strict, `openObject` for vendor JSON, `list`, `num`, `text`, `optional`), `setting` (111, private), `offerings()` (259), `readSettings`, `ROUTES`, `runCli`, `toYaml`, `writeAtomic`, `slugify`.
6. `.claude/skills/admin-add-business-records/scripts/business-facts.ts`: `readServicesFacts` (`always_page`, `never_page`, `aliases`).
7. `integrations/dataforseo/shared.ts`: `fingerprintTask` (140), `runPaidBatch` reuse by `content-parsing-<fingerprint>.json` (393-402), manifest rows (`state`, `task_status`), duplicate-fingerprint refusal (296-303). `integrations/_internal/profiles.ts:56-59` (ambient env overrides the `.env` file).
8. `integrations/tests/fixtures/dataforseo/content-parsing-live.json`: response shape `tasks[0].result[0].items[0].{status_code, page_content.main_topic[].{h_title, level, primary_content[].text, table_content}}`.
9. `learnings/LESSONS.md`: 2026-10-22 derived test expectations (expected values computed independently of the checker), 2026-09-28 container-level dedup set, 2026-11-12 changed output breaks a sibling test (run the whole spine file once at the end), 2026-11-05 must-fail fixture verified on the real parser.

Gap: `docs/reference-index.md` has no entry for DataForSEO content-parsing beyond `integrations/docs/README.md`. The P28 Cloudflare raw response is gone (it lived in a chart scratchpad).

## Decisions

- D1 One library `arch-create-wireframe/scripts/wireframe-evidence.ts` holds shapes, the defaults reader, parse list, digest, usable counts and topic counts as pure functions. Four thin CLIs call it: `build-parse-list.ts`, `build-digests.ts`, `count-topics.ts`, `check-evidence.ts`. Errors are one `WireframeEvidenceError(code, detail)`; every file-shape refusal ends `; rerun wireframe evidence`. CLIs use `runCli` plus a catch of this error and the reused errors (`IaPlanError`, `CompetitionReadsError`, `BusinessFactsError`): exit 1 `<script>: <CODE>: <detail>`, exit 2 on usage.
- D2 Reuse, not copy: export `readMarks` from `ia-plan.ts` and `setting` from `keyword-research.ts` (one `export` word each, no behavior change). `readMarks` already refuses a saved position with no mark as `MARKS_INVALID ... <read>#<position> has no mark`, which names the read (criterion 2). Real competitor = class `competitor` (as `competitorIndexes` in `ia-plan.ts`).
- D3 Paths. CLIs take `--deliverables <dir> --project <name>` and write only to `evidenceDir(deliverables, project) = <deliverables>/architecture/evidence/<project>/`. The skill passes `/.spec/workspaces/<ws>/deliverables`. Raw responses are saved by the integration into the same folder (`--out` = that folder).
- D4 Files (answers "exact file names are open for the plan"):
  - `parse-list.yaml`: `{reads: [read id], pages: [{id, url}], index: [{id, read, position, mark}]}`. `reads` = the ok reads the plan names, in report order. `pages` = each URL once. `index` = the design's literal script index, one entry per read and position. URL and reference are each stated once.
  - `content-parsing-tasks.json`: `[{url}]` in `pages` order, the integration `--input`.
  - `content-parsing-<id>.json` and `manifest-*.json`: written by the integration, open vendor JSON.
  - `digests.yaml`: `{digests: [{id, headings: [{id, text, level, words}], excerpt, flags: {question, steps, table, price}, usable}]}` sorted by id. The model reads only this file.
  - `reads.yaml`: `{reads: [{read, usable_page1, usable_page2, thin}]}` in parse-list read order. The prep gate of wireframe-skill-revamp maps thin reads to pages.
  - `counts.yaml`: `{reads: [{read, topics: [{topic, usable_page1, usable_page2, winners_with, page2_with, punished, inconclusive, not_offered}]}]}` in topic-map order.
  - Topic map input (written later by page units, hand-written here): `{topics: [{read, topic, heading_ids: [..], service?}]}`.
- D5 Page id = `fingerprintTask({url}, 'on_page/content_parsing/live')` imported from `integrations/dataforseo/shared.ts`. The task holds only `url`, so the id is a URL fingerprint (K4') and equals the stem of the integration's response file, so no id map exists. URL = `https://<host><path>` from the saved result.
- D6 Parse list. For each ok read the scope plan names (`--plan`, page-plan shape, read through `readPagePlan`), in report order: page-1 results (`position <= 10`, checked equal to saved `page` on all fixtures) marked `competitor` in position order, first `parse_cap_page1`; page-2 likewise with `parse_cap_page2`. Each competitor-marked position past a cap prints `OMITTED <read> position <n> <url>` (the run log line; the skill copies stdout into its log). Dedup is one set across all reads of the run before the tasks file is written, so `runPaidBatch` never sees a fingerprint twice. A plan read absent from `report.yaml` is refused `READ_NOT_IN_REPORT`. A failed read prints `NOT_PARSED <read> failed` and is left out. Marks are read for every current read before anything is written; a refusal writes no file.
- D7 Scope input. The product passes the IA `page-plan.yaml`. The fixtures pass a committed cut in the same shape (`routes: [...]`): `evidence/buffalo/scope.yaml` holds every page-plan entry whose `reads` holds a Buffalo-office read (reads-plan `office: buffalo-ny`: home, office page, 16 geo pages, 10 service hubs, 10 city service pages), plus every entry with no `reads` whose page is in a reads-plan `unread` entry at the Buffalo place (`city/buffalo/flies`, `city/buffalo/ticks`, `service/flies`, `service/ticks`): 42 entries. Geo and unread entries add no request (dedup by read). The cut is `cutScope(plan, readsPlan, readIds, unreadPlace | null)` in the new fixture script `fixtures/ia-spine/scripts/cut-scope.ts`, which writes the file and is imported by the test. National and e-commerce cuts hold the entries of one read each: `united-states--payroll-services-for-small-business` (6 competitors page 1, 5 page 2) and `united-states--sencha-green-tea` (5 and 6), no unread place.
- D8 Digest. From `tasks[0].result[0].items[0]` (each level nullable, vendor keys ignored via `openObject`): one heading per `page_content.main_topic[]` entry, `{id: "<page id>.<n>" (1-based), text: h_title, level, words: word count of primary_content texts}`. `excerpt` = joined primary_content text of main_topic, cut to `excerpt_chars`. Flags: `question` = a heading ends in `?` or starts with what/how/why/when/where/who/which/can/do/does/is/are/should/will; `steps` = a heading matches `\bstep\b` or starts with a number and `.`/`)`; `table` = any main_topic `table_content` non-empty; `price` = `$` followed by a digit in headings or primary text. `usable` = item `status_code` 200-299 and at least one heading with words > 0. No word floor, so no new unsourced threshold.
- D9 Fetch results. A page with a saved response is digested from it. A page with no response whose latest manifest row is `failed` with a vendor `task_status` gets `usable: false` with no headings (the vendor could not fetch it). A page with no response and no such row is refused `RESPONSE_MISSING`, naming id and URL and the fetch command to rerun (reuse makes the rerun pay only the missing pages).
- D10 Usable counts per read: distinct usable page ids among that read's index entries with position 1-10 (`usable_page1`) and 11-20 (`usable_page2`). `thin` = `usable_page1 < thin_min_usable_page1`; `build-digests` prints `THIN <read> <usable_page1> usable page-1 pages, below <min>` per thin read. A read with no competitors is listed with 0 and thin.
- D11 Topic counts per topic of read R: `winners_with` / `page2_with` = usable pages of R on that side holding at least one of the topic's headings, side taken from R's own index position (a page shared by two reads counts on each read's own side). `punished` = both sides >= `punish_min_usable_side`, `winners_with == 0`, `page2_with / usable_page2 >= punish_page2_share` (division keeps 3/5 = 0.6 exact). `inconclusive` = either side < `punish_min_usable_side`. Every count sits beside its denominator in the same object. Refusals `TOPIC_MAP_INVALID`: a read not in the parse list, a heading id not in the digests, a heading whose page is not indexed under that read, a topic named twice for one read, an unknown key.
- D12 `not_offered` = the entry has `service` and it matches neither a record offering nor a `never_page` entry. Offerings come from `offerings(business, route, readSettings(), readServicesFacts(business), [])`; a service matches when its lowercase text equals an offering's `name`, a seed (record phrase plus `facts/services.yaml` aliases) or its slug equals the offering `service`; `never_page` entries (and their aliases) match the same way. An entry with no `service` names no service and is never `not_offered`. `count-topics` takes `--business <dir> --route <local|national|ecommerce>`. Note for review: the design's literal topic-map input is `{read, topic, heading_ids[]}`, which has no carrier for "the topic's service" that the brief and design both require for `not_offered`; this plan adds one optional key `service` rather than guessing a service from topic text (which would mark "Pricing" as not offered).
- D13 Defaults `arch-create-wireframe/data/wireframe-defaults.json`, every key `{value, source}` via `setting`: `parse_cap_page1` 8, `parse_cap_page2` 8 (design grant fit "at most 8 per side"), `punish_min_usable_side` 5 and `punish_page2_share` 0.6 (forks/evidence.md Q3), `excerpt_chars` 300 (S10 capped digests; 16 pages x 300 characters keeps a read's excerpts near 5,000 characters), `thin_min_usable_page1` 3. Its source names the IA thin bar (`merge_bands.thin_real_competitors_below` 3) and lists each Buffalo read id with its recorded usable page-1 count, written after the Buffalo recording. Every CLI reads the file through `readDefaults(file)`, which refuses a per-side cap below `punish_min_usable_side` (`DEFAULTS_INVALID`, naming both keys) before any output. CLIs take optional `--defaults <file>`, default the skill file.
- D14 `check-evidence.ts --deliverables --project` reads every evidence YAML present (`parse-list.yaml` required; `digests.yaml`, `reads.yaml`, `counts.yaml` when present) with its strict reader and prints `OK <file>` per file. It is the reader that proves criterion 8 for the two files no other CLI reads, and the reader the wireframe gate will call.
- D15 Recording. Per case, from a clean committed worktree: `build-parse-list.ts` on the committed scope into a scratch deliverables folder, then `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env integrations/_runner.ts dataforseo content-parsing --input <evidence>/content-parsing-tasks.json --out <evidence> --max-cost 0.05` under `akrogon run-check`, then copy the evidence folder to `fixtures/ia-spine/evidence/<case>/` with `meta.json` (`command`, `source_revision`, `recorded_at` UTC, `requests`, `spent`, manifest names). The README documents the three commands; no capture driver.
- D16 Spine stage 5 `evidence`, mode `real`, appended to `ia-spine.test.ts` with tests tagged `[we-cN]`. It spawns the CLIs (never imports product code, so the file loads while scripts are missing) on committed fixtures and on hand inputs built in the test, and compares parsed YAML with committed outputs.
- D17 Locks for a service with no record offering (K12' run-log conflict) belong to the wireframe skill leaf: this leaf exposes `not_offered` and the offerings match, nothing about locks.
- D18 Design "Open for the plan" items: K6' nesting belongs to wireframe-readers-move (not this leaf's surface); the marks shape is the landed `competitors.yaml` `marks: [{read, position, class}]`; file names are D4.

Brief/design conflict notes for review: the brief says marks cover "every saved position 1-20"; the landed marks cover every saved position, and saved positions skip some ranks (often 10, 20). `readMarks` checks every saved position, which is what criterion 2 needs. D12 above.

## Interfaces

```ts
// wireframe-evidence.ts
export class WireframeEvidenceError extends Error { constructor(readonly code: WireframeEvidenceCode, readonly detail: string) }
export type WireframeEvidenceCode = 'EVIDENCE_INVALID' | 'DEFAULTS_INVALID' | 'READ_NOT_IN_REPORT' | 'RESPONSE_MISSING' | 'TOPIC_MAP_INVALID';
export const DEFAULTS_FILE: string;               // ../data/wireframe-defaults.json
export function readDefaults(file?: string): Defaults;
export const evidenceDir: (deliverables: string, project: string) => string;
export function buildParseList(plan: PlanEntry[], competition: string, marks: string, defaults: Defaults): { list: ParseList; omitted: Omitted[]; notParsed: string[] };
export function digestPage(id: string, response: Yaml | null, failed: boolean, defaults: Defaults): Digest;
export function readCounts(list: ParseList, digests: Digest[], defaults: Defaults): ReadCounts[];
export function countTopics(list: ParseList, digests: Digest[], topics: TopicEntry[], offered: (service: string) => boolean, defaults: Defaults): TopicCounts;
export function offeredMatcher(business: string, route: Route): (service: string) => boolean;
export const readParseList, readDigests, readReadCounts, readTopicCounts, readTopicMap: (file: string) => ...;  // strict, `; rerun wireframe evidence`
```

CLIs:

```text
build-parse-list.ts --plan <page-plan.yaml> --competition <reads run dir> --marks <competitors.yaml> --deliverables <dir> --project <name> [--defaults <json>]
build-digests.ts    --deliverables <dir> --project <name> [--defaults <json>]
count-topics.ts     --deliverables <dir> --project <name> --topics <topic-map.yaml> --business <dir> --route <local|national|ecommerce> [--defaults <json>]
check-evidence.ts   --deliverables <dir> --project <name>
fixtures/ia-spine/scripts/cut-scope.ts --case buffalo|national|ecommerce   (writes evidence/<case>/scope.yaml)
```

## Waves

Every unit edits or depends on `wireframe-evidence.ts`, and U2 needs U1's parse lists before it can record, so every wave holds one unit: serial-solo, A implements with no workers.

- Wave 1, U1 parse list. Owns `scripts/wireframe-evidence.ts` (defaults, shapes, parse list), `scripts/build-parse-list.ts`, `data/wireframe-defaults.json` (thin value 3, source completed in U3), the `export` words in `ia-plan.ts` and `keyword-research.ts`, `fixtures/ia-spine/evidence/<case>/scope.yaml` via `cut-scope.ts`. Criteria 1, 2, 5 (caps and refusal), 6a. First: none.
- Wave 2, U2 record and digest. Owns the three recordings under `fixtures/ia-spine/evidence/<case>/`, `scripts/build-digests.ts`, digest and usable-count code in the library, `digests.yaml`, `reads.yaml`, `meta.json`. Shared test resource: the DataForSEO account under grants[0]. Criteria 3, 6 (digests), 8 (vendor keys). First: U1.
- Wave 3, U3 counts and check. Owns `scripts/count-topics.ts`, `scripts/check-evidence.ts`, topic-count code, hand `topic-map.yaml` and `counts.yaml` per case, the thin source in the defaults file. Criteria 4, 5 (thin source, value changes), 6 (counts), 8 (paths, unknown keys). First: U2.
- Wave 4, U4 spine docs. Owns `stages.json` row 5, `fixtures/ia-spine/README.md` stage 5 section, the stage 5 bullet in the test header comment. Criterion 7. First: U3.

Docs: `fixtures/ia-spine/README.md` gains a stage 5 section (inputs, recording commands, restart boundary, re-record triggers). No agent doc changes: `arch-create-wireframe/SKILL.md` wiring belongs to wireframe-skill-revamp.

## Grant use

grants[0]: content-parsing through `bun run integration dataforseo content-parsing`, bound at most $0.60 and 600 requests for this leaf, every request reaching the paid endpoint counted. Prior use from this leaf's earlier artifacts (brief, design, readiness, state): none recorded, so 0 requests, $0. Plan expects 65 (Buffalo) + 11 (national) + 11 (e-commerce) = 87 unique URLs, about $0.013 at $0.00015 per page. Count lines are written in `implementation/report.md` before each launch: `grants[0] | bound $0.60 / 600 requests | so far <n> requests $<x> | unit request`, completed with outcome, manifest name and cost. Stop line: no URL outside a parse list built from the fixtures' marked reads.

Restart boundaries: a case; inside a case, a page. Rerunning the same fetch command with the same `--out` reuses every saved response at $0 and pays only the missing pages.

## Criteria, observations and tests

All proof commands run from the worktree through `akrogon run-check --name <label> -- <cmd>`. Stage command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t '<tag>'`. Size of every stage-5 test: seconds. Rerun trigger for every replay: a change to the stage-5 scripts, the defaults file, the committed reads, marks, page plan or scope.

Outside stage (standing-design recorded-output rule): DataForSEO content-parsing. Model-facing inputs: none. Recording: `fixtures/ia-spine/evidence/<case>/content-parsing-<id>.json` and `manifest-*.json`. Real consumers that replay it: `build-digests.ts` in `[we-c3]`, `[we-c6]`, `[we-c7]` and the real integration command in `[we-c3]` (reuse at $0 with placeholder credentials). Re-record only when a case's `parse-list.yaml` changes (marks, reads, caps, scope).

### 1. Buffalo parse list `[we-c1]`

- Boundary: `build-parse-list.ts` on `evidence/buffalo/scope.yaml`, `reads/buffalo/run`, `ia/buffalo/run/competitors.yaml`.
- Before: no evidence folder. After: `parse-list.yaml` and `content-parsing-tasks.json` under `<deliverables>/architecture/evidence/buffalo/`; stdout OMITTED lines.
- Catches: a read over the cap, a lost reference, a URL sent twice, an omission not logged, a non-competitor parsed.
- Expected values computed in the test from the saved reads and marks, not from script output: per read and side the first 8 `competitor` positions, 11 reads, 94 references, unique URLs and ids by `fingerprintTask`. The mouse read's ninth page-2 competitor is the one OMITTED line.
- Conditions: (a) each URL once across all reads, with every reference kept: D6 one set per run; case: the URLs shared between Buffalo reads (94 references, fewer unique pages) each appear once in `pages` and every `(read, position)` is in `index`. (b) cap per side, not per read: case: a read with 9 page-2 competitors keeps 8 page-2 pages and all its page-1 pages. (c) the run log names only capped competitor ranks: case: OMITTED set equals the computed set exactly. (d) the tasks file matches `pages` order with only `url` keys (no duplicate fingerprint can reach `runPaidBatch`).

### 2. Unmarked position refused `[we-c2]`

- Boundary: `build-parse-list.ts` with a temp copy of the Buffalo marks missing one mark of a read in scope.
- Before: marks file with one saved position unmarked. After: exit 1, stderr `MARKS_INVALID` naming that read id; no file in the evidence folder.
- Catches: a narrower marks shape passing silently, a partial parse list written before the refusal.
- Condition: the refusal happens before any write (D6): case asserts the evidence folder holds no file.

### 3. Recorded digests `[we-c3]`

- Boundary: `build-digests.ts` on the committed Buffalo responses; the real integration command replaying them.
- Before: parse list plus raw responses. After: `digests.yaml` and `reads.yaml` equal to the committed files; every digest has the D4 fields; ids equal `fingerprintTask({url})` of the parse-list URLs and are sorted; no key named `position`, `mark` or `read` anywhere in `digests.yaml`; reuse run prints `reused` equal to the page count, `answered` 0, `spent` 0.
- No-main-content case: a recorded response with empty main content if the Buffalo batch has one, plus copies of a recorded response with `main_topic: []` and with `items: null`, each `usable: false`.
- Catches: status-20000 pages counted usable with no content, rank leaking to the model, a recording that does not cover the parse list.
- Conditions: (a) `usable` from content, not from status: case: the empty copies. (b) a missing response is refused, not digested as unusable: case: delete one response, expect `RESPONSE_MISSING` naming its URL. (c) a vendor-failed page is unusable, not missing: case: a manifest row `failed` with `task_status` and no response gives `usable: false`. (d) the committed manifests answer every parse-list page exactly once.
- Size: seconds (replay). Recording: minutes.

### 4. Topic count thresholds `[we-c4]`

- Boundary: `count-topics.ts` on hand inputs written in a temp deliverables folder: reads A and B, a hand business folder (`services/bed-bugs.md`, `services/mice.md`, `facts/services.yaml` with `never_page: [ticks]`, `aliases: {bed-bugs: [bedbug]}`), route `local`.
- Inputs: A has 5 usable page-1 pages plus 1 unusable, 5 usable page-2 pages plus 1 unusable; B has 4 usable page-1 pages (one is A's page-2 page b1 at B position 4) and 5 usable page-2 pages.
- Known-good map, expected counts:
  - A `pricing` on b1-b3 plus headings of both unusable pages: winners 0/5, page-2 3/5, `punished` true, `inconclusive` false.
  - A `guarantee` on a1 and b1-b5: winners 1/5, `punished` false.
  - A `same-day` on b1-b2: page-2 2/5, `punished` false.
  - B `pricing` on b1: winners 1/4, page-2 0/5, `inconclusive` true, `punished` false.
  - A `termites` service `termite control`: `not_offered` true; `bedbug heat` service `bedbug` (alias): false; `tick spray` service `ticks` (`never_page`, no record): false; `bed bug info` service `Bed Bugs` (record name): false; `faq` with no service: false.
- Known-bad maps, refused `TOPIC_MAP_INVALID` naming read and heading: an A topic citing B's page d1; an unknown heading id; one unknown key (also names wireframe evidence).
- Conditions: (a) unusable pages never count: the unusable headings in A `pricing`. (b) side from the read's own position: b1 counts as page 2 in A and page 1 in B. (c) per-read denominators do not carry between reads (A 5/5, B 4/5 in one run). (d) exact boundary 3/5 = 0.6 punished, 2/5 not.

### 5. Defaults `[we-c5]`

- Boundary: the CLIs with `--defaults <temp copy>`; the committed defaults file.
- Observations: every key has `value` and non-blank `source`; `parse_cap_page2` 7 adds the cockroach and mosquito eighth page-2 competitors to OMITTED; `parse_cap_page1` 4 or `parse_cap_page2` 4 refused `DEFAULTS_INVALID` naming the key and `punish_min_usable_side`, no file written; `punish_min_usable_side` 6 turns A `pricing` to `inconclusive`; `punish_page2_share` 0.7 turns it unpunished; `thin_min_usable_page1` raised above a read's count adds its THIN line; `excerpt_chars` 50 caps every excerpt at 50; the committed `thin_min_usable_page1.source` contains `<read id> <n>` for each Buffalo read, with `n` computed in the test from the committed parse list and digests.
- Condition: values are read from the file on every run: each change above changes output on the same inputs.

### 6. Synthetic fixtures `[we-c6]`

- Boundary: all four CLIs on `evidence/national/` and `evidence/ecommerce/` (one read each, one recorded batch each, hand topic map on real heading ids).
- After: parse list, digests, reads and counts equal the committed files; counts hold at least one topic per read.

### 6a. Buffalo scope `[we-c6a]`

- Boundary: committed `evidence/buffalo/scope.yaml` against `cutScope` on `ia/buffalo/run/page-plan.yaml` and `reads/buffalo/run/reads-plan.yaml`.
- After: equal; independent checks from the page plan: 42 entries, every Buffalo-office read is present, the 16 `buffalo-ny` geo pages each hold the Buffalo home read, the 4 unread Buffalo-place pages have no `reads`, and the scope's parse list makes no request for geo or unread pages (pages count equals the URL count of the 11 reads).

### 7. Spine stage `[we-c7]`

- Boundary: `stages.json` row 5 and the stage-5 tests on Buffalo, national and e-commerce.
- After: row `{n: 5, name: evidence, mode: real}` with provenance naming the recordings; `[we-c1]`-`[we-c8]` pass.
- Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'we-c'`. Regression only, not a criterion proof: the whole file once before implement ends.

### 8. Location, strict keys, open vendor JSON `[we-c8]`

- Boundary: CLIs with `--deliverables <tmp> --project p`; `check-evidence.ts`; `build-digests.ts` on a vendor-extended copy.
- After: every YAML lands in `<tmp>/architecture/evidence/p/` and nothing else is written under `<tmp>`; for each of `parse-list.yaml`, `digests.yaml`, `reads.yaml`, `counts.yaml` a copy with one unknown key makes `check-evidence.ts` exit 1 naming the file, the key and `wireframe evidence`; a recorded response with extra keys at top, task, item, `page_content` and a `main_topic` entry digests identically.

Each test above is shown red at planning before any product code; outputs below.

## Red at planning

Command: `akrogon run-check --name we-red -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'we-c'`. Result: 0 pass, 10 fail, exit 1. Log: `implementation/check-we-red-1794898829727-3678570.log`; capture `implementation/capture-we-red-12b923c5-ca62-4335-907e-fa1e482180e3-{out,err}.log`. `hooks:typecheck` and `hooks:typecheck:state-fixtures` pass with the new tests.

Every case is red because the behavior is missing (no script, defaults file, recording or stage row exists at the base), so no temporary edit was needed. The deliberate-break evidence for each condition is owed at implement: each condition case below is shown red by a temporary product edit, discarded, with the output in `implementation/report.md`.

- `[we-c1]` criterion 1, conditions 1a-1d: `Module not found ".../arch-create-wireframe/scripts/build-parse-list.ts"`. Break at implement: dedup per read instead of per run (1a), one cap per read (1b), omit the OMITTED print (1c).
- `[we-c2]` criterion 2: `expect(received).toContain(expected)`, stderr `Module not found ... build-parse-list.ts`. Break: write the tasks file before reading marks.
- `[we-c3]` criterion 3, condition 3d: `ENOENT ... fixtures/ia-spine/evidence/buffalo`. Break: emit `position` in a digest; drop one response from the recording.
- `[we-c3a]` criterion 3, conditions 3a-3c: `ENOENT ... evidence/buffalo/digests.yaml`. Break: `usable` from status only (3a); digest a missing response as unusable (3b); refuse a vendor-failed row (3c).
- `[we-c4]` criterion 4, conditions 4a-4d: `Module not found ... count-topics.ts`. Break: count unusable pages (4a); side from the page's first index entry (4b); denominators from all reads (4c); `>` instead of `>=` on the share (4d).
- `[we-c5]` criterion 5: `ENOENT ... arch-create-wireframe/data/wireframe-defaults.json`. Break: hard-code the page-2 cap.
- `[we-c6]` criterion 6: `ENOENT ... evidence/national`.
- `[we-c6a]` criterion 6a: `ENOENT ... evidence/buffalo/scope.yaml`. The cut itself was checked on the real fixtures at planning: Buffalo 42 routes, 11 reads, 16 geo pages, read-less pages `service/flies, city/buffalo/flies, service/ticks, city/buffalo/ticks`, 94 references, one omitted rank (mouse); at page-2 cap 7, 91 references and 4 omitted (cockroach, mouse twice, mosquito); national 2 routes and e-commerce 1 route, 1 read and 11 references each.
- `[we-c7]` criterion 7: `toMatchObject ... received value must be a non-null object` (`stages[4]` absent).
- `[we-c8]` criterion 8: `ENOENT ... evidence/national`. Break: accept unknown keys in `readCounts`.

Credentials: `akrogon status wireframe-evidence` shows no `Missing:` lines. DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD are read only inside the recording run process through `--env-file` (readiness.yaml).

Grant count at planning: `grants[0] | bound $0.60 / 600 requests | so far 0 requests $0 | planning made no paid request`.

## Implementation notes (2026-11-17)

These refine decisions and change none.

1. D8: vendor JSON is read with a local `maybe` helper (an optional over `openObject`), so keys the vendor adds never refuse a parse (criterion 8).
2. D12: the offered rule matches by slug only. A topic's `service` and each offering name, service key, seed and `never_page` entry are lower-cased and slugged before comparing.
3. D6, D11: a URL listed twice in one read (orkin.com at #9 and #11 of the Buffalo mosquito read) counts on each side where it appears. The plan dedups fetches per URL, not index entries.
4. D9: a page is usable only when `main_topic` holds a heading with words. Pages whose parse holds only `secondary_topic` (orchardparkpestcontrol.com, kettl.co) are not usable.
