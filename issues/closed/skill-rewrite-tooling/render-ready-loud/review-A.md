# Review A: render-ready-loud

Base `852bf22ef`, reviewed head `94a4346c4` (2 commits: `de30f4c81` export-only, `94a4346c4` reader fix + new test). Reviewed the full `git diff 852bf22ef..HEAD` — 2 files, 161+/13-.

## Verdict: ready

## Verification evidence (rerun on reviewed head)

- `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` → 10 pass / 0 fail (run during implement on identical diff).
- `bun run hooks:typecheck` → clean, exit 0 (extra run by reviewer; not a configured check).
- Implement proof on file: `bun run hooks:selftest` 2182/0, `bun run hooks:parity` 17/0, `contracts:verify` ok; `test:content-quality` before/after verdict lists byte-identical (report.md).
- Fail-first evidence real: `implementation/fail-first-output.txt` shows 7 negatives returning empty/partial Sets against export-only commit `8c6c0171d`.

## Findings

None. Checked against plan D1–D9 and brief criteria 1–4:

- Interface: `RenderReadyTableError` with `reason` union + `path`; `standardPageSlugs(skillPath = iaSkillPath)`; `iaSkillPath` not exported; `:39` call unchanged. Matches D1/D2.
- Marker adjacency: `tableStart` skips only blank lines; non-`|` line or EOF → `missing-table`. Verified `findIndex` -1 → `tableStart === markerIndex` covers EOF. Matches D3.
- Header validation: exactly 2 header cells + separator cells `/^:?-{3,}:?$/` → else `malformed-table`. Matches D4.
- Row validation: `tableCells` counts interior cells (trailing `|` tolerated, leading required). ≠2 → `unparseable-row`. Named skips in locked order, `When uncertain` exact after trim, extraction regexes and `slugify` byte-identical (diff-verified). Zero slugs → `no-slugs`. Matches D5/D6.
- Tests: negative cases on mkdtemp variants, pin asserted as literal Set for both call shapes; fail-first and pass-after both evidenced. Criterion 4 proven by identical fixture verdict lists, not just "all pass".
- Owned paths respected; no `issues/` on branch; no `Test-Change:` obligation (no existing test file changed — verified `git log` trailers absent and unneeded).
- Mismatch resolution sound: `When uncertain about this page` does yield slug `when-uncertain-about-this` under locked regexes; `When unsure` is the correct negative and matches positions-A. Plan D9 limitation honestly carried into report.
- No operator actions, no env/credential needs, no grants consumed.
- Docs: `test-content-quality/SKILL.md` describes the `run-content-quality` subroutine surface only; `standardPageSlugs` is an internal script export, no documented behavior changed, no AREA.md touched. One line per the doc rule: no documented behavior changed.

## Re-check after check.repair — 2026-10-05

Prior reviewed head: `94a4346c4`. Repair head: `5c7274359` (B: `52726e6db` regression tests + `5c7274359` fix).

Inspected only `94a4346c4..5c7274359`:

- `5c7274359` changes `separatorCells.length === 0` to `!== 2` — minimal, matches plan D4 (2-column separator). `tableRows.length <= 1` still yields `separatorCells = []` → `malformed-table`; semantics for the previous failure case unchanged.
- `52726e6db` adds two regressions mutating the real `SKILL.md` separator (1-col, 3-col) — real consumed text, `Test-Change:` trailer present and accurate (`review-B F1`, no existing expectation changed). If the real separator string ever changes, `source.replace` no-matches and the variant equals the live file, so `tableError` fails loudly — drift is loud, not silent.
- No defect introduced by the repair. Earlier findings and verdict stand.

Merge-attempt handoff M1–M7 (red `framework:verify`, missing `node_modules`): resolved by A in check.fix via `bun install`; all seven commands rerun exit 0 (`implementation/report.md`, check.fix section). Environment-only repair; no diff.

Verdict: ready (unchanged).
