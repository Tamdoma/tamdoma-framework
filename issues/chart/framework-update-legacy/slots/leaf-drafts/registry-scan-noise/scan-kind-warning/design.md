# Design: scan-kind-warning

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Registry warning (issues/chart/framework-update-legacy/forks/registry-warning.md)

Question: Where, if anywhere, should the registry say that a skill folder has no valid `argument-kind` (#783: 23 `registry-argument-kind-invalid` WARN lines on every Skill dispatch and `handoff-resolver.ts draft`)?

#### Taken

A's pick under full autopilot, 2026-11-21, not operator words: O1 (A,B,D; D withdrew O2 in its rebuttal).

- Reason: removing over adding (signpost 4a). The scan-time line repeats on unrelated dispatches; the point-of-use refusal already names the selected skill, and the explicit self-test still audits the catalog.
- Rejected: O2 repeats the `handoff-schema.ts` refusal. O3 would let `pretool-skill.ts` treat the folder as an unknown skill and allow it. O4 cannot tell a dead folder from a consumer's own skill and removes nothing. O5 keeps 23 lines per hook process.
- Binding: keep `argumentKind: null` registration, the `handoff-schema.ts` refusal and `argument_kind_coverage` unchanged; the two other scan WARNs (`registry-docs-invalid`, `registry-batch-reads-invalid`) are out of scope.
- Standing dissent: none.

Correction 2026-11-21, A (leaf review, slots/leaf-review-B.md F1, F3; slots/leaf-review-D.md V1): the self-test is the positional `bun .claude/hooks/infrastructure/skill-registry.ts selftest`, not `--self-test`. Withdrawn from Findings: "`validate-yaml-frontmatter.ts` ... a hooked write of a framework skill without it is refused". A SKILL.md with no `_schema_version` is validated in compatibility mode, which returns before required fields are checked (`validateFrontmatter`, `isLegacy` branch), so the scan-time WARN is not proof that a folder is unshipped. The pick stands on the dispatch refusal and the on-request self-test alone.

### Dead legacy skill folders (issues/chart/framework-update-legacy/forks/dead-folders.md), carried as an exclusion

Question: Should the updater or the release remove or list skill folders a pre-release framework shipped and the release dropped (#783 folder half, #780 "the retired legacy skill stops being invocable")?

#### Taken

A's pick under full autopilot, 2026-11-21, not operator words: O1 (A,B,D).

- Reason: a name list drifts and can delete or flag a consumer's own skill; no trusted record names the 21 folders (needs row N7: none exists); Q37 and the retired-file-removal design keep non-matching blobs.
- Not delivered, said in the #783 completion: the dead folders stay on disk and stay listed by the host as slash entries; after forks/registry-warning.md lands they are silent everywhere, since the scan WARN was the only output naming them. A leftover listing or owner delete step exists only if the operator takes forks/crossover-route.md 1b.
- Rejected: O2 (drift, wrong deletes), O3 (cannot tell dead from custom; removes nothing).
- Standing dissent: none.

Correction 2026-11-21, A (slots/leaf-review-B.md F2): "silent everywhere" is wrong. After forks/registry-warning.md lands, the folders no longer appear on unrelated dispatches or resolver runs; a dispatch of one is still refused by name (`handoff-schema.ts`), `skill-registry.ts selftest` still names them on request, and `framework:update --check` still previews the two historically shipped entry paths as `unresolved-retired`. The folders and the host's slash entries stay in place.

### Crossover route (issues/chart/framework-update-legacy/forks/crossover-route.md), excluded

A's pick 1a: operator answers Q6 and 2026-10-01 stand, nothing changes (A). This leaf changes no Transition text, no refusal output and nothing under `.claude/skills/admin-factory-update/` or `.claude/skills/admin-fetchmerge/`.

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is mechanical and has one right answer per criterion (a line is printed or not, a dispatch is refused or allowed, the self-test reports FAIL or PASS), so each criterion is proven by the cheapest test at the real boundary: a fresh hook process over a temporary skills tree, using the repo's existing test runner and temp-directory setup (not machinery). Criterion 1 is a bug fix and shows red before, green after. Criteria 2 and 3 guard behavior this change must not lose; each shows one deliberate break turning its test red (for example registering the folder as absent, or dropping the null kind). No model stage, no outside call, no recording, no live run, no consumer edit.

## Leaf architecture

- Owned surface: `.claude/hooks/infrastructure/skill-registry.ts` `skillInfoFromFrontmatter` (the one emit line) and tests under `.claude/hooks/tests/`. Criterion 2 extends the existing `skill-invocation-guard.test.ts` case "Skill with invalid argument-kind blocks with argument-kind-invalid" with the missing-key case rather than adding a second refusal test (A,D). Criteria 1 and 3 may sit in `pretool-skill.test.ts`, `handoff-resolver.test.ts` and `skill-registry.test.ts`.
- State the change alters: only stderr output at registry build. `SkillInfo.argumentKind` stays `null` for such folders; registry membership is unchanged. Consumers relying on the null kind, unchanged and not edited: `enforcement/rules/handoff-schema.ts` `run` (refuses), `userprompt/typed-entry.ts` (allows non-handoff), `infrastructure/session-lease.ts`, `infrastructure/hook-state-tracking.ts`, `enforcement/normalize.ts`, `posttool/posttool-taskstop-skill.ts`, `posttool/skill-completion.ts`, `posttool/posttool-skill.ts`, `runSelfTest` `argument_kind_coverage`.
- No test or code reads the code `registry-argument-kind-invalid` (grep, main ea587806d7, 2026-11-21).
- Exclusions: the `registry-docs-invalid` and `registry-batch-reads-invalid` emits stay; discovery in `findSkillFiles` is unchanged; `validate-yaml-frontmatter.ts` and `skill.schema.yaml` are unchanged; no new refusal or warning elsewhere (rejected O2 and O3 in the registry-warning fork).
- Test root: `createTempProjectRoot` in `.claude/hooks/tests/harness/temp-project-root.ts` sets `CLAUDE_PROJECT_DIR`; `skill-invocation-guard.test.ts` shows the subtrees a real dispatch needs (`skills`, `schemas`, `workflow`, `workspaces`, `extensions`). Each criterion runs in a fresh process, so the registry's 5 s in-process cache does not hide a build (A,D).
- Resolver: `handoff-resolver.ts` `main` calls `parseCliArgs` before `draft`; a bad argument exits before any registry build, so criterion 1 requires a successful draft (A,B).
- `validate-yaml-frontmatter.ts` does not refuse a SKILL.md with no `_schema_version` and no `argument-kind` (compatibility mode, `validateFrontmatter`); this leaf does not change that (A,B).
