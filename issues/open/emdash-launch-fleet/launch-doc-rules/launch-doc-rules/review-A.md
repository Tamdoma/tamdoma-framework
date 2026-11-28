# Review A: launch-doc-rules

- Base: `d568b9e2e01e4f67a1754922ec037c2d741ab7b6` (origin/main, AKROGON_BASE)
- Reviewed head: `a1eaa34974485ccc318d50ae90fbe0995f6be84a`
- Initial review, blind of B.

## Verdict: ready

## Findings

None. No Fixes, no Nits.

## Evidence

- `git diff d568b9e2e0...HEAD` read whole: 3 files, +31/-30, all inside the design's owned surfaces (`launch-core.ts`, `launch-preflight.test.ts`, `launch-sequence.test.ts`). Excluded files (`convert-fit.ts`, `write-profile.ts`) untouched.
- The deletion is exact: brand block (comment through both halts), `readdir` from the import (verified no other use in the file: `grep -n "readdir" launch-core.ts` empty), and the docstring clause. Plan D1/D2/D6 followed verbatim; preflight ordering otherwise unchanged, env and import-guard checks intact.
- Criterion 1 proof green on reviewed head: `check-final-c1-preflight-proof: 0` (13 pass), and the AC1 case implements exactly what the brief's parenthetical prescribes: the outdated `brandDir` assertions changed with the decision as their reason, convert-fit's `BRAND_FILE_MISSING` asserted once per halt with no second launch finding (`not.toContain(brandDir)` discriminates the deleted halt's absolute-path message), plus the positive renamed-logo pass.
- Criterion 2 proof green on reviewed head: `check-final-c2-goliveready-proof: 0`; base red recorded at planning (`check-base-c2-goliveready-red`). The deletion matches the brief exactly: only the catalog row assertions went, `go-live-ready.md` assertions stay; the mutation evidence (`red-c2-doc-mutation`) shows the surviving assertions are not vacuous.
- Deliberate-break evidence on record: base product red (`red-c1-brand-base-product`, the defect itself) and favicon-keep mutation red (`red-c1-favicon-mutation`), satisfying fail-before/pass-after for a bug fix.
- `akrogon verify` green on the reviewed head: setup 0, cheap 0 (`check-setup-1795885778218`, `check-cheap-1795885803423`).
- Indirect-consumer sweep: `runLaunchPreflight` callers outside the two owned test files — none; `launch-sequence.test.ts` uses it at :1017 with the unchanged fixture brand files. Full-file run `review-a-launch-sequence-full: 0` (36 pass) confirms no collateral effect.
- Stale-doc sweep: `grep "needs logo|needs favicon|logo file missing"` over `.claude/` and `docs/` — zero hits. Documented behavior pages opened (`launch-preflight.md` frontmatter line, SKILL.md :139 row, `convert.md` `BRAND_FILE_MISSING` row): all still true, since convert-fit checks brand files inside the same preflight run. No documented behavior changed; no AREA.md in the diff (the AREA.md listing check is not owed).

## Judgments worth recording

- The docstring edit is inside "the preflight logo block" as a surface: the clause narrated the deleted halt in the file's own contract sentence, and leaving it would be a false statement about the product. plan.md records this under Implementation notes. Not a finding.
- The positive-case fixture renames only the top-level `logo.src`, leaving `header.logo.src` pointing at the deleted `logo.svg`. Convert-fit reads only the top-level `logo` (`brandFileFindings` :200), so the test is exact for the criterion's words (`site-chrome.json logo.src`). No consequence today; not a finding.
- `(message.match(/BRAND_FILE_MISSING/g) ?? []).length).toBe(1)` is a count over a deterministic error string, not a model choice; the one-right-answer source is the refusal construction in `runLaunchPreflight`. Not a model-choice reading.
- No paid activity, no grants, no fixtures created outside test tmpdirs, no env inputs; `akrogon status` shows no `Missing:` lines. Nothing unexplained.
- `implementation/report.md` matches the required fields: changed files, commands with results and artifact paths, base/head, criteria, limitations. No report gap.
