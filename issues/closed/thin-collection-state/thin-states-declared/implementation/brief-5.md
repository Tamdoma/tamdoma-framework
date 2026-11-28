# Sub-brief U5 — design-create-components docs lane (thin-states-declared)

Worktree: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared-u5` created at commit `766e928288` (leaf head after wave 1)
Owned paths: `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`, `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md`, `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md`

## 1. Goal

Implement plan decision D16: the `_component-map.json` contract documents the optional `thin_form` field, design-create-components guidance states the thin form and specimen rule once, and the two canonical-section verifiers are repaired to point at the real rule.

Context: the fixture-map half of this unit (D12) already landed in the planning test commit — buffalo-snapshot and prose-member maps carry their `thin_form` entries. Nothing remains there.

## 2. Numbered acceptance criteria

1. `design-create-components/kit/contracts.md`:
   - the Field Definitions table gains a `thin_form` row positioned after `consumes_shape` and before `markdownFields`, formatted so it matches the regex `/\|\s*`thin_form`\s*\|\s*string\s*\|\s*No\s*\|` — pipe, backticked `thin_form`, type `string`, optional `No`;
   - prose states the two valid values (`comp-section-note` or the component's own ID) and that absence means no thin state / the map stays valid without it — the test requires `comp-section-note` present, `/thin_form[\s\S]{0,400}(own ID|its own|the component's own)/` and `/(absent|without|no) `?thin_form`?[\s\S]{0,200}(no thin state|stays valid|declares no)/i`;
   - the optional-fields enumeration note (the parenthetical starting "Optional fields (") includes `thin_form`;
   - one prose paragraph under the schema section states the thin-form contract: values, count rule (0 or 1 members across collection props), specimen rule pointer.
2. `component-construction.md` Step 3 (the `_component-library.html` step) gains, stated once: the thin-form statement and the specimen rule — one thin specimen per declaring component inside the same comp-wrapper, built from its longest and shortest real thin member (two specimen instances when longest ≠ shortest; one when they coincide), each a `data-section` root carrying the matching `data-state`. The test requires the strings `thin_form`, `thin specimen` (case-insensitive), `longest and shortest`, `data-state`.
3. `whole-skill-default.md` is NOT edited — the test asserts it carries no `thin specimen` and no `thin_form` text. Do not touch it.
4. `comp-section-note.md`: the verifier line (currently citing a `_component-notes.md` rule around line 59) is re-pointed to the component-map `thin_form` contract; the `## Migration Note` sentence is reworded to drop the per-member swap clause while keeping the hand-rolled-section case. Tests: the file must not contain `_component-notes.md` and must not match `/fewer than two items/`. Read the file first — reword the migration note so it no longer instructs swapping thin members to comp-section-note, without deleting the hand-rolled-section migration case.
5. `comp-section-text-units.md`: same verifier re-point (must not contain `_component-notes.md`).
6. `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts` tests for your files pass: the three "component-map contract" tests, the two "stated once" tests, and the two "canonical-section verifier repairs" tests. The kit-pattern and required-field-texts tests in the same file are U4's and may be red in your worktree — ignore them.

## 3. Read-first list

- `.claude/skills/design-create-components/kit/contracts.md` — Field Definitions table, optional-fields note (~line 335), schema section.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — Step 3.
- `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md` — verifier line ~59, Migration Note.
- `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md` — verifier line ~64.
- `.claude/hooks/tests/thin-docs.test.ts` — the exact assertions (read fully).
- The leaf brief's thin-form semantics: `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/brief.md` plus plan.md D16.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Docs-only lane. The contract prose must match the implemented behavior exactly: `thin_form` valid values are exactly `"comp-section-note"` or the component's own map key; absent means no thin state; the thin form renders when the rendered member count across the component's collection props is 0 or 1; blank collection props of a declaring component are valid in the write gates. Write for the composer reading it cold.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file — tests are locked. Exception: none.
- Do not edit files outside your owned paths — nothing under dev-build-astro (U4), no scripts. `whole-skill-default.md` is explicitly excluded by criterion 3. Exception: none.
- Do not run `git stash`. To set work aside: WIP commit, before returning `git reset --soft 766e928288` and make one commit.
- Do not stop processes by command-line pattern.
- Restating: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read thin-docs.test.ts fully, then the four target files.
2. Edit contracts.md (criterion 1).
3. Edit component-construction.md (criterion 2).
4. Edit the two canonical-section files (criteria 4-5).
5. Run the tests, iterate to green.
6. Commit once, message `docs: thin_form contract field and specimen rule in design-create-components` (or similar). No Test-Change trailer.

Advisory size: 4 files, under 25 turns.

## 7. Commands

Run through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name <label> -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-u5 && <cmd>'` and cite the printed `check <label>:` line:

- `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "component-map contract"` (label u5-contract)
- `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "stated once"` (label u5-once)
- `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "verifier repairs"` (label u5-verifiers)

Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Acceptance outcomes: criteria 1-6 green; one commit on `766e928288`; clean status; report the four lines plus commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
