# Position

Codex agrees with the issue's core premise: the generic merge helpers should travel with the issue lifecycle payload instead of living only under `.claude/workflow/scripts/`. The current payload mechanism already treats `issues/.scripts/` as the portable origin and copies a fixed `PAYLOAD_FILES` list into both global `init-issues` payload trees with byte-identity checks, so promotion should reuse that mechanism instead of adding a second distribution path (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).

The cleanest planning decision is to promote both targeted helpers in this issue, not split the work. `classify-merged-issue-roots.ts` is already lifecycle-shaped: it depends on lifecycle exports, branch/worktree state, issue roots, and plan-declared deliverables, with no framework-doc vocabulary dependency beyond its current source path (`.claude/workflow/scripts/classify-merged-issue-roots.ts`). `audit-reference-index-drift.ts` needs real genericization because it hardcodes both `REFERENCE_INDEX_PATH = '.claude/docs/reference-index.md'` and the `.claude/*` `DEFAULT_SCOPES`, but that coupling is exactly the portability bug this issue is meant to close (`.claude/workflow/scripts/audit-reference-index-drift.ts`; `issues/config.yaml`).

I recommend resolving Fork A with an explicit config field for indexed path scopes, for example `grounding.indexed_scopes`, parsed by `lifecycle.ts` beside `grounding.index`, `grounding.docs`, and `grounding.surfaces` (`issues/.scripts/lifecycle.ts`; `issues/config.yaml`). Deriving scopes from existing index rows is tempting because it avoids touching `lifecycle.ts`, but it would weaken the audit: a newly added directory with no existing indexed sibling or covering row is precisely the `route-back-required` case the audit is supposed to catch (`.claude/workflow/scripts/audit-reference-index-drift.ts`). The implementation should make the framework repo declare its current `.claude/*` scopes in `issues/config.yaml`, then have the deterministic audit require `grounding.index` and `grounding.indexed_scopes` when it runs.

For Fork B, repoint the reference-index rows to `issues/.scripts/...` instead of deleting them. The index already treats issue lifecycle scripts as root artifacts through the `issues/.scripts/lifecycle.ts` row, so keeping discoverability for the promoted helpers is consistent with the existing documentation model (`.claude/docs/reference-index.md`).

