# Sub-brief 2 (U2): csp-freshness gate registration

## 1. Goal

Implement plan decision D4: register the `csp-freshness` gate in `.claude/skills/dev-build-astro/verification-gates.json` so the runner launches `scripts/verify-csp-freshness.ts` on the `build-verify` route. (D6 — the `one-gate-path.test.ts` criterion-6 edit — is already landed: it was committed at plan time. Do not touch that file.)

## 2. Numbered acceptance criteria

1. `verification-gates.json` gains exactly one new entry:
```json
{
  "id": "csp-freshness",
  "script": "scripts/verify-csp-freshness.ts",
  "blocking": true,
  "routes": ["build-verify"],
  "args": ["--project", "${project_path}", "--dist-root", "${dist_root}", "--analytics", "${analytics_config_path}", "--forms", "${forms_path}"],
  "timeout_ms": 15000,
  "artifacts": []
}
```
   Match the exact field set and key order style of the existing entries (read the `form-declarations` entry first and mirror its shape). Position: directly after the `form-declarations` entry in the gates array.
2. `.claude/hooks/tests/csp-freshness-gate.test.ts` (already written at plan time) passes fully: the static entry assertions plus both runner tests (pass after a faithful compile; `CSP_STALE` failure when the compile dropped `--forms` while the handoff names `forms_path`).
3. `gate-route-binding-live-list.test.ts` and `gate-input-sources.test.ts` stay green — they read the registry dynamically and prove the new placeholders bind (`project_path`, `analytics_config_path`, `forms_path` are declared inputs on the build-verify route).
4. `gate-route-binding-replay.test.ts` stays green (its `deferred` set already carries `scripts/verify-csp-freshness.ts` from the plan-time commit).

The planned test already exists in the leaf diff. A worker writes and edits no test: a planned test that is wrong or red beyond the known wave interactions below returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` (whole file; mirror the `form-declarations` entry)
- `.claude/hooks/tests/csp-freshness-gate.test.ts` (whole file — the exact contract; do not edit)
- `.claude/hooks/infrastructure/verification-gates.ts` — the executor's launch path if a runner test misbehaves
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-astro/verification-gates.json` only. No other file. The test files listed in section 3 are read-only.

Interfaces: the runner launches `scripts/verify-csp-freshness.ts` with the args in the entry; the script's CLI (post-U1) accepts `--project`, `--dist-root`, `--analytics`, `--forms` exactly as the entry passes them. `${dist_root}` binds through `.build-published.json` machinery — no action needed, the runner test's fixture provides it.

Chunks that must land first: U1 (the lane commit your worktree is created at already contains the csp-library changes — verify by reading `write-policy.ts`: `--embed` must be a removed flag). Shared test resources: none. Creation commit: 6bb5438483996889f89d5a36dd5719198eccab1c

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked proofs; a red or wrong planned test beyond the known interactions below is a mismatch back to A with evidence.
- Do not edit the freshness script, the csp library or any doc file; the exception is a revised brief from A.
- Do not reorder existing entries or change any other gate; position the new entry directly after `form-declarations`.
- KNOWN WAVE INTERACTIONS: in your worktree, `one-gate-path.test.ts` criterion 3's registry scan FAILS because post-build-gate.md still carries the hand-run freshness command block — a parallel docs unit removes it in the same wave, and A validates the merged lane. Do not run that file or treat that failure as yours; everything in section 7 must pass.
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because tests are the leaf's contract, scope boundaries keep the wave cherry-pickable, and no human answers a seat's command; the only exceptions are the mismatch-return path and the reset-before-return rule above.

## 6. Ordered steps

1. Read the files in section 3; confirm U1's changes are present in your worktree.
2. Add the registry entry (criterion 1).
3. Install dependencies and run section 7's commands; all green.
4. Commit once and return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run inside your worktree after installing dependencies (once):
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Targeted tests:
- `akrogon run-check --name u2-freshness-gate -- bun test --isolate ./.claude/hooks/tests/csp-freshness-gate.test.ts`
- `akrogon run-check --name u2-live-list -- bun test --isolate ./.claude/hooks/tests/gate-route-binding-live-list.test.ts`
- `akrogon run-check --name u2-input-sources -- bun test --isolate ./.claude/hooks/tests/gate-input-sources.test.ts`
- `akrogon run-check --name u2-replay -- bun test --isolate ./.claude/hooks/tests/gate-route-binding-replay.test.ts`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Done when: the registry entry is in place and all four section-7 suites pass green. Report: paste the `check <label>:` lines and a one-line result per criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
