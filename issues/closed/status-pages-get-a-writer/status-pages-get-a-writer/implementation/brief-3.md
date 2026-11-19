# Brief 3: prep writes inputs.offices; contract lists it (U3)

## 1. Goal

Plan D5 and D4 (contract side). Prep copies each office's display label and phone into `inputs.offices` on custom-page units. The write-content contract lists that field and treats custom-page `seo.keywords` as used when present.

## 2. Numbered acceptance criteria

1. `extract-unit-specs.md` Step 2 ("Read Business Data") gains an **Office phones (all scopes)** paragraph after the `team/overview.md` paragraph. It says:
   - When `<business_data_path>/facts/gbp-profiles.yaml` exists, prep reads its `offices[]` and writes `inputs.offices` on every `custom-page` unit.
   - Each office whose `phone` is non-blank gets one `{label, phone}` entry, with `phone` copied verbatim.
   - `label` is the `# ` title line of `<business_data_path>/locations/<name>/info.md`, verbatim without the `# ` (for example `Buffalo Office`), where `<name>` is the office's gbp-profiles `name`.
   - `label` is omitted when that file or title line is absent. The `name` slug is never written as a label.
   - When no office has a phone, `offices: []`. When gbp-profiles.yaml is absent, `inputs.offices` is omitted, never `null`.
2. Step 2.6b's line starting `Allowed writer-owned fields remain unflagged` adds `` `offices[]` (including `offices[].label` and `offices[].phone`) ``. Every existing item stays, including `` `area_facts[]` ``, `` `voc.research_path` `` and `` `voc.no_customer_words_approval` ``, and the line keeps its opening words.
3. "#### Custom Page Fields" adds two bullets:
   - `inputs.offices`: `[{label, phone}]` from Step 2's office phones, omitted (not `null`) without `facts/gbp-profiles.yaml`.
   - `inputs.seo.keywords`: used when present, `[]` valid.
4. `kit/contracts.md` "#### For `unit_type: custom-page` (All scopes)":
   - The Required inputs line drops `seo.keywords`, followed by a sentence that `seo.keywords` is used when present and `[]` or no key is valid.
   - The YAML block gains `offices:` as an optional field with a comment: `[{label, phone}]`, label from the office's `locations/<name>/info.md` title, phone from `facts/gbp-profiles.yaml`, absent without that record.

There is no planned test for this text. The reviewing seat reads it. You write and edit no test, but the text-pinning tests in section 7 must stay green.

## 3. Read-first list

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: Step 2 at `:171-198`, Step 2.6b at `:244-252`, Custom Page Fields at `:710-720`.
- `.claude/skills/write-content/kit/contracts.md:257-268`.
- `.claude/skills/admin-add-business-records/SKILL.md:84` (gbp-profiles shape: `name` is the `business/locations/<name>/` folder).
- Example records:
  - `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/facts/gbp-profiles.yaml`
  - `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/locations/buffalo-ny/info.md` (title `# Buffalo Office`)
- Pattern to copy: the Step 2 `team/overview.md` paragraph, and the `legal-page` field paragraph after Custom Page Fields.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `extract-unit-specs.md`: the Step 2 paragraph, the Step 2.6b list item and the Custom Page Fields bullets. Do not add `offices` to the three scope spec templates. It is a custom-page field, listed under Custom Page Fields.
- `kit/contracts.md`: the custom-page Required inputs line and its YAML block.
- Shape: `inputs.offices: [{label?: string, phone: string}]`.
- Owned paths: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/kit/contracts.md`. No shared test resource. No prerequisite unit.
- Worktree creation commit: `b866f7f5c061cbcecbb96d2395bdadc9237d7748`.

## 5. Do-not, reasons and exceptions

- Do not edit `custom-page.md` or `meta-tag-generation.md`. Brief 2 owns them. Exception: none.
- Do not add `inputs.offices` to core-contact or any other unit type. Core-contact's copy belongs to another leaf. Exception: none.
- Do not change Step 4, Step 5c or any script. They are not in scope. Exception: a revised brief from A.
- Do not edit any test. Return a mismatch if a named test goes red. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing it.
- Never run any `git stash` subcommand. The stash is shared across worktrees. To set work aside, commit a WIP commit. Before returning, run `git reset --soft b866f7f5c061cbcecbb96d2395bdadc9237d7748` and make one returned commit.
- Stop runs only with `akrogon stop-run <run-id>`, never by pattern.

Reasons restated: owned-path split, the other leaf owns core-contact, the scope lock, tests are A's, and the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install dependencies: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `extract-unit-specs.md` Step 2 (criterion 1).
3. Edit Step 2.6b (criterion 2).
4. Edit Custom Page Fields (criterion 3).
5. Edit `kit/contracts.md` (criterion 4).
6. Run the section 7 commands.
7. Commit once: `feat(write-content prep): inputs.offices on custom-page units`, with no co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-text-pins -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/blueprint-team-record.test.ts`
- `akrogon run-check --name u3-voice-spine-26b -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "Step 2.6b"`

## 8. Done-when, evidence and report

Done when both commands exit 0 and the commit holds only the two owned files. Cite each `check <label>: <exit> <path>` line. Paste the final Step 2 paragraph and the Step 2.6b line in the report. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
