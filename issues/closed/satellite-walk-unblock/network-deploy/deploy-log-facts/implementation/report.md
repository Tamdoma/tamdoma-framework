# Report: deploy-log-facts

Base: `96998448691a551a577187c5fa1bb36202e498c9` (origin/main, unchanged — rebase no-op)
Head: `b42995e4d63c3dd8c5d497db8bf0197c5966558b`

Serial-solo run (one unit in one wave per plan). No workers, no sub-briefs.

## Changed files

- `.claude/hooks/infrastructure/log-facts.ts` — added `LogFactsWrite`, `renderFactsYaml` (js-yaml `dump`, contract key order), and `writeLogFacts(logPath, facts, body)`: resolves the path, renders `---\n<yaml>---\n\n<body>`, parses the rendered bytes with `parseLogFacts(content, logFactsContextForLogPath(logPath))`, and only then mkdir+write. Refusals propagate `UnresolvedLogFacts`; nothing is written on a failed parse.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — exported `SKILL_NAME = "dev-cf-pages-deploy"`; the five `outputs.log_path` writes (`finishLivenessFollowUp`, hash-identical shortcut, `finishActivatedDeploy`, `runSingleSiteDeploy` tail, `runPerPitchDeploy` tail) now call `writeLogFacts` with `DONE`/`complete`/`[]`. Pitch `mkdir` for the log dir dropped (writer owns it).
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — `SKILL_NAME` imported; the FAILED write (`NETWORK_INCOMPLETE` path) and the DONE write now call `writeLogFacts`. `fs/promises` import removed (no direct writes remain); the pre-write `mkdir` dropped.

## Commands and results

All runs on head `b42995e4d` unless noted; logs under `implementation/`.

- `check log-facts-writer: 0 implementation/check-log-facts-writer-1793516572196-1120665.log` — `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts`: 36 pass (proves C4: round-trip through the dispatch-context reader, contradiction refusal writes nothing, units-context refusal writes nothing).
- `check network-deploy-log-facts: 0 implementation/check-network-deploy-log-facts-1793516577483-1121663.log` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`: 10 pass (proves C1 DONE and C2 FAILED through `readLogFacts` + `logFactsContextForLogPath`; all pre-existing cases still green on the new body-with-frontmatter format).
- `check deploy-core-log-facts: 0 implementation/check-deploy-core-log-facts-1793516583236-1127141.log` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`: 56 pass (proves C3 per-site and per-pitch DONE).
- `check redeploy-reconcile: 0 implementation/check-redeploy-reconcile-1793516597984-1138864.log` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`: 22 pass (touched consumer paths: `finishActivatedDeploy`, reconcile).
- `check deploy-typecheck: 0 implementation/check-deploy-typecheck-1793516601418-1146869.log` — `bunx tsc --noEmit --strict --moduleResolution bundler` on `run-network.ts` + `deploy-core.ts`: clean (plan D5; an earlier `tsc` bare-name run 127'd, no `tsc` on PATH outside bunx — recorded command `check deploy-typecheck: 127 ...-1138866.log`, superseded by the bunx run).
- `akrogon verify` on `b42995e4d`: **green** (configured `checks.cheap`: install, `guard own-modules`, `framework:verify:cheap` including `hooks:typecheck`, `skills:typecheck`, `lint`).

## Done-criteria

1. `run-network` success log resolves DONE/complete/`[]` through the dispatch-context reader — proven by `run-network log resolves DONE through the dispatch-context reader` (network-deploy-log-facts log). Red-on-base shown at planning (`log-facts unresolved`, the #511 failure).
2. `run-network` failed log resolves FAILED — proven by `run-network failed log resolves FAILED through the dispatch-context reader`.
3. `deploy-core` per-site and per-pitch logs resolve DONE — proven by `per-site deploy log resolves DONE through the dispatch-context reader` and `per-pitch deploy log resolves DONE through the dispatch-context reader`.
4. Rendered logs parse back under the dispatch context; `PARTIAL`+`complete` refused unwritten — proven by the three `writer: writeLogFacts` cases. V-case reds recorded in plan.md.

## Limitations

- `shutdown-core.ts` writes a JSON status report to `log_path`, which resolves through the parser's JSON-log boundary, not the writer — unchanged, outside the brief's write list.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` writes plain `DONE` logs for a different skill — outside this leaf (its dispatches are not `dev-cf-pages-deploy` route writes named by the brief).
- The writer resolves dispatch context at write time; a script run outside a dispatch sees no record and validates schema+contradictions only — by design (the read side enforces context at completion).
