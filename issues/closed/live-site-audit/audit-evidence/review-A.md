# review-A: audit-evidence check.review

- Base: `2c69e23faa` (origin/main); reviewed head: `ef7a601791` (2 commits: test `821a14728d`, product `ef7a601791`).
- Diff: `git diff origin/main..HEAD` — 6 product files + 4 test files + `package.json` (+1960/−1). No `AREA.md`, doc or index file in the diff; `.claude/skills/test-audit-live-site/` ships only `scripts/` and `test/`, so no documented behavior to check.
- Evidence: report's proofs verified against `implementation/check-*.log` files — `check build-evidence: 0` (28 pass/243 expects), `check skills-typecheck: 0`, `check audit-live-site-script: 0`, `check cheap: 0`; 11 `check red-*` logs each show red-before/reverted. `akrogon verify` receipt: `verify leaf ef7a601791...: green`.
- Count audit: `grants: []`, no paid launches, no `Missing:` lines; nothing to count.
- `Test-Change:` trailers: B's lane, not re-listed here.

## Product read (whole diff)

Trace of `answers.ts`, `pages.ts`, `records.ts`, `load.ts`, `index.ts`, `build-evidence.ts`:

- Pack join term+`location_code`, answered/reused preference, body-null → `task_not_answered` with manifest state or file named; `reused` rows flagged and answered; `in_pack`/`pack_without_office`/`office_identity_incomplete` kept apart; items matched by `cid` only, `is_paid` labelled; `attempt_times` labelled separately from `answer_time`/`answer_datetime` — matches criterion 2 and the #782 domain-matching bug.
- Listing rows emit the 7-field compare set, null/absent → `'not returned'` literally (criterion 3).
- Page rows carry file path/status/final URL/body length; 200+HTML gets title/meta/h1/h2s/jsonld state (present/absent/unparseable) and LocalBusiness telephone/address/openingHours/paymentAccepted; phrase rows word-for-word case-insensitive or "not read" with the status — criterion 4.
- Record rows carry `record_path`/`record_value`, "no record" rows for absent fields; route and office-service rows copy plan, office-service ids attached on single-office routes — criterion 5.
- Charges rows read manifest totals only: `spent_usd` summed, `skipped` state count, `unanswered_attempts` = attempts − answered rows, `cost_state` exact/lower_bound, zero dollar attribution per attempt — criterion 6.
- `dedupeRows` gives unique ids deterministically; `writeEvidence` refuses non-run paths with exit-1 codes; `answerBody` refuses unreadable files loudly rather than silently degrading.
- `learnings/LESSONS.md` untouched — no removal to judge.

## Findings

### Nit 1 — `device`/`depth` keys absent on a `task_not_answered` pack row with no manifest row

- Reproduction: a `plan.json` pack task with no matching `serp` manifest row takes the `manifestRow === null` branch, which pushes `{state:'task_not_answered', note:'no manifest row for this pack task'}` without `device`/`depth` keys.
- Concern: criterion 2's "each with phrase, office, `location_code`, device and depth" reads most simply as every pack row carrying those keys; a strict citation consumer doing `row.device` sees `undefined` only on this edge row (all other states carry them).
- Why deferred: no realistic consumer break today — `undefined`/`null` behave identically for the analysis reads the audit writes, the edge row's note already explains why the fields are unknown, and whether to echo `null` or read `tasks/serp.json` (outside the brief's read list) is a design call, not a defect. Promote to a Fix if the analysis leaf's consumer reads `Object.keys(row)` presence rather than values, or if a done-criterion is read as mandating the keys.

No other findings: no Fix, no operator actions, no missing-proof gap (every criterion proof runs on head, reds reverted), no `AREA.md`/dead-pointer case, no recorded model choice to re-read (all behavior is deterministic transformation of saved inputs).

## Verdict

`nits`
