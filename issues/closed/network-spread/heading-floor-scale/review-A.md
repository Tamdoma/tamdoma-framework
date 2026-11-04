# Review A: heading-floor-scale

## Scope

- Base: `77206757568c265027fca044f970fc0e40d700df`
- Reviewed head: `03f333f5fd79118bc02529d236e84e2f9cf0b0c6`
- Diff: one file — `.claude/skills/write-satellite-content/test/verify-network.test.ts` (+174/−12): new `describe('heading floor at network scale')` with T1/T3/T4/T5, `headingSite` hoisted to file scope, no product code touched. Matches plan scope exactly (U2 empty by D6).

## Criteria check

1. **Criterion 1** — T1 runs the spawned `verify-network.ts` CLI over a 10-site fixture carrying the verbatim #530 table. Asserts carrier-unit set (`site-1..9/home`, `site-10` absent), per-item `cross_site_heading_repeat` shape, per-row `also on` = other carriers sorted, 24 items total, `kind: paragraphs`, repair briefs written. Green on head: `check heading-scale-t1b: 0` and re-confirmed in `check heading-scale-final2: 0` on `03f333f5fd`.
2. **Criterion 2** — "peers count / only affected flagged" covered by existing `peers and exemptions hold` (green in final2 sweep). New arms: T3 (all-deployed cycle → empty affected, `copy-evidence.json`/`copy-judgment-state.json` absent, exit 0 empty repairs); T4 (missing affected body → exit 1 `UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/home`, findings.json names the page, no repairs); T5 (peer page missing → `body_sha256: null`, `headings: []`, peer manifest byte-identical, no `briefs/`). All green.
3. **Criterion 3** — vacuous: all cases green on HEAD; plan records M1–M4 mutation reds proving each test observes its violation (call-site removal, `affectedSites` bypass, silent drop, peer-read propagation). Confirmed plausible in logs; mutations reverted (only test file in diff).

## Verification

- `akrogon verify` on `03f333f5fd`: green (receipts `check-setup-…3650150`, `check-cheap-1793714013753-3650150.log`).
- Post-amend sweep: `check heading-scale-final2: 0` — 9 heading tests pass on the reviewed head.
- `Test-Change:` trailer present on `03f333f5fd`, cites the leaf's criteria. Commit is test-only.
- First verify went red on lint `noAssignInExpressions` (the leaf's own `CARRIERS` loop) — corrected, amended, re-verified; not a pre-existing failure.

## Docs

No documented behavior changed — the diff is test-only; `verify-network.ts` semantics untouched. No doc or AREA.md follow-up needed.

## Findings

None.

## Verdict

ready
