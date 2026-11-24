# Review A: history-free-without-rerun

Base reviewed: `c49b7f2f4aaf6e158715346afd339a222c6ab755` (AKROGON_BASE after the mid-pass refresh; seed-test-caller-env landed as `c49b7f2f4a`).
Head reviewed: `7e3e6c0166f3bf249378fb7b34f245ee8c133278` — three commits, `+29/−299` over three test files.

## Scope checked

Read plan.md (D1–D8, waves, verification), design.md locked lines, brief done-criteria, implementation/report.md, and the full diff `c49b7f2f4a..HEAD`. Workers U1–U3 each owned one file; lane commits carry one `Test-Change:` trailer per file, single-line, citing the leaf brief/#849.

## Findings

None. Verdict: **ready**.

## Verification evidence

- C1/C4 (once per merge verify, structural cost gone): report's `c1-grep` log — `grep -rn "test:satellite-content" .claude --include='*.ts'` empty (exit 1); package.json hits only at line 143 (own script) and 198 (`framework:verify:rest-b`); `materializeFramework|cpSync|git archive` absent from the test file. Confirmed by my own diff read: the spawn of `run test:satellite-content` and the checkout-copy helper are deleted, `package.json` untouched.
- C2 (gate skips in minimal consumer): `c2-gate-test-final` on `7e3e6c0166` — 1 pass, 17 expects, all four expectSkip cases on the inline-built scratch (`git init -b main`, site commit, `origin/main`, `origin/HEAD`, marker file). Non-vacuity: `gate-no-marker-red` run-check at planning shows the marker-absent gate emits no `skipped` key, so `expectSkip` goes red. `spawn` keeps `cwd`/`env`, drops only the 300 s timeout; bun's default limit applies per brief (C).
- C3 (no consumer-unavailable history): `c3-history-grep` — grep for `'show'`, `merge-base`, `AKROGON_BASE`, `origin/` across the suite's paths returns zero matches; `c3-scratch-suite` — `bun run test:satellite-content` in the scratch consumer (site commit as `origin/main`, framework snapshot commit, marker, AKROGON_BASE unset) exits 0, 929 pass / 0 fail, ~31 s, scratch removed. Once-only report evidence per design; no kept test required.
- `akrogon verify` receipt on the committed head: green (report records it; `check-setup`/`capture-cheap` logs under `implementation/`).
- File-level read: `verify-history-free.test.ts` now holds exactly one `test(`; kept symbols (`WORKTREE`, `GATE`, `MARKER_REL`, `git`, `spawn`, `consumerEnv`, `expectSkip`, `SkipReport`) unchanged in behavior; fs imports reduced to the five used ones; header describes current behavior. `chrome-label-context.test.ts` and `writer-contract-context.test.ts` keep every surviving test byte-identical; greps confirm `execFileSync`/`createLinkedRepo`/`REPO_ROOT`/`CONTEXT_BUILD_REL` absent from both, and `BuildArgs`/`dilutorBatchHandoff`/`routedHandoff` still used in writer-contract (lines 135, 146, 154, 156, 213, 297).
- Deleted-test coverage per the door's pre-cut read (verify-load `## Charting proofs`): the marker test guarded only `materializeFramework`; the two base-build comparisons were leaf-scope proofs whose live shapes stay asserted by kept tests (`expectChromeWriterContext`, slot-render, route-rule, copy-rule tests). No assertion nothing else covers was lost.

## Docs

No `AREA.md` in the diff; grep over `docs/`, `.claude/workflow/`, `CLAUDE.md`, `README.md` for the file/helper/test names returns nothing — no documented behavior changed beyond each file's own header, which the diff updates.

## Checks, paid runs, model-choice

- `checks` receipt green (verify above); no `advisory` configured.
- No paid sessions or covered operations in this leaf; nothing to join to `budget.jsonl`.
- No check or driver step added that reads model output; the leaf only deletes. No model-choice reading needed.
- `chromeRepairBatchHandoff` kept per plan D6 (pre-existing dead code, no remaining user before or after the leaf) — consistent with minimal-diff scope, not a defect.
- The leaf's own criterion proofs are unaffected by the new base (`git diff 7939daa582..7e3e6c0166` over owned paths and package.json empty); c2 was rerun on the new head anyway.
