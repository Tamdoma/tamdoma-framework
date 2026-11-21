# Plan: csp-report-only-wording

## Scope

Rewrite the Guidance cell of the missing-CSP row (line ~125) in the Rule Table of
`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`.
Nothing else in the file, and no other file, changes.

## Read-first

- `issues/open/csp-report-only-wording/csp-report-only-wording/brief.md` — done-criteria.
- `issues/chart/seo-audit-lane/forks/csp-report-only.md` `## Taken` — the locked wording contract the reviewer reads the row against.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the owned doc; the missing-CSP row is `security-header | explicit missing CSP`.
- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — committed criterion test `missing-CSP row keeps warning/review-needed and states the Report-Only boundary`.
- `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/` — held re-record family; untouched (criterion 2).

## Decisions

- **D1.** Only the Guidance cell of the missing-CSP row is edited. Severity stays `warning`; fixability stays `review-needed`. Locked by the design's Leaf architecture ("Owned: the missing-CSP row") and criterion 1's class requirement.
- **D2.** New Guidance text carries the three locked points: the crawl sees only the enforcing `Content-Security-Policy` header; a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding; the plan names a direct response-header check for that stage; the finding clears when the enforcing header ships. Reasoning is kept short, matching neighboring cell style.
- **D3.** Proof of criterion 1 splits: the committed test checks class and claim tokens mechanically; the semantic read of the row against `forks/csp-report-only.md` Taken is the reviewing seat's. The design correction rules out a keyword grep as the criterion's proof; the test is function-level cover (row exists, class held, claims present), not the proof.
- **D4.** Criterion 2 is read as a model-choice criterion: the triage model's wording on a run has no named one-right-answer source. No test or case is planned for the wording itself. This leaf changes the instructions the triage model reads. Existing recordings remain evidence of their original inputs. The held re-record `triage-rule-edges-rerecord` owns the `triage-inventory-rows` case (needs row N1).
- **D5.** #791 is not in `sources`; no GitHub issue is touched. Its uncovered part stays Off route (chart).

## Needed interfaces

None. Doc-cell rewrite only.

## Checklist

### Wave 1 — U1 (only unit; serial-solo)

- **U1** owns `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (Guidance cell of the missing-CSP row only). No shared test resource. No prerequisite.
  - Apply D2 wording; keep `warning` / `review-needed`.
  - Run the criterion test; record green in `implementation/report.md`.
  - Doc affected: the subroutine doc itself (the edited row). No other agent or human doc.

## Criterion proofs

### Criterion 1 — row states the three points and keeps `warning` / `review-needed`

- **Mechanical cover:** `missing-CSP row keeps warning/review-needed class` in `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`.
  - Command: `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`
  - Real boundary: the subroutine markdown as the model reads it.
  - Failure it catches: the row disappearing or its class cells drifting.
  - Size: seconds. Rerun trigger: any edit to the triage doc or the test file.
  - Shown red at planning (check `csp-row-red`, exit 1): the case failed on the pre-leaf row — log `check-csp-row-red-1795273915514-2873040.log`. The guidance-wording assertions that produced that failure were removed under review-B F1 (`b74e15dba`); the row/class assertions are unchanged.
- **Checked conditions (D1):**
  - Condition "keeps `warning` / `review-needed`": case = same test, severity/fixability assertions. Shown red by temporary edit flipping `warning` → `error` (check `csp-row-red-class`, exit 1 — `Expected: "\`warning\`" Received: "\`error\`"`), edit discarded.
  - Condition "states the three points": no mechanical case — keyword presence is a proxy for the locked semantic read (review-B F1). The semantic proof below carries the condition.
- **Semantic proof (reviewing seat):** read the row against `issues/chart/seo-audit-lane/forks/csp-report-only.md` `## Taken`. Observation: the rendered row carries the three points and clears-when-enforcing-ships; product failure caught: a plan that tells the operator a re-crawl will credit a Report-Only stage. Size: minutes. Rerun trigger: diff touches the row.

### Criterion 2 — model-choice; wording on a run is unproven here

- Model-choice reading (no named one-right-answer source for what the model writes). No test, case, or deliberate break holds the model's wording.
- Record: the held re-record leaf `triage-rule-edges-rerecord` runs the `triage-inventory-rows` case (needs row N1) and records the wording; its output under `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/` is what the reviewing seat reads.
- Changed model input: the missing-CSP guidance in D1 is part of the subroutine the technical SEO audit runs during analysis. The diff leaves the committed recordings intact as evidence of the instructions they captured.
- Stays unproven: the triage model's actual wording on a run, until the re-record leaf lands.

## Open limitations

- The crawl still cannot see a Report-Only stage (Off route, #791's uncovered part). Recorded, not fixed.
- B's standing dissent (capture option 1b) is recorded in the fork; not reopened.

## Implementation notes

- 2026-11-21: review-B F1 removed the four guidance-prose assertions from the criterion-1 test (`b74e15dba`): keyword matching on instruction wording proxies the reviewing seat's semantic read. Row-existence and class assertions kept; the `csp-row-red-class` break evidence still covers the class condition.
- 2026-11-21: criterion 2 (the triage model's wording on a run) is read as a model-choice criterion — it has no named one-right-answer source. No test or case is planned or added for the wording; function-level checks (the row's existence and class, a seat-read record) are kept. The held re-record `triage-rule-edges-rerecord` is the run that records the choice. This records the reading; it changes no locked decision.

## Credentials / blockers

None. `env: []`; no `Missing:` names; no grants consumed.
