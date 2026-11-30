# Sub-brief 3 — U3 write-profile capture + package merge (production-compare)

## 1. Goal

Implement plan decisions D9 and the write-profile half of D8 of the production-compare leaf: the converted layout capture skips Astro-emitted scripts, and the package merge writes baseline Tailwind only when absent. Leaf plan: `issues/open/emdash-static-parity/production-compare/production-compare/plan.md` in the registered checkout (read-only context; D8/D9 are the contract).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` passes fully (currently red: `converted layout omits astro's own scripts but keeps analytics verbatim` and `package merge writes baseline tailwind when absent` fail; all other 60 tests must stay green).
2. `extractLayoutMarkup` in `.claude/skills/dev-build-emdash/scripts/write-profile.ts` skips: (1) any script with `type="module"` (attribute case-insensitive), inline or src; (2) inline classic scripts that are Astro's island machinery — the runtime (body contains `customElements.define("astro-island"`) and the directive loader stubs (body contains `(self.Astro||(self.Astro={}))`).
3. The skip is exact: analytics scripts (GTM bootstrap, consent, `/gtm.js` src) are still captured verbatim — the test pins this.
4. The package merge writes `tailwindcss` and `@tailwindcss/vite` from `EMDASH_BASELINE` (`tailwindcss` / `tailwindcssVite` keys, which now exist at `4.3.3`) into `dependencies` only when the project's package.json does not already carry that dependency in dependencies or devDependencies; a project's own spec is kept verbatim whatever its form.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `extractLayoutMarkup` (~line 170-230) and the package merge (~line 560-580); `EMDASH_BASELINE` is already imported there
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the red tests: read `converted layout omits astro's own scripts but keeps analytics verbatim`, `package merge writes baseline tailwind when absent`, `package merge keeps project's own tailwind version` before writing code
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` — the baseline keys
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`

Chunks that must land first: U1 (kit baseline tailwind keys — already landed on the lane; your worktree is created at the lane's current committed HEAD which includes it). Shared test resource: none. Worker worktree creation commit: `81560083dd3e30f7bb9c7e5d5c9b433e1d0f8f70` (leaf HEAD at wave 2, includes U1+U2).

Interface notes:
- The skip happens inside `extractLayoutMarkup`'s `collect` function where `application/ld+json` is already skipped; follow that shape.
- `<noscript>` elements are never skipped.
- For the merge: `pkg.dependencies`/`pkg.devDependencies` — check both for an existing `tailwindcss` / `@tailwindcss/vite` key before writing the baseline value; write into `dependencies` (same place as the other emdash entries).
- Banner scripts note: the kit layout's own `<script>import { initMotion...` frontmatter script is part of the pattern layout, not the capture; do not touch the pattern.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch compare.ts, normalize.ts, crawl-compare.ts, local-dev.ts or kit files (U1/U2 landed them already) and no fixture files. Exception: none.
- Do not weaken the capture beyond the two skip rules: every non-Astro script must still be captured byte-exact.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn (the write-profile suite takes minutes — that is expected). Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

These exclusions exist because tests are the leaf's contract, parallel workers share the lane, and unattended runs must not hang; the exceptions are exactly those stated and no others.

## 6. Ordered steps

1. Read the read-first files, especially the three red/near-red tests in write-profile.test.ts.
2. Implement the extractLayoutMarkup skip rules.
3. Implement the package-merge tailwind rules.
4. Run the targeted test command (section 7) — expect several minutes; run it once in the foreground with a timeout above 15 minutes.
5. Commit exactly one commit containing all unit work, message naming the unit.

Advisory size: 1 file, under 25 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Never run akrogon verify or integration suites — those are A's.

## 8. Done-when, evidence and report

All write-profile tests pass. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
