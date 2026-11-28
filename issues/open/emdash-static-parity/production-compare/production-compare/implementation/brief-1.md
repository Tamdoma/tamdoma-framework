# Sub-brief 1 — U1 kit Tailwind (production-compare)

## 1. Goal

Implement plan decision D8 of the production-compare leaf: the EmDash kit compiles Tailwind exactly like the static template, so converted sites serve utility CSS. Plan decision IDs: D8. Leaf plan: `issues/open/emdash-static-parity/production-compare/production-compare/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. `EMDASH_BASELINE` in `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` exposes exactly nine keys: the existing seven plus `tailwindcss` and `tailwindcssVite`, both at `ASTRO_BASELINE`'s values (`4.3.3`).
2. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` gains `import tailwindcss from '@tailwindcss/vite'` and a `vite: { plugins: [tailwindcss()] }` key matching the static template `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` exactly (whitespace-normalized plugin array equality is what the test asserts).
3. `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json` dependencies gain `tailwindcss` and `@tailwindcss/vite` at the baseline versions.
4. The kit e2e site `.claude/skills/dev-build-astro/test/emdash-kit/site/` stays a faithful copy: same config lines in its `astro.config.mjs` and same dependency entries in its `package.json`.
5. `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` passes fully (currently 4 fail / 7 pass — the reds are written for exactly this work).

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` — both baselines live here
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — the static template to mirror (pattern to copy)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`
- `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` — the test that must pass
- `.claude/skills/dev-build-astro/test/emdash-kit/site/package.json` and `astro.config.mjs`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/package.json`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs`

Chunks that must land first: none (wave 1). Shared test resource: none. Worker worktree creation commit: `2d1cebab17bcfd71a32de2c8063e827325d9caee` (leaf HEAD at wave 1).

Interface notes:
- `ASTRO_BASELINE.tailwindcss` / `.tailwindcssVite` already exist in the same file; mirror their exact version values.
- The baseline test extracts the `vite: { plugins: [...] }` array text from both configs whitespace-normalized and asserts equality — so the emdash config's vite block must be structurally identical to the static template's.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked after planning; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `write-profile.ts` or anything under `dev-build-emdash/` — U3 owns the merge side; overlapping edits collide at cherry-pick. Exception: none.
- Do not bump versions beyond the baseline values or add range specifiers — the test pins exact versions.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, read/edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

These exclusions exist because tests are the leaf's contract, parallel workers share the lane, and unattended runs must not hang; the exceptions are exactly those stated and no others.

## 6. Ordered steps

1. Read the read-first files. Note `ASTRO_BASELINE.tailwindcss` and `tailwindcssVite` values.
2. Edit `astro-baseline.mjs`: add `tailwindcss` and `tailwindcssVite` to `EMDASH_BASELINE` at the same values.
3. Edit `pattern-emdash-astro-config.mjs`: add the tailwindcss import and `vite` plugins block mirroring the static template.
4. Edit `pattern-package.emdash.json`: add both dependency entries.
5. Edit the kit e2e site `package.json` and `astro.config.mjs` the same way.
6. Run the targeted test command (section 7). Green = done.

Advisory size: about 5 files, under 25 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

All 11 baseline tests pass. Commit exactly one commit containing all unit work, with a message naming the unit. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
