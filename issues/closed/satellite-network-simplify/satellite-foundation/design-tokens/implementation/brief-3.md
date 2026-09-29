# Brief 3: fixture swap, audit one-liner, docs, wiring

## 1. Goal

Implement plan D5/D6 + checklist 3-7: flip `per-site-design-system` to a real script
step calling the brief-2 CLI, delete the 8 recorded files, drop `chosen-ds.json` from
audit required inputs, update the fixture README table, wire `test:satellite-tokens`.

## 2. Numbered acceptance criteria

1. `per-site-design-system` is `kind: script`, `run: real`; its executor shells to the
   brief-2 CLI against the run root and validates each written `tokens.yaml` against
   `satellite-tokens.schema.json` (keep the existing validation call shape).
2. All 8 recorded files are deleted:
   `test/fixture-network/sites/site-{1,2,3,4}/05-design-system/{tokens.yaml,chosen-ds.json}`;
   no other fixture file changes.
3. `audit-core.ts` no longer requires `chosen-ds.json` (one-line deletion in
   `requiredInputPaths`); no other audit line changes.
4. Fixture README step table shows `per-site-design-system` as script/real; the D17
   swap-rule paragraph stays accurate.
5. `test:satellite-tokens` script exists in `package.json` and runs the brief-2
   `--self-test`; it is appended to the `framework:verify:core` chain next to
   `test:token-contrast`.
6. `bun run test:satellite-fixture-network` passes: report shows the step as
   script/real, determinism mismatches empty, all four sites emit `theme_mode: light`.
7. `bun run test:token-contrast` still passes unmodified.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (`execDesignSystem`, step table entry, `D13_SITE_PATHS`).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (step table).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`requiredInputPaths` near :571 only).
- Brief-2 CLI file (exact invocation + stamp behavior).
- This skill folder's `ponytail.md`.
- Index only on a gap.

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-tokens`.
- `run-fixture-network.ts`: rewrite `execDesignSystem` to run the brief-2 CLI with the
  run root (it must resolve `ctx.artifactRoot`; keep the per-site schema validation);
  step-table entry -> `kind: 'script'`, `run: { mode: 'real' }`, reads stay
  `siteDirs('01-persona/persona.json')`; add `'05-design-system/tokens.yaml'` to
  `D13_SITE_PATHS`. The runner already spawns children via `Bun.spawnSync`; import the
  CLI through `await import(...)` or spawn `bun <cli> <artifactRoot>` matching file style.
- Delete the 8 files in criterion 2 (`git rm`).
- `audit-core.ts`: delete only the `chosen-ds.json` line in `requiredInputPaths`.
- `fixture-network/README.md`: step-table row + any recorded-outputs sentence that names
  design-system/tokens as recorded (keep the edit to affected lines).
- `package.json`: add `"test:satellite-tokens": "bun <cli-path> --self-test"` and append
  `bun run test:satellite-tokens` to `framework:verify:core` right after
  `test:token-contrast`.

## 5. Do-not, reasons and exceptions

- Do not change any other runner step, phase, evidence shape, or recorded file: C6
  requires downstream consumers pass unchanged. Exception: none.
- Do not edit any other audit line: the plan's conflict note authorizes exactly one
  deletion; pair-table audit integration belongs to satellite-build. Exception: none.
- Do not edit the brief-1/brief-2 files: if the CLI misbehaves, return a mismatch with
  evidence. Exception: a revised brief from B.
- Do not touch skill/contract/ledger files: no skill-shape or contract change is in
  scope. Exception: a revised brief from B.
- On any conflict between this brief and landed code, return a mismatch with evidence
  instead of changing scope or an interface; the exception is a revised brief from B
  authorizing that change.
- Restated: runner swap only (C6), one audit line (conflict note), no upstream edits
  (mismatch instead), no scope drift; mismatch over improvisation unless B revises
  the brief.

## 6. Ordered steps

1. Read the section-3 files (all files, all criteria).
2. Rewrite `execDesignSystem` + step entry + `D13_SITE_PATHS` (runner, C1, C6).
3. `git rm` the 8 recorded files (fixtures, C2).
4. Delete the audit line (audit-core, C3).
5. Update README table + package.json wiring (docs/config, C4-C5).
6. Run `bun <cli> --self-test`, `bun run test:token-contrast`, then
   `bun run test:satellite-fixture-network`; paste the step row, determinism block,
   and per-site theme_mode evidence (C5-C7). Repair failures within this brief only.
7. Run the section 7 command.

Advisory size: about 4 files, under 16 turns; work clearly beyond it returns a mismatch,
not a hard cutoff.

## 7. Commands

From the worktree root only:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Plus the unit checks in step 6. Do not run `framework:verify`; B runs the full suite
after this worker.

## 8. Done-when, evidence and report

Done when C1-C7 hold with pasted command results and artifact paths (runner report
`.temp/fixture-network-runs/report.json`). Limitations and unverified criteria stay
explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
