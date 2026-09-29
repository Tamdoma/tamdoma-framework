# Brief-2: hook tests for the 5 fresh-workspace handoffs

## 1. Goal

Cover plan D5-D7 and D9: a new `describe('handoff-schema-write-destination')` proving the 5 redirect-continuity handoffs validate on a fresh workspace plus rerun and negative cases, and the `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` stale check. Prerequisite unit 1 (vocabulary, routing, labels) has landed before this worktree was cut.

## 2. Numbered acceptance criteria

1. One test validates 5 direct-mode handoffs in extension order (inventory, propose, review, emit, verify) against a fresh temp workspace: before each, only the earlier phases' outputs it reads as ordinary inputs exist, its own destinations stay absent, `validateHandoffSchema` returns valid for all 5.
2. Rerun test: with all destinations present, the same 5 handoffs validate.
3. Negative tests: a missing ordinary required input is invalid and names the key; a `..` traversal destination is invalid via the existing security message.
4. The `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` stale test passes; the set is edited only with scan-output proof of a stale or unlisted entry.
5. Red evidence: the criterion-1 test fails on subroutine copies with labels stripped (pre-unit-1 content) and passes with labels.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` lines 1585-1600, 2263-2290, 2410-2430, 3660-3700 (KNOWN set, closed-set assertions, stale check, temp-root precedent)
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/extensions/redirect-continuity/extension.yaml` (phase order and exact per-handoff input keys)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-crawl-input/write-destination-inputs/plan.md` (D5-D7, D9)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the `handoff-schema-subroutine-contracts` block's `beforeAll` (temp root + `cpSync` of `.claude/{skills,schemas,workflow}`). Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Prerequisite: unit 1 landed. Owned paths: the appended `describe` block at the end of `.claude/hooks/tests/validate-handoff-schema.test.ts`, plus `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` lines only under criterion 4. No other edits to that file (unit 1 owns the closed-set assertions). Shared resource: none (own temp root).

- `beforeAll`: `createTempProjectRoot('handoff-schema-write-destination-')`, `cpSync` live `.claude/skills`, `.claude/schemas`, `.claude/workflow` into it, then append test-only routes to the temp copies' `SKILL.md` frontmatter via YAML parse and dump (`require('js-yaml')` as `pretool-skill.test.ts` does): dev-build-redirects gets `propose-only: [phases/propose-map]`, `review-only: [phases/review-and-freeze]`, `emit-only: [phases/emit-map]`; test-audit-technical-seo gets `inventory-only: [prep/redirect-inventory]`. Temp subroutine files stay byte-identical to live; verify with `diff -r` on the 5 files. Then call `resetRepoRootCache()` (import from `.claude/skills/_shared/libraries/repo-paths`), `resetWorkspaceCache()`, `invalidateSkillRegistryCache()`.
- Handoffs: `$schema: handoff-v1`, direct mode, `handoff.route` set to the fixture route (test-verify uses live route `redirect-continuity`), inputs per `extension.yaml`, `outputs.log_path` under `.spec/`, `verified_inputs` listing every required path key, `user_confirmation: {proceed: true}`. Omit `business_data_path` (warning-only). Ordinary inputs point at real files or dirs created under `.spec/_test-write-destination/`; destinations point at absent paths there. Fixture (non-predecessor) inputs: `target_url` string, `mapping_decisions_authoring_path` file, `pages_root` dir, `dist_root` dir.
- Order and predecessor creation per criterion 1: inventory (dest `existing_url_inventory_path` absent); propose (create inventory + authoring + pages_root; dests `mapping_decisions_path`, `proposed_redirect_map_path` absent); review (also create decisions + proposed; dest `approved_redirect_map_path` absent); emit (also create approved; dest `public_redirects_path` absent); verify (also create public + dist_root; dest `redirect_coverage_report_path` absent).

Interfaces: `validateHandoffSchema(handoff, skill)`; `createTempProjectRoot(prefix)`; the three cache resets above.

## 5. Do-not, reasons and exceptions

- No edits to hook sources, subroutines, or any other test file. Reason: unit 1 owns sources; unit 3 owns the pretool file. Exception: none.
- No live `SKILL.md`, routes, or `extension.yaml` edits; fixture routes exist only in temp copies. Reason: locked scope and O1. Exception: a revised brief from B.
- No changes to closed-set assertions or other existing tests. Reason: unit 1 owns them. Exception: none.
- No `checksums.json` edit. Reason: unit 4 owns it. Exception: none.
- No `it`/`describe` nesting changes elsewhere in the file; append at end only. Reason: keeps the cherry-pick conflict-free. Exception: none.
- On any conflict between this brief and the live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing the change.

Restated: append-only in one test file plus a proof-gated KNOWN edit, because sibling units own the rest; the only way out of scope is a revised brief from B.

## 6. Ordered steps

0. `bun install` in the worktree root.
1. Read every section-3 path (criteria 1-5).
2. Write the `beforeAll` + fixture-route helper first, then the criterion-1 test (criterion 1).
3. Red run for criterion 5: overwrite the 5 temp subroutine copies with pre-unit-1 content via `git show 67f9c6f64ecdaa0ff577e7197f82fee6f063df53:<repo-relative path>`, run the new test file expecting the criterion-1 test to fail with the non-existent-file error, paste the output, then re-`cpSync` the labeled versions and confirm green.
4. Add rerun and negative tests (criteria 2-3).
5. Run the full owned file; confirm the KNOWN stale test passes, editing the set only with pasted scan proof (criterion 4).
6. Section-7 command (criteria 1-4).
7. `git add` only the owned test file and commit with message `write-destination-inputs: fresh-workspace hook tests (U2)`.

Advisory size: about 1 file, under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The changed-test command only, from the worktree root:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted authoring runs use `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (the `./` prefix is required).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red and green outputs, the section-7 command is pasted green, and exactly one commit holds only the owned file. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
