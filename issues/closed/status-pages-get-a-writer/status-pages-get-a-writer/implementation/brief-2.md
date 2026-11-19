# Brief 2: Status pages writing text (U2)

## 1. Goal

Plan D3, D4 (writer side) and D6:
- custom-page gains one "Status pages" page-type constraint.
- custom-page treats `inputs.seo.keywords` as used when present and lists the optional `inputs.offices`.
- The local SEO meta-tag guidance says a page that reports an outcome gets a title tag and H1 stating it.

## 2. Numbered acceptance criteria

1. `custom-page.md` Step 4 holds a **Status pages** block after the display-line mapping paragraph. It applies when the section briefs ask the page to report an outcome (form confirmation, form error, 404, unsubscribe), and it states:
   - 40-80 words for the page, no hook, no sales copy.
   - The hero is the H1 (`inputs.seo.h1` verbatim) and the outcome lines only: no hook, no value proposition, no CTA button line, whatever the hero id. These lines are absent by design and are not reported missing. The block holds over the hero template and the display-line mapping for these pages.
   - The title tag and H1 state the outcome because a form redirect loads a new page. Both come from the SEO plan, so the writer keeps `inputs.seo.h1` verbatim and names under Handoff Notes `Open` an H1 that does not state the outcome. `noindex` stays with the SEO plan.
   - Confirmation (e.g. `/thank-you`): the H1 says the request arrived. What happens next and when, with a time only when a spec field or a `source_paths` file states one, else no time. The office phone numbers for an urgent need. One link onward.
   - Error (e.g. `/form-error`): the H1 says the form did not send and the request did not reach the business. No blame, no error codes. A link back to the form to retry, from `inputs.internal_links`. The office phone numbers as the sure route.
   - Other (404, unsubscribe): what happened and one way forward.
   - Phones only from `inputs.offices`: each `phone` with its `label` when present, and a number several offices share written once. With `inputs.offices` absent or `[]`, no phone and none invented.
2. `custom-page.md` Step 1's YAML `required:` list no longer has `inputs.seo.keywords`. A line after the block says `inputs.seo.keywords` is used when present, and `[]` or no key passes.
3. `custom-page.md` Input list ("From Unit Spec") marks `inputs.seo.keywords` "used when present; `[]` or no key is valid" and adds `inputs.offices` as optional: `[{label, phone}]` office phones, present only when prep found `facts/gbp-profiles.yaml`.
4. `meta-tag-generation.md` gets one bullet under P2 "Title Guidelines" and one sentence in "### H1 (P4)". Both say a page whose wireframe briefs ask it to report an outcome (form confirmation, form error, 404, unsubscribe) gets a title tag (P2) or H1 (P4) that states the outcome, because a form redirect loads a new page.

There is no planned test for this text. The reviewing seat reads it on the render. You write and edit no test.

## 3. Read-first list

- `.claude/skills/write-content/subroutines/units/custom-page.md` (whole file: 237 lines; Step 1 at `:121-145`, Step 4 at `:159-181`).
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:130-177`.
- `.claude/skills/write-content/kit/contracts.md:257-268` (read only: the custom-page contract, owned by brief 3).
- Pattern to copy: the existing bold-led paragraphs in Step 4 (`**Render-ready interpolation rule:**`, `**Display-line mapping:**`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `custom-page.md`: Input list lines for `inputs.seo.keywords` and the new `inputs.offices`; Step 1 required list plus one line; the Step 4 Status pages block. Write the block as one `**Status pages.**` lead paragraph plus bullets, in plain short sentences.
- `meta-tag-generation.md`: the P2 bullet and the P4 sentence. Nothing else in that file changes.
- Spec shape you may name: `inputs.offices: [{label, phone}]`, where `label` is optional and `phone` is a string. Brief 3 writes the prep side.
- Owned paths: `.claude/skills/write-content/subroutines/units/custom-page.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`. No shared test resource. No prerequisite unit.
- Worktree creation commit: `b866f7f5c061cbcecbb96d2395bdadc9237d7748`.

## 5. Do-not, reasons and exceptions

- Do not edit `extract-unit-specs.md` or `kit/contracts.md`. Brief 3 owns them, and parallel edits would conflict at cherry-pick. Exception: none.
- Do not add a new unit subroutine, unit type, spec field other than `inputs.offices`, or a response-time field. The lock rejects them. Exception: none.
- Do not change the hero template, Steps 5-10 or the national and ecommerce meta-tag files. They are outside this leaf's owned surfaces. Exception: a revised brief from A.
- Do not edit any test. Return a mismatch if a named test goes red. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing it.
- Never run any `git stash` subcommand. The stash is shared across worktrees. To set work aside, commit a WIP commit. Before returning, run `git reset --soft b866f7f5c061cbcecbb96d2395bdadc9237d7748` and make one returned commit.
- Stop runs only with `akrogon stop-run <run-id>`, never by pattern.

Reasons restated: the owned-path split avoids pick conflicts, the lock bounds scope, tests are A's, and the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install dependencies: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the `custom-page.md` Input list (criterion 3).
3. Edit `custom-page.md` Step 1 (criterion 2).
4. Add the `custom-page.md` Step 4 Status pages block (criterion 1).
5. Edit `meta-tag-generation.md` P2 and P4 (criterion 4).
6. Run the section 7 commands. Check that the render log's `## Subroutine: units/custom-page` section shows the block.
7. Commit once: `feat(custom-page): Status pages block and used-when-present keywords`, with no co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u2-tests -- bun test ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts`
- `akrogon run-check --name u2-render -- sh -c 'for p in 1 2 3 4 5 6 7 8 9 10; do bun .claude/skills/_shared/scripts/inject-context.ts write-batch .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json --page $p; done'`
- `akrogon run-check --name u2-scan -- bun run sections:scan`

## 8. Done-when, evidence and report

Done when the three commands exit 0, the render log holds the block, and the commit holds only the two owned files. Cite each `check <label>: <exit> <path>` line. Paste the final block text in the report. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
