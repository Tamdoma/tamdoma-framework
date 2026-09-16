# Brief 3: repair review-A N1 — quoted native-absolute bypass

## 1. Goal

Repair the single Nit from review-A: `resolveDeployPathField` compares `resolved === path.resolve(normalized)`, but `resolveRepoPathField` resolves the raw input, so a quoted or backslashed native absolute (`"/etc/x"`) bypasses the `INVALID_HANDOFF` halt and resolves to a bogus repo-local path. Refines plan D5 per the dated implementation note.

## 2. Acceptance criteria

1. In `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `resolveDeployPathField` rejects when `path.isAbsolute(normalized) && resolved === path.resolve(value)` — comparing the raw input, matching what the resolver actually resolved.
2. The existing negative test still rejects `/etc/deploy-path-repro` as `INVALID_HANDOFF`, and a quoted variant (`"/etc/deploy-path-repro"`) also rejects `INVALID_HANDOFF`.
3. Marker-rooted and repo-relative inputs still resolve repo-rooted; all 147+ tests in the file pass.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `resolveDeployPathField` (~:124), `parseHandoff` (~:133)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (:120), `resolveRepoPathWithOps` (:99), `normalizePath` (:73)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `prep rejects native absolute project_root as INVALID_HANDOFF` (end of file)

## 4. Change list and needed interfaces

- `deploy-core.ts`: in `resolveDeployPathField`, change `resolved === path.resolve(normalized)` to `resolved === path.resolve(value)`. Keep the `path.isAbsolute(normalized)` guard (it gates the comparison to absolute-looking inputs).
- `deploy-core.test.ts`: extend the existing negative test (or add one case) so `project_root: "\"/etc/deploy-path-repro\""` also rejects `INVALID_HANDOFF`.

## 5. Do-not, reasons and exceptions

- Do not touch any other field, function, or file — this is a one-expression repair plus its test.
- Do not change the halt code or phase — `INVALID_HANDOFF` / `validation/preflight` is the pinned contract.
- If the comparison change breaks a marker-rooted or rooted-artifact-dir case, return a mismatch with the failing output instead of restructuring the function.

Restated: one expression plus one test case; any broader need is a mismatch return.

## 6. Ordered steps

1. Add the quoted-absolute case to the negative test; run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "native absolute"` and paste the red output showing the quoted case failing (expected: resolves to a bogus path, fails differently or passes through).
2. Apply the one-expression change in `resolveDeployPathField`.
3. Re-run the same test green, then the full file `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
4. Run the changed-tests command in section 7.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-tests command: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`.

Targeted test: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

## 8. Done-when, evidence and report

Done when criteria 1–3 hold: paste the red-then-green evidence for the quoted case and the full-file result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
