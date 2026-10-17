# Review A: prep-docs

Base: `7190ac4b6` — reviewed head: `9e3f1a9de` (3 commits: `3f257929d` test, `43f60ae6e` code, `9e3f1a9de` docs).

## Scope checked

Whole diff `7190ac4b6...9e3f1a9de` vs plan.md D1–D8, brief done-criteria 1–3, design exclusions, implementation/report.md.

## Verification evidence

- `check criterion1: 0` — both planned cases green on `9e3f1a9de` (log `implementation/check-criterion1-1792131535127-91867.log`).
- `check criterion1-red: 1` — both cases red on base for the intended missing behavior (log `implementation/check-criterion1-red-1792131331669-4189379.log`).
- `check criterion2-3-docs: 0` — "repo clone root" present in all six named doc files.
- `akrogon verify` — green on `9e3f1a9de` (`verify leaf ...: green`, `verify cheap: 0`).

## Judgment

- D1 implemented as planned: halt condition, code and phase unchanged; message names the repo-clone-root base; `expected_output_dir` emitted only when `path.posix.join(repo_subdirectory, output_dir)` resolves inside `repo_subdirectory`. `../shared-dist` and absolute paths produce no suggestion. `DeployHalt.context` and `deploy-error.schema.json` `context` accept the added string field; `writeFailure` persists it; the thrown error is operator-facing.
- Docs changed: SKILL.md, emit-deploy-config.md, resolve-deploy-target.md, preflight.md, quickref.md, blueprint seed — each states the repo-clone-root base and the `website/dist` example; none implies a `repo_subdirectory` base. Machine-written statement present in emit-deploy-config step 7 and quickref. No `AREA.md` in the diff; grep found no other doc claiming the old halt wording or a conflicting `output_dir` meaning (the remaining `relative to repo_subdirectory` phrase describes the wrangler `assets.directory` emission, which is its real meaning).
- Criterion proofs: criterion 1 has a real-boundary test pair exercising `runPrep` end to end plus the persisted `workers-deploy-error.json`, red at base, green on head. Criteria 2–3 are prose proven by quoted changed lines in the report; spot-checked against HEAD — quotes accurate.
- Exclusions respected: `output_dir` meaning, `assets.directory` derivation, deploy.yaml persistence untouched; #270 join defect untouched.
- No Fix found. The seed placeholder carrying inline explanation is deliberate per D6; `Test-Change` trailer on `3f257929d` cites #176 as required.

## Findings

None.

## Verdict

ready
