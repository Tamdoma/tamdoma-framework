# Unit brief 2: port `subroutines/finalize/forms-declaration.md`

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-declared-by-script-u2` (create at leaf HEAD bd14c83137; A fills at wave start)

## 1. Goal

Plan decision D2: replace `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` with Buffalo `f772a0b07`'s version. Buffalo's base of that file is identical to main, so the head file ports whole. It runs `scripts/declare-forms.ts`, drops the `form_entries_log` input, adds required `project_name`.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` is byte-identical to `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`.
2. `npm run -s test:sb-forms-declaration`: the two doc tests go green — `the declaration doc names the script and its contract literals` and `the declaration doc takes no form_entries_log input`.
3. No other file edited.

Expected-red contract: until the sibling script unit lands, every writer test fails at module load (`Cannot find module '../../scripts/declare-forms'`) — that is intended red, not your defect. Judge your doc work by the two doc tests once the script exists, or locally verify by reading the ported file against the literals list: `scripts/declare-forms.ts`, `form-keys.yaml`, `forms: []`, `offers.yaml`, `form_key`, `key_env`, `--offer-slug` present; `form_entries_log` absent. If any literal is missing or `form_entries_log` appears, your port is wrong.

## 3. Read-first

- Buffalo source (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`
- Current file on main for comparison: `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`
- The doc tests asserting your literals: `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` lines 1–58 (never edit)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Replace `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` whole with the Buffalo head version.
- Owned path: that one file. Shared test resource: none. Prerequisite units: none. Creation commit: leaf HEAD (worktree `forms-declared-by-script-u2`).

## 5. Do-not, reasons and exceptions

- Do not modify any test file: locked tests; a wrong expectation returns a mismatch. Exception: revised brief.
- Do not port anything else (no `verify-form-declarations.js` gate content — belongs to another leaf; no `run-formspark-build-wiring-proof.ts` — lock Off route).
- Do not `git stash` (shared stash across worktrees); set work aside via WIP commit then `git reset --soft <creation commit>` and one unit commit before returning.
- Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- Do not trim Buffalo's "Validation Checklist" or frontmatter: the required-input change (`form_entries_log` → `project_name`) is operator-locked content.
- A text diff vs the Buffalo head file is the deliverable; if you must adapt a line for main, return a mismatch — main and Buffalo base are identical for this file so no adaptation is expected.

## 6. Ordered steps

1. `cd` the worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md > .claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`; verify `cmp` identical.
3. Run `akrogon run-check --name u2-forms-suite -- npm run -s test:sb-forms-declaration`; report which tests are green/red under the expected-red contract.
4. Commit the single file.

Advisory size: 1 file, under 5 turns.

## 7. Commands

- `akrogon run-check --name u2-forms-suite -- npm run -s test:sb-forms-declaration` — cite the `check u2-forms-suite: <exit> <path>` line.

## 8. Done-when, evidence and report

- File byte-identical to Buffalo head; doc tests green when the script exists; one commit, one file.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
