# Brief 1 (U1): Retire the lexical placeholder scanner

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/placeholder-binding-scope-u1`
Base commit: `09f8b8047c826a5cc98d1d02b925427b3afcc062` (AKROGON_BASE)

## 1. Goal

Remove all lexical placeholder enforcement from the Write/Edit path (plan D1–D3, D9). Bracket tokens, wording regexes, HTML comments and deferral phrases stop blocking; the whole-file `user approved` suppression goes with them. The `.spec/schema.md` exemption holds by construction — nothing scans for placeholder wording afterward, so no successor mechanism is needed.

## 2. Acceptance criteria

1. These four stdin payloads to `bun .claude/hooks/index.ts` exit 0:
   - Write `.spec/writing/deliverables/write-content/report.md` with body quoting `"Coming Soon"` in client copy.
   - Write `.spec/writing/deliverables/write-content/homepage.md` intended as published text containing `Coming Soon`.
   - Write `.spec/writing/deliverables/write-content/report.md` quoting `"[Name]"`.
   - Write `.spec/workspaces/website/orchestrator/state.md` with valid workspace-state frontmatter (`mode`, `phase`, `active_agent`, `blocked`, `last_updated` per `.claude/schemas/state-workspace.schema.yaml`) whose phase-log body quotes client placeholder text such as `Client placeholder: "[Name] provides [service]"` (the #131 case). The fixture setup must seed `.spec/orchestrator/state.md` with `workspace: website` frontmatter via `setup.repo_files` so `activeWorkspace()` resolves and the spec-path lane matches.
2. `git grep -nE "BRACKET_PLACEHOLDER_PATTERNS|SEMANTIC_PLACEHOLDER_PATTERNS|HTML_COMMENT_PATTERNS|DEFERRAL_PATTERNS|USER_APPROVAL_PATTERN|user approved|unapprovedDeferral|findPlaceholders|getAllPlaceholders|validatePlaceholders|isTemplatePath|shouldEnforcePlaceholders" -- .claude/` returns empty and `test -f .claude/hooks/validation/validate-placeholders.ts` fails.
3. `bun test --isolate ./.claude/hooks/tests` and `bun run hooks:parity` pass in the worktree.
4. Fail-first evidence: each of the four new fixture cases exits 2 (BLOCKED) at base commit `09f8b8047` before the change — paste those outputs in your report.

## 3. Read-first

- `.claude/hooks/validation/validate-placeholders.ts` — the file to delete (read to know what callers/tests reference).
- `.claude/hooks/index.ts` — `validatePlaceholders` import, `runProfiledCheck('placeholders', ...)` in `validateProfiledFrontmatter`, header comment numbering.
- `.claude/hooks/infrastructure/validation-profile.ts` — `SAFETY_BASE`, `PROFILES.fast`, `VALIDATOR_CATEGORIES` entries to remove.
- `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` and `.claude/hooks/tests/harness/run-hook.ts` (`setup.repo_files`, `matchExpected`) — fixture format to copy.
- `.claude/hooks/tests/hook-syntax.test.ts` (`CRITICAL_HOOKS`, `EXPECTED_EXPORTS`), `.claude/hooks/tests/write-lane-reachability.test.ts` (placeholder import + `derived root schema is exempt from placeholder enforcement` test), `.claude/hooks/tests/validation-profile.test.ts` (`CANONICAL_ORDER`, `EXPECTED`).
- `.claude/schemas/state-workspace.schema.yaml` and `.claude/schemas/state-root.schema.yaml` (`workspace` field) — valid frontmatter for the state.md case.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths (no other unit touches these):
- Delete: `.claude/hooks/validation/validate-placeholders.ts`
- Edit: `.claude/hooks/index.ts` (drop import, drop the `placeholders` runProfiledCheck line, fix the header comment's numbered list so numbering stays accurate)
- Edit: `.claude/hooks/infrastructure/validation-profile.ts` (remove `placeholders` from `SAFETY_BASE`, `PROFILES.fast.validators`, `VALIDATOR_CATEGORIES`)
- Edit: `.claude/hooks/tests/hook-syntax.test.ts` (remove the `validate-placeholders.ts` entries)
- Edit: `.claude/hooks/tests/write-lane-reachability.test.ts` (remove the `validatePlaceholders` import; replace the schema-exemption test body to assert only `preWriteValidation('.spec/schema.md', content).allowed === true` — the exemption is now absence-of-check; keep or rename the test minimally)
- Edit: `.claude/hooks/tests/validation-profile.test.ts` (remove `placeholders` from `CANONICAL_ORDER` and all three `EXPECTED` maps)
- Edit: `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` (add the four criterion-1 cases)
- Any other test asserting the retired blocks: `grep -rln "placeholder\|findPlaceholders\|getAllPlaceholders" .claude/hooks/tests/` — delete those assertions/cases as one batch (operator retired the expectation; cite the brief criterion 3 outcome). If a deleting batch orphans helpers, remove the dead helper with it.

No new interfaces. `validateProfiledFrontmatter` keeps its name and the yaml-frontmatter check.

## 5. Do-not

- Do not keep `shouldEnforcePlaceholders`/`isTemplatePath` or any lexical remnant "just in case" — removal is total.
- Do not add a replacement wording scan anywhere.
- Do not touch `validate-spec-path.ts`, `validate-deploy-accounts.ts`, `validate-yaml-frontmatter.ts`, `validate-handoff-schema.ts`, skill docs, or anything outside the owned paths — other units own them. Return a mismatch with evidence instead.
- Do not weaken or delete tests guarding other validators (state-transition, spec-path, batch, etc.) — only placeholder assertions go.
- A commit changing an existing test-matched file (`*.test.*`, paths under `tests/` or `fixtures/`) ends its message with `Test-Change: <exact path> <reason>` trailers, one per changed test file; a case added to `write-edit-baseline.json` uses the same trailer noting only additions, no changed expectations.
- Restating: scope changes or interface conflicts return as mismatch, not silent deviation.

## 6. Ordered steps

1. `bun install` in the worktree (node_modules absent).
2. Fail-first: run each of the four new-case payloads at the current HEAD via `bun .claude/hooks/index.ts` (cwd = worktree root) and confirm exit 2 — this is base/HEAD here since nothing is committed yet.
3. Add the four cases to `write-edit-baseline.json` (with `setup.repo_files` for the state.md case as needed); run `bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts` → new cases red.
4. Make the edits in section 4.
5. Run `bun test --isolate ./.claude/hooks/tests` — green. If unrelated tests reference removed exports, fix those references (they belong to the deleted batch).
6. Run the section-7 command.
7. Commit on the leaf branch with the `Test-Change:` trailers.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

Also run `bun test --isolate ./.claude/hooks/tests` as your changed-tests proof.

## 8. Done-when

All acceptance criteria green, command results pasted, commit SHA reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
