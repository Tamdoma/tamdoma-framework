# Review A: audit-plan

Base: `46fccee99d4edfc56278a5e701f5e78ea1b69095` (AKROGON_BASE)
Reviewed head: `6993ef10da90d127efa529871e3657d00e07466f`
Diff: `.claude/skills/test-audit-live-site/{test/plan-audit.test.ts,data/settings.yaml,scripts/plan-audit.ts}`, `package.json` in commits `7f44298b76` (test wave) then `6993ef10da` (product wave). Order and `Test-Change:` trailers per the frozen record; commit 1 carries trailers for the new test file and package.json.

Verdict: **fix** (one Fix).

## Verification evidence

- `implementation/check-plan-audit-1795234528554-3569741.log` — criterion suite green, 24 pass / 912 expects on head.
- `implementation/check-audit-live-site-script-1795234591980-3581513.log` — `bun run test:audit-live-site` green via the package script on head.
- `implementation/check-cheap-1795234615921-3581994.log` — `akrogon verify` green on `6993ef10da`.
- Deliberate-break reds `implementation/check-red-*.log` (15 runs) — each violation turns its criterion test red, reverted before commit.
- Diff read whole: `git diff 46fccee99d..HEAD`.

## Findings

### F1 — Fix: `docs/reference-index.md` not updated, `plan-audit` absent from the index

Realistic source: the plan's own checklist step 6 ("Update `docs/reference-index.md` for the new script") and brief.md's `Files ->` surface list naming `docs/reference-index.md` for both pull-audit and plan-audit; the leaf diff leaves it unchanged — `grep -n "audit-live-site\|plan-audit" docs/reference-index.md` (live listing, repo root) returns nothing, and the file's 15 content lines name no audit-live-site entry point.

Consequence today: the index is the repo's lookup table for "which doc or script owns a behavior" (`.claude/skills/AREA.md` delegates skill enumeration there via "See [.claude/skills/AREA.md]" and the index's Skills line); an operator or agent searching the index for the plan-audit entry point finds nothing, the same dead-pointer gap the review rule calls a Fix.

Criterion/gap: plan checklist step 6 and the plan's own doc-update rule ("Implement updates every doc the plan names"); the diff leaves the named surface untouched.

### Nits

- N1: `pack_tasks` repeats `homepage.term` inside each office's term list while `offices[].homepage_term` already carries it. Concern: a consumer diffing `pack_tasks` vs `serp.json` dedup could misread the count (39 tasks = 36 services + 3 homepage rows). Deferred: `plan.json` is a contract literal per design and the test asserts the expected rows; evidence for Fix would be a consumer of `pack_tasks` that double-counts.
- N2: `offices[].homepage_term` is set to `phrases.homepage.term` for every office regardless of `offices[]` service scope. Deferred: brief fixes `phrases.homepage.term` as the homepage task input; evidence for Fix would be a phrases.yaml where office homepages differ.
- N3: two runs in the same second get the same `<UTC timestamp>` and the second halts `RUN_FOLDER_EXISTS` — documented, deterministic by design (D2); fine.
- N4: a sitemap fetch failure mid-run leaves a partial `<run>` folder; the same-second guard makes a rerun land in a new folder only after the second changes, so debris accumulates across same-second retries. Deferred: RUN_FOLDER_EXISTS is the brief's own guard and partial folders carry no `plan.json`; evidence for Fix would be a resume path that misreads a partial folder.

## Docs

The diff adds one command surface; `docs/reference-index.md` needed a line (F1). No other doc claims this behavior; `.claude/skills/AREA.md` lists skills by name convention and the new folder carries no SKILL.md by design (audit-blueprint owns the SKILL.md), so it needs no entry. `package.json` script names are self-documenting in `framework:verify:rest-d`.

## Lessons

None recorded; no LESSONS.md line touched.
