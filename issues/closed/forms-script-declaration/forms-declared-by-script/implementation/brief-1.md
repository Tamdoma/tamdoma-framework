# Unit brief 1: port `scripts/declare-forms.ts`

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-declared-by-script-u1` (create at leaf HEAD bd14c83137; A fills at wave start)

## 1. Goal

Plan decision D1: port `scripts/declare-forms.ts` verbatim from the Buffalo Exterminators repo commit `f772a0b07` into `.claude/skills/dev-build-astro/scripts/declare-forms.ts`. It is the only writer of `deliverables/development/forms/forms.yaml`.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/scripts/declare-forms.ts` is byte-identical to Buffalo `f772a0b07:.claude/skills/dev-build-astro/scripts/declare-forms.ts` (source repo is read-only).
2. The writer suite passes: `npm run -s test:sb-forms-declaration` exits 0 with 8 tests passing (doc-literal, outputs-lane, every-route, rerun-replaces-owner, duplicate-routes, forms:[], refusals-write-nothing, per-field receipt refusal, byte-identical refusal, offer stamping — the planned count is whatever the suite reports; two doc tests will stay red until a sibling unit lands `forms-declaration.md`, see below).
3. No other file is added or edited except the one script file.

Expected-red contract: until `subroutines/finalize/forms-declaration.md` is ported by another unit, exactly two tests stay red — `the declaration doc names the script and its contract literals` (missing literals `scripts/declare-forms.ts`, `--offer-slug`, `form_key`, `key_env`) and `the declaration doc takes no form_entries_log input` (main's doc still names `form_entries_log`). The other tests must be green. If more than those two fail, that is a real defect in your port — fix it, do not edit the test.

## 3. Read-first

- Buffalo source (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:.claude/skills/dev-build-astro/scripts/declare-forms.ts`
- The suite it must satisfy: `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (already committed on the leaf; you never edit tests)
- Interfaces it imports (all exist on main at identical relative depth): `integrations/formspark/receipt.ts` (`loadReceipt`, `Receipt`), `.claude/skills/_shared/scripts/route-key.ts` (`routeKey`), `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (`formsKeyEnvFor`, line 56)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Add `.claude/skills/dev-build-astro/scripts/declare-forms.ts` — copy the Buffalo file byte-for-byte (verify with `diff` or `cmp`).
- Owned path: that one file. Shared test resource: none (tmp workspaces). Prerequisite units: none. Creation commit: leaf HEAD (worker worktree `forms-declared-by-script-u1`, created by A with `git worktree add --detach`).

## 5. Do-not, reasons and exceptions

- Do not modify the test file: planned tests are locked; a planned test red for a reason outside the two named expected-red tests means the port is wrong — fix the script, never the test. Exception: a revised brief from A.
- Do not write any other file (no forms.yaml, no offers.yaml, nothing outside the one script): the suite uses temp workspaces; repo-tree writes break other units.
- Do not run `git stash`: every worktree shares one stash. To inspect the base use a second worktree. To set work aside, commit it as WIP and before returning run `git reset --soft <creation commit>` then make one unit commit.
- Do not stop processes by pattern (`pkill -f`, `pgrep | xargs kill`): they match sibling runs. `akrogon stop-run <run-id>` only.
- Do not weaken, reorder or "improve" the ported logic (it is an operator-locked decision): checks before first write, atomic writes, refusal codes `RECEIPT_ENTRY_NOT_READY`/`OFFER_NOT_RESERVED`/`FORM_KEYS_INVALID`. Any deviation returns a mismatch with evidence.
- Do not typecheck or lint your way into edits beyond the file: a `.ts` file in this tree runs under bun; if `bun` can't resolve an import that exists at the stated path, report the mismatch.

## 6. Ordered steps

1. `cd` the worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (one-time setup).
2. `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:.claude/skills/dev-build-astro/scripts/declare-forms.ts > .claude/skills/dev-build-astro/scripts/declare-forms.ts` — verify `cmp` reports identical.
3. Run `akrogon run-check --name u1-forms-suite -- npm run -s test:sb-forms-declaration` and confirm the result set in criterion 2 (exactly the two doc tests red, everything else green).
4. Commit the single file on the worktree's detached HEAD.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u1-forms-suite -- npm run -s test:sb-forms-declaration` — cite the printed `check u1-forms-suite: <exit> <path>` line; read back with `akrogon log <path>`.

## 8. Done-when, evidence and report

- File byte-identical to Buffalo source; suite red only in the two named doc tests; one commit containing only the new script.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
