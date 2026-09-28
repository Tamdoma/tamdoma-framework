# Brief 4: deploy fixture, republish/drip/approve refusals, evidence entry

## 1. Goal

Decouple the deploy test fixture from the deleted anonymizer, add the
0.3.0 refusals for republish, drip `--apply` and approve, and drop the
stale evidence entry. Plan decisions D3, D5, D9, D11, D12, D15;
checklist C1.7, C1.25, C3.1, C3.2, C3.19, C3.20, C5.1-C5.3, C6.5, C6.6,
plus the drip `run-fixture.ts` refusal rewrite (D15).

## 2. Numbered acceptance criteria

1. `dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts` deleted.
2. `dev-cf-pages-deploy/test/_helpers/site-fixture.ts`: no
   `dev-anonymize-dom` imports; `createFixture` stages the same static
   dist, writes summary/report via the `paths.ts` constants, writes the
   0.3.0 ledger with its phase_log entry via imported
   `LEGACY_BUILD_PHASE`, and sets `output_dist_hash` via `treeHash` of
   the staged dist. No criterion-3 literal in the file
   (`dev-anonymize-dom`, `per-site-dom-anonymize`, `per-site-build`,
   `anonymizer-summary`, `anonymizer-report`, `legacy-anonymizer`).
3. `renderer-deploy-contract.test.ts:49,67` and
   `dev-render-satellite/test/run-render-sites.test.ts:160` use the
   `paths.ts` constants instead of the `anonymizer-summary.json`
   literal; assertions unchanged.
4. `dev-cf-pages-deploy/subroutines/validation/preflight.md:86`
   reworded to the frozen-baseline rule without the
   `per-site-dom-anonymize` literal.
5. `admin-satellite-republish/scripts/republish.ts` refuses a 0.3.0
   ledger before the state check, reusing
   `SATELLITE_REPUBLISH_REFUSED` with frozen-ledger detail; SKILL.md
   gains the refusal (description/Process/Must Not, 2 lines max).
6. `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:919-921`:
   `args.apply` on a non-cycle (0.3.0) ledger halts with a dedicated
   code in the file's halt style; dry-run read path unchanged.
   SKILL.md:65 replaced with the refusal rule.
   `test/run-fixture.ts:370-381` rewritten to assert the refusal
   (direct script entry) instead of the drip-patch stamp.
7. `admin-satellite-approve/scripts/resolve-gate.ts`: the 0.3.0 branch
   removed (`:22`, `:180`, `:192-196` region); explicit 0.3.0 refusal
   in the file's `Error('CODE: ...')` style; SKILL.md gains one refusal
   line.
8. `admin-satellite-network-decommission/scripts/link-resolution.ts:41`:
   the `run-legacy-scoped-style.ts` evidence-path entry removed.
9. `hooks/tests/republish.test.ts`: 0.3.0 fixture becomes a refusal
   case (code asserted, ledger unchanged); a 0.4.0 success case added
   through both `republishSite` and the existing CLI helper.
10. `dev-cf-domain-purchase/test/purchase-approval.test.ts:347-350`
    rewritten to assert approve refuses 0.3.0 (no
    `legacy-anonymizer` literal).
11. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`
- `.claude/skills/admin-satellite-republish/scripts/republish.ts`
  and `SKILL.md`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
  (~730-745, ~890-935) and `SKILL.md` (~55-70)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`
  (~175-210)
- `.claude/hooks/tests/republish.test.ts` (CLI-helper pattern)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the `execBuild` inline site_url derivation is NOT
  needed here; for refusals copy each file's adjacent halt style
  (`SATELLITE_*` / `HALT:` / `Error('CODE: ...')`).

## 4. Change list and needed interfaces

- Delete the file in criterion 1; edit the files in criteria 2-10.
- Keep-set imports available to the fixture:
  `LEGACY_BUILD_PHASE` from
  `_shared/libraries/build-record.ts`, `BUILD_SUMMARY_PATH` /
  `BUILD_REPORT_PATH` from
  `dev-cf-pages-deploy/scripts/libraries/paths.ts`, `treeHash` from
  `_shared/libraries/tree-hash.ts`.
- `admin-satellite-publish-cadence/SKILL.md:37` (dry-run exit-0 on
  0.3.0) stays: only `--apply` mutation refuses.
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not modify keep-set code: preflight/index.ts, deploy
  `libraries/{ledger,paths,contracts}.ts`, `_shared` build-record.ts,
  `satellite-ledger.ts`, `ledger.schema.json`, shutdown fixtures.
- Do not change drip dry-run behavior or reject's 0.3.0 branch (owned
  elsewhere / out of scope).
- Do not touch other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: keep-set edits break C4; behavior changes outside
  the brief break other suites; scope changes need B. Exception:
  revised brief.

## 6. Ordered steps

1. `bun install` (criterion 11 setup).
2. Delete the contract test; rewrite `site-fixture.ts` (criteria 1-2);
   prove no banned literal via grep and the helper loads.
3. Constants swaps + preflight.md reword (criteria 3-4).
4. Republish refusal + SKILL (criterion 5); show 0.3.0 refuses and
   0.4.0 live still republishes (red/green).
5. Drip refusal + SKILL + run-fixture rewrite (criterion 6); show
   `--apply` refuses on 0.3.0 while dry-run still exits 0.
6. Approve refusal + SKILL (criterion 7); show 0.3.0 refuses.
7. Evidence entry removal (criterion 8).
8. Test rewrites (criteria 9-10).
9. Section 7 command (criterion 11).

Advisory: about 15 files, under 48 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-11 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
