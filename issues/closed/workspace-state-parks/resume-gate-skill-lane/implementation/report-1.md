# Report: resume-gate-skill-lane

Changed files and reasons: `.claude/hooks/pretool/pretool-skill.ts` (added the `validateResumeDispatch(invocation.handoffPath, skillName)` call after `normalizeInvocation` and before the declared-output-dir loop, per D1/D2 — blocked dispatch prints the validator message to stderr and `exitBlock()`s before any directory is created); `.claude/hooks/tests/pretool-skill.test.ts` (new owner test file, six bun:test cases covering criteria 1–4, every spawn uses `cwd: tempRoot`); `.claude/hooks/checksums.json` (regenerated via `bun .claude/hooks/scripts/generate-checksums.ts`, now pins both files).

Tests run: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 6 pass, 0 fail; `bun run hooks:parity` — 36 pass, 0 fail; `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio outputs_written shape, unrelated). Full pasted output below.

Known limitations: (1) The brief's fixture text says the parked handoff carries `user_confirmation.proceed: true`; verified empirically that live `predicateParkedHandoffRole` (freshness-predicates.ts:266) requires `proceed: false` when `parked_handoff_role` is absent, so `proceed: true` makes criterion 2 unreachable. Plan D4 does not pin `proceed`; the fixture uses `false`, matching the agent-lane contract fixture. (2) The section-7 command fails verbatim: `bun test --isolate .claude/hooks/tests/pretool-skill.test.ts` (no `./`) is treated as a name filter and matches nothing — a known repo nit (hook-test-consolidation review-A N2); the equivalent `./`-prefixed invocation was run and is pasted below. (3) Read-first item `ponytail.md` does not exist in this worktree. (4) Spawned-hook stderr shows `[engine] Failed to load rule integration-write-non-canonical.ts` because the minimal fixture lacks `dev-lens-connector` data; that rule is Bash-only, the load failure is a logged skip, and it does not affect any verdict. (5) Per plan's open limitation, the gate sits after the non-framework-skill early exit, so an unregistered skill name bypasses it.

Unverified criteria: none.

## Evidence

### Red (before the pretool-skill.ts edit)

```
$ bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts
(fail) pretool-skill-resume-gate > blocks Skill dispatch when the resume-state artifact is missing
error: expected exit 2, got 0
(fail) pretool-skill-resume-gate > blocks Skill dispatch when the resume-state artifact is schema-invalid
error: expected exit 2, got 0
(fail) pretool-skill-resume-gate > blocks Skill dispatch when the parked handoff digest mismatches
error: expected exit 2, got 0
(pass) pretool-skill-resume-gate > allows Skill dispatch with a fresh valid resume-state artifact
(pass) pretool-skill-resume-gate > allows admin-create-resume-state regardless of artifact state
(pass) pretool-skill-resume-gate > gate is inactive when workflow_state is not awaiting_operator_resume
 3 pass
 3 fail
```

### Section-7 command (with the required `./` prefix on the test path)

```
$ : "${AKROGON_BASE:=247b6640fd6f451674a077d95c322cecfb74ac40}" && bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts && bun run hooks:parity && bun run contracts:verify
bun test v1.4.0 (34cbb9a40)

.claude/hooks/tests/pretool-skill.test.ts:
(pass) pretool-skill-resume-gate > blocks Skill dispatch when the resume-state artifact is missing [43.06ms]
(pass) pretool-skill-resume-gate > blocks Skill dispatch when the resume-state artifact is schema-invalid [39.71ms]
(pass) pretool-skill-resume-gate > blocks Skill dispatch when the parked handoff digest mismatches [49.36ms]
(pass) pretool-skill-resume-gate > allows Skill dispatch with a fresh valid resume-state artifact [89.99ms]
(pass) pretool-skill-resume-gate > allows admin-create-resume-state regardless of artifact state [87.83ms]
(pass) pretool-skill-resume-gate > gate is inactive when workflow_state is not awaiting_operator_resume [87.89ms]

 6 pass
 0 fail
 13 expect() calls
Ran 6 tests across 1 file. [415.00ms]
$ bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts
 36 pass
 0 fail
 36 expect() calls
Ran 36 tests across 1 file. [3.00s]
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/... (pre-existing outputs_written shape warnings)
contracts: ok
```

### Criterion 5: zero diff on protected files

```
$ git --no-pager diff -- .claude/hooks/pretool/pretool-agent.ts .claude/hooks/validation/validate-orchestrator-work.ts
(empty)
```

### Criterion 7: checksums regenerated

```
$ bun .claude/hooks/scripts/generate-checksums.ts
Wrote 208 checksums to checksums.json
$ grep -n 'pretool-skill' .claude/hooks/checksums.json
79:    "pretool/pretool-skill.ts": "1a92eef99c77f2143a6ad4df14d3c96fd312497c2eb015f2e8c7064159a90834",
185:    "tests/pretool-skill.test.ts": "171b301b4a5f7713a2e7fcfbfa580315a27396994ed343dad8042e6e8f2af522",
```

### The edit

```
$ git --no-pager diff .claude/hooks/pretool/pretool-skill.ts
@@ -48,6 +48,13 @@ async function main(): Promise<void> {
     const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);
+    const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
+    const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
+    if (!resumeDispatchResult.allowed) {
+      console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate');
+      exitBlock();
+    }
     // Create declared output dirs before enforcement so skills can write into them.
```
