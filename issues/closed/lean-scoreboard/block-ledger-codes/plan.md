# Plan: block-ledger-codes

Parallel run, one wave of 3 units (U1 index/spec-path, U2 typed-entry, U3 personal-browser), plus a final verification wave. Units own disjoint paths, share no test resource, and no unit depends on another.

## Decisions

- D1. `index.ts` derives the ledger `code` by parsing the message's own bracket prefix: `/^\[tamdoma\]\[BLOCK\]\[([a-z0-9-]+)\]/` on the refusal message, falling back to the validator's hook name when the match is absent. This answers the design's `Open for the plan`: the bracket code comes from the message, never `validateOrchestratorWork`'s `type` value (`artifact`/`qa`/`browser-automation`/`log`), and no validator result shape changes. Every message already carrying a bracket (`orchestrator-write`, `user-phase-write`, `unconfirmed-termination`, `worker-binary-write`, `yaml-schema-load`, `log-route`, `fork-scratch`, `selection-fields`, `progression-tuple`) thereby gets its own code with no per-validator edit.
- D2. `index.ts` normalizes the printed and ledgered refusal message: when the message does not begin `[tamdoma][BLOCK][`, the printed and diagnostic form becomes `[tamdoma][BLOCK][<hook name>] <original message>`. This one mechanism satisfies criterion 1's "every such refusal message begins with the prefix" for every present and future validator, including `deploy-accounts` (named in criterion 1's fallback list but absent from the design's owned surfaces — no per-file edit needed there) and the manual-invocation fallback message (which gains `[write-validation]` in its literal so the invariant holds there too). The normalization prepends only when the prefix is absent, so source-prefixed messages pass through byte-identical.
- D3. The validators the design owns still get their prefixes at source: `validate-spec-path.ts` (mandatory — its per-violation codes are not derivable from the hook name), `validate-state-transition.ts` (`[tamdoma][BLOCK][state-transition] ` prepended), `validate-batch.ts` (`[tamdoma][BLOCK][batch] ` prepended), `validate-partner-identity.ts` (`[tamdoma][BLOCK][partner-identity] ` prepended). In every case the existing `BLOCKED:` text is kept verbatim after the prefix, so the substring assertions the design counted (10 in-repo matches on the spec-path family texts, all `toContain`) survive unchanged; no whole-message pin exists anywhere in the repo (grep over `.claude/hooks/tests` at plan time).
- D4. `decideSpecPath`'s refusal messages carry one of the six criterion-2 codes, assigned at the violation producers: the `..` segment check → `spec-path-traversal`; `Cross-workspace write targets` → `spec-path-cross-workspace`; `Workspace runtime path targets ... while no workspace is active` → `spec-path-no-active-workspace`; `Malformed framework-owned <family> path` → `spec-path-framework-owned`; `Malformed workspace runtime namespace path` / `Malformed structured <family> path` / `Known structured-path typo` / `Category-first workspace runtime layout` → `spec-path-malformed`; the unregistered-category branch → `spec-path-unregistered-category`. Mechanism: `protectedCoreViolation`/`workspaceNamespaceViolation` return `{ code, violation }` (or the violation site carries its code inline); the message renders `[tamdoma][BLOCK][<code>] BLOCKED: <violation>: <path>\n<guidance>`. The code list is verbatim from criterion 2 and B L6 — not this plan's to change.
- D5. The exit-0 hooks call `appendLedgerLine` directly (design: never `exitBlock`, which exits 2). Root argument: `process.env.CLAUDE_PROJECT_DIR ?? process.cwd()` — same as `exitBlock`'s root resolution, which answers the design's open question about the git common dir for a UserPromptExpansion hook (the payload carries no cwd field; CLAUDE_PROJECT_DIR is the harness-provided project root and the registry already resolves against it). A ledger write failure prints the same `[tamdoma][ERROR][block-ledger-write-failed]` line `exitBlock` prints and the hook proceeds — never blocking or crashing a user-facing denial over a bookkeeping write.
- D6. Row shapes for criterion 3: typed-entry → `{ rule: 'typed-entry', code: 'typed-entry', skill: <resolved skill name>, session: <stdin session_id>, attempt: null, file: null, diagnostic: <the reason text> }`; personal-browser → `{ rule: 'personal-browser', code: 'personal-browser-forbidden', skill: null, session: <stdin session_id>, attempt: null, file: null, diagnostic: <the reason text> }`. `attempt` is null: neither payload carries `tool_use_id` (UserPromptExpansion never does; the personal-browser matcher payload does not either). The `rule`/`code` split for personal-browser is a judgment call named here for review; the class table keys on `code` alone.
- D7. The JSON answers of both exit-0 hooks stay byte-unchanged (design's first option: prefix on stderr and in the ledger only). The step-bench fork consumes bracket codes from stderr transcripts, which both hooks already emit; no consumer parses the JSON reason by prefix; decisions unchanged means the JSON shape stays put.
- D8. `validateStateTransition` is unreachable at the Write/Edit entry today: the CLI never passes `context.previousState` (only `preWriteValidation`'s exported surface accepts it), so no state-transition refusal can fire in production. Criterion 1's ledger proof for it is therefore impossible at the entry; its coverage is the validator-surface test (spawned subprocess, since `detectRepoRoot` throws when `CLAUDE_PROJECT_DIR` and cwd resolve to different checkouts — learnings 2026-10-10) plus D2's uniform normalization if a caller ever passes previousState. Recorded here for review, not a gap this leaf fixes.
- D9. `spec-path-unregistered-category` is entry-shadowed at Write/Edit: `orchestrator-work` claims every log lane first (canonical-owner check fails for unregistered categories), so the spec-path unregistered-category refusal never surfaces at the entry. It is proven at the `decideSpecPath` surface; the other five codes have entry-reachable paths (context/ lanes and namespace violations are outside `orchestrator-work`'s output matchers) and get full entry proof. Recorded for review.
- D10. The spec-path family is reachable at the entry only where `orchestrator-work` does not claim the path first; the entry test cases use `.spec/user/../evil.txt` (traversal), `.spec/workspaces/<other>/user/x.txt` (cross-workspace), `.spec/workspaces/<absent>/user/x.txt` (no-active-workspace), the bare `.spec/workspaces/website` (malformed namespace), `.spec/orchestrator/foo.txt` (framework-owned), `.spec/design/context/foo/bar/baz.txt` (malformed structured), `.spec/shared/deliverable/design/skill/x.txt` (typo), `.spec/workspaces/website/design/context/proj/unit-specs/x.yaml` (category-first). All verified at plan time: each current run exits 2 with `spec-path` as the ledger code or (before the leaf) no code at all.
- D11. Test fixtures for ledger assertions are temp git repos (`git init` + one commit) copied with `copySkillDefinitions` plus the `workspaces/schemas/workflow/extensions/browser-packs` subtrees (write-lane-reachability precedent), so rows land in the fixture common dir, never the operator ledger. `typed-entry.test.ts` and `pretool-personal-browser.test.ts` are converted to this fixture for every spawn (previously they ran with `CLAUDE_PROJECT_DIR` on the real worktree — harmless before this leaf because nothing was written, mandatory after).
- D12. No proof machinery is new: every proof command is `bun test --isolate` on files inside the existing selftest glob, which `hooks:selftest` picks up with no wiring; `tsconfig.hooks.json` already typechecks them (probe green at plan time).
- D13. `run-satellite-live-replay.ts` reads the ledger but never keys on `code == "orchestrator-work"` or `"spec-path"` (grep at plan time: its code use is exit codes and its own trial-stop codes; `judgeProbe` matches on file/attempt, not code values). Answering the design's open question: no consumer adjustment is needed in this leaf; the census reader belongs to the stop-census leaf per the design's exclusions.

## Notes for review

- Brief vs design: no conflict. The design's owned-surfaces list omits `validate-deploy-accounts.ts` although criterion 1 names `deploy-accounts` in its fallback list; D2 covers it centrally, which is also the mechanism for every unlisted validator (`yaml-frontmatter`, `body-blocks`, `section-contract`). The design wins nothing and loses nothing: its list is about which files *need* edits, and only spec-path truly needs one.
- D8/D9 record two entry-unreachability facts that bound what "entry proof" can mean for state-transition and unregistered-category. The brief's "any validator index.ts runs" reads on validators that can fire; the tests prove every firing validator at the entry and the two shadowed ones at the validator surface.
- `env_names` (GOOGLE_OAUTH_*) in state.yaml are repo-config, not this leaf; readiness.yaml is empty; `akrogon status` shows no `Missing:` lines. No credential, grant or paid call anywhere in this leaf.
- `personal-browser`'s `rule`/`code` split (D6) is a judgment call; the census keys on `code` alone.

## Read-first paths

- `docs/reference-index.md` — repo grounding index.
- `.claude/hooks/AREA.md` — hook layout: `infrastructure/block-ledger.ts` is the common-dir ledger `exitBlock` appends to.
- `.claude/hooks/index.ts` — the Write/Edit orchestrator; ledger code currently `failedHook?.hook` in both the stdin path and `runManualInvocation`.
- `.claude/hooks/infrastructure/block-ledger.ts` / `hook-logger.ts` — `appendLedgerLine`, `exitBlock`, `blockLine`.
- `.claude/hooks/validation/validate-spec-path.ts` — `decideSpecPath`, `protectedCoreViolation`, `workspaceNamespaceViolation`; the six refusal families.
- `.claude/hooks/validation/validate-state-transition.ts`, `validate-batch.ts`, `validate-partner-identity.ts` — the `BLOCKED:` messages to prefix.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — bracket messages already correct; `type` values are not codes (D1).
- `.claude/hooks/pretool/pretool-personal-browser.ts`, `.claude/hooks/userprompt/typed-entry.ts` — exit-0 refusals needing ledger rows.
- `.claude/hooks/tests/block-ledger.test.ts` — the temp-git-repo ledger fixture pattern; `.claude/hooks/tests/write-lane-reachability.test.ts` — the subtree-copy fixture pattern; `.claude/hooks/tests/harness/skill-definitions.ts`.
- `learnings/LESSONS.md` — 2026-10-10 env/cwd repo-root guard (state-transition test is a spawned subprocess), 2026-09-13 `bun test` needs `./` prefix, 2026-09-26 bun test shared-process ordering (proofs run `--isolate` per file).
- `issues/chart/lean-scoreboard/forks/false-stop.md` — the class table the census keys on (codes are the leaf's contract).
- `issues/open/lean-scoreboard/stop-census/brief.md` criterion 2 — the exact spec-path code list (verbatim, locked).

## Interfaces

- `appendLedgerLine(root, entry)` in `infrastructure/block-ledger.ts` — the single ledger write surface.
- `HookBlockRecord { rule, code, skill, session, attempt, file, diagnostic }` — unchanged row shape; only `code` values change.
- Hook stdin/stdout protocol: Write/Edit refusals exit 2 with the message on stderr; typed-entry prints `{decision, reason}` JSON on stdout and exits 0; personal-browser prints `hookSpecificOutput` JSON on stdout and exits 0.
- `decideSpecPath(normalized, workspace, registeredCategories)` → `{ allowed, message }` — pure, no filesystem; the unit surface for all six codes.
- Test runner: `bun test --isolate ./.claude/hooks/tests/<file>` from the repo root; `bunfig.toml` preload applies (`TAMDOMA_TEST_RUN=bun-test` propagates into spawned hooks — the census skips such rows anyway, and fixture repos isolate them entirely).

## Waves

### Wave 1 — three independent units

#### U1: Write/Edit entry codes and prefixes

- Owns: `.claude/hooks/index.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/validation/validate-state-transition.ts`, `.claude/hooks/validation/validate-batch.ts`, `.claude/hooks/validation/validate-partner-identity.ts`.
- Edits:
  1. `index.ts`: the bracket-code derivation and message normalization of D1/D2 applied in both the stdin path and `runManualInvocation` (one shared helper); the manual-invocation fallback literal gains `[write-validation]` inside the prefix form.
  2. `validate-spec-path.ts`: violation producers carry codes per D4; messages render `[tamdoma][BLOCK][<code>] BLOCKED: <existing text>`; the unregistered-category message likewise.
  3. `validate-state-transition.ts`, `validate-batch.ts`, `validate-partner-identity.ts`: refusal messages gain their prefixes at source per D3.
- No decision logic changes; no result-shape changes (the plan's D1 makes a returned `code` field unnecessary — recorded as the resolution of the design's open question).

#### U2: typed-entry ledger row

- Owns: `.claude/hooks/userprompt/typed-entry.ts`.
- Edit: on the refusal path, `appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), { source: 'hook', ...D6 row })` before the JSON print; write failure prints the `block-ledger-write-failed` error line and the hook continues (D5). JSON answer and exit code byte-unchanged (D7).

#### U3: personal-browser ledger row

- Owns: `.claude/hooks/pretool/pretool-personal-browser.ts`.
- Edit: same as U2 with the D6 personal-browser row.

U1, U2, U3 share one wave: disjoint owned paths, no shared test resource (each test file creates its own temp git repos), no ordering dependency.

### Wave 2 — U4: green proof and verification

- Owns: nothing new; runs the recorded proof commands below and `bun run hooks:typecheck`.

## Criterion proofs

All proof commands run from the worktree root; every runner exists at `AKROGON_BASE` (the test files themselves are the only new inputs, committed in the test commit).

### Criterion 1 — entry refusals carry their own code and prefix

- Boundary: the real spawned `.claude/hooks/index.ts` CLI on real hook stdin payloads, in temp git repos — the exact harness boundary.
- Before state: `orchestrator-write`/`user-phase-write` refusals ledgered as `code: "orchestrator-work"`; deploy-accounts/batch/partner-identity diagnostics beginning `BLOCKED:` with no prefix.
- After state: one row per refusal, `code` = bracket code or hook name, diagnostic and stderr beginning `[tamdoma][BLOCK][<code>]`.
- Test: `.claude/hooks/tests/write-ledger-codes.test.ts` — 14 parametrized entry cases + validator-surface tests for state-transition/batch/partner-identity.
- Command: `akrogon run-check --name c1-entry -- bun test --isolate ./.claude/hooks/tests/write-ledger-codes.test.ts`
- Size: seconds (red run: 1.3 s). Rerun trigger: any edit to the five owned files or the test file.
- Product failure it catches: the census classing a protection stop as mixed or a form stop as its parent hook — the exact mis-count the brief names.
- Condition trace (per the plan rule): criterion 1 states one condition beyond the result — the code must be the message's *own* code, not the hook's. The parametrized cases cover both families in the same process invocation; a case asserting `code` equality fails whenever derivation falls back wrongly (red evidence below: the `orchestrator-write` case fails with `Received: "orchestrator-work"` today). No freshness/retry/ordering condition is reachable: input to ledger row is one synchronous invocation.
- Red evidence: `check c1-tests-red4: 1` (implementation/check-c1-tests-red4-1796340487055-1905833.log) — 26 fail / 1 pass; the pass is `selection-fields` whose bracket code equals its hook name. Failing assertions are exactly the missing behavior: `Expected: "orchestrator-write" / Received: "orchestrator-work"`, `Expected: "spec-path-cross-workspace" / Received: "spec-path"`, `diagnostic begins with the prefix / Received: false` for deploy-accounts, batch, partner-identity, state-transition.

### Criterion 2 — spec-path codes, prefix and BLOCKED: text

- Boundary: `decideSpecPath` (pure decision surface) for all six codes; the spawned entry for the five entry-reachable families (D9/D10).
- Before state: messages begin `BLOCKED:` with no prefix and no code; entry rows ledger `spec-path`.
- After state: messages begin `[tamdoma][BLOCK][<code>] BLOCKED:` holding the family text verbatim; entry rows carry the per-violation code.
- Test: the `criterion 2` describe in `write-ledger-codes.test.ts` (9 surface cases incl. entry-shadowed `spec-path-unregistered-category`, D9) + entry cases in criterion 1's describe.
- Command: same as criterion 1 (one file, one invocation; the file proves both criteria).
- Size: seconds. Rerun trigger: any edit to `validate-spec-path.ts` or the test file.
- Product failure it catches: protection stops (`..` traversal, cross-workspace) counted as form stops or vice versa in the class table — the miscount the chart exists to remove.
- Condition trace: the criterion names exact substrings per code ("the code is exactly one of"). The cases assert each substring against its code, so a misrouted violation (e.g. typo text carrying `spec-path-framework-owned`) fails on the fragment or prefix assertion. No time/retry condition exists: `decideSpecPath` is a pure function of its arguments.
- Red evidence: same log — each case fails `prefix: BLOCKED: ... / Received: false` with the unprefixed message visible.

### Criterion 3 — exit-0 hooks write their ledger row

- Boundary: the real spawned hooks on recorded-shaped stdin payloads (typed-entry) and hand-written PreToolUse payloads (personal-browser) in temp git repos.
- Before state: zero ledger rows; after state: exactly one row per refusal with the hook's code, zero rows on pass paths.
- Tests: additions in `.claude/hooks/tests/typed-entry.test.ts` (`expectBlockWithLedger` on both blocked cases, `expectPassWithoutLedger` on pass cases) and `.claude/hooks/tests/pretool-personal-browser.test.ts` (row assertions in the deny test, the `a passing personal-browser call writes no ledger row` test).
- Commands:
  - `akrogon run-check --name c3-typed -- bun test --isolate ./.claude/hooks/tests/typed-entry.test.ts`
  - `akrogon run-check --name c3-browser -- bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts`
- Size: seconds each. Rerun triggers: any edit to the two hooks or their test files.
- Product failure it catches: two refusal classes invisible to the census (counted nowhere today).
- Condition trace: the count condition is exact — exactly one row per refusal, zero per pass. Both directions are asserted per hook (delta-based in typed-entry to survive any residue). No freshness or ordering condition is reachable: append-then-exit in one process.
- Red evidence: `check c3-typed-red: 1` (implementation/check-c3-typed-red-1796340576708-1909499.log) — `a typed refusal appends exactly one ledger row / Expected: 1 / Received: 0` on both blocked cases, all decision-behavior cases green; `check c3-browser-red: 1` (implementation/check-c3-browser-red-1796340617831-1913837.log) — `Expected: 1 / Received: 0` in the deny test, everything else green including the new no-row-on-pass test.

### Criterion 4 — decisions unchanged

- Boundary: each hook's own tests at its entry.
- Proof: the decision assertions inside the criterion 1/3 test files (exit 2 vs exit 0 per case, `decision: block` JSON shape, `permissionDecision: deny`, pass paths printing no block reply), all red-green symmetric, plus the unchanged existing entry suites: `validate-deploy-accounts.test.ts`, `validate-spec-path.test.ts` (substring assertions survive because `BLOCKED:` text is kept), `selection-fields.test.ts`, `write-lane-reachability.test.ts`, `validate-partner-identity.test.ts`, `validate-orchestrator-work.test.ts`, `batch-assignment-staging.test.ts`, `fork-scratch.test.ts`, `validation-profile.test.ts` — all run at implement end through the same runner form:
  - `akrogon run-check --name c4-decisions -- bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts ./.claude/hooks/tests/validate-partner-identity.test.ts ./.claude/hooks/tests/validate-orchestrator-work.test.ts ./.claude/hooks/tests/validation-profile.test.ts ./.claude/hooks/tests/batch-assignment-staging.test.ts ./.claude/hooks/tests/fork-scratch.test.ts`
  Base state verified green at plan time: `check c4-base-probe: 0` (implementation/check-c4-base-probe-1796340806775-1926539.log) — 107 pass / 0 fail in 2.31 s, so all nine files stay in the command and no base-red judgment is expected.
- Size: seconds. Rerun trigger: any edit to the owned files.
- Product failure it catches: a protection or form check silently flipped, weakening the orchestration boundary the class table counts on.
- Condition trace — the criterion's stated condition is that allow/refuse decisions *stay* unchanged, which is exactly the violation-differs-from-absence case: today's tree has correct decisions, so absence-red cannot demonstrate the regression net. Three temporary-edit demos, each discarded immediately after its run (none is in the test commit):
  - T1 spec-path early return dropped in `index.ts` → traversal passes the entry: `check demo-flip-spec-allow: 1` (implementation/check-demo-flip-spec-allow-1796340637302-1916633.log) — entry case fails `Expected: 2 / Received: 0` (the decision flip is observed directly at the exit code). Edit restored; `git diff` empty.
  - T2 typed-entry `decision` flipped to `approve`: `check demo-flip-typed-json: 1` (implementation/check-demo-flip-typed-json-1796340656814-1918443.log) — `expectBlock` fails on the decision assertion. Restored.
  - T3 personal-browser deny exit flipped to 2: `check demo-flip-browser-exit: 1` (implementation/check-demo-flip-browser-exit-1796340656952-1918540.log) — `Expected: 0 / Received: 2`. Restored.
  All other decision conditions (deploy-accounts fields, partner-identity slugs, batch shapes, orchestrator-write lanes) are covered by the existing entry tests above; the same demonstration logic applies to them uniformly and a per-file demo adds no discriminating power beyond what T1 shows at the shared dispatch point.

## Test commit

The tests are committed on the leaf branch before any product code, one commit:

- New file `.claude/hooks/tests/write-ledger-codes.test.ts` — no trailer needed (new file).
- Cases added to existing files `.claude/hooks/tests/typed-entry.test.ts` and `.claude/hooks/tests/pretool-personal-browser.test.ts` — the commit carries a `Test-Change:` trailer line per touched file, each on its own single line (learnings 2026-10-24).

`check typecheck-probe: 0` (implementation/check-typecheck-probe-1796340674556-1919061.log) covers the new test file under `tsconfig.hooks.json` at plan time.

## Affected docs

Agent docs: `.claude/hooks/AREA.md` line 15 describes the block ledger's write path — it says `exitBlock` appends per refusal; after this leaf the two exit-0 hooks also write through `appendLedgerLine` directly, so that line gains half a sentence (one edit). No other agent doc states the ledger `code` semantics or the validator message shapes (grep at plan time). Human docs (`docs/`): no ledger content — no doc affected. The validators' own header comments stay accurate (they describe decisions, not message prefixes).
