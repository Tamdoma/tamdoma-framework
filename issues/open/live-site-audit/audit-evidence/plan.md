# Plan: audit-evidence

Serial-solo run: one unit owns `.claude/skills/test-audit-live-site/` evidence
surface end to end (one CLI plus its evidence modules, tests and one
`package.json` wiring line), so A implements it directly, no workers. Tests
committed before product code, same ordering as audit-plan.

## Read-first paths

- `issues/open/live-site-audit/audit-evidence/brief.md` (done-criteria 1-6)
- `issues/open/live-site-audit/audit-evidence/design.md` (run-folder layout, row kinds, joins, standing-design interpretation)
- `integrations/dataforseo/shared.ts` (`Manifest`, `ManifestTaskRow`, `ManifestAttempt` shape: `state`, `fingerprint`, `file`, `cost`, `time`, `attempts`, `totals.cost_state`; `fingerprintTask`; `runPaidBatch` answer naming `<command>-<fp>.json` and `reused` rows)
- `integrations/dataforseo/commands/serp.ts`, `integrations/dataforseo/commands/business-info.ts` (endpoints `serp/google/organic/live/advanced`, `business_data/google/my_business_info/live`; task allowlists)
- `integrations/dataforseo/index.ts`, `integrations/_internal/types.ts` (`IntegrationContext` for the stub-transport replay)
- `integrations/tests/dataforseo.test.ts` (stub-transport pattern)
- `integrations/tests/fixtures/dataforseo/serp-live.json` (`tasks[0].data` recorded task inputs; `result[0].items` local_pack rows with `cid`, `rank_group`, `is_paid`)
- `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-{buffalo,niagara-falls,sanborn}-ny.json` (`result[0].items[0]`: `place_id`, `cid`, `phone`, `address`, `address_info.zip`, `work_time`, `url`, `category`, `additional_categories`; no payment field)
- `integrations/tests/fixtures/dataforseo/locations-us.json` (`read_place` -> `location_code`)
- `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` (`offices[].office|read_place|services[].service|head_term|volume`, `homepage.term`)
- `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` (`routes[].route|keyword|services|offices|parent.route`)
- `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/` (`facts/gbp-profiles.yaml` `offices[].name|place_id|phone|primary_category|secondary_categories`; `locations/<office>/info.md` `## Facts` bullets)
- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts` on the audit-plan worktree (emitted `plan.json` / `pages/index.json` shapes; `Test-Change` trailer form)
- `package.json` (`test:audit-live-site`, `framework:verify:rest-d`; `node-html-parser`, `js-yaml` deps)
- `learnings/LESSONS.md` (bun-test path needs `./` prefix; `Test-Change` trailer single lines; leaf artifacts in the registered checkout's issues tree)

## Decisions

- **D1 File layout.** `scripts/build-evidence.ts` (CLI `--run <dir>`, `writeEvidence(runDir)`, `import.meta.main`, exit 2 usage / exit 1 `build-evidence: <CODE>: <detail>`) + `scripts/evidence/{load,answers,pages,records,index}.ts`. `test/` holds `evidence-run.ts` (assembly helper) and three suites by criterion group. `package.json` gains `test:audit-live-site` = `bun test --isolate ./.claude/skills/test-audit-live-site/test/` plus `framework:verify:rest-d` membership — added because absent at base (design: whichever of audit-plan/audit-evidence lands first adds it; the line is identical to audit-plan's).
- **D2 Run reads.** `inputs.json` and `plan.json` refuse when missing or unparseable (`MISSING_INPUT`, `INVALID_INPUT`). `answers/` absent reads as zero manifests; `pages/index.json` absent reads as zero pages. Manifests glob `answers/manifest-*.json` sorted by filename for deterministic order. `answered` and `reused` rows read `answers/<row.file>`; a state that isn't answered/reused, or a named file that doesn't parse, is an unreadable answer.
- **D3 Joins.** serp manifest row ↔ pack task on `task.keyword === term && task.location_code === location_code`; the answered (or reused) row wins over an earlier failed row for the same task — a failed first pull retried to answer resolves to its answered row, and a fingerprint answered then `reused` resolves to the answered row (design join). business-info answer ↔ office on `items[0].place_id === plan.offices[].place_id`; office cids come only from answered business items (`item.cid`), never from `gbp-profiles.yaml` (which holds no cid).
- **D4 Pack rows.** One row per `plan.pack_tasks` (term, office, location_code). States: `in_pack` (the row office's cid appears in a local_pack item, rank in the item), `pack_without_office`, `no_pack` (answered answer with zero local_pack items), `task_not_answered` (no manifest row, or manifest state failed/skipped/pending, or answer file unreadable — the note names the manifest state). The row office lacking an answered listing adds state `office_identity_incomplete` — presence cannot be judged without a known cid; criterion 1's item label covers the same case on items. Items: `match` = `office:<office>` | `not matched, office identity incomplete: <all incomplete offices>` | `competitor`; `is_paid: true` labelled; `device`/`depth` copied from the manifest task (null when absent); `answer_time` = manifest row `time` on answered rows only; `attempt_times` = every manifest attempt time, labelled by key; `answer_datetime` = result `datetime`; `reused` flagged.
- **D5 Listing rows.** One row per answered business-info item × the fixed compare set `[phone, address, postcode, hours, website, categories, payment]`, joined to its office via `place_id` (unmatched place_id → `office: null`, id holder `unknown-<slug(place_id)>`). Field map: `phone→item.phone`, `address→item.address`, `postcode→item.address_info.zip`, `hours→item.work_time`, `website→item.url`, `categories→[category]+additional_categories (nulls filtered; empty → not returned)`, `payment→item.payment_accepted ?? item.payment`. Null or absent → `value: 'not returned'`, never "missing" or 0. Non-answered manifest rows emit nothing.
- **D6 Page rows and fields.** One `page` row per `pages/index.json` row: `file`, `status`, `final_url`, `requested_url`, `content_type`, `captured_at`, `body_text_length` (null unless HTML content-type + saved file that reads; any status, per brief criterion 4's "every fetched page"). Visible text = `<body>` text with `<script>`/`<style>` subtrees removed, whitespace collapsed, trimmed, character length. `page-field` rows (200+HTML only): `title`, `meta-description` (`absent` when missing/empty), `h1`, `h2` (arrays, empty when none), `json-ld` (`present` | `absent` | `unparseable`; unparseable if any ld+json script fails JSON.parse), and only when `present` the four fields `telephone`, `address`, `openingHours`, `paymentAccepted` copied verbatim or `not returned`. Node pick: first object with `@type` including `LocalBusiness`, else first object carrying any `@type`; `@graph` arrays flattened.
- **D7 Phrase-on-page rows.** One row per planned route carrying a literal keyword (`keyword !== 'no phrase planned'` and `status !== 'live-not-planned'`; live-not-planned rows have no phrase planned so emit none). Route ↔ page on `new URL(requested_url).pathname === route.route`. `found` = any of title/h1/h2/body containing the keyword case-insensitively word-for-word; `where` lists the surfaces hit. `found: 'not read'` + `reason` for `planned-not-live` (`route <status>`), a missing page (`no saved page for this route`), or a non-200/non-HTML/unreadable page (`page status <status>`).
- **D8 Record rows.** Compare set same seven fields, per `plan.offices[]`. Sources: `locations/<office>/info.md` `## Facts` bullets `Label: value (source: ...)` — the value carries no source note, `record_path` = `locations/<office>/info.md`; `facts/gbp-profiles.yaml` — `phone` and `categories` (`primary_category` + `secondary_categories`). `postcode`: the `Postcode:` bullet, else the last `\d{5}` inside the `Address:` bullet (the fixture holds ZIPs only inside addresses; record_path still the info.md line). A field no source holds → one `record` row `value: 'no record'`, `record_path: null`. Bullet labels read: `Phone`, `Address`, `Postcode`, `Hours`, `Website`, `Payment` — `Town`/`Location page` are not in the compare set.
- **D9 Route and office-service rows.** `route/<slug>` per `plan.routes` verbatim (`route`, `keyword`, `services`, `office`, `status`); `office !== null` adds `office_service_ids` = `office-service/<office>/<service>` over every `route.services` entry. `office-service/<office>/<service>` per `plan.service_rows` (`office`, `service`, `head_term`, `volume`).
- **D10 Charges rows.** One `charges/<command>` row per command seen across manifests (`serp`, `business-info` emitted even with zero manifests; unknown endpoints map by literal endpoint). `spent_usd` = Σ manifest `totals.spent` (the row equals the manifests' own totals; a null-cost attempt adds no dollars); `skipped_tasks` = rows with state `skipped`; `unanswered_attempts` = total attempts − answered rows (every attempt that produced no answer — failed attempts whether they carry a cost or not; a row with a null-cost attempt is not "unanswered attempts" but unanswered attempts with no dollars, matching `cost_state`); `cost_state` = `lower_bound` when any manifest says so.
- **D11 Row ids.** Readable content slugs: `pack/<slug(term)>/<office>/<code>`, `listing/<office|unknown-pid>/<field>`, `record/<office>/<field>[/<slug(source path)>]`, `page/<index>`, `page-field/<index>/<field>`, `phrase/<slug(route)>`, `route/<slug(route)>`, `office-service/<office>/<service>`, `charges/<command>`. Identical inputs → identical ids (replay-stable); colliding ids get `#2`, `#3`… deterministically so duplicates surface instead of colliding.
- **D12 Evidence doc.** `{ rows: [...] }` written to `<run>/evidence.json`, pretty JSON. No schema versioning, no header metadata beyond rows — the criteria name only rows, and audit-blueprint reads `rows[].id`.

## Interfaces

- `bun .claude/skills/test-audit-live-site/scripts/build-evidence.ts --run <run>` → writes `<run>/evidence.json`, prints `evidence: <N> rows -> <path>`.
- `writeEvidence(runDir): { file, rows }`; `buildEvidenceRows(runDir): EvidenceRow[]`; `loadRun(runDir): RunData`.
- `EvidenceRow` = `{ id: string; kind: 'pack'|'listing'|'record'|'page'|'page-field'|'phrase-on-page'|'route'|'office-service'|'charges'; ... }`.
- Per-kind fields beyond the criteria: pack `phrase/office/location_code/device/depth/state/note/items/answer_time/attempt_times/answer_datetime/reused`; listing `office/place_id/title/field/value/source_file/manifest`; record `office/field/value/record_path`; page `file/status/final_url/requested_url/content_type/captured_at/body_text_length`; page-field `page/field/value`; phrase-on-page `route/keyword/found/where/reason/page`; route `route/keyword/services/office/status/office_service_ids`; office-service `office/service/head_term/volume`; charges `command/spent_usd/skipped_tasks/unanswered_attempts/cost_state`.
- Consumed shapes: `plan.json` `{offices, service_rows, routes, pack_tasks}`; `pages/index.json` rows `{requested_url, final_url, status, content_type, captured_at, file}`; `inputs.json` `{business}`; `answers/manifest-*.json` `{totals, tasks[]}`.
- audit-blueprint `finalize-fix-list.ts` resolves fix-item sources against `rows[].id` — ids are stable for identical inputs.

## Checklist (waves)

### Wave 1 - test commit (before product code)

- `package.json` - `test:audit-live-site` script + `framework:verify:rest-d` membership (D1)
- `.claude/skills/test-audit-live-site/test/evidence-run.ts` - run-folder assembly + stub-transport replay helper (D2)
- `.claude/skills/test-audit-live-site/test/evidence-pack.test.ts` - criteria 1, 2, 3, 6
- `.claude/skills/test-audit-live-site/test/evidence-pages.test.ts` - criterion 4
- `.claude/skills/test-audit-live-site/test/evidence-records.test.ts` - criterion 5 + artifact/CLI

### Wave 2 - product code

- `.claude/skills/test-audit-live-site/scripts/build-evidence.ts` - CLI (D12)
- `.claude/skills/test-audit-live-site/scripts/evidence/load.ts` - run reads, types, ids (D2, D11)
- `.claude/skills/test-audit-live-site/scripts/evidence/answers.ts` - pack, listing, charges (D3-D5, D10)
- `.claude/skills/test-audit-live-site/scripts/evidence/pages.ts` - page, page-field, phrase-on-page (D6, D7)
- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` - record, route, office-service (D8, D9)
- `.claude/skills/test-audit-live-site/scripts/evidence/index.ts` - assembly (D11, D12)

## Criterion proofs

1. **Pack row names Buffalo rank 1, Sanborn rank 2, Fox the only competitor; incomplete office identity labelled, never competitors** — `evidence-pack.test.ts` criterion-1 suite: the real `serp` and `business-info` commands run in process under `setDataforseoRuntimeForTests`, serving the committed `serp-live.json` and the three `business-info-buffalo-exterminators-*.json` bodies under their own recorded task inputs (`tasks[0].data` fields); `plan.json` carries a pack task for the recorded phrase; assert `items[0..2]` = `office:buffalo-ny` rg 1, `office:sanborn-ny` rg 2, single `competitor` Fox; second case withholds Sanborn's business answer and asserts every unmatched item reads `not matched, office identity incomplete: sanborn-ny` with zero `competitor` labels. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/evidence-pack.test.ts`. Size: seconds. Rerun trigger: `answers.ts`, the cid/office join, or the committed recordings change.
2. **Four pack states with phrase, office, location_code, device, depth; answered-only answer time; attempt times labelled; is_paid labelled** — same file criterion-2 suite: `pack_without_office` (replayed pack lacks niagara-falls' cid), `no_pack` (answer with local_pack items removed), `task_not_answered` in three sub-states (failed/skipped/no manifest row) each asserting `attempt_times` on attempts and no `answer_time`, `reused` resolved to the earlier answered row and `reused`-only flagged without `answer_time`, `is_paid` item labelled. Same command.
3. **Null or omitted listing field is "not returned", never "missing on Google" or zero** — same file criterion-3 suite: replayed listings assert values for returned fields and `not returned` for `additional_categories` (null), `address`/`address_info` (sanborn nulls), `payment` (absent on all three recordings); a whole-rows sweep rejects the strings `missing`/`missing on Google` and `0`. Same command.
4. **Every fetched page row; 200+HTML adds title/meta/H1/H2/JSON-LD rows; literal keyword found-or-"not read"** — `evidence-pages.test.ts` criterion-4 suite: five index rows (redirect, 200, 200, 403, null-status error) all emit page rows; body length proven script-excluded; JSON-LD present/unparseable/absent on three pages; phrase rows assert `found` + `where` surfaces, `not found`, `not read` for planned-not-live and 403 routes, and no row for the no-keyword route. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/evidence-pages.test.ts`. Size: seconds. Rerun trigger: `pages.ts` or the route/keyword contract.
5. **Record values carry record paths; "no record" rows; route and office-service rows; one-office route carries office-service ids** — `evidence-records.test.ts` criterion-5 suite: Buffalo fixture records emit info.md + gbp-profiles rows per office (phone, address, postcode, categories), `no record` for hours/website/payment, ZIP extracted from the Address bullet; synthetic record with all seven bullets emits value rows; route rows equal `defaultRoutes` count, office-service rows = 36, `/bed-bugs/buffalo-ny` carries `office-service/buffalo-ny/bed-bugs` and the `/bed-bugs` hub carries none. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/evidence-records.test.ts`. Size: seconds. Rerun trigger: `records.ts`, business record format, or plan.json route shape.
6. **Charges rows equal their own manifest totals** — same file criterion-6 suite: replayed commands give `spent_usd` 0.002 (serp) and Σ recording costs (business-info), `cost_state` exact; hand manifest with failed(null-cost attempt) + skipped + answered rows gives `skipped_tasks` 1, `unanswered_attempts` 1, `spent_usd` unchanged at the answered task's cost, `cost_state` `lower_bound`; a planned command with no manifest reports zeros. Same command as criterion 1.
7. **Artifact: unique, stable ids; CLI writes and reports** — `evidence-records.test.ts` artifact suite: two builds of identical inputs produce identical id lists with zero duplicates; all nine kinds present in a full replay run; the real CLI writes `evidence.json` and prints `evidence: N rows`; a missing run folder exits 1 with `build-evidence: MISSING_INPUT`. Same command as criterion 5.

All proofs are the leaf's own tests at the real boundary (the written `evidence.json` read back); no `checks` command covers this script yet, and no new proof machinery was needed (runner, stub transport and fixtures exist).

## Condition checks (decisions vs done-criteria)

- **C1 - cid join over every office (D3)**: violation = matching by domain or a wrong field reproduces #782's "not ranking" for all. Case: replay asserts `office:` matches by cid exactly; a sibling office (sanborn) matches inside buffalo's pack. Red shown by truncating cids in the map (`red-cid`).
- **C1 - incomplete office identity (D4)**: violation = unmatched items become competitors when an office's listing is unanswerered. Case: two-office replay. Red shown by deleting the `incomplete` branch (`red-incomplete`).
- **C2 - four states kept apart (D4)**: violation = `no_pack` folded into `pack_without_office`. Case: no-local-pack answer. Red shown by assigning `pack_without_office` on empty items (`red-nopack`).
- **C2 - timing labels (D4)**: violation = an attempt time written into `answer_time` fakes an answer datetime on failed rows. Case: failed row with two attempts asserts `attempt_times` array and no `answer_time`. Red shown by assigning `attempt_times[0]` to `answer_time` (`red-times`).
- **C3 - "not returned" not "missing"/zero (D5)**: violation = emitting `0` or "missing on Google". Case: null/absent fields assert the exact `not returned` literal plus a sweep over every listing row. Red shown by substituting the `missing on Google` literal (`red-notreturned`).
- **C4 - every fetched page (D6)**: violation = filtering to 2xx drops 403/error rows. Case: five-row index includes 403 and null-status rows. Red shown by `status !== 200 → continue` (`red-pagerows`).
- **C4 - case-insensitive word-for-word (D7)**: violation = case-sensitive includes misses `Pest Control` for `pest control`. Case: capitalized title/H1/body asserts `found` with surfaces. Red shown by dropping `.toLowerCase()` (`red-case`).
- **C5 - "no record" rows (D8)**: violation = silent skip or `0`. Case: hours/website/payment assert `value: 'no record'` with `record_path: null`. Red shown by substituting `0` (`red-norecord`).
- **C5 - one-office route carries the ids (D9)**: violation = omit `office_service_ids`. Case: `/bed-bugs/buffalo-ny` asserts the id and the office-service row exists. Red shown by deleting the assignment (`red-svcids`).
- **C6 - unanswered attempts vs dollars (D10)**: violation = counting every attempt as unanswered (answered rows' attempts are not unanswered). Case: hand manifest asserts exactly 1 unanswered of 3 attempts. Red shown by `unanswered_attempts = attempts` (`red-charges`).

## Red-at-planning evidence

- `check red-missing: 1` — suite red with `scripts/` absent: `Cannot find module '../scripts/build-evidence'` (log `implementation/check-red-missing-1795235797250-90977.log`).
- `check red-cid: 1` — cid strings truncated in the office map: `replaying serp-live` fails (log `implementation/check-red-cid-1795235802214-92281.log`).
- `check red-incomplete: 1` — `not matched, office identity incomplete` branch removed: incomplete-office case fails (log `implementation/check-red-incomplete-1795235806353-94010.log`).
- `check red-nopack: 1` — empty pack assigned `pack_without_office`: `no pack returned` fails (log `implementation/check-red-nopack-1795235813677-96777.log`).
- `check red-times: 1` — attempt time written to `answer_time`: failed/skipped/missing case fails (log `implementation/check-red-times-1795235818661-102439.log`).
- `check red-notreturned: 1` — `missing on Google` substituted: `not returned` suite fails (log `implementation/check-red-notreturned-1795235823446-106582.log`).
- `check red-pagerows: 1` — non-200 pages dropped: `every index row` fails (log `implementation/check-red-pagerows-1795235828251-109354.log`).
- `check red-case: 1` — case-sensitive keyword match: `literal keyword found` fails (log `implementation/check-red-case-1795235834234-111872.log`).
- `check red-charges: 1` — all attempts counted as unanswered: charges cases fail (log `implementation/check-red-charges-1795235847693-116707.log`).
- `check red-norecord: 1` — `0` substituted for `no record`: record suite fails (log `implementation/check-red-norecord-1795235870984-122510.log`).
- `check red-svcids: 1` — `office_service_ids` assignment removed: one-office route case fails (log `implementation/check-red-svcids-1795235875972-123958.log`).

Green baseline kept: `check build-evidence: 0` — 28 pass, 243 expect calls, `bun test --isolate ./.claude/skills/test-audit-live-site/test/` (log `implementation/check-build-evidence-1795235912624-132763.log`). Supporting runs: `check skills-typecheck: 0` (`tsc --noEmit -p tsconfig.skills.json`, log `implementation/check-skills-typecheck-1795235920043-134433.log`); `check audit-live-site-script: 0` (`bun run test:audit-live-site`, log `implementation/check-audit-live-site-1795235926464-137065.log`); `check cheap: 0` (`bun run framework:verify:cheap`, log `implementation/check-cheap-1795235950068-137880.log`).

## Open questions

- Design open question "exact per-kind fields": answered by D4-D10 and the Interfaces section.
- Brief names four pack states; an office whose identity is incomplete gets a fifth, `office_identity_incomplete` — presence is unjudgeable without a known cid, and reading it as `pack_without_office` would assert a false absence. Criterion 1's mandated label keeps the items side consistent.
- `unanswered_attempts` reads as total attempts minus answered rows: skipped rows have no attempts (correct zeros), a failed row with two attempts counts 2 — every attempt that produced no answer, regardless of cost.
- Brief/design conflicts: none found. `postcode` has no dedicated listing key; `item.address_info.zip` is the recorded shape (verified in the three fixtures).
- `package.json` wiring: added by this leaf since absent at base; identical to audit-plan's entry, so a rebase over a merged audit-plan is a trivial conflict.

## Affected docs

No agent or human doc is affected: the leaf ships no SKILL.md (`scan-skill-shape.ts` scans only folders holding one), no README/doc names this script, and audit-blueprint owns the skill surface.

## Grants / blockers

None: `grants: []`, `produces: []`, `env_names: []`, no `Missing:` lines in `akrogon status audit-evidence`. The script makes no outside call; tests replay committed recordings through a stub transport (no paid call, no credentials).

## Implementation notes

- 2026-11-21 — F1: Normalize a captured URL's pathname by the one-trailing-slash rule before comparing it with the plan route (design Taken 3 and brief criterion 4).
- 2026-11-21 — F2: Include the locked desktop device and depth 10 when no manifest row exists (design Taken 5 and brief criterion 2).
- 2026-11-21 — F3: Resolve reused business-info fingerprints to a single listing observation, preferring the answered manifest row (design Consumers and preconditions, brief one row per fact).
- 2026-11-21 — F4: Copy the SERP answer datetime only when the selected manifest row is answered (brief criterion 2).
- 2026-11-21 — F5: Measure `body_text_length` for every saved HTML body regardless of status; the 200+HTML gate covers only the extra page-field and phrase reads (brief criterion 4's "every fetched page has one row carrying its saved file path, status, final URL and visible body text length"). Check: `evidence-pages.test.ts` asserts the saved 403 body row carries `body_text_length` 6 while its field rows stay gated. D6 updated to match.
