# Sub-brief 3 — package-layout-repair W2-U1: verify-rendered-review gate

Worktree: `/home/ivan/.akrogon/worktrees/framework/package-layout-repair-u3` (detached at the leaf HEAD after W1 landed; `bun install --frozen-lockfile --backend=copyfile` before running tests).

## 1. Goal

Route `design` findings to the design-request merge at any site count, on the new `url_path + failure` finding shape, accepting a `skipped` comparison rerun. Plan decisions **D2, D3, D4, D5**. Prerequisite landed: W1-U1 made `ReviewFinding`'s design variant `{kind:'design', url_path, failure}` and W1-U2 updated the docs.

## 2. Numbered acceptance criteria

1. `rerunComparison` throws `GateHalt` only when `overall_status` is neither `pass` nor `skipped` — `skipped` (below `network_comparison_min_sites`) proceeds, `blocked`/`fail` still halt with the comparison's own `halt_code`.
2. `mergeVarietyFindings(findings: VarietyFindings | null, sites, designFindings)`: `null` means no judged pairs; `findings.pairs` is iterated only when non-null. Its return type gains `spec_path` on each request value and each blocked row: `08-review/variety-findings.json` for a row created by a same_design pair, `<site>/08-review/site-review.json` for a row created by a design finding; appended reasons never change a created row's `spec_path`.
3. In `verifyRenderedReview`: `designFindings` maps a finding to `${finding.url_path}: ${finding.failure}` (the `heading` template is gone). `designedSiteIds`, `mergeSites`, the merge call, the request `writeJsonAtomic` writes, the blocked-row keyed-merge write and `designRepairs` all run unconditionally — only the variety-findings file legs (existence, parse, `VARIETY_COVERAGE_MISSING` site-list check, `varietyCoverageComplete`, the staleness loop, the `sameDesignNamed` additions from pairs, and the `p2_coverage` synthesis) stay inside `siteIds.length >= 2`.
4. Request entries use `spec_path: request.spec_path`; blocked entries use `spec_path: row.spec_path`; the `homepage-design-blocked.json` file keeps writing `{site, revision, reasons, at}` rows — `spec_path` is not written to disk.
5. `mergeReviewFindings` still runs before any merge write (halt order locked — a `page_content`/`photo` halt leaves no request file).
6. The `sameDesignNamed` additions from `designFindings` keys happen before the merge (findings seed the set; pairs add to it inside the `>= 2` block).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — owned; `rerunComparison` (~line 148-205), `mergeVarietyFindings` (~line 470-560), `verifyRenderedReview`'s `designFindings` map (~line 660-675) and the `siteIds.length >= 2` block (~line 680-815).
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — committed T-merge-null/T-rubric cases; read, never edit.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the five new e2e cases (~lines 5660-5820: 'verify writes the design request...', one-site, folds, blocks, photo halt); read, never edit.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `ReviewFinding` (post-W1: design = url_path + failure), `DesignReviewRequest`, `RenderedRepairEntry`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` ~line 875-881 — `skipped` semantics.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (exclusive to this unit):

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`

Key shapes already landed:

```ts
// satellite-review-records.ts (W1-U1)
export type ReviewFinding =
  | { kind: "page_content"; url_path: string; failure: string }
  | { kind: "photo"; photos_path: string; entry_index: number; failure: string }
  | { kind: "chrome"; field: string; failure: string }
  | { kind: "design"; url_path: string; failure: string };
```

Required output shape changes:

```ts
export function mergeVarietyFindings(
  findings: VarietyFindings | null,
  sites: ReadonlyMap<string, { repairs_used?: number; revision?: number }>,
  designFindings: ReadonlyMap<string, string[]>,
): {
  requests: ReadonlyMap<string, { reasons: string[]; pairs: [string, string][]; spec_path: string }>;
  blocked: Array<{ site: string; revision: number; reasons: string[]; spec_path: string }>;
}
```

Structure for `verifyRenderedReview` (keep the existing N3 order comment, updated):

```ts
const designRepairs: RenderedReviewEnvelope["repairs"] = [];
const designedSiteIds = siteIds.filter(...);          // moved out, unchanged
const sameDesignNamed = new Set<string>(designFindings.keys());
const p2Coverage: PairCoverage[] = [];
let findings: VarietyFindings | null = null;          // declared outside the block
if (siteIds.length >= 2) {
  // existing: existence → parse → sites-listed → coverage → staleness
  // assign to `findings` (parse result), NOT a const in a nested scope
  // existing: sameDesignNamed pair additions
}
const mergeSites = new Map<...>(...);                  // moved out, unchanged
const merged = mergeVarietyFindings(findings, mergeSites, designFindings);
for (const [siteId, request] of merged.requests) { ... }     // unconditional
for (const row of merged.blocked) { ... }                    // unconditional
if (merged.blocked.length > 0) { ... }                     // unconditional; strip spec_path from file rows
if (siteIds.length >= 2) {
  // p2_coverage synthesis over findings (non-null here)
}
```

Inside `mergeVarietyFindings`, stamp `spec_path` at row creation: finding-created requests and blocked rows get `${siteId}/08-review/site-review.json`; pair-created ones get `08-review/variety-findings.json`. `findings.pairs` iterates as `findings?.pairs ?? []` — or, cleaner, `if (findings !== null) { for (const pair of findings.pairs) ... }`.

In `rerunComparison`: `if (comparison.overall_status !== "pass" && comparison.overall_status !== "skipped")` — keep the same GateHalt shape (its message may print `network-comparison skipped` contextually; the condition is what changes).

For the blocked-file write: map rows to `{ site, revision, reasons, at }` — drop `spec_path` before `mergeBlockedVarietyRows`/`writeJsonAtomic`.

The stale comment blocks inside verify that describe the old two-site rule (the `all-kind-design-review (plan D5)` comment above the block, and `mergeReviewFindings`' own comment about design findings feeding the merge) get one-line updates in the same edit — do not rewrite them.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or doc — reasons: tests are committed and locked; docs are W1-U2's landed unit; a planned test that is wrong or red returns a mismatch, never a test fix. Exception: a revised brief from A.
- Do not change `mergeReviewFindings`, its position before the merge writes, the halt names, or the request `source` — reason: locked in the brief/design; exception: none.
- Do not gate the request writes on `merged.requests` non-empty or on site count — reason: D4 runs them unconditionally; exception: none.
- Do not keep `heading` anywhere in the reason text or types — reason: D2/D1; exception: none.
- Do not add second merge logic for the one-site path — reason: D4 is one merge with null pairs; exception: none.

## 6. Ordered steps

1. Read `ponytail.md`, the verify script's three regions, the T-merge-null tests, and the five e2e cases.
2. Edit `rerunComparison` (acceptance 1).
3. Edit `mergeVarietyFindings`: null-tolerant findings, `spec_path` on outputs (acceptance 2).
4. Edit the `designFindings` reason map (acceptance 3) and restructure the `>= 2` block as above (acceptance 3, 4, 5, 6), updating the one stale comment line.
5. Run the two section-7 commands; all new cases plus the existing merge/variety cases must pass.
6. Commit only the script.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```bash
bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

```bash
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'design'
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'one-site network'
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'folds a design finding'
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'blocks a spent site'
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo finding halts before'
```

Run each via `akrogon run-check --name brief3-<label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Done when: every named case passes, existing verify/merge/variety tests still pass, and one commit holds only the script. Report the commit ID and paste the check citation lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
