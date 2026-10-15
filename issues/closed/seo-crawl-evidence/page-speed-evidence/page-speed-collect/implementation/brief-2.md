# Sub-brief U2 — skill subroutine docs (page-speed-collect, wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-speed-collect-u2` (detached at leaf HEAD `06e198e11`; planned test assertions are already committed there). Install deps first: `bun install --frozen-lockfile --backend=copyfile`.

## 1. Goal

Doc updates implementing plan.md decisions D12 + D13: ingest reads `pagespeed.json` instead of the never-produced `pagespeed_all` CSV; the audit crawl step runs `pagespeed collect` after the pull.

## 2. Numbered acceptance criteria

1. `bun test ./integrations/tests/seo-spider-subroutines.test.ts` — all tests pass.
2. The ingest doc's Run Artifacts table holds exactly one data row.
3. `git log` — one commit on detached HEAD; only the three doc files changed.

## 3. Read-first list

- `plan.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/seo-crawl-evidence/page-speed-evidence/page-speed-collect/plan.md` (D12, D13, T12–T13).
- `design.md` same folder (slot statuses, pagespeed.json shape, ingest behaviour).
- `brief.md` same folder (criterion 6 wording: lab/field labelled separately, origin shown once as site-wide only beside pages without their own record, coverage counts and unmeasured slots reported, gap stays when the file is absent).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Tab Exports `pagespeed` row ~:117, Conditional Handler Rules ~:141, Run Artifacts section ~:135, Output Coverage Rules category list).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:122` (`pagespeed` severity row wording `from the CSV`).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` (C1 pull, C2 verify, C3 deliverable dir).
- `integrations/tests/seo-spider-subroutines.test.ts` (asserted strings — the doc must satisfy them exactly).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (edit only these): the three `.md` files named in section 3.

- `spider-findings-ingest.md`:
  - Remove the `| `pagespeed` | `pagespeed_all` | ... |` row from Tab Exports.
  - Conditional Handler Rules: remove `` `pagespeed` `` from the absent-handlers list so it reads `structured-data`, `content`, `pagination`, `hreflang`, `javascript`.
  - Run Artifacts table: add exactly one row `| `pagespeed` | `pagespeed.json` | per-URL lab and field results plus site-wide origin field data | `pagespeed`, `data_not_available` | ... |` whose notes cover: file written by `bun run integration pagespeed collect`; emit `data_not_available` when the file is absent; lab (`mobile`/`desktop`) and field (`PHONE`/`DESKTOP`) values labelled separately; origin entries are shown once as site-wide and only beside pages whose own record is `no_data`; report the coverage counts and every slot not `measured` with its status.
  - Output Coverage Rules allowed category set: `pagespeed` stays (it is now emitted by the Run Artifacts row); `data_not_available` stays.
- `spider-findings-triage.md`: the `pagespeed` severity row's evidence wording changes `from the CSV` → `from pagespeed.json` (severity stays `info`).
- `whole-skill-crawl.md`: after C2's confirm list, add step `### C3. Collect Page Speed` running `bun run integration pagespeed collect --site <site-slug> --run <run-id>` with `<site-slug>` and `<run-id>` taken from the C1 pull result (`site.slug`, `crawl.runId`); the step reports measured/expected counts and does not fail the audit on `quota_exhausted`; renumber the old C3 (deliverable directory) to C4.

## 5. Do-not, reasons and exceptions

- Do not edit test files, code, or any other doc — the assertions are A's contract; a doc wording that cannot satisfy them returns a mismatch. Exception: a revised brief from A.
- Do not weaken the absence rule: when `pagespeed.json` is missing ingest still emits a data gap, now under the Run Artifacts row. Exception: none.
- Do not add severity ranking wording — that is page-speed-ranking's scope. Exception: none.

Reasons restated: tests are A's contract; scope is doc-only per the locked design.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the three files per section 4.
3. Run `bun test ./integrations/tests/seo-spider-subroutines.test.ts` until green.
4. Commit with message `docs(seo-audit): ingest reads pagespeed.json; crawl runs pagespeed collect` and return the commit ID.

Advisory size: 3 files, ≤15 turns.

## 7. Commands

- `bun test ./integrations/tests/seo-spider-subroutines.test.ts`

No other test command.

## 8. Done-when, evidence and report

The named test passes; the three files carry the section-4 changes; commit ID returned. Report fills:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
