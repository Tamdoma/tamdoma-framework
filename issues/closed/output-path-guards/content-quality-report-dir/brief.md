# Brief: content-quality-report-dir

## What
`test-content-quality` resolves its report directory and its quarantine directory through one function that keeps the absolute workspace root intact: the derived default is `<workspace root>/deliverables/testing/content-quality/<project>` computed from the matched prefix string, never from `join(...prefix.split('/'))`. `report_dir`, when present, wins as today. `deliverable_dir` precedence is unchanged.

## Why
Splitting an absolute path on `/` and joining the parts drops the leading slash, so reports land at `<repo>/home/...` and the intended directory stays empty (seed 28). The quarantine resolver repeats the defect.

## Done-criteria
1. `content-quality-core.ts` has one exported resolver used by both `resolveReportDir` and `resolveQuarantineRunDir`; the split-and-join expression is gone.
2. `bun run test:content-quality` runs the core against a temp repo and asserts on disk and in the logged `report_json_path` and `report_md_path`: absolute content root with `report_dir` omitted lands under the spec tree and no `home/` directory is created anywhere in the repo; spec-rooted (`/.spec/...`) content root the same; explicit `report_dir` respected; trailing slash and nested content directory handled.
3. A quarantine test triggers `ValidatorHalt` after handoff loading and asserts the derived directory is renamed to the sibling `08-content-quality.failed.<timestamp>` under the same absolute parent; an ordinary validation failure still exits 1 with no quarantine.
4. Existing fixtures in `test/run-fixtures.ts` keep passing; no stray tree is moved or deleted.
