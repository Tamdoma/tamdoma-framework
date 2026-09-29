# Brief U6: freeze the new renderer version (plan D10)

## 1. Goal

Implement plan D10: bump `RENDERER_VERSION` to the next free minor, freeze the
bundle that includes U2's renderer changes, and leave every released version
untouched.

## 2. Numbered acceptance criteria

1. `RENDERER_VERSION` in `dev-render-satellite/scripts/render-sites.ts` is the
   next minor above the highest version in `renderers/` (1.4.0 unless a higher
   minor already exists), and the skill-root `modules.json`
   `renderer_version` matches when the freeze script requires it.
2. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` exits
   0 and writes `renderers/<new>/` (bundle + modules + expectations); rerunning
   the freeze halts rather than overwriting.
3. Every previously released `renderers/<old>/` tree is byte-identical
   (`git status` shows no modification under old version dirs) and no recorded
   build version string changes.
4. The frozen bundle contains the U2 markup (details/nav/behaviour strings
   present in the bundle) and the existing frozen-renderer tests pass.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (the whole
  procedure; follow it, do not improvise)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
  (`RENDERER_VERSION` line only)
- `.claude/skills/dev-render-satellite/modules.json`
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`
  (only if the freeze script invokes it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: the chrome-copy freeze commit (u8: bump version,
  run freeze, keep released versions untouched).

## 4. Change list and needed interfaces

Files:

- EDIT `dev-render-satellite/scripts/render-sites.ts` (version line only)
- NEW `dev-render-satellite/renderers/<new>/` (script-generated, committed)
- EDIT `dev-render-satellite/modules.json` (only if the script requires it)

No new interfaces. The bundle must close over U2's `render-page.ts`,
`site-dist.ts`, `styles.ts` and `context.ts` changes; verify by grepping the
frozen bundle for `site-menu` and `data-behaviour`.

Chunks that must land first: U2 (renderer source). This brief runs only after
B confirms U2 is on the lane. Paths this unit owns: the files above. Shared
test resources: none. Consumed output: U2's commit on the lane.

## 5. Do-not, reasons and exceptions

1. Do not edit renderer source files; U2 owns them. If the bundle misses U2
   strings, return a mismatch, do not patch source. Exception: none.
2. Do not touch any `renderers/<old>/` file or any recorded version string
   elsewhere. Exception: none.
3. Do not invent a version number; next free minor above the highest present.
   Exception: none.
4. Do not run the e2e suite; U7 owns it. Exception: the existing
   frozen-renderer tests named in step 3.
5. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: freezing is mechanical, so any surprise is a mismatch, not
an improvisation; old versions are immutable; mismatches go back to B.

## 6. Ordered steps

1. Confirm U2 strings present in source and highest `renderers/` version;
   bump the version line (criterion 1).
2. Run the freeze script once (criterion 2).
3. `git status` proves old trees untouched (criterion 3); grep bundle for
   `site-menu` + `data-behaviour` and run the frozen-renderer tests
   (criterion 4).
4. Section 7 command.

Advisory size: about 3 files, under 10 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks during development:

```bash
bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with the frozen test green and section 7 passing.
Paste the freeze output, `git status` short output, and command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
