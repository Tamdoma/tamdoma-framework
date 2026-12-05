# Sub-brief 2 (U2): parity gate registration, required input, blueprints, contracts hunks, prose deletion, ignore line

## 1. Goal

Implement plan U2: parity enters `dev-build-astro/verification-gates.json` on route `build-verify`; `chosen_variant_path` becomes required in `phases/build-verify.md`; the four shipped blueprints bind it on `development-build-verify`; the parity bullet leaves `post-build-gate.md`; the walk's `contracts.md`/`component-construction.md` hunks land verbatim; `.variant-parity/` gains its ignore line where project ignore files are made. Plan decisions: D5, D6, D7, D8.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/verification-gates.json` gains exactly one new entry as the last element of `gates`, with keys in the file's existing order (`id, routes, blocking, script, args, timeout_ms, artifacts`):

```json
{
  "id": "parity",
  "routes": ["build-verify"],
  "blocking": true,
  "script": "scripts/verify-variant-parity.ts",
  "args": ["--variant", "${chosen_variant_path}", "--library", "${component_library_path}", "--dist", "${dist_root}", "--out", "${project_path}/.variant-parity"],
  "timeout_ms": 600000,
  "artifacts": []
}
```

No `description` key (match `metadata-boundary`'s shape); no other entry changes; valid JSON preserving the file's existing formatting style (run `python3 -m json.tool` mentally — better: edit by hand preserving indentation so `git diff` shows only the inserted object).
2. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`: the `chosen_variant_path` entry moves verbatim from `optional` to the end of `required` (after `forms_path`), with its description updated to: `Path to the client-chosen mockup variant HTML file; bound by the parity gate, which compares the built dist against it`. Nothing else in the frontmatter changes.
3. `.claude/skills/dev-build-astro/SKILL.md`: `chosen_variant_path` stays optional; only its description changes to: `Path to the client-chosen mockup variant HTML file; required on the build-verify route, where the parity gate compares the built dist against it`.
4. Each of the four blueprints — `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — gains exactly one line in the `inputs:` block of its `development-build-verify` phase entry: `      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html` (indentation matching the sibling input lines, byte-identical value to what the same blueprint binds on `development-page-assembly`). `global/blueprints/_template.md` is untouched.
5. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: exactly one line deleted — the bullet beginning `   - Variant parity (when the component library carries \`_variant-code/\`): run \`bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (one line ending `BLOCKS completion`). Nothing else in the file changes; the walk's scope sentence is NOT applied (it never lands).
6. `.claude/skills/design-create-components/kit/contracts.md` — apply the walk's three hunks verbatim (extract from Buffalo with `cd "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" && git diff stash@{0}^1 stash@{0} -- .claude/skills/design-create-components/kit/contracts.md` and hand-apply the same text changes, since the stash base differs from main): (a) the `_motion-record.json` schema intro sentence gains ` Both are read at the scenario's \`viewport\`.` at its end; (b) the scenarios table gains the row `| \`scenarios[].viewport\` | object | No | \`{width, height}\` in px the page loads at for this scenario; default 1440x900 |` before the actions row; (c) the actions row becomes `| \`scenarios[].actions\` | array | Yes | Ordered actions: \`{type, args}\` where \`type\` is one of \`scroll\`, \`hover\`, \`click\`, \`focus\`, \`touch\`, \`wait\`. \`args\` keys: \`selector\` (all but \`wait\`), \`y\` (\`scroll\`), \`ms\` (\`wait\`); any other key fails the scenario. Use \`scroll\` with \`args.y\` only for page-level effects such as a header that changes on scroll; a reveal scroll uses empty \`args\` so the target is scrolled into view |` and the observe row gains `, where \`property\` is a computed CSS property` before its closing pipe.
7. `.claude/skills/design-create-components/subroutines/build/component-construction.md`: the `_motion-record.json` bullet gains `; a scenario whose target or acted-on element shows only below a breakpoint sets \`viewport\` to a width below it` before its end (the walk's verbatim hunk).
8. `.claude/skills/dev-build-astro/kit/pattern-gitignore` gains at its end:

```
# Gate reports
.variant-parity/
```

`kit/README.md` usage step 3 and `phases/setup.md` line 84's gitignore instruction each gain a minimal clause so the pattern file is no longer described as only the env section — e.g. `Use \`kit/pattern-gitignore\` as the env section of the project's \`.gitignore\` (it also carries the gate-report ignore line)`. Keep the edit to one clause per mention, no restructure.
9. `bun run hooks:typecheck` passes. The hooks suites are A's proofs, not yours — but you may run `bun test ./.claude/hooks/tests/one-gate-path.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts` as your targeted check; the parity tests there are expected to turn green with your change. If any other test in those files goes red because of your edit, that is a mismatch to report, not something to fix by editing tests.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` (the whole file; note key order and the `metadata-boundary` tail entry)
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` frontmatter (required/optional input lists), `post-build-gate.md` line ~97-105 region, `setup.md` line 84
- `.claude/skills/dev-build-astro/SKILL.md` frontmatter (`chosen_variant_path` entry ~line 26)
- The four blueprint files (`development-build-verify` phase blocks; `development-page-assembly` inputs for the exact binding string)
- `.claude/skills/design-create-components/kit/contracts.md` lines 268-310, `subroutines/build/component-construction.md` line ~176
- Buffalo repo `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` — read-only: `git diff stash@{0}^1 stash@{0} -- .claude/skills/design-create-components/kit/contracts.md .claude/skills/design-create-components/subroutines/build/component-construction.md` for the verbatim hunk text
- `.claude/skills/dev-build-astro/kit/pattern-gitignore`, `kit/README.md` usage step 3 (~line 235)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/kit/pattern-gitignore`, `.claude/skills/dev-build-astro/kit/README.md`, `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`, the four blueprint files. Nothing else.

The registry entry and the `post-build-gate.md` deletion MUST land in the same single commit — the one-gate-path scan test goes red if the registry names a script still present in prose, so this unit is exactly one commit: `feat(parity-mockup-scope): parity gate registration, required chosen variant input, blueprint bindings, walk contract hunks`.

Interfaces consumed, unchanged: `verification-gates.ts` binds `${chosen_variant_path}` from the required input, `${dist_root}` from the published build record, and substitutes mixed templates like `${project_path}/.variant-parity` — no runner changes. `gate-input-sources.test.ts`'s oracle passes once the input is required on the route — this is the binding-source contract your edit satisfies.

Chunks that must land first: none (wave 1). Shared test resources: none. Creation commit: `b514c6deb9034dc9a915e821a4626673fafd51ad` (the leaf worktree HEAD your worktree is created at).

## 5. Do-not, reasons and exceptions

- Do not edit `verify-variant-parity.ts` or anything under `test/variant-parity-fixtures/`: those are U1's owned paths.
- Do not apply the walk's `post-build-gate.md` scope sentence (`Parity proves the carried code…`) — the brief explicitly excludes it; the whole parity bullet is deleted instead.
- Do not touch the walk's CSP/embed hunks in `post-build-gate.md`: they belong to the csp-embed-notes leaf.
- Do not edit any test file: tests are locked proofs; a red or wrong planned test is a mismatch back to A with evidence.
- Do not add a `description` key or change `enabled` anywhere in the registry; match the tail-entry shape exactly.
- Do not reformat `verification-gates.json` wholesale: the diff must show only the inserted object.
- Do not edit `global/blueprints/_template.md` — its skip is authorized in the design.
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because scope boundaries keep the wave cherry-pickable, the brief locks the prose deletions verbatim, tests are the leaf's contract, and no human answers a seat's command; the only exceptions are the mismatch-return path and the WIP-reset rule above.

## 6. Ordered steps

1. Read the registry file and `build-verify.md` frontmatter; make the registry entry edit and the input move.
2. Edit SKILL.md description, the four blueprints, `post-build-gate.md` (delete the one bullet).
3. Extract the contracts/component-construction hunks from Buffalo and hand-apply them verbatim.
4. Edit `pattern-gitignore`, the two mention lines.
5. Run your targeted checks (section 7). All parity-named tests in the four files must be green; typecheck must pass.
6. Commit once; return with the report.

Advisory size: 12 files, mostly one-line to few-line edits, under 40 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/one-gate-path.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts` — may run directly
- `bun run hooks:typecheck` — may run directly
- `akrogon run-check --name u2-gate-binding-suites -- bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/gate-input-sources.test.ts` — kept output for these two remaining gate-binding files

`bun install` first if `node_modules` is absent in your worktree.

## 8. Done-when, evidence and report

One commit on your worktree HEAD; the parity-named tests green; typecheck green; the run-check citations for the two gate-binding files pasted. Report ending with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
