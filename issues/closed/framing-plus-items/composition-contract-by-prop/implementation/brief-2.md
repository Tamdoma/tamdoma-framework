# Brief 2: page-plan passing in subroutines and blueprints (leaf composition-contract-by-prop, W1 U2)

## 1. Goal

Pass the stamped page plan to the derivation in every website subroutine that invokes `derive-page-data.ts` or `build-entry.ts`, and bind `page_plan_path` in the four website blueprints at the phases that run those routes. Plan decision D7, leaf criterion 3. Also remove the `unit_specs_path` binding on `composition-maps-finalize` steps in the three website blueprints (the input is being deleted from the composition skill by another unit).

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/page-plan-flag-docs.test.ts` (already committed, red) goes fully green: every one of the seven subroutine files carries the `--page-plan` flag in its invocation text, each declares `page_plan_path`, and the pinned blueprint phases bind `page_plan_path:`.
2. No existing token in the edited files is corrupted: the test pins tokens, but the edited YAML frontmatter must still parse as valid input declarations in the same style as neighboring inputs (judge by reading, since the test is token-level).
3. No `propsSource`/`canonical_section_props`/`service-area-framing` key exists in your owned files after the edit (none exist there now — verification only).

## 3. Read-first list

- `.claude/hooks/tests/page-plan-flag-docs.test.ts` — read it first; it pins exactly which file needs which tokens
- `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` — the pattern file: how optional inputs are declared, how `[--meta-mapping <meta_mapping_path>]` is documented and passed verbatim when bound
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` and `scripts/build-entry.ts` headers — both already accept `--page-plan` and forward it to extraction (canonical-list-binding, merged); read the flag docs in their usage strings
- The other six subroutine files listed in the test
- The four blueprints under `.claude/workspaces/website/blueprints/`
- ponytail.md in the implement-issue skill folder

## 4. Change list

### Subroutines

For each file, follow the established pattern: optional input declared in frontmatter `inputs` (same style as `meta_mapping_path` — `type: path`, description naming that it passes to the runner as `--page-plan` verbatim when bound), a row in the Input table if the file has one, and the flag added to the invocation command block as `[--page-plan <page_plan_path>]` with the conditional-pass sentence mirroring how `--meta-mapping` is documented ("pass `--page-plan <page_plan_path>` verbatim when the input is bound" plus, in `prep/derive-page-data.md` and `phases/content-extraction.md`, the sentence: required wherever a composition binds a prop projection, since derivation builds projected props from the plan).

1. `prep/derive-page-data.md` — add optional input `page_plan_path`, Input table row, `[--page-plan <page_plan_path>]` in the Step 1 command block, one sentence in the runner-contract text if natural.
2. `phases/content-extraction.md` — its Step-3 derive block mirrors prep/derive-page-data; add `[--page-plan <page_plan_path>]` there and declare the optional input in frontmatter (it already declares optional inputs; copy the style).
3. `phases/whole-skill-default.md` — the build-entry command block at ~:1133 gains `[--page-plan <page_plan_path>]`; declare `page_plan_path` optional input in the flat inputs list (the file's inputs are a flat `- key:` list — match it).
4. `phases/build-verify.md` — same: command block ~:146-155, flat inputs list, and the prose sentence after the block that documents `--meta-mapping` forwarding gains the parallel `--page-plan` sentence.
5. `phases/post-build-gate.md` — same treatment for its build-entry invocation; read how it currently passes `--meta-mapping` and mirror it.
6. `targeted/apply-change.md` — declares optional `page_plan_path` input and passes `[--page-plan <page_plan_path>]` inside its inline build-entry command strings; read the file fully — it may invoke build-entry in more than one place.
7. `targeted/apply-site-annotations.md` — same as 6.

### Blueprints

In each of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`:

1. On the `development-data-extraction-prep` phase `inputs:` block add the line `page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml` (same path `composition-maps-prep` already binds — copy it verbatim from that step in the same file).
2. Same binding on `development-page-assembly-finalize` and `development-build-verify`.
3. On `composition-maps-finalize` delete the `unit_specs_path` input binding line (the input is being removed from the skill).

In `technical-seo-fix.md`:

4. On the `apply-approved-fixes` phase (currently no inputs block) add an `inputs:` block binding the same `page_plan_path` line.

### Records

- Chunks that must land first: none — you are W1.
- You own: the seven subroutine files and the four blueprint files only. Do not touch composition-skill files, write-content files, scripts, or fixtures.
- Shared test resource: none.
- Creation commit: 2218d41d02f9d1e5259e6465441f8fbf40d8c4a8

## 5. Do-not

- Do not write or edit any test file. A red planned test after correct implementation is a mismatch.
- Do not reorder or reformat blueprint YAML beyond inserting the binding lines and deleting the `unit_specs_path` lines.
- Do not make the flag unconditional in the guidance text — it is passed when the input is bound, and the blueprint binding is what makes it present on the website lane.
- Do not run `git stash` ever — shared stash across worktrees. Set aside work as a WIP commit and `git reset --soft <creation commit>` before your single return commit.
- No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits, no stash, conditional passing only, minimal diffs; mismatch over improvisation.

## 6. Ordered steps

1. Read the test file; extract the exact token expectations per file.
2. Edit the seven subroutines.
3. Edit the four blueprints.
4. Run the section-7 commands.
5. Commit once.

Advisory size: 11 files, under 60 turns.

## 7. Commands

Run each through `akrogon run-check --name u2-<label> -- <cmd>` from your worktree root:

- `bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts` (must go green)
- `bun test ./.claude/hooks/tests/framing-route-removal.test.ts` (expected red overall — other units own most files; verify none of the reported hits is in one of YOUR files)

Install deps first if needed: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

Both commands run with `check <label>: <exit> <path>` cited; criterion 1 green; criterion 2 verified by reading the final YAML; criterion 3 verified. No test files change, so no `Test-Change:` trailer is needed. Commit in one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
