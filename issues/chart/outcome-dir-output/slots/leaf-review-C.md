# Leaf Review: outcome-dir-output (slot C)

## unit-verdict-blocks

1. **Missing owned surface for Criterion 2 (`residue-triage.ts` `clearLogLeftovers`).**
   `unit-verdict-blocks/design.md` (`Leaf architecture`, `Open for the plan`) notes that `residue-triage.ts` `clearLogLeftovers` matches `problem.location === logPath` as raw strings while `skill-completion.ts` `recordUnattributedFailureProblem` stores `dispatch.log_path`, and says the plan fixes the match at its source if they differ. Yet `Owned surfaces` lists only `unit-outcomes.ts`, `skill-completion.ts`, and their tests.
   *Consequence*: if `dispatch.log_path` and resolved `logPath` differ by a leading slash (e.g. `.spec/...` vs `/.spec/...`), the implementer cannot edit `clearLogLeftovers` within owned surfaces, or Criterion 2's `advance-phase` close fails on the unretired leftover. Add `residue-triage.ts` `clearLogLeftovers` to `Owned surfaces` (or commit to clearing in `skill-completion.ts` using both forms).

2. **Wrong code claim on `package-log.test.ts` and missing owned test file `unit-outcomes-declared.test.ts`.**
   `forks/unit-verdict.md` (`Taken`, Binding avoidance) and `unit-verdict-blocks/design.md` (`Binding decisions, verbatim`) say to replace `design-satellite-homepage/test/package-log.test.ts` "where it pins [the directory raise]". `package-log.test.ts` contains no directory-raise assertion — its sole test checks that the instructed file list completes. Meanwhile `.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` *does* pin the directory raise, will turn red under Criteria 1 and 5, and sits outside both implementation directories without being named in `Owned surfaces`.
   *Consequence*: sends the implementer to a nonexistent assertion in `package-log.test.ts` while leaving the actual breaking test file outside explicit `Owned surfaces`. Remove the `package-log.test.ts` claim and name `unit-outcomes-declared.test.ts` in `Owned surfaces`.

3. **Unaddressed `fileBytes` calls in `unit-outcomes.ts` `evaluateUnits` (`pinned`).**
   `unit-verdict-blocks/brief.md` (`What`) and `design.md` (`Owned surfaces`) cover `artifactRevisionFor`, `domainCheck`'s empty check, and `readArtifactBytes`. However, `unit-outcomes.ts` `evaluateUnits` calls `fileBytes(declaredEvidence)` and `fileBytes(unitPath)` directly when populating `pinned` for `write-satellite-batch` page units before `domainCheck` runs.
   *Consequence*: a directory at `unitPath` or `declaredEvidence` on a page unit still throws `EISDIR` before `artifactRevisionFor`, dropping sibling units. Route `pinned` reads through the same directory-aware helper.

## design-log-outputs

4. **`<design dir>` argument form and trailing slash left unspecified.**
   `design-prep.ts` (`siteHandoff`, spec emitter) gives the worker `spec.site_root` (`seo/satellite-network/<net>/<site>`) with site-relative `spec.output_dir` (`05-design-system/site-design`), and `handoff.outputs.deliverable_dir` with a trailing `/`. `design-log-outputs/brief.md` (`What`) joins to `<design dir>` "in the path form the design dir was given in" without naming which handoff/spec field `## Log` passes or stripping a trailing `/`.
   *Consequence*: passing bare `spec.output_dir` fails ENOENT; passing `outputs.deliverable_dir` with naive concatenation emits `...//manifest.json`. Specify `<site_root>/<output_dir>` (or `outputs.deliverable_dir` with trailing slash stripped) in `## Log` and normalize the join in `log-outputs.ts`.

5. **`package-log.test.ts` breaks under Criterion 4 and is omitted from `Owned surfaces`.**
   `.claude/skills/design-satellite-homepage/test/package-log.test.ts` extracts the literal `'<design dir path>/<declared file path>'` YAML template from both `## Log` sections. `design-log-outputs/design.md` (`Owned surfaces`) names only the new script's test, leaving `package-log.test.ts` in `Open for the plan`.
   *Consequence*: fulfilling Criterion 4 breaks `package-log.test.ts` outside explicit `Owned surfaces`. Add `package-log.test.ts` to `Owned surfaces`.
