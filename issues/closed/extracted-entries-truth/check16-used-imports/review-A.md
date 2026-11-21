# Review A: check16-used-imports

Base: `008cc396383522df9389de72bd87e676183e1326` · Reviewed head: `22a1dbfaa451d28a41b471bbda9e96daeda86540` · Diff: 2 files (+163/−3)

## Verdict: ready

## Findings

No Fixes.

### Nits

- `materializeShared` re-lists the base custom compositions and pages instead of extending `materialize()`'s defaults; a later default added to `materialize()` would not reach these tests. Deferred: the explicit list is readable, the helper serves three tests, and no default is expected to change semantics these cases depend on. Promotion evidence: a default-unit change silently breaking one of the three new tests.
- Environmental noise during planning: `akrogon run-check` hit a transient `ENOENT mkdtemp /var/tmp/akr-1000/6855/d06e247c/…` (tmpdir parent removed mid-process); a manual `mkdir -p` plus retry succeeded and the kept log exists. No mechanism established; noted only.

## What was checked

- **Port fidelity**: `diff` of the leaf's `composition-checks.js` against Buffalo HEAD → identical (recorded in report). Both hunks match the locked mechanism: `wrapper` marks `comp-<wrapper>` on exact key match; extra-import scan collects all `hits` and flags only when none is in `usedIds`.
- **Done-criterion 1**: variant page and wrapper page pass check 16; genuinely extra import still fails. Proof command is the criterion-locked `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`. Green on head: `check check16-page-map: 0` (`implementation/check-check16-page-map-1795246845936-1473704.log`, 13 pass 0 fail). Pass cases recorded red on main at planning: `check check16-page-map-red: 1` (`...-1795246784472-1455715.log`), failing with exactly `extra imported component SharedSplit (comp-shared)` and `extra imported component Sheet (comp-sheet)`.
- **Negative case sensitivity**: shown red under a suppression temp edit (`hit && false`) at planning, log `check check16-negative-temp-red: 1`; edit discarded before commit.
- **Commit order**: tests `b6f1a2522b` (with `Test-Change:` trailer for the existing test file) precede product `22a1dbfaa4`.
- **Checks receipt**: `akrogon verify` on committed head → `verify leaf 22a1dbfaa4…: green` (`cheap` cover).
- **Docs**: the changed behavior (extra-import accounting) is described generically at `post-build-gate.md:149-153` and `fidelity-gate.md:88-93`; the narrowed finding keeps those claims true — no documented behavior changed. No `AREA.md` in the diff.
- **Scope**: only used-import accounting touched; `check16-layout-follow`'s import-reading surface untouched per design exclusion.
- **Wrapper semantics**: a `wrapper` value matching a map component id marks that component used for the route file — semantically the wrapper is used by the section, so the port cannot suppress a legitimate extra-import finding for that component.
- **Violations coverage**: every check-16 violation names the route file or unit name; the pass test's `not.toMatch(/shared-variant|wrapped-page/)` plus the `SharedSplit`/`Sheet` assertions cover any violation on the new units.
- **Count lines**: no grants, no covered or paid operations in the leaf.

## Operator actions

None.
