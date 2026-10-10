# Brief: W1-C remaining selftest writers + slot-scratch CLI pair

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u3

## 1. Goal

Plan decisions D3+D5: move owned selftest `.temp` writers to per-run `mkdtemp` roots under `os.tmpdir()` (or `createScratchRepo` where children resolve repo-relative), and give the `check-slot-scratch-run`/`run-slot-scratch` pair caller-named artifact/receipt paths with `os.tmpdir()` defaults.

## 2. Numbered acceptance criteria

1. No owned file writes under `<checkout>/.temp` after the change.
2. `check-slot-scratch-run.ts` accepts `--artifact <path>`; when absent it writes to a `mkdtemp` dir under `os.tmpdir()` instead of `cwd/.temp/`. `run-slot-scratch.ts` accepts `--receipt <path>`; when absent it writes to a `mkdtemp` dir under `os.tmpdir()` instead of `cwd/.temp/`.
3. `check-slot-scratch-run.test.ts` runs the checker with `cwd` = fixture dir AND `--artifact` inside its own `mkdtemp` root; new case: `--artifact` names the holder, file lands there; without it no `.temp` appears under the fixture cwd.
4. `bun test ./<file>` green for each owned test file; `git status --porcelain --ignored` gains no `!!` entry from running them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/scratch-repo.ts` (committed helper)
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` (current artifact assertion style)
- `.claude/workflow/scripts/check-slot-scratch-run.ts` (`ARTIFACT_REL`, `argValue` pattern)
- `.claude/workflow/scripts/run-slot-scratch.ts` (`RECEIPT_REL`)
- `.claude/workflow/scripts/check-effort-guard-live.ts` (`argValue`/`fail` pattern — style reference only, owned by another unit)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/workflow/scripts/check-slot-scratch-run.ts` — `ARTIFACT_REL` → `--artifact <path>` flag (reuse `argValue` shape); default `path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'slot-scratch-artifact-')), 'slot-scratch-run.json')`; update the header Usage line.
- `.claude/workflow/scripts/run-slot-scratch.ts` — `RECEIPT_REL` → `--receipt <path>` flag; default `mkdtemp` under `os.tmpdir()`; update header.
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` — `ARTIFACT_REL` fixture constant → read via the new default or pass `--artifact` inside the fixture `mkdtemp` dir; add the AC-3 routing case.
- `.claude/hooks/tests/handoff-resolver.test.ts:52` — `TEST_DIR = resolveInRepo('.temp','handoff-resolver-tests')` → `createScratchRepo('handoff-resolver-').root` + `.temp/handoff-resolver-tests` inside it (the child env at :57 already pins `CLAUDE_PROJECT_DIR`; repoint it to the scratch root; `CONFIG_PATH`/`STATE_PATH` are `.spec` sandboxed — verify they still resolve).
- `.claude/hooks/tests/residue-triage.test.ts` — `seedArtifact` and all `process.cwd()/.temp/...` writes → a `createScratchRepo('residue-triage-').root`-anchored `.temp/` (the code under test resolves `.temp` repo-relative; point `CLAUDE_PROJECT_DIR`/`cwd` at the scratch root per case, `resetRepoRootCache()` if in-process).
- `.claude/hooks/tests/client-voice-spine.test.ts:958` — `itemsFile` under `root()/.temp`: verify `root()` is already `mkdtemp` (`project.root`); if so leave (`.temp` under mkdtemp is contract shape); if it resolves the checkout, move it. Same for `:1089-1122` `.temp/website-inputs`/`spine-rewrite` — they must land inside the test's mkdtemp/consumer root.
- `.claude/hooks/tests/website-rewrite.test.ts:222-224` — `root()/.temp/replay/rewrite`: same verify-or-move.
- `.claude/hooks/tests/residue-gate-runner.test.ts` — verify `.temp` strings (`:293 outRel`, `outRel` in state md) are fixture data under `project.root`; move only if real writes reach the checkout.

Prerequisites: `harness/scratch-repo.ts` committed. Shared resource: none. Owned paths: the 8 paths above.

## 5. Do-not, reasons, exceptions

- Do not edit `dispatch-costs.ts`, `session-trace.ts`, `check-effort-guard-live.ts`, `run-effort-guard-live.ts`, `package.json`, `run-with-root-state-guard.ts` — other units own them.
- Do not change the checker's verdict logic or the artifact JSON shape — only where it is written.
- `.temp` strings inside fixture state/handoff data stay (contract); only real filesystem destinations move.
- `bun test` needs the `./` prefix.
- Any needed file outside §4 = return mismatch with evidence.

Restating: only destinations move, contract strings stay, no out-of-scope edits.

## 6. Ordered steps

Advisory size: 8 paths, ≤35 turns.

1. `check-slot-scratch-run.ts` `--artifact` + header. AC2.
2. `run-slot-scratch.ts` `--receipt` + header. AC2.
3. `check-slot-scratch-run.test.ts` update + AC3 case.
4. `handoff-resolver.test.ts` scratch repo move. AC1.
5. `residue-triage.test.ts` scratch repo move. AC1.
6. `client-voice-spine.test.ts`, `website-rewrite.test.ts`, `residue-gate-runner.test.ts` verify-or-move. AC1.
7. Run owned tests green; capture ignored before/after (AC4).

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts
bun test ./.claude/hooks/tests/handoff-resolver.test.ts
bun test ./.claude/hooks/tests/residue-triage.test.ts
bun test ./.claude/hooks/tests/client-voice-spine.test.ts
bun test ./.claude/hooks/tests/website-rewrite.test.ts
bun test ./.claude/hooks/tests/residue-gate-runner.test.ts
```

## 8. Done-when, evidence and report

Owned files green; AC1-4 evidence pasted (including the `--artifact`/`--receipt` routing output); `Test-Change:` trailers on each changed `.test.ts` commit. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
