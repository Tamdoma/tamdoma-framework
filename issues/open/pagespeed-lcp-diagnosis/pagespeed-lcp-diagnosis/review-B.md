# Review B: pagespeed-lcp-diagnosis

Date: 2026-11-18. Phase: check.review. Verdict: ready.

Base: `fbc38bcc002140c2a71ec3e4c425aec7c4e1c8f5`.
Reviewed head: `922aa373aaa81c15c97d4f1152c2bad7f4c8388d`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/pagespeed-lcp-diagnosis`.

## Findings

No Fixes, Nits or operator actions.

## Contract and scope review

Reviewed all four changed files against brief criteria 1–3, design exclusions, plan D1–D8 and the implementation report. The diff adds the diagnosis parser, its optional persisted type and criterion tests only. Existing expectations, recorded fixtures, runner configuration and ingest instructions are unchanged.

The real flow is PSI HTTP 200 → `parsePsiMeasured` → `parseLcpDiagnosis` → measured slot → `labPass` → `persist`. Both strategies share this path. The committed Lighthouse 13.5.0 recording supplies the table and H1 node. The parser finds items by type and reads `subpart` and `duration` by key, preserving row order and numeric durations. Missing halves remain independent, selector-only nodes retain their selector with null missing fields, and absent/notApplicable/null-details audits produce a whole-key null beside the version.

Plan D3/D4's malformed-details and present-but-empty-table choices do not contradict the required outcomes or the recorded input. No real source demonstrates a defect in these choices. The notApplicable guard also covers non-null details as the design requires.

`parsePagespeedFile` returns the original validated object and tolerates the added key. `rankPagespeed` bands metrics in place and spreads that file into its output. The added rank test exercises the actual CLI on both diagnosis-bearing input and the unchanged keyless recorded run.

Opened `docs/reference-index.md`, `integrations/docs/README.md`, `integrations/pagespeed/README.md`, and the pagespeed ingest row and triage evidence rules. No documented behavior changed. No AREA.md or lesson file changed in the reviewed diff.

## Verification evidence

Read kept logs with `akrogon log`. Paths below are relative to this leaf's `implementation/` directory.

| Evidence | Result | Assessment |
| --- | --- | --- |
| `check-plan-collect-lcp-1795025530752-2493328.log` | 24 pass, 6 fail | Before product implementation, all six diagnosis cases fail because the key is absent. Establishes criterion 1's red evidence and the criterion 2 cases. |
| `check-impl-collect-lcp-1795025627172-2502282.log` | 30 pass, 0 fail | Exact planned `bun test --isolate ./integrations/tests/pagespeed.test.ts`. Covers recorded H1 and both subparts, reordered items, no node, selector-only/no table, absent audit, and notApplicable with null details. |
| `check-impl-rank-lcp-1795025632727-2502968.log` | 20 pass, 0 fail | Exact planned `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts`. Covers criterion 3's diagnosis object/null pass-through and keyless recorded file. |
| `check-plan-rank-lcp-1795025528665-2492931.log` | 20 pass, 0 fail | Rank pass-through already works at planning, as D6 records. No production rank change requires a new behavior break. |
| `check-plan-lcp-violations-1795025569446-2494659.log` | 1 pass, 5 fail | Deliberate wrong implementation exposes offset lookup, coupled halves, wrong row key and invented strings. Its temporarily changed notApplicable input is explicitly recorded in the plan and is not substituted for the current committed test's green result. |
| `check-cheap-1795025657703-2503475.log` | exit 0 | Required `akrogon verify` check on the reviewed head. The log identifies the matching base/head, and timings records the completed `cheap` run with exit 0. |

The earlier `check-plan-rank-lcp-1795025524433-2492745.log` is an initial dependency-load failure (`js-yaml` missing), followed by the completed green planning run above and the green implementation run. It is not used as passing evidence or claimed as known-red.

The current tests and their helpers/fixtures have no changes after planning commit `edeb3641b6cf4842e30b8ce6433357d44f8e8bd8`. Both implementation proof runs follow that commit and the product implementation. No planned command was skipped, filtered or disabled. No proof-command correction is present. Existing evidence is complete, so review ran no tests or covered operations.

## Test-Change trailers

Read the changed-file rule in installed `src/test-files.ts`. Both existing test paths match it. Commit `edeb3641b6cf4842e30b8ce6433357d44f8e8bd8` carries these trailers:

```text
Test-Change: integrations/tests/pagespeed.test.ts adds the lcp_diagnosis describe replaying recorded-psi-200 plus derived copies (swapped items, no node, selector-only node, absent audit, notApplicable); red at planning, product code absent by design
Test-Change: .claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts adds a pass-through case asserting lcp_diagnosis reaches pagespeed-ranked.json and recorded-run still ranks without the key
```

Both changes add cases only and directly implement brief criteria 1–3. No existing assertion, fixture or recorded output was changed or deleted, so no old expectation needs a source correction. The product commit changes no test file. The trailer explanations match the diff and saved results.

## Grant and count audit

`readiness.yaml` has no grants or retained resources. The eight kept check logs match eight completed run pairs in `issues/timings.jsonl`: four planning launches (including the initial dependency failure), two implementation proofs, setup and cheap. These are local fixture/tests/setup runs. There is no paid or live stage, no capture pair requiring recovery, and no grant count discrepancy.

## Disposition

Ready for merge. No code edits or commits were made during review. Requested destination: merge. The phase command owns the aggregate outcome.
