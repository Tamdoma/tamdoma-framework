# Brief-1: page-map schema + writer (F1, F3)

## 1. Goal

Create the `.page-map.json` schema and the deterministic writer (plan D1, D2, D4).
Prerequisites landed: none. This unit owns `dev-build-astro/kit/page-map.schema.json` and
`dev-build-astro/kit/pattern-page-map-writer.cjs`. Consumed by later units: gate (G1), fixtures (X1),
finalize docs (W3).

## 2. Numbered acceptance criteria

- A1: `kit/page-map.schema.json` validates the Interfaces example (one entry with route, data_file,
  template, sources) and rejects `data_file: 5`. Verified by a node one-liner (ajv is not installed;
  validate structurally in the check script, not by adding a dependency).
- A2: `kit/pattern-page-map-writer.cjs` reads `<project-root>/.page-bindings.json` (same entry shape,
  assembly order) and writes `<project-root>/.page-map.json` sorted by `route` with fixed key order
  `route, data_file, template, sources`. Verified by running it twice on shuffled bindings and
  byte-comparing outputs.
- A3: Malformed bindings (missing file, bad JSON, entry missing `route`, bad `sources`) throw with a
  message starting `PAGE_MAP_BINDINGS_INVALID`. Verified by direct invocations.
- A4: The writer works both as `require()`-able function (`writePageMap(projectRoot)`) and as CLI
  `node pattern-page-map-writer.cjs <project-root>`; it is dependency-free CJS (only `node:` builtins)
  so consumer projects can run it under plain node.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u1/.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` (kit helper pattern to copy: CJS shape, error style)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u1/.claude/skills/dev-build-astro/kit/pattern-site-url.cjs` (second kit precedent)
- Plan interfaces: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: create exactly the two paths above. No other edits.

Entry shape: `{route: string, data_file: string|null, template: string|null, sources: string[]}`.
Writer output: JSON array sorted by `route` (plain `<` string compare), each object serialized with
exactly the key order above plus trailing newline. Normalization is NOT the writer's job (bindings
carry final routes); no `normalizeRoute` here. On `--help`/wrong argc print usage to stderr, exit 2.

## 5. Do-not, reasons and exceptions

- Do not add dependencies or a build step: kit files ship byte-identical into consumer projects that
  run plain node. Exception: none.
- Do not change scope or interfaces (no extra fields, no archetype logic): downstream briefs code
  against this contract. Return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not touch `verification-gates.json`, `package.json`, or any doc: owned by other units.
- Restated: no deps (consumer node), no scope change without a revised brief (contract freeze),
  no adjacent files (unit ownership).

## 6. Ordered steps

1. Read the two kit precedents plus A1-A4. Write the schema file (A1).
2. Write a throwaway `/tmp` check that loads the schema shape expectations structurally and asserts
   accept/reject (A1); delete it after.
3. Write the writer CJS (A2-A4).
4. Red/green: create `/tmp/pm-{a,b}/.page-bindings.json` with the same 3 bindings in different orders,
   run the CLI on both, `cmp` the outputs; run the missing-file and bad-shape cases for A3.
5. Run install plus section 7 commands.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u1`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

No other suite; targeted proof is the step-4 commands above.

## 8. Done-when, evidence and report

Done when A1-A4 hold with pasted command results. Commit only the two new files on the detached
worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
