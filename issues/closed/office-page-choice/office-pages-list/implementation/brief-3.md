# Sub-brief U3: operator-facing text (office-pages-list)

Worktree: /home/ivan/.akrogon/worktrees/framework/office-pages-list-u3
Created at commit: 3fdbda62462843f1cc592c1b19210c926a53fa95

## 1. Goal

Implement plan decision D10 (criterion 8): four documentation edits that tell the keyword-research session and the IA session how the `office_pages` list and the group-keeping rule work. Text only — no code, no tests.

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` tells the session to keep an existing `<run>/groups.yaml` unchanged when `check-groups.ts` prints `ok` for it, and to write it only otherwise.
2. `.claude/skills/arch-research-keywords/subroutines/prep/local-offerings.md`'s overrides example shows `office_pages` and the exit-1 paragraph names its refusals in the operator-edits family.
3. `.claude/skills/arch-research-keywords/SKILL.md` Run Rules names `office_pages` among the operator's `overrides.yaml` edits.
4. `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` says the IA creates one office service route per `city/<city>/<service>` key in `phrases.yaml` (replacing the "per service" phrasing) and that a `geo_service` page still needs a `city_service` page at that office.

The proof is read-only review by the reviewing seat: the four texts must say these things plainly. A worker writes and edits no test, and adds no test for these texts.

## 3. Read-first list

- `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` — the whole file (short); the check command block lives at step 4.
- `.claude/skills/arch-research-keywords/subroutines/prep/local-offerings.md` — the whole file; the example YAML sits in step 2, the exit-1 paragraph in step 4.
- `.claude/skills/arch-research-keywords/SKILL.md` — the Run Rules section; the `overrides.yaml` sentence is the one beginning "Never edit `plan.yaml`".
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` — the "Offices in different towns" bullet, the "Service Pages and Merges" section and the "Geo Service Pages" section.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (no other unit touches these):
- `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md`
- `.claude/skills/arch-research-keywords/subroutines/prep/local-offerings.md`
- `.claude/skills/arch-research-keywords/SKILL.md`
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md`

Must land first: nothing. No shared resource, no consumed output.

Concrete edits:

1. `group-terms.md`: in the Procedure, before the write step, add the keep rule. Meaning (wording may vary, keep it terse and in the file's voice): before writing `<run>/groups.yaml`, when the file already exists the session runs `check-groups.ts` on it (the same command as step 4); when the check prints `ok` the file is kept unchanged and the grouping steps are skipped; only otherwise does the session write a new grouping. This covers IA-checkpoint reruns where `office_pages` narrowed the page set but the term grouping input did not change.

2. `local-offerings.md` step 2: extend the example YAML and its explanation. Today:

   ```yaml
   pins: {}
   main_keyword:
     bees: bee removal
   ```

   becomes an example that also shows `office_pages` (e.g. `office_pages: [bees, ants]`) with one line of explanation: an optional list of the services that get office pages (`city/<city>/<service>`) in every office city; absent means every service, `[]` means none, and every service keeps its hub page either way. Step 4 (exit-1 paragraph): extend the operator-edits family — `OVERRIDE_STALE` already covers a pin naming a service or office that no longer exists and an `office_pages` entry naming no plan offering; name `OFFICE_PAGES_REFUSED` beside it as the repeated-entry and one-city refusal, halting to the operator the same way.

3. `SKILL.md` Run Rules: the sentence "the operator may edit it to pin or unpin a head term or a main keyword" gains `office_pages`: the operator may edit it to pin or unpin a head term or a main keyword and to list the services that get office pages under `office_pages`.

4. `local-pages.md`:
   - The "Offices in different towns" bullet currently reads "one city service page per service (`city/<city>/<service>`)" — change it to say the IA creates one city service page per `city/<city>/<service>` key in `phrases.yaml`. The "Service Pages and Merges" section's "Every service page key gets a route" line already keys on page keys; keep it consistent with the same phrasing if it says "per service" anywhere.
   - In "Geo Service Pages", add the dependency sentence: a `geo_service` page still needs a `city_service` page for that service at that office — the page plan check refuses a geo service whose service has no `city_service` entry at the office (so a geo service page for a service absent from `office_pages` cannot be planned).

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` file, test or otherwise: this unit is text-only. Reason: code belongs to other units. Exception: none.
- Do not edit `select-office.md`, `apply-change.md`, contracts.md or any blueprint file: the plan's census found nothing there that the list makes false. Exception: none — if you find text elsewhere that is now false, return a mismatch naming it instead of editing it.
- Do not rewrite sections wholesale: minimal edits at the named sentences, in each file's existing voice. Reason: reviewing reads the diff. Exception: none.
- Do not use `git stash` (any subcommand): every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: text-only, only the four files, minimal edits at named sentences, no git stash — a conflict with any of these returns a mismatch with evidence to the plan author.

## 6. Ordered steps

Advisory size: 4 files, under 16 turns.

1. `group-terms.md` keep rule (criterion 8, part 1).
2. `local-offerings.md` example and exit-1 paragraph (part 2).
3. `SKILL.md` Run Rules sentence (part 3).
4. `local-pages.md` both sentences (part 4).
5. Read all four diffs as a reviewer would: each acceptance criterion must be plainly satisfied.
6. Commit exactly the four files as one commit (no `Test-Change:` trailer — no test file changes).

## 7. Commands

No test commands — this unit has none. A runs criterion proofs separately. You may use `git --no-pager diff` to review your edits.

## 8. Done-when, evidence and report

All four edits in place, exactly one commit on top of the creation commit touching only the four owned files. Report the commit ID and paste the diff stat.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