For Fork C, promote both helpers now. Promoting only `classify-merged-issue-roots.ts` would reduce the immediate implementation size, but it would leave the most user-visible portability gap in place: initialized repos would still lack the deterministic reference-index drift gate that `merge-issue` describes as part of the grounding-aware merge flow (`~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

# Recommended Direction

Use a single payload-boundary change with four coordinated parts.

First, move the two portable helpers to `issues/.scripts/`, fixing only the path-depth and sibling-import changes forced by relocation. `classify-merged-issue-roots.ts` should import lifecycle from `./lifecycle` and resolve the default repo root two levels above `issues/.scripts/`; the audit helper needs the same relocation mechanics (`.claude/workflow/scripts/classify-merged-issue-roots.ts`; `.claude/workflow/scripts/audit-reference-index-drift.ts`).

Second, extend grounding config for audit scope instead of deriving scope from current index content. Add an explicit `grounding.indexed_scopes` string-array parser in `lifecycle.ts`, declare the framework repo's current scopes in `issues/config.yaml`, and have `audit-reference-index-drift.ts` read `config.grounding.index` plus `config.grounding.indexed_scopes` for CLI and `--worktree` runs (`issues/.scripts/lifecycle.ts`; `issues/config.yaml`; `.claude/workflow/scripts/audit-reference-index-drift.ts`).

Third, update every consumer that names the old locations: `package.json` script paths, `test-merge-docs-scripts.ts` imports and script lists, `classify-merge-for-docs-review.ts`'s `DiffEntry` import, reference-index rows, and both global `merge-issue` skill copies (`package.json`; `.claude/hooks/tests/test-merge-docs-scripts.ts`; `.claude/workflow/scripts/classify-merge-for-docs-review.ts`; `.claude/docs/reference-index.md`; `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

Fourth, update the stamped payload contract: add both promoted helpers to `PAYLOAD_FILES`, refresh the two global `init-issues` payload trees, and add the helpers to both global `init-issues` Script Stamp Rules lists (`.claude/workflow/scripts/refresh-init-issues-payload.ts`; `~/.claude/skills/init-issues/SKILL.md`; `~/.codex/skills/init-issues/SKILL.md`).

# Risks

- The audit helper has a semantic risk, not just a path risk. If scopes are inferred from current index rows, the deterministic audit can fail to flag new unindexed areas, reducing the value of `route-back-required` (`.claude/workflow/scripts/audit-reference-index-drift.ts`).
- Moving `audit-reference-index-drift.ts` breaks `classify-merge-for-docs-review.ts` unless the `DiffEntry` type import is repointed or the type is moved to another shared surface (`.claude/workflow/scripts/classify-merge-for-docs-review.ts`).
- `framework:verify` currently calls `docs:audit-drift`, `docs:classify-merge`, lifecycle self-test, and merge recipe coverage, so stale script paths or stale imports will fail verification in more than one lane (`package.json`; `.claude/hooks/tests/test-merge-docs-scripts.ts`).
- The global skill copies matter. The local repo can pass while initialized consumer repos still miss the helpers if the payload trees or Script Stamp Rules are not updated in both `~/.claude` and `~/.codex` (`.claude/workflow/scripts/refresh-init-issues-payload.ts`; `~/.claude/skills/init-issues/SKILL.md`; `~/.codex/skills/init-issues/SKILL.md`).
- The current `merge-issue` wording says the helpers are optional repo-provided scripts under `.claude/workflow/scripts/`; after promotion, the promoted helpers become expected payload scripts, with only the existing absent-helper or unconfigured-grounding fallback remaining (`~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

# Simpler Alternative

The smallest useful alternative is to promote only `classify-merged-issue-roots.ts` now and leave `audit-reference-index-drift.ts` framework-local. That would avoid the config-shape change and the docs-review import ripple, while still improving SWEEP portability (`.claude/workflow/scripts/classify-merged-issue-roots.ts`).

I do not recommend that as the main plan because it leaves the reference-index audit portability contract broken. The seed intent is about initialized repos receiving deterministic merge gates from `issues/.scripts/`, and the audit helper is the gate most directly tied to configured grounding (`issues/config.yaml`; `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

# Checklist

- Decide Fork A as explicit `grounding.indexed_scopes`, not index-row inference.
- Add `grounding.indexed_scopes` to the lifecycle config type and parser.
- Update `issues/config.yaml` with the framework repo's current indexed scopes.
- Move `classify-merged-issue-roots.ts` to `issues/.scripts/classify-merged-issue-roots.ts`.
- Move `audit-reference-index-drift.ts` to `issues/.scripts/audit-reference-index-drift.ts`.
- Fix both moved helpers' lifecycle imports and `defaultRoot()` depth.
- Make the audit read `grounding.index` and `grounding.indexed_scopes` from parsed config.
- Preserve the audit's current self-test coverage while adding a config-sourced scope case.
- Repoint `classify-merge-for-docs-review.ts` away from a same-directory audit import.
- Update `test-merge-docs-scripts.ts` imports and path lists for relocated helpers.
- Update `package.json` scripts that invoke the moved audit helper.
- Add both helpers to `PAYLOAD_FILES` in `refresh-init-issues-payload.ts`.
- Run promoted helper self-tests from stamped payload locations after copy, not only from repo origin.
- Update both global `init-issues` Script Stamp Rules lists with the new payload files.
- Update both global `merge-issue` skill copies to use `issues/.scripts/...` helper paths and payload semantics.
- Repoint reference-index rows for the promoted helpers to `issues/.scripts/...` and remove repo-specific wording from the audit row.
- Verify `check-merge-recipe-coverage.ts` tokens still pass against both global `merge-issue` copies.
- Run `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`.
- Run `bun issues/.scripts/audit-reference-index-drift.ts --self-test`.
- Run `bun run issues:refresh-init-payload`.
- Run `bun run hooks:typecheck`.
- Run `bun run framework:verify`.

## Rebuttal Addendum

Claude and Codex agree on the central shape: promote `classify-merged-issue-roots.ts`, promote and genericize `audit-reference-index-drift.ts`, leave `classify-merge-for-docs-review.ts` framework-internal, update the payload/stamp/verify surfaces, and preserve LLM-native behavior only where the helper or configured grounding surface is genuinely absent (`issues/open/portable-merge-helpers/planning/plan.md`; `.claude/workflow/scripts/classify-merged-issue-roots.ts`; `.claude/workflow/scripts/audit-reference-index-drift.ts`; `.claude/workflow/scripts/classify-merge-for-docs-review.ts`).

The main point I would tighten in Claude's recommendation is the proposed `grounding.indexed_scopes` default. Claude recommends making the field optional and defaulting to the current `.claude/*` scopes, but that keeps a framework-layout assumption inside the generic helper at exactly the boundary this issue is trying to portable-ize (`.claude/workflow/scripts/audit-reference-index-drift.ts`; `issues/config.yaml`). A consumer repo with `grounding.index` but non-`.claude` indexed surfaces would appear configured while the audit silently ignores its real indexed areas. That is worse than a hard parser error, because it produces a clean-looking deterministic gate that is not checking the repo's declared contract.

I recommend synthesizing Fork A as explicit and required when the deterministic audit runs: if `grounding.index` is present, `grounding.indexed_scopes` should also be present and non-empty, parsed by `lifecycle.ts`; if `grounding: none` or no `grounding.index` is configured, the audit path is absent and `merge-issue` uses the existing LLM-native lane (`issues/.scripts/lifecycle.ts`; `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`). This follows the existing skill contract that malformed configured grounding is a setup error rather than a silent fallback, and it removes the need to encode Tamdoma's `.claude/*` directory set as a generic default (`issues/.scripts/lifecycle.ts`; `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`).

I also disagree with treating Fork C2 as satisfying the systemic contract. Promoting only the SWEEP classifier would be a clean fallback if the operator deliberately narrows scope, but the planning brief's acceptance criteria require a fresh `init-issues` repo with `grounding.index` to run both the reference-index drift audit and the merged-root SWEEP classifier from `issues/.scripts/` (`issues/open/portable-merge-helpers/planning/plan.md`). C2 is therefore a scoped-down alternative, not the recommended plan for this issue as written.

The rest of Claude's position strengthens the implementation plan and should carry forward: stamped-location self-tests are necessary because `refresh-init-issues-payload.ts` currently byte-checks the copied files and runs only `lifecycle.ts --self-test`; that would not prove the relocated helpers' sibling imports work from the payload trees (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). The note about the audit moving outside the current `.claude/*` audited scopes is also real, and it reinforces the need to repoint reference-index rows rather than delete them (`.claude/docs/reference-index.md`; `.claude/workflow/scripts/audit-reference-index-drift.ts`).

My synthesis recommendation is therefore: adopt Claude's broad execution shape, but change `grounding.indexed_scopes` from optional-with-`.claude`-default to required-with-`grounding.index`; keep C1 as the issue's main path; and preserve C2 only as an explicit operator-approved scope reduction (`issues/config.yaml`; `issues/.scripts/lifecycle.ts`; `issues/open/portable-merge-helpers/planning/plan.md`).

### Rebuttal Of Rebuttal

Claude's rebuttal no longer preserves the two earlier disagreements: it adopts explicit required `grounding.indexed_scopes` instead of a `.claude/*` default, and it moves Fork C from C2 to C1 because the planning brief's decision trigger names both gates (`issues/open/portable-merge-helpers/planning/plan.md`; `.claude/workflow/scripts/audit-reference-index-drift.ts`). There is therefore no useful second-round disagreement to keep alive on those points.

Claude's remaining concern is valid: the two global `init-issues` Script Stamp Rules lists are human-maintained prose, while `refresh-init-issues-payload.ts` only byte-checks `PAYLOAD_FILES` and currently self-tests `lifecycle.ts`; `docs:check-merge-recipe-coverage` checks both `merge-issue` skill copies, not both `init-issues` stamp lists (`.claude/workflow/scripts/refresh-init-issues-payload.ts`; `package.json`; `~/.claude/skills/init-issues/SKILL.md`; `~/.codex/skills/init-issues/SKILL.md`). I would carry that into synthesis as a verification requirement, not as a reason to weaken the main C1 scope: implementation must explicitly confirm both init-issues stamp lists contain the promoted helpers and that refreshed payload trees contain byte-identical copies.

I would not require a new checker as part of the planning decision unless the implementation finds an existing verification surface can cover it with a very small edit. The plan already has a manual portability proof and stamped-location self-tests; adding a brand-new coverage lane just for prose-list parity would exceed the lowest-complexity path unless it naturally fits `test-merge-docs-scripts.ts` or the payload refresh script (`issues/open/portable-merge-helpers/planning/plan.md`; `.claude/hooks/tests/test-merge-docs-scripts.ts`; `.claude/workflow/scripts/refresh-init-issues-payload.ts`).

## Addendum Log

- Codex initial independent planning position written from `planning/plan.md` and grounded live repo surfaces, without reading `planning/claude.md`.
- Codex planning rebuttal addendum written against Claude's independent planning position, without reading Claude's rebuttal addendum.
- Codex rebuttal-of-rebuttal addendum written against Claude's rebuttal addendum after explicit operator request for a deeper debate pass.
