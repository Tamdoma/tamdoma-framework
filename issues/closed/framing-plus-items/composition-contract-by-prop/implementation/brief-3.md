# Brief 3: writer guidance + apply-change fixture (leaf composition-contract-by-prop, W1 U3)

## 1. Goal

Delete the unit-spec framing route from writer guidance: `write-content/kit/templates.md` loses its Canonical Service Area Grid Framing section, `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c emits the `service-area-grid` framing in the conventional content-section form instead of the `canonical_section_props` named-prop block, and the apply-change-routes fixture `homepage.json` loses its `propsSource` key. Plan decisions D6, D8; leaf criterion 4's writer half.

## 2. Numbered acceptance criteria

1. `write-content/kit/templates.md` carries no `Canonical Service Area Grid Framing` section and no occurrence of `canonical_section_props`, `propsSource`, or `service-area-framing`.
2. `extract-unit-specs.md` Step 2.6c emits `service-area-grid` framing through `sections: service-area-grid: {headline, subhead, cta?}` — the same conventional content-section form Step 2.6c already uses for `client-gallery` — with the four page-type variants' copy unchanged (homepage, service-detail, industry-detail, geo-page wording identical to the current text, just re-homed). No occurrence of `canonical_section_props` remains in the file.
3. `.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json` has no `propsSource` key; the `dataSource` county-grouped-cities block and the `variant: "base"` stay byte-identical.
4. `.claude/hooks/tests/apply-change-routes.test.ts` still passes (the replay only validates recorded artifacts structurally; your fixture edit does not break it — verify by running).
5. `.claude/hooks/tests/framing-route-removal.test.ts` reports no hit in your three owned files (other units' files will still hit — expected).

## 3. Read-first list

- `.claude/skills/write-content/kit/templates.md` :80-115 — the section being deleted
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` :255-300 — Step 2.6c; note how the `client-gallery` form reads and mirror it
- `.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json` — the fixture
- `.claude/hooks/tests/apply-change-routes.test.ts` and `.claude/workflow/scripts/lib/apply-change-diff.ts` — what the replay asserts (the compositions diff assertion finds the grid section by component ID and checks `variant` — unaffected by your edit)
- ponytail.md in the implement-issue skill folder

## 4. Change list

1. `templates.md`: delete the whole `### Canonical Service Area Grid Framing` section (heading through the end of its yaml block, before `### FAQ Block`). Nothing replaces it here — the framing copy variants live in extract-unit-specs Step 2.6c, which is the emission guidance; check whether templates.md's surrounding text references the deleted section and fix only direct references.
2. `extract-unit-specs.md` Step 2.6c: the `service-area-grid` half of the step switches from the `canonical_section_props` yaml block to the conventional content-section form. Concretely: replace the "For `service-area-grid`, emit a named-prop block keyed by section ID:" paragraph and its yaml block with emission guidance parallel to the client-gallery one — `sections: service-area-grid:` with `headline`/`subhead`/optional `cta` per the page-type variant. Keep the per-page-type copy variants as the step's guidance content: the step currently keys variants by page-type (`homepage`, `service-detail`, `industry-detail`, `geo-page`) — keep that keying (the emitted section still varies by page type), just in the sections form. Preserve the trailing paragraph about never enumerating cities/counties verbatim. Update the step's opening sentence ("also emit the `service-area-grid` named-prop block") to match the new form. Also check the file for any other mention of `canonical_section_props` (grep) and remove.
3. `homepage.json` fixture: delete the `propsSource` block, keep everything else byte-identical.
4. Grep your three files for `propsSource|canonical_section_props|service-area-framing` at the end — zero hits required.

### Records

- Chunks that must land first: none — you are W1.
- You own: exactly the three files above. Do not touch blueprints, composition-skill files, or dev-build-astro files.
- Shared test resource: none (the apply-change-routes replay consumes recordings plus this fixture read-only; no other unit edits either).
- Creation commit: 2218d41d02f9d1e5259e6465441f8fbf40d8c4a8

## 5. Do-not

- Do not write or edit any test file. The fixture JSON is test data but the edit is the prescribed artifact change, not a test-logic change; it needs the `Test-Change:` trailer (section 8).
- Do not reword the framing copy variants themselves — the copy content is unchanged editorial guidance; only its emission shape changes.
- Do not run `git stash` ever — worktrees share one stash. Set work aside as a WIP commit and `git reset --soft <creation commit>` before your single return commit.
- No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test-logic edits, copy content unchanged, no stash; mismatch over improvisation.

## 6. Ordered steps

1. Read the three files and the referenced test files.
2. Edit extract-unit-specs.md Step 2.6c.
3. Edit templates.md.
4. Edit homepage.json.
5. Grep-verify zero hits in owned files; run the section-7 commands.
6. Commit once.

Advisory size: 3 files, under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name u3-<label> -- <cmd>` from your worktree root:

- `bun test ./.claude/hooks/tests/apply-change-routes.test.ts` (must stay green)
- `bun test ./.claude/hooks/tests/framing-route-removal.test.ts` (expected red overall; verify no hit in your three files)
- `bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts` does not concern you — skip it.

Install deps first if needed: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

Commands run with `check <label>: <exit> <path>` cited; all five criteria green for your files. The fixture edit needs the commit trailer: `Test-Change: .claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json composition-contract-by-prop brief: deletes the unit-spec framing route (propsSource); the dataSource grid and variant are unchanged`. Commit in one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
