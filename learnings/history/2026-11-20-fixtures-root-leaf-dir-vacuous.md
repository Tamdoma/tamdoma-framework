# `--fixtures-root` pointed at a leaf fixture dir is a vacuous pass

## Case

In render-coverage-shapes (2026-11-20), worker sub-briefs named per-fixture commands of the form `bun .../verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/<name>`. `verify-fixtures.ts` `fixtureDirectories` collects only subdirectories holding `expected.json`, so a leaf fixture dir yields zero cases and prints PASS with no evidence. Two workers caught it and verified via parent-dir copies; the criterion proofs ran the whole root, which was unaffected.

## Evidence

- `verify-fixtures.ts` `fixtureDirectories`: `readdirSync(root)` → keeps only directories; a leaf dir has no children.
- Worker returns `worker-2.md`/`worker-3.md` flag the vacuous commands; whole-root run `check impl-fixtures-final: 0` ran 28/28 real fixtures.

## Learning

A fixture runner that recurses children treats a leaf directory as zero cases, not as that case. Name per-fixture commands by pointing `--fixtures-root` at the fixture's parent with the sibling set narrowed, or read the runner's collection rule before writing the command; a PASS line over zero collected cases is no evidence.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/960

Applied 2026-12-02 by .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts:39: `fixtureDirectories` returns `[root]` when the root itself holds `expected.json`, so a leaf dir is the one case, and a run collecting zero fixtures throws naming the root, so no vacuous pass is reachable.
