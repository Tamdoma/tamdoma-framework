# Brief 1 (U1): variety findings 1.1.0 records

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-photo-subjects-vary-u1`, created at `c0629539e46db84de7728d2e57ee3747595e38e8`. Prerequisites: none. Wave 1, beside U3 (docs only, disjoint paths).

## 1. Goal

Move variety findings to schema 1.1.0 with a required `homepage_photos` block (plan D1–D5). Owned paths: `.claude/skills/_shared/libraries/variety-findings.schema.json` and the variety section of `.claude/skills/_shared/libraries/satellite-review-records.ts` (about lines 1099–1370). Nothing else.

## 2. Acceptance criteria

1. `VARIETY_FINDINGS_SCHEMA_VERSION` is `"1.1.0"`, the `VarietyFindings._schema_version` TS literal is `"1.1.0"`, the schema `const` is `1.1.0`, and `homepage_photos` is in the schema `required`. A 1.0.0 file is refused by the existing `_schema_version` check.
2. `VarietyFindings` gains `homepage_photos: HomepagePhotos`, where (all exported):
   ```ts
   interface HomepagePhotoSite { site: string; photos: string[] }
   interface HomepagePhotoGroup { sites: string[]; subject: string }
   type HomepagePhotos = { sites: HomepagePhotoSite[]; reason: string } & (
     | { call: "converged"; groups: [HomepagePhotoGroup, ...HomepagePhotoGroup[]] }
     | { call: "not_converged"; groups: [] });
   ```
3. `parseVarietyFindings` refuses each of these by throwing through the existing `varietyInvalid`, with a field path that starts with `homepage_photos` (message `variety findings invalid: homepage_photos...`):
   - a missing block, or a non-object block.
   - `call` outside `converged`/`not_converged`.
   - a blank or whitespace-only `reason`.
   - `sites` that is not exactly one entry per findings `sites` member: an unknown site, a duplicate, or a missing site.
   - a blank photo description.
   - a converged call with no group.
   - a not_converged call with a group.
   - a group with fewer than two distinct sites, or naming a site outside the findings `sites`.
   - a blank `subject`.
4. `writeVarietyFindings` writes `homepage_photos` in the existing sorted top-level key order: `_schema_version, capture_manifest_hashes, homepage_photos, pairs, review_session_id, sites`. The written file validates against the schema json. A re-parse returns the same block.
5. The schema json describes the block: `additionalProperties: false`, `call` enum, a `\S` pattern for `reason`, `subject` and photo strings, and group `sites` with `minItems: 2` and `uniqueItems`.

The planned tests are already committed. They prove criteria 1–4:
- `satellite-review-records.test.ts`: the homepage_photos cases at the end of the file.
- `unit-outcomes.test.ts`: the describe 'homepage-photo-subjects-vary: variety findings 1.1.0 currency'.
- `homepage-chain-review.test.ts`: 'carries a not-converged homepage_photos block'.

All are red now, and all must be green after your change. Every other case in the files listed in section 7 must stay green.

## 3. Read first

- `.claude/skills/_shared/libraries/satellite-review-records.ts:1099-1440`: variety types, `varietyInvalid`, `isRecord`, `parseVarietyFindings`, `writeVarietyFindings`. Copy the style of the existing pair validation.
- `.claude/skills/_shared/libraries/variety-findings.schema.json`.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/homepage-photo-subjects-vary/homepage-photo-subjects-vary/implementation/planning-temp-impl.patch`. Only its first two file sections are yours (records + schema). This draft passed the planned tests at planning. It is a reference, not authoritative: keep its behavior and simplify where the repo style allows.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- `satellite-review-records.ts`: version constant, TS literal, the new types (criterion 2), a `parseHomepagePhotos(raw, siteSet)` helper called from `parseVarietyFindings`'s return, and one writer line.
- `variety-findings.schema.json`: the block property, `required`, and const.
- Consumers: U2 (next wave) imports `VarietyFindings["homepage_photos"]` and reads `findings.homepage_photos.groups`. Keep those names exactly.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture. Tests are locked. A planned test that is wrong, or stays red with correct code, is returned to A as a mismatch with the output.
- Do not touch `verify-rendered-review.ts`, `unit-outcomes.ts` or any doc. They belong to other units, and `parseVarietyArtifact`'s catch stays unchanged by plan D5.
- Add no fallback default for a missing block. Plan D3 requires a loud refusal.
- Never run any `git stash` subcommand, because every worktree shares one stash. To check base behavior, use a second worktree. To set work aside, make a WIP commit. Before returning, run `git reset --soft c0629539e46db84de7728d2e57ee3747595e38e8` and make one unit commit.
- Stop no process by command-line pattern. Use `akrogon stop-run <run-id>` instead.
- Do not add a co-author trailer to the commit.

Reasons and exceptions: tests and other units' paths are locked by the leaf plan. The only exception is a revised brief from A.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit the schema json (criteria 1 and 5).
3. Edit `satellite-review-records.ts` (criteria 1–4).
4. Run the section 7 commands until they are green.
5. Commit once: `feat(satellite-review): homepage_photos block in variety findings 1.1.0`.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree:
- `u1-c1`: `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts`
- `u1-chain`: `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts`
- `u1-consumers`: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts ./.claude/skills/test-audit-satellite-network/test/second-design-verdict.test.ts ./.claude/hooks/tests/satellite-review-spine.test.ts`
- `u1-typecheck`: `bun run skills:typecheck`

## 8. Done-when, evidence and report

You are done when all four commands exit 0 and the single commit exists. Paste each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
