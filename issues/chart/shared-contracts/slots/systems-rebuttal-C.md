# Systems rebuttal, slot C

Disagreements with systems-merged.md only. Code read at abf845de2, 2026-10-10. Paths relative to the framework root.

## R1. X3 evidence line "verifyRemoteProductionCommit used only by review deploy" is wrong
`dev-cf-workers-deploy/scripts/deploy-core.ts` calls it at four sites: `:2093` (`expectedReviewCommit`), `:2477` (`runEmdashBringUp`), `:2759` (`persistReviewOffSource`), `:2920` (`attachEmdashGoLiveConfig`). The static bring-up path has none and halts at `:769` (`validation/build-poll`). The gap is "static bring-up skips a proof that EmDash bring-up already runs", which is a narrower and cheaper fix than the merged line implies: reuse `:2477`'s call in the static route step 1. Tier better-than-training.

## R2. L2 discriminator: B is right, `context: fork`, not `lane: script`
`.claude/workflow/scripts/contracts-verify.ts:330-334` defines the rule on `fm['context'] !== 'fork'`; 85 SKILL.md files declare `context: fork`; `.claude/schemas/skill.schema.yaml` has no `context` field (grep: only `context-files` and `context_loading`), and `lane` absent means fork (`:183-188`). The guard must use the same predicate as contracts-verify, so `evaluateDispatch` reads `context`, not `lane`, or both rules call one shared predicate. C withdraws `lane: script`. Follow-up finding: `context` is checked by contracts-verify but undeclared in the skill schema, which is one more X2 split (rule in a script, field absent from the schema).

## R3. X2 leverage (a) vs (b): no new registry file, but reader-side declarations do not exist yet
B's point stands: a registry file is a second stock. But "derive from existing declarations" only works on the writer side today. `write-network-link-plan/SKILL.md:61-64` declares the output ("Must end with 04-content/dilutors.json"); the reader names the file only in a prose table cell, `test-audit-satellite-network/SKILL.md:56`. A cross-check needs a structured reader-side declaration (a `reads:` or input `path` field) in the skill schema, then contracts-verify pairs writer `outputs` with reader `reads` by file name and resolves one schema. Position: (b) with a schema field added, not (a).

## R4. #208 scratch rule: C withdraws the leaf
Every in-tree writer checked uses `os.tmpdir()`: `hooks/tests/internal-gate-function.test.ts:57-58`, `_shared/libraries/motion-vocabulary/scripts/collect-all.test.ts:21`, `_shared/libraries/secret-env/scripts/collect-all.test.ts:32`, `_shared/scripts/pool-smell.test.ts:11`, `arch-create-analytics-config/test/selftest-aggregation.test.ts:23`. No `mkdtempSync`/`writeFileSync` under `import.meta.dir` found in `.claude/skills` (grep 2026-10-10). The audit scanner walks only `.claude/skills` and the satellite roots and tolerates ENOENT (`test-audit-satellite-network/test/transient-fs.ts:27-34`). No live conflict, so B's "no leaf without a live conflict" holds.

## R5. X6 "one helper (C) vs per-grammar adapters (B)" is not a difference
C proposed three per-grammar fixes: a lint ban on file-URL `.pathname` (URI grammar), one systemd unit renderer that quotes and sets `Environment=PATH` (systemd grammar), and `process.execPath` for child spawns (no grammar). No universal escaping helper was proposed. Drop the line from "Points where slots differ".

## R6. Grouping: C concedes B's emdash-fleet split, keeps #190 separate
#198 and #200 are both fixed in one file, `admin-emdash-fleet/scripts/run-schedule-install.ts:57,79` (unit rendering), so B's "unattended execution" chart is the tighter boundary. #190 shares only the quoting class with #198 and lives in test harnesses (`admin-factory-update/test/fixture-harness.ts:21`, `dev-cf-pages-deploy/test/_helpers/network-fixture.ts:332`); the lint rule on `.pathname` is its leaf. Withdraw `paths-cross-boundaries` as a chart; keep the lint rule as a leaf under test-paths-with-spaces.

## R7. X1 leverage (d) "representative scenarios at owners" does not close the loop on its own
A representative scenario is still authored from belief: the offline wrangler stub was a representative scenario of 4.54.0 and was wrong on `whoami --json` (`dev-cf-pages-deploy/test/offline-cloudflare/index.ts:3-5` vs `data/wrangler-version.txt`). Scenarios fix which conditions are covered; recordings fix whether the stub's answers are true. Both are needed: scenarios choose conditions (B), each stub answer in a scenario traces to a recorded real response keyed to the pin (C). Tier better-than-training for the stub mismatch, model-knowledge for the method split.
