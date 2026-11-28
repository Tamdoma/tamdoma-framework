# Sub-brief U2: IA prose (leaf geo-reads-leave-ia-plan)

## 1. Goal

Implement plan decision D6 (first half): the IA prose stops asking the model to write `reads` on geo entries and states the rule the stamp and check enforce. Leaf context: `stamp-page-plan.ts` drops `reads` from `geo_area`/`geo_service` entries, and `check-page-plan.ts` refuses a geo entry carrying a `reads` key, so the model never writes one.

## 2. Numbered acceptance criteria

1. `arch-create-ia/kit/contracts.md` `## Page Plan` no longer derives geo reads (the sentence "A `geo_area` entry's `reads` are the reads of the route whose `pages` hold its office key … a `geo_service` entry's `reads` are the reads of the route holding `city/<office city>/<its one service>`" is gone) and states the rule: geo entries carry no `reads`; the stamp drops a `reads` key on them and the check refuses it. The exact sentence `geo entries carry no \`reads\`` appears in that section — the planned test requires it verbatim.
2. `arch-create-ia/subroutines/mapping/local-pages.md` `## Geo Pages` and `## Geo Service Pages` hold no `- \`reads\`` bullet, no "the parent office home read" and no "the reads of the office's city service page" text, and state the same rule (wording yours beyond the contracts.md sentence).
3. Nothing else in either file changes: the `city/<office city>` office-key derivation context that `SERVICES_MISMATCH` still uses (the geo service `services` and `parent` rules) stays; only the `reads` sentences go.
4. The planned test passes (section 7 command), and you change no test file.

## 3. Read-first list

- `.claude/skills/arch-create-ia/kit/contracts.md` `## Page Plan` (~L273-300) — the key table and the derivation paragraph under it.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` `## Geo Pages` (~L40-49) and `## Geo Service Pages` (~L52-60).
- The planned test `.claude/hooks/tests/ia-spine.test.ts` `[grl-c3]` (~L3848-3870) is the exact spec — read it first.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths this unit owns (edit nothing else):

- `.claude/skills/arch-create-ia/kit/contracts.md`
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md`

Chunks that must land first: none. No shared test resource. Creation commit: `acf889795e` (leaf HEAD at wave 1).

Suggested shape (wording is yours as long as criterion 1's verbatim sentence appears): in `contracts.md`, replace the derivation sentence with the rule, keeping the rest of that paragraph (office city, `services`, `parent` rules) intact; in `local-pages.md`, drop the `reads` bullets and add one line in each geo section stating geo entries carry no `reads`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. A planned test that is wrong or red returns a mismatch with evidence, never a test fix. Exception: a revised brief from A authorizing the change.
- Do not touch scripts, fixtures or `SKILL.md` — other units own them or they are out of scope; overlapping edits break cherry-picks.
- Do not alter the geo service validation rules (`services` one-of, `parent` the office landing) or the `geo_pages`/`geo_refused` selection descriptions — the selection still prints those; only `reads` leaves.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base, use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Do not widen scope; return a mismatch instead. Exception: a revised brief from A.

## 6. Ordered steps

1. Read `[grl-c3]` in the test file as the exact spec.
2. Edit `contracts.md` `## Page Plan` (criterion 1) and `local-pages.md` geo sections (criterion 2).
3. Run the section 7 command; it must pass. Red/green evidence: the test is red on today's prose (the rule sentence is absent and the bullets present) and must go green.
4. Grep both files once for remaining `reads`-on-geo instructions: `grep -n "reads" .claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` should show no geo reads ask.
5. Commit as one commit in your worktree.

Advisory size: 2 files and under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in your worktree after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
akrogon run-check --name u2-docs -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'grl-c3'
```

## 8. Done-when, evidence and report

Done when the section 7 command exits 0 and both files carry the edits. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line; paste at most a short excerpt.

The commit message carries no `Test-Change:` trailer — this unit changes no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
