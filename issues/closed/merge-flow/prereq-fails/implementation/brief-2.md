# Brief 2 — hooks test sites fail MISSING_PREREQ (plan D3, D4, D5)

## 1. Goal

Three hooks test files plus one replay script: convert every silent skip / early-return guard on a required recording or platform prerequisite into a failure whose message starts `MISSING_PREREQ(<name>)` and names the missing prerequisite, where it is looked up, and how to provide it. Plan decisions D3, D4, D5 of leaf `prereq-fails`.

## 2. Numbered acceptance criteria

1. `manifest-enforcement.test.ts`: in the test "unit manifest_path symlink under .spec/ that resolves outside is rejected" (:420-465), the inner `catch` that currently logs `[SKIP] symlink/junction creation not permitted; unit manifest escape test skipped` and returns throws `Error("MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync under .spec/ manifest escape test. Provide it: run hooks tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)")`. The outer try (file-link attempt, then dir/junction fallback) and the `finally` cleanup are unchanged.
2. `csp-spine.test.ts`: `stage1Present`/`stage1Suite`/`describe.skip` (:358-361) are removed; the `stage 1: arch-create-analytics-config recording` describe registers unconditionally; `load()` throws `Error("MISSING_PREREQ(csp-spine stage-1 recording): fixtures/csp-spine/recordings/stage-1/session.json absent. Provide it: it is committed at .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1; recapture with .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1")` when absent; the `if (!stage1Present) test.skip(...)` placeholder at :399-400 is deleted; the header comment (:11) is updated so it no longer claims "Absent recording -> test.skip" (one line: absent recording -> MISSING_PREREQ failure).
3. `variant-count-proofs.test.ts`: the three `existsSync` early-return guards (:32-35, :46-49, :60-63) are deleted so `runCheck` always executes.
4. `check-variant-count-proofs.ts` `assertEvidence` (:319-321): the `'no evidence.json'` error becomes `Error(caseName + ": MISSING_PREREQ(variant-count recordings): no evidence.json in " + caseDir + ". Provide it: the recordings are committed under .claude/workflow/scripts/recordings/variant-count-proofs; regenerate with bun .claude/workflow/scripts/check-variant-count-proofs.ts --record")`. No other change to the script.
5. `bun test` on each of the three edited test files passes with prerequisites present (they are present on this host).

## 3. Read-first list

- `.claude/hooks/tests/manifest-enforcement.test.ts` :415-465 (the nested try/catch).
- `.claude/hooks/tests/csp-spine.test.ts` :1-15, :352-401 (`STAGE1` const :64).
- `.claude/hooks/tests/variant-count-proofs.test.ts` :1-66 (whole file is short).
- `.claude/workflow/scripts/check-variant-count-proofs.ts` :315-330 (`assertEvidence`).
- `.claude/hooks/tests/prereq-fails.test.ts` (read only — acceptance proof; do NOT edit).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (edit ONLY these):
- `.claude/hooks/tests/manifest-enforcement.test.ts`
- `.claude/hooks/tests/csp-spine.test.ts`
- `.claude/hooks/tests/variant-count-proofs.test.ts`
- `.claude/workflow/scripts/check-variant-count-proofs.ts`

Prerequisites landing first: none. Shared test resource: none. Consumed output: none.

Exact MISSING_PREREQ messages: use the verbatim strings in criteria 1, 2, 4 (or a message containing at minimum the `MISSING_PREREQ(<name>)` token, the lookup location, and `Provide it:` — the strings above are the reference; keep the `<name>` tokens exactly `unprivileged symlink creation`, `csp-spine stage-1 recording`, `variant-count recordings`).

## 5. Do-not, reasons and exceptions

- Do NOT touch `prereq-fails.test.ts`, `deny-symlink-preload.ts`, or any other `*.test.*`/`fixtures` path: tests are locked after planning; a red planned test is a mismatch returned to A, not a test fix.
- Do NOT remove or change the junction/dir fallback inside the manifest test's outer try: it is the real second attempt, only the skip-branch inside the inner catch becomes a throw.
- Do NOT convert `describe.skip`/`test.skip` elsewhere in these files or add a blanket skip ban: foreclosed by design; only the named sites change.
- Do NOT rename or move the recordings directories.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

Restated: only the four owned files, only the named branches/strings, no skip-ban sweep, recordings untouched; any conflict → mismatch unless A revises this brief.

## 6. Ordered steps

1. Read the four files and the prereq-fails.test.ts assertions for these sites.
2. Edit `manifest-enforcement.test.ts` inner catch → throw MISSING_PREREQ (criterion 1).
3. Edit `csp-spine.test.ts`: delete `stage1Present`/`stage1Suite`, register describe always, `load()` throws MISSING_PREREQ on absent session.json, delete the placeholder `test.skip`, fix the :11 header note (criterion 2).
4. Edit `variant-count-proofs.test.ts`: delete the three guards (criterion 3); edit `check-variant-count-proofs.ts` assertEvidence message (criterion 4).
5. Run `bun test ./.claude/hooks/tests/manifest-enforcement.test.ts`, `bun test -t 'stage 1' ./.claude/hooks/tests/csp-spine.test.ts`, `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts` — all green (criterion 5). Also run `bun .claude/workflow/scripts/check-variant-count-proofs.ts --recording /tmp/empty-dir-$(date +%s)` (make the empty dir first) and confirm exit 1 with `MISSING_PREREQ(variant-count recordings)` in output — that is the break evidence.
6. Run the section 7 command; commit.

Advisory size: 4 files, under 16 turns.

## 7. Commands

```sh
akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

with `AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383` in the environment. Install deps first with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree if `node_modules` is absent. The step-5 commands are your unit proof.

## 8. Done-when, evidence and report

All five acceptance criteria hold with pasted output: the three `bun test` runs green and the empty-dir replay exit 1 with the MISSING_PREREQ line. All three edited test files match the test-path rule, so the final trailer block of your commit carries one `Test-Change:` line per changed test file:

```
Test-Change: .claude/hooks/tests/manifest-enforcement.test.ts brief prereq-fails criterion 1: symlink escape test silently skipped when its prerequisite is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/hooks/tests/csp-spine.test.ts brief prereq-fails criterion 1: stage-1 replay silently skipped when its committed recording is missing — the proof requires failure naming it and how to provide it
Test-Change: .claude/hooks/tests/variant-count-proofs.test.ts brief prereq-fails criterion 1: replay early-returned when its committed recordings are missing — the proof requires failure naming it and how to provide it
```

(`check-variant-count-proofs.ts` under `scripts/` does not match the test-path rule — no trailer line for it.)

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
