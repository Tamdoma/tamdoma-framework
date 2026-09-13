# Plan: injector-and-routes

## Decisions

- **D1 — Route resolution chain.** `argv[3]` override → handoff `blueprint`+`phase`(+`scope`) → blueprint phase record `route:` key → `default`. `blueprint: null` (direct mode) or absent `route:` → `default`. The `!` line passes only `$ARGUMENTS`; the route name is never on the line. Brief criterion 4 says the `!` line carries "the route name" — design 11c wins (injector selects by data; nothing else can supply the name since the handoff carries no route field). Noted for review.
- **D2 — Blueprint lookup by filename scan, not `readBlueprint`.** Scan `<root>/.claude/workspaces/*/blueprints/<name>.md` and `<root>/.claude/extensions/*/blueprints/<name>.md`; qualified `pkg/name` resolves directly; >1 unqualified match → non-zero ambiguity error. Rejected `resolveBlueprint`/`readBlueprint`: verified `resolveBlueprint` returns `null` for bare names when `activeWorkspace()` is null (framework repo has no `.spec/orchestrator/state.md`), and its import chain reaches `detectRepoRoot()`, which prefers `process.cwd()` over `__dirname` — the F11 hazard. A's claimed no-workspace cross-package fallback does not exist in the code.
- **D3 — Repo root and handoff path.** Root = `import.meta.dir` up 4 (`scripts → _shared → skills → .claude → root`). Handoff arg resolved via `resolveRepoPathWithOps` from `_shared/libraries/repo-paths` with an explicit context (script-derived `repositoryRoot`; `specRoot` honoring `TAMDOMA_TEST_SPEC_ROOT`). Never `repoRoot()`/`detectRepoRoot()` — cwd-preferring.
- **D4 — Injected block, two `!` lines** in every SKILL.md (excluding `_shared`, `_principles`) and `_template/SKILL.md`:
  - `` !`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` `` (handoff; handles `/.spec/...` and `.spec/...`)
  - `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill-name> "$ARGUMENTS"` ``
- **D5 — Principles from skill-name prefix.** `_principles/principles-<prefix>.md` where prefix is the skill name before the first `-`. No file → no Principles section (admin is legitimate N/A per the orchestrator table). No `workspace:` field, no hardcoded map.
- **D6 — `routes:` authored on every skill with `subroutines/` (~43) in this leaf.** Names authored per skill describing the work — not scope-derived (`render`/`execution` collide across blueprints; test-verify needs ~7 distinct lists). `default` required: `whole-skill-*` subroutine where one exists, else the set the SKILL.md local-planning block tells workers to read. Mine the in-repo blueprint phase `subroutines:` lists for the named routes.
- **D7 — Strict errors.** Non-zero naming the item on: unknown route name, missing blueprint file, phase not found, name-only phase match hitting multiple phases, ambiguous blueprint name, any listed file missing (path in message). Only absent `route:` or `blueprint: null` falls to `default`.
- **D8 — Phase matching.** Match on `name`, plus `scope` when the handoff carries it; name-only multi-match is an error (D7), never a coin flip.
- **D9 — `libraries.required` flat fallback retained** for the ~48 skills without `context_loading` tables (sweep adds them later; ordering not guaranteed).
- **D10 — `routes:` declared and documented.** `skill.schema.yaml` gains the field (documentation — the validator does not reject undeclared fields, so not load-bearing); `skill-shape-contract.md` documents map-of-name→ordered-list and the `default` mandate; `_template/SKILL.md` frontmatter comments + injected block.
- **D11 — `replay-injection.sh <handoff>`** extracts the skill's `!` lines, substitutes `$ARGUMENTS`, runs them, diffs declared (frontmatter: principles + kit + route subroutines + mapped libraries) vs injected (`## ` headers).
- **D12 — Test** `.claude/hooks/tests/test-inject-context.ts` wired into `hooks:selftest`: fixture skill + handoff under a temp project root asserting section order/content, missing-file non-zero with path, and live `dev-build-astro` route `default` printing only `always` + route-mapped libraries (not `targets.full`).
- **D13 — Expressibility check only** for batch conditional per-unit lines (unit type, repair field): confirm they are expressible via this script's output or plain `jq` lines. No batch skills built here.

## Read-first

- Consumer original: `~/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathWithOps`, `REPO_ROOT_MARKERS`, `TEST_SPEC_ROOT_ENV`)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (phase-record shape; do not import — D2)
- `.claude/hooks/validation/validate-handoff-schema.ts` (name+scope phase matching)
- `.claude/workflow/orchestrator/handoff-schema.md` (envelope fields)
- `.claude/workflow/orchestrator.md` lines 44–51 (prefix→principles table)
- `.claude/workflow/skill-shape-contract.md`, `.claude/schemas/skill.schema.yaml`, `.claude/skills/_template/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md` (richest `context_loading`)
- `.claude/hooks/tests/test-blueprint-call-refs.ts` + `harness/test-harness.ts` (temp-root test pattern)
- `.claude/workspaces/*/blueprints/*.md` (phase `subroutines:` lists → named routes)
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` (reference `!` shape)

## Interfaces

- `bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path> [route-name]` — markdown sections separated by `---`; exit non-zero on any missing listed file or D7 condition.
- `bash .claude/skills/_shared/scripts/replay-injection.sh <handoff-path>` — prints declared vs injected document lists.
- Frontmatter: `routes: {default: [<partition>/<name>, ...], <name>: [...]}` on skills with `subroutines/`.

## Ordered checklist

1. Port `inject-context.ts` per D1–D9. Sections in order: Principles, Quick reference, Contracts, `Library: <path>` (deduped), `Subroutine: <partition>/<name>` per route entry. (criterion 1, 2)
2. Author `routes:` on all skills with `subroutines/` per D6. (criterion 3)
3. Declare `routes:` in `skill.schema.yaml`; document in `skill-shape-contract.md` and `_template/SKILL.md`. (criterion 3)
4. Insert the two-`!`-line block (D4) into every SKILL.md excluding `_shared`/`_principles`, plus `_template`. (criterion 4)
5. Write `replay-injection.sh` (D11). (criterion 5)
6. Write `test-inject-context.ts`, wire into `hooks:selftest`. (criterion 6)
7. Run `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` — all exit 0. (criterion 7)
8. Operator chunk: one smoke dispatch in a fresh session on a fixture project, recorded in the leaf log (design Q38a staging requirement).

## Verification

- `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <fixture-handoff>` → Principles/Quick reference/Library/Subroutine sections, exit 0.
- Fixture handoff naming a missing subroutine → non-zero, path in stderr.
- `dev-build-astro` route `default` → only `always` + route-mapped libraries, not `targets.full`'s full set.
- `grep -c '^!`' on every covered SKILL.md = 2.
- `replay-injection.sh <handoff>` → declared and injected lists match.
- All three configured checks exit 0; smoke dispatch artifact recorded.

## Open limitation

`git rev-parse` in `!` lines requires git — acceptable since skills only run inside repos. The `cat` line's `${ARGUMENTS#/}` handles marker-rooted and repo-relative handoff paths but not a native absolute path; the `$ARGUMENTS` shape is pinned by orchestrator-docs-skill-lane (flagged there, A's R2). Until blueprint-phase-split lands, no blueprint carries `route:` and every dispatch resolves `default` — intended, but it makes `default` quality the gate for the lane flip.

## Dependencies

None blocking (design: dependencies none). Ordering note only: blueprint-phase-split authors `route:` keys later; handoff-contract-slim owns the validator.
