# Design: block-ledger

## Binding decisions, verbatim
Source chart: issues/chart/agent-latitude (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at main 1f2201dea, and the plan locates each place by function name.

Exclusions for this leaf: check retirement 1.3 (defect statements) belongs to check-defect-statements; 2 (operator-decided review) and 3 (lesson rule, seeded as Tamdoma/akrogon#95, then a chart Pending step) are operator and akrogon work with no framework code; 4.1 belongs to outcome-delivery and 4.2 to output-dirs-after-admission. The run ledger and cause words of pilot 3a and 4a belong to pilot-trials and new-rules-pilot.

### Fork: Check retirement (issues/chart/agent-latitude/forks/check-retirement.md), items 1.1, 1.2, 1.4, 1.5

#### Taken
2026-10-16, operator: "1a | 2a | 3a |" (after one plain re-explanation).
1. 1a: record blocks automatically; judge them later; no presence check for the defect sentence (A,B; C held 1b).
   1. Each hook block appends one line at the block site: time, rule id and diagnostic code, skill, session and attempt reference, a pointer to the full diagnostic or artifact, and an explicit test-run marker for deliberate-break runs (sha and skill cannot tell them apart). The effort-guard record (`.claude/hooks/pretool/pretool-skill.ts:60-64`) is not duplicated. contracts-verify appends one line per finding (kind, file, sha), since 150 of the 151 verify logs `issues/verify-runs.jsonl` points to were gone on 2026-10-16. Tests keep akrogon's `issues/red-records.jsonl` (A,B,C after rebuttals).
   2. The ledger path is resolved once at the writer to one place shared by every worktree of the repo (the registered checkout or the Git common directory), never a leaf worktree's `issues/` or `.spec/`, which worktree cleanup deletes and which makes `akrogon phase` refuse the move. A write failure is visible, makes pilot evidence incomplete, and never allows a refused action. Nothing reads the ledger to decide anything (A,B).
   4. Cause is judged at review, never at block time and never by the blocked agent: a separate reviewer reads the ledger line, git and the leaf outcome in `issues/log.jsonl`, using the pilot cause words; unknown stays unknown; no check on the word's format (pilot 4a).
   5. Ledger sunset: if two reviews pass without anyone reading it, the append is deleted (C).
   Foreclosed: 1b a mechanical presence check for the defect sentence.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The product is a hook and script side effect, proven at the real boundary: the hook entry points run on recorded tool-call input inside a temporary git repository with a linked worktree, and contracts-verify run on a temporary repository with a known finding. The ledger is read back from the temporary repository's common directory.
- Each criterion shows one deliberate break turning its case red, for example a block site that skips the append (criterion 2) or a write error that turns a block into an allow (criterion 4).
- No machinery is added. The existing hook test runner, fixtures and temporary-repo setup are used. pilot-trials, a separate leaf, reads the lines.
- Nothing reads the ledger to decide anything, so no check is added that gates on it (check retirement 1.2).

## Leaf architecture
Ledger file (literal interface, consumed by pilot-trials):
- Path: `<git common dir>/tamdoma-blocks.jsonl`, where the common directory is `git rev-parse --git-common-dir` resolved to an absolute path from the hook's or script's repository root. Resolved once per process.
- Hook block line: `{"ts": ISO-8601, "source": "hook", "rule": <rule id>, "code": <diagnostic code>, "skill": <skill name or null>, "session": <session id or null>, "attempt": <tool_use_id or null>, "file": <path the block names, or null>, "diagnostic": <log path, artifact path or record reference; when none exists, the full diagnostic before `exitBlock` shortens it for printing; for an empty-message block, a diagnostic naming the site and code>, "test_run": <label or null>}`. The diagnostic is never null or empty, so a refusal with no artifact keeps its evidence, and the refusal's printed output is unchanged. (B)
- contracts-verify line: `{"ts": ISO-8601, "source": "contracts-verify", "kind": <finding kind>, "file": <repo-relative path>, "sha": <HEAD commit>, "test_run": <label or null>}`.
- Test-run marker: one environment variable read by the writer (name fixed in the plan, following the existing `TAMDOMA_TEST_*` names), copied into `test_run`.
- Append only, one line per write, no reader in production code.

Owned surfaces:
- One ledger writer (path resolution, append, visible failure), placed where both the hooks and `.claude/workflow/scripts/contracts-verify.ts` can import it. The repo-root helpers live in `.claude/skills/_shared/libraries/repo-paths` (`gitToplevel`, `detectRepoRoot`, `repoRoot`), and no `--git-common-dir` helper exists today.
- Hook block sites. `exitBlock` in `.claude/hooks/infrastructure/hook-logger.ts` prints the message and exits 2, and is called from `.claude/hooks/index.ts` (manual invocation, invalid stdin, Write/Edit validation in `preWriteValidation`, the top-level catch), `.claude/hooks/pretool/pretool-read.ts` `main` (two sites), `.claude/hooks/pretool/pretool-skill.ts` `main` (invalid stdin, the admission outcome, the catch) and `.claude/hooks/pretool/pretool-bash-lease.ts` `main`. The enforcement engine (`engine.ts` `runEnforcement`, `mergeRuleResult`, `blockRuleFailure`, `formatResult`) never exits; its blocks reach `exitBlock` only through `pretool-skill.ts` `runAdmission`. So the rule id and code of an engine block are known inside `runAdmission`, not at `exitBlock`.
- `.claude/workflow/scripts/contracts-verify.ts` `verifyContracts` and `runCli`: coverage findings are `CoverageFinding { kind, message, path, line }` (kinds in `CoverageFindingKind`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`); the skill frontmatter, verification gate and effort oracle lists are plain strings.
- The effort-guard record: `appendGuardDecision` in `pretool-skill.ts` writes `effort-guard-decision/v1` lines to `.spec/orchestrator/effort-guard-decisions.jsonl` for allow and block. It is unchanged.

Consumers of the changed state:
- pilot-trials joins a blocked Skill dispatch to its line by `session` and `attempt` and copies `rule`, `code`, `file` and `diagnostic`. Those six fields are the interface it relies on. (B)
- Hook tests that drive block paths would write into the real repository's ledger if they run hooks against the repository. Criterion 5 requires them to run in temporary repositories or set the marker.
- Worktree cleanup (akrogon) removes leaf worktrees and their `.spec/`; the common directory survives it.

Exclusions: defect statements (check-defect-statements); review and retirement decisions (operator, check retirement 2); the run ledger and cause words (pilot-trials, new-rules-pilot); the lesson rule (Tamdoma/akrogon#95).

Open for the plan:
- Where a block site gets its rule id and code. Either `exitBlock` takes a required block record so no site can exit without its line (the engine path passes the first block's rule id and code from `runAdmission`), or each site appends before calling `exitBlock`. The first removes the class of a site that forgets its line. Name a rule id and code for each site that has none today, including the empty-message blocks (log collision, fail-closed catch).
- Whether any hook refuses an action by a path other than `exitBlock` (a JSON `deny` decision, a direct `process.exit(2)`, a PostToolUse block), and how each gets its line. `.claude/hooks/scripts/validate-handoff.ts` exits 2 on a usage error as a script, not a hook block.
- Whether the engine block's rule id is on the block object today, or `mergeRuleResult` must carry it.
- How a ledger write failure surfaces without changing the exit code: stderr from the hook, per the Claude Code hooks reference for exit 2.
- Which string findings of contracts-verify (frontmatter, verification gates, effort oracle) get a kind name, since the binding asks for kind, file and sha per finding.
