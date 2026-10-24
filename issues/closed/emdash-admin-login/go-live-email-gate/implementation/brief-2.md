# Unit U2: go-live-ready doc gains the email gate

Worktree: `/home/ivan/.akrogon/worktrees/framework/go-live-email-gate-u2` (detached at the leaf's HEAD; install deps there before tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

`subroutines/launch/go-live-ready.md` declares a `registry_path` input, runs `launch-core.ts --email-ready` before baseline go-live, asks the operator to confirm the test email arrived, and states the two passkey facts; `SKILL.md`'s `launch/go-live-ready` row lists `registry_path`. Plan decision D8.

## 2. Acceptance criteria

1. `go-live-ready.md` frontmatter `inputs.required` gains `registry_path` (type `path`, description mirrors launch.md's: "Deploy accounts registry with the emdash block.").
2. The body contains the run line `bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --email-ready --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path>`, halt-on-non-zero wording matching the file's style, and the email-check step runs before the existing callback confirmation.
3. The body asks the operator to confirm the email arrived before go-live and states: passkeys registered on workers.dev stop at cutover; a passkey is registered on the domain after `go-live-checks`.
4. `SKILL.md` subroutines table row `launch/go-live-ready` lists `registry_path` in its key-inputs cell.

Proof: committed test `go-live-ready doc declares registry_path, runs --email-ready and states the cutover rules` in `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (red at HEAD) goes green. You write and edit no test; a wrong expectation returns a mismatch. Note the test asserts `confirm the email arrived`, `passkeys registered on workers.dev stop at cutover`, and `passkey is registered on the domain after` case-insensitively — word the doc to satisfy them.

## 3. Read-first

- `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md` — the file you edit.
- `.claude/skills/dev-build-emdash/subroutines/launch/launch.md` — `registry_path` input shape and run-line style to mirror.
- `.claude/skills/dev-build-emdash/SKILL.md` — subroutines table row for `launch/go-live-ready` (~line 143).
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` tail — the doc test assertions.
- Skill folder `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md`, `.claude/skills/dev-build-emdash/SKILL.md`. No prerequisites, no shared test resource, no code interfaces.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test — planned tests are A's; a wrong/red one returns a mismatch with evidence.
- Do not touch `launch-core.ts`, other subroutines, or other SKILL.md rows — outside scope.
- Do not add inputs beyond `registry_path`, new flags, or new verification scripts — the design locks this mode's surface.
- Exception: a revised brief from A.

## 6. Ordered steps

1. Read the three files and the doc test.
2. Edit `go-live-ready.md`: add the input, insert the `--email-ready` run block + halt wording before the callback confirmation, add the receipt question and the two passkey statements.
3. Edit the `SKILL.md` row.
4. Run the section-7 command to green.
5. Commit both files: `docs(launch): go-live-ready runs --email-ready and gains registry_path`; return the report.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` (keep output via `akrogon run-check --name email-ready-u2 -- <cmd>`)

## 8. Done-when, evidence and report

Green on the command above on your committed head; commit ID returned with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
