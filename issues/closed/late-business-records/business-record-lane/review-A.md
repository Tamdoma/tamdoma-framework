# review-A — business-record-lane

## Base / head

- Base: `905eb1491` (origin/main after refresh)
- Reviewed head: `54b8dd155`
- Verify receipt: `implementation/check-cheap-1792579591842-737527.log` — `verify leaf 54b8dd155…: green`

## Evidence reviewed

- `git diff 905eb1491..HEAD` — 10 files, 634+/8−.
- Targeted runs on head: `business-record-lane.test.ts` 10/10, `business-record-lane-resume.test.ts` 1/1, regression set (`business-write-process`, `business-read-guard`, `declared-output-window`, `user-phase-gate`) 74/0, `bun run hooks:typecheck` clean.
- `implementation/report.md` — criteria proof mapping, deliberate-break record, worker returns.
- `plan.md` `## Implementation notes` — D3 claim refinement, classifier signature note.

## Judgment

### Decisions vs diff

- D1/D2 (window split at admission, lane const): `buildDeclaredOutputAuthority` routes the lane's `business_paths` to `create_only_business_paths` + `claimed_business_paths: []` and leaves `business_paths` empty; gate consults the window alone — as planned.
- D3 (create-only): `decideRecordLaneWrite` allows `Write && !exists && claim`; denies otherwise with `user-phase-write`. The claim field is the documented refinement — a pretool allow never materializes the file, so a repeat Write to a still-absent path is provably not a create without it. Deliberate break (`!exists` removed) turns the new pre-existing-path case red; restored.
- D4–D6 (skill shape, direct mode, log contract): SKILL.md frontmatter resolves in the real registry (fork, opus/medium pin, handoff kind, log output, admin workspace, no produces); body halts on existing/`from-client/` and writes the log with `inventory`.
- D9 (classifier): third param `skillName`, lane bypass after invalid refusals; `validateBusinessPaths` passes `h.skill`. Non-lane path unchanged.
- Doc claims verified against live files: `halt.md` carries both codes + the procedure; `handoff-schema.md` row carries the lane clause. No other docs claimed changed behavior.

### Criteria

- C1: resume test green — halted prep → lane dispatch → records materialized → `completion_outcome: passed`, state byte-identical, rerun admitted.
- C2: all six refusal shapes denied via real `index.ts` exits 2.
- C3: `handoff-business-path-undeclared` stands for non-lane; exact producer overwrite still allowed.
- C4: registry assertions green; docs assert the lane contract.

### Test-Change trailers (7)

- `a21f1e3fe` category `'administration'` — registry `PREFIX_TO_CATEGORY`; correct.
- `b42cbbb13` qualified `website/ecommerce-website` — bare name needs `activeWorkspace()`, null pre-seed; correct.
- `e1304f2ff` `.spec/config.md` seed + resolved produces — `ensureSpecExists` template gap + third-param contract; correct.
- `9451eb3ed` `forkPromptEntry` + effort/version on assistant entry + materialized records — context-delivery fingerprint, effort-evidence, and inventory-on-disk obligations; correct.
- `54b8dd155` PREEXISTING case — makes `!exists` provable by deliberate break; correct.

### `Test-Change:` trailer coverage

Both new test files are recorded test paths from plan.synthesis; every later commit touching them carries the trailer. Product commits carry none, as required.

## Findings

### Nits

- **N1** — `BUSINESS_RECORD_EXISTS` is emitted by the lane SKILL.md but is not in `halt.md`'s first-class code list. Deferred: the halt is worker-side (the write gate already denies the overwrite); the orchestrator-facing codes `MISSING_BUSINESS_DATA`/`PRODUCT_RECORD_MISSING` are listed. Promote to Fix if an orchestrator path is shown to parse or dispatch on `BUSINESS_RECORD_EXISTS`.
- **N2** — A pretool-allowed Write that the real tool then fails leaves the path claimed for the window's ~60-min TTL; a retry inside the same window denies. Deferred: recorded in `implementation/report.md` known limitations; the orchestrator's documented recovery is a fresh dispatch, which opens a fresh window.

## Verdict

`ready`
