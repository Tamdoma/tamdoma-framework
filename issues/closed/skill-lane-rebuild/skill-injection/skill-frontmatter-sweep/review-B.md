# Review B: skill-frontmatter-sweep

Base: `c7959ead0` (origin/main after rebase). Reviewed head: `becf2a1a3`.

## Verdict: ready

## Criteria check

1. `grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md` → 0 hits. Full-tree grep confirms no SKILL.md anywhere under `.claude/skills/` carries the flag (71 files swept incl. 2 nested subroutine SKILL.md files and `_shared/libraries/humanizer-validator`).
2. `grep -rl 'claude-opus-5' .claude/` → 0 hits. 11 `claude-fable-5-1` pins and `effort: low` on shared libs/templates kept as leaf-log-recorded exceptions; `_template` now pins `claude-opus-4-8` + `effort: medium`.
3. `lane: script` on exactly the 8 admin skills + `dev-build-redirects` (9 files). Documented in `_template`, `skill-shape-contract.md` (`### The lane frontmatter field`), and `skill.schema.yaml` enum. `dev-build-redirects` correctly drops `context: fork`/`allowed-tools` per the new contract text.
4. `contracts-verify.ts` gains `skillFrontmatter` findings: unparseable frontmatter, flag presence, invalid/unaudited `lane: script`, `libraries.required` without `context_loading.mode: conditional`, `model` without `effort`. Verified red (probe: flag on test-content-quality + `lane: script` on test-verify → exit 1 naming both) and green (exit 0 on swept tree).
5. `allowed-tools` unchanged on all fork-lane skills; batch rule written into `_template` unit_execution comment block.
6. Frontmatter parse assertion lives in the new contracts check; `_template` skipped by convention (bracketed placeholders), matching `scan-context-loading.ts`.
7. `bun run hooks:selftest` → 0, `bun run hooks:parity` → 0, `bun run contracts:verify` → 0, `scan-context-loading.ts` → 0, `test:satellite-network-blueprint` → 0.

## Findings

None blocking.

Notes (not findings):
- `framework:verify` is red on `origin/main` independent of this diff: `run-status-boundaries.ts` uses js-yaml `maxAliases` (removed in v4) for `hooks:typecheck`, and removing it breaks the `classify-merge-for-docs-review` alias-rejection self-test. Recorded in the leaf log; needs its own leaf.
- `design-bootstrap-image-slots/test/scaffold.test.js` fails identically on base (ESM/CJS, not wired into any check); the flag-assertion removal is still correct.
- `humanizer-contract/SKILL.md` provenance comment moved below the frontmatter fence — correct fix; the file previously had no parseable frontmatter.
- Orchestrator docs still describe harness flag rejection; owned by sibling leaf `orchestrator-docs-skill-lane`, recorded as plan limitation.
- `context-loading-coverage.md` regenerated — consistent with current skills.
- No AREA.md files in the diff; no index pointers to check.
