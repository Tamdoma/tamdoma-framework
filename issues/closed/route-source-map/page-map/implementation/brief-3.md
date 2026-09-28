# Brief-3: page-map gate + registry + script (G1, G2, W1)

## 1. Goal

Create the post-build gate verifier with hermetic self-test negatives, register it, and wire the
npm script (plan D4, D7, D11). Prerequisites landed: none (gate validates shape in code; needs only
the plan interface, not the schema file). This unit owns
`dev-build-astro/scripts/verify-page-map.js`, the `verification-gates.json` entry, and the
`package.json` script plus chain wiring.

## 2. Numbered acceptance criteria

- A1: `node verify-page-map.js <project-root>` exits 0 printing `page-map: ok` when every dist route
  has an entry, every entry has a dist route, and every declared top-level data `route` equals its
  entry route.
- A2: Each defect exits 1 with the finding on stderr: missing map `PAGE_MAP_MISSING:<path>`; bad
  shape `PAGE_MAP_SHAPE_MISMATCH:<detail>`; dist route without entry `PAGE_MAP_MISSING_ROUTE:<route>`;
  entry without dist route `PAGE_MAP_EXTRA_ROUTE:<route>`; declared data `route` mismatch
  `PAGE_MAP_DATA_ROUTE_MISMATCH:<file>`. Data files without a top-level `route` field are not checked.
- A3: `node verify-page-map.js --self-test` runs hermetic negatives in `mkdtempSync` dirs (cleaned
  up), covering at least: map missing a dist route, and data `route` disagreeing with the map; each
  fails with its named code. No leaf slug string appears in the script.
- A4: `verification-gates.json` gains blocking `development` gate `page-map` with
  `args ["${project_path}"]`; `package.json` gains
  `"test:page-map": "node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test"`
  and `bun run test:page-map` is inserted into `framework:verify:core` after `test:extract-template-family`.
- A5: `bun run test:page-map` passes in this worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u3/.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (gate + `--self-test` pattern to copy)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u3/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/html-files.ts` (dist route derivation rules to mirror: `index.html` to `/`, `*/index.html` to trailing-slash route, else `/path.html`; do not edit)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u3/.claude/skills/dev-build-astro/verification-gates.json` (registry shape)
- Plan interfaces plus Implementation notes: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: create `scripts/verify-page-map.js`; edit `verification-gates.json` (one entry);
edit `package.json` (one script plus one chain insertion). No other edits.

Normalization (D4, mirrored 10 lines; consumer projects cannot import framework code): trim,
lowercase, ensure leading `/`, strip one `.html` suffix, strip trailing `/` unless root. Compare
normalized dist routes to normalized entry routes. Data `route` check: for each entry with non-null
`data_file`, read `<root>/<data_file>`; when it parses and has a string top-level `route`, compare
normalized to the normalized entry route. Unparseable data file is `PAGE_MAP_SHAPE_MISMATCH` detail,
not a crash.

## 5. Do-not, reasons and exceptions

- Do not import the writer, schema, or shared TS lib: the gate is dependency-free node like its
  sibling verifiers. Exception: none.
- Do not change finding codes or CLI shape: fixtures and docs cite them. Return a mismatch with
  evidence instead. Exception: a revised brief from B.
- Do not touch subroutine docs or the render fixtures: owned by other units.
- Restated: no imports (sibling-verifier precedent), no interface change without a revised brief
  (contract freeze), no adjacent files (unit ownership).

## 6. Ordered steps

1. Read verify-sitemap.js plus A1-A5. Write the verifier with `--self-test` (A1-A3).
2. Red/green: build the self-test negatives first and watch them fail with named codes, then the
   passing case; run `--self-test` (A3).
3. Register the gate and wire `package.json` (A4); run `bun run test:page-map` (A5).
4. Grep the new script for the leaf slug to prove absence (A3).
5. Run install plus section 7 commands.

Advisory size: 3 files, under 12 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u3`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run test:page-map
bun run hooks:parity && bun run contracts:verify
```

`test:page-map` here is this unit's targeted proof, not the full suite.

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted command results. Commit only the three touched files on the detached
worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
