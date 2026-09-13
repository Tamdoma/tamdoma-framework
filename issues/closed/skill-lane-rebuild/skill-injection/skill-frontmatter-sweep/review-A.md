# Review A: skill-frontmatter-sweep

Base: c7959ead0d5add378842dca767fbac6dd4f9ef9b
Reviewed head: becf2a1a3 (feat(skill-frontmatter-sweep): drop disable-model-invocation, pin opus-4-8, add lane field and frontmatter check)
Debate: off — no positions/rebuttal artifacts, expected.

## Verification evidence

- C1 `grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md` → empty; recursive grep under `.claude/skills/` for SKILL.md → empty. Remaining references only in orchestrator docs (sibling leaf, recorded limitation) and `contracts-verify.ts` (the check itself).
- C2 `grep -rl 'claude-opus-5' .claude/` → empty. Model census: 57 `claude-opus-4-8` + `_template` + 11 `claude-fable-5-1` (leaf-log exceptions, all `effort: medium`).
- C3 `grep -l 'lane: script' .claude/skills/*/SKILL.md` → exactly the 8 admin skills + `dev-build-redirects`. No other `lane:` values anywhere. `lane` documented in `_template` (commented field), `skill-shape-contract.md` (field paragraph), `skill.schema.yaml` (enum `[script, fork]`, nullable — validator honors nullable at validate-yaml-frontmatter.ts:202).
- C4 `bun run contracts:verify` → exit 0 on swept tree. Negative probe: added `lane: script` to `dev-index-urls` + flag to `dev-anonymize-dom` → exit 1 naming both findings; reverted.
- C5 `_template` carries the batch allowed-tools comment; only `allowed-tools` removal in the diff is `dev-build-redirects` (plan D3 directive).
- C6 `bun run hooks:selftest` → pass; `bun run hooks:parity` → 34/34; `bun run contracts:verify` → ok; `bun run test:satellite-network-blueprint` → all PASS; `bun .claude/hooks/tests/scan-context-loading.ts` → 74 skills classified.
- C7 `implementation/leaf-log.md` present in registered checkout with audit table and exceptions.
- Script-lane audit spot-check: `dev-build-redirects` 3 phase subroutines are each one `bun scripts/*.ts` call (verified emit-map, propose-map); `dev-index-urls` subroutines carry fetch/validate/request-build steps around the script — rejection correct.
- `humanizer-contract` provenance comment moved below the `---` fence; `splitFrontmatter` anchors `^---\n`, so the fix is real (frontmatter previously unparseable).
- No `issues/` files in the diff; no AREA.md files in the diff.
- `checksums.json` regenerated; leaf-edited hook files carry correct hashes.

## Findings

### Nits

- N1: `checksums.json` committed with a stale hash for `tests/test-input-manifest-vocabulary.ts` (`510eb98d…` vs actual `b264641f…`). The file was last touched by base commit c7959ead0; the leaf's regeneration ran before the rebase picked that commit up and was not re-run after. Cosmetic: no check or runtime consumer reads `checksums.json` (only `test-hook-syntax.ts` lists the generator script). Pre-existing staleness pattern on base (`test-parallel-execution-mandate.ts` also stale on base). Not a defect in behavior.
- N2: `hooks:typecheck` fails on `issues/.scripts/lifecycle/run-status-boundaries.ts:204` (js-yaml `maxAliases` removed in v4). Confirmed identical failure on the base tree — pre-existing, outside this leaf's checks list, recorded in leaf-log with attempted-fix note. Listed in plan Verification but not in `checks`; non-blocking.

## Verdict

ready
