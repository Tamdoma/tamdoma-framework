# Brief 3 — lens-closure MISSING_PREREQ + cf-pages-deploy smoke exclusion (plan D6, D7, D8)

## 1. Goal

Two independent changes in one unit: the lens-closure symlink test must fail MISSING_PREREQ when it cannot create an unprivileged symlink, and `test:cf-pages-deploy` must stop running `test/smoke/real-cloudflare.test.ts` with the reason recorded beside the file. Plan decisions D6, D7, D8 of leaf `prereq-fails`.

## 2. Numbered acceptance criteria

1. `integrations/tests/lens-closure-proof.test.ts` test "refuses a symlinked evidence path that escapes the deliverable root before reading it" (:725-740): the `catch` that logs `skipped: this platform cannot create a symlink unprivileged` and returns throws `Error("MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync for deliverable evidence path. Provide it: run integration tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)")`. The rest of the test is unchanged.
2. `package.json` `test:cf-pages-deploy` no longer contains the directory form `bun test ./.claude/skills/dev-cf-pages-deploy/test/` and instead names each of these eight paths explicitly (the smoke file is absent):
   - `./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts`
   - `./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts`
3. `smoke/real-cloudflare.test.ts` gains a top comment block before the import (exact lines):

   ```ts
   // Outside merge coverage: test:cf-pages-deploy does not run this file. It
   // never calls Cloudflare — it only checks env presence. A real provider
   // proof is separate work (its own chart).
   ```
4. `bun test -t 'symlinked evidence path' ./integrations/tests/lens-closure-proof.test.ts` passes with symlinks permitted (host permits them).
5. `bun run test:cf-pages-deploy` exits 0 and the run covers no smoke test (grep the output: no "real Cloudflare smoke" line, no skip line from that file — note `bun test` prints per-file summaries; the smoke file never executes because it is not listed).

## 3. Read-first list

- `integrations/tests/lens-closure-proof.test.ts` :720-745 (the catch).
- `package.json` :50 (`test:cf-pages-deploy`).
- `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` (whole file, 12 lines).
- `.claude/hooks/tests/prereq-fails.test.ts` (read only — acceptance proof; do NOT edit). Its cf-pages assertions enumerate the file list programmatically.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (edit ONLY these):
- `integrations/tests/lens-closure-proof.test.ts`
- `package.json`
- `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`

Prerequisites landing first: none. Shared test resource: none. Consumed output: none.

The `CF_SMOKE_TEST === "1"` routing skip inside the smoke file stays exactly as it is — only the comment block is added (brief criterion 4: routing skips to a required separate runner stay).

## 5. Do-not, reasons and exceptions

- Do NOT move or delete `smoke/real-cloudflare.test.ts`: the design keeps it in place so the reason line sits beside it.
- Do NOT edit `prereq-fails.test.ts` or any other `*.test.*` beyond the two owned files: tests are locked after planning; a red planned test is a mismatch returned to A.
- Do NOT remove the `runSmoke ? test : test.skip` gate or the env assertions in the smoke file: that is the required routing skip.
- Do NOT change any other `test:*` script or add a glob/exclusion mechanism: the design requires the explicit list.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

Restated: three owned files only, smoke file stays put with its skip intact, explicit path list only; any conflict → mismatch unless A revises this brief.

## 6. Ordered steps

1. Read the three files and the prereq-fails.test.ts assertions.
2. Edit `lens-closure-proof.test.ts` catch → throw MISSING_PREREQ (criterion 1).
3. Edit `package.json` `test:cf-pages-deploy` to `bun test ` followed by the eight listed paths (criterion 2).
4. Add the verbatim comment block at the top of `smoke/real-cloudflare.test.ts` (criterion 3).
5. Run `bun test -t 'symlinked evidence path' ./integrations/tests/lens-closure-proof.test.ts` — green (criterion 4). Run `bun run test:cf-pages-deploy` — exit 0, smoke file absent from the run (criterion 5).
6. Run the section 7 command; commit.

Advisory size: 3 files, under 14 turns.

## 7. Commands

```sh
akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

with `AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383` in the environment. Install deps first with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree if `node_modules` is absent. The step-5 commands are your unit proof.

## 8. Done-when, evidence and report

All five acceptance criteria hold with pasted output: the lens test run green, the `test:cf-pages-deploy` run green with no smoke file in the listing. Both edited test files match the test-path rule; the final trailer block carries:

```
Test-Change: integrations/tests/lens-closure-proof.test.ts brief prereq-fails criterion 1: symlinked-evidence test silently skipped when its prerequisite is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts brief prereq-fails criterion 3: file leaves merge coverage and the reason (env-presence-only check, real provider proof is separate work) is recorded beside it; no existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
