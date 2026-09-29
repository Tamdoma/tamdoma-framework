# Brief-5: deploy branch, build dispatch, end-to-end, docs

## 1. Goal

Close the leaf: deploy preflight contract branch, post-render audit+comparison dispatch with `network-build` entries, all end-to-end and negative suites, touched docs. Plan D4, D12, D17; brief C15, C19, C22 (deploy half + remaining), C23, C24 (comparison half).

## 2. Numbered acceptance criteria

1. Renderer deploy preflight reads the build record: halts `STALE_BUILD_DETECTED` when current dist hash differs from record or `staleBuildInputs` non-empty, naming each changed input incl. `site_url`; halts `MISSING_RECORDED_HASH` when the ledger has no completed `site-render` output hash for the site. Baseline is the latest completed `site-render` `output_hash`. Legacy branch keeps checks and messages.
2. After every affected site renders, the run calls real per-site audit per affected site and `run-network-comparison.ts` over every dist, writing `09-network/network-deploy-readiness.json`. `network-build` completed entry (site_id null) only after every audit + comparison pass; any failure appends failed `network-build` naming site/check, exits non-zero, leaves phase pending. Test: one injected failing site shows its `site-render` receipt written and no completed `network-build` entry.
3. Negative tests, one per case: renderer site with `already_anonymized` summary and no record refused by deploy; legacy site with record and no summary refused; dist byte changed after audit refused; tampered record hash refused; change to tokens, variant assignment, page schema, content, one image byte, or ledger domain after build refused with the input named.
4. `anonymize-deploy-contract.test.ts`, deploy-core tests, and `test:token-contrast` fixtures pass unchanged. E2E on one renderer + one legacy fixture site calls real record writer, audit, and preflight; both pass; criterion 3 mutations fail.
5. Affected-site render: built two-site network with open cycle for site-1; run writes site-1 dist/record/receipt; site-2 hash and ledger entry unchanged; network comparison still reads site-2. No-cycle network renders and audits every site.
6. Docs: new skill SKILL.md + run route accurate for the shipped surface; any doc the diff made stale updated (gather via `skills:scan`/`contracts:verify` output); AREA.md files kept to 40 lines max with exactly Commands, Key files, Non-obvious patterns, See also.

## 3. Read-first list

- Plan D4/D12/D17, design "Production sequence" step 5-6 + "run CLI" paragraph, deploy `assertBuildFresh` + `readRecordedOutputHash` (current code)
- Brief-1..4 outputs: build-record API, render-sites CLI, audit branch + handoff constructors, expectations fixtures (reuse, do not rebuild)
- `run-network-comparison.ts`, ledger `phase_log` entry shape, existing deploy contract tests
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit deploy preflight (`assertBuildFresh`) + `ledger.ts` (`readRecordedOutputHash` gains renderer branch reading latest completed `site-render` entry): branch on `ledgerBuildContract`.
- Edit/extend the `run` CLI path in dev-render-satellite: after affected-site loop, run comparison over every dist, gate the `network-build` entry (completed vs failed + non-zero). Reuse `updateNetworkLedger` and existing comparison runner.
- Tests: preflight halts, dispatch gating + injected-failure, 5-6 negatives (deploy half; coordinate with brief-4's audit refusals, no duplicates), legacy suites unchanged, mixed e2e, affected-site (extend brief-2's fixture with comparison assertion). Red then green.
- Docs: skill docs + stale-doc sweep.

## 5. Do-not, reasons and exceptions

- Do not change renderer output, frozen bundles, expectations, Q34, or audit branch: briefs 2-4 own them; test against them as-is. Exception: mismatch return with evidence.
- Do not change legacy deploy checks or messages: C19/C23 require them stable. Exception: none.
- Do not weaken any criterion or failing test to green: repair code, not expectations. Exception: none.
- Do not leave touched docs stale: this brief owns the sweep. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: earlier briefs read-only; legacy deploy stable; no weakened tests; docs swept; mismatch over silent scope change.

## 6. Ordered steps

1. Deploy branch (criterion 1): implement both halts; tests red/green.
2. Dispatch gating (criterion 2): comparison call + network-build entries; injected-failure test red/green.
3. Negatives + suites + e2e (criteria 3, 4): deploy negatives, legacy suites unchanged evidence, mixed e2e red/green.
4. Affected-site + no-cycle (criterion 5): extend fixture, assertions red/green.
5. Docs (criterion 6): skill docs accurate, stale sweep, AREA.md shape.
6. Run section 7 command; repair within this brief only.

Advisory size: about 10 files and under 40 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted output and section 7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
