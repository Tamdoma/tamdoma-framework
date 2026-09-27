# Root files

## Question

### Q2 · How do shared root files that both sides edit (package.json scripts, CLAUDE.md sections) keep consumer additions through an update?

### Carries
- #66 seed examples: project scripts in package.json and project sections in CLAUDE.md.
- ownership-model.md.

## Findings
- (B D5) Per-file ownership alone does not keep consumer additions inside a shared file. run-factory-update.ts:263 treats changes inside shared files as local edits. Keep this as its own operator fork.
- Candidate shapes to research next round: a framework-owned file plus a consumer-owned sibling that it includes, or a structured merge of named keys.
- (F, 2026-09-26 round) Managed block for CLAUDE.md and .gitignore, seed-once for .mcp.json and README.md, strictly owned package.json. (B) .gitignore consumer-owned, CLAUDE.md import, package.json key merge. (B D3, D4 rebuttal) Blocks need one-time adoption. Bun resolves consumer skill imports only from root node_modules, so strict package ownership breaks consumer skills (measured Bun 1.4.2). slots/ownership-model-merged.md.

## Taken
Operator 2026-09-26: "38a, 39a".
- Q38 A: managed block for `CLAUDE.md` and `.gitignore`. The framework owns the text between its marker lines, the consumer owns the rest, and the updater replaces only the block. First adoption: a `.gitignore` without markers gets the framework block inserted at the top with consumer lines kept below it. A `CLAUDE.md` whose block differs from the installed block stops for review and `--overwrite` does not apply to it. A missing or duplicate marker stops with exit 1. `.mcp.json` and `README.md` are seed-once: created when absent, never overwritten or retired. admin-project-init/SKILL.md:54 prepends the framework block and keeps consumer content outside it.
- Q39 A: root `package.json` merges by key. Framework-owned keys are the `scripts`, `dependencies` and `devDependencies` names in the installed or incoming release. Consumer-only keys stay. A key both sides changed stops the update. A dependency moving between dependency groups is one package. After the merge, `bun.lock` is rebuilt from the incoming lock in staging with the running Bun, which must satisfy incoming `engines.bun`, and validated before the checkout changes, then the frozen install runs. A script-only change keeps the lock byte-identical.
Reason: the block keeps the #45 credential ignore line and consumer CLAUDE sections through every update with the markers that already exist. B measured that consumer skills resolve packages only from the root, so the root manifest must keep consumer entries.
