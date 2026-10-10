# Brief 2: U2 landing injector context test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u2` (detached at `b2a54c474`, the pre-rewrite tree). Work and commit only there.

## 1. Goal

One committed test proves that the real injector's context for `write-draft-landing-copy` carries no formula library, no deleted subroutine, no retired principle name, no formula marker and no word cap. It also proves the execution route carries the hero subroutine with a Page Title field. This is plan decision D10 and the red half of D15 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/landing-writing-brief/plan.md`.

## 2. Acceptance criteria

1. The new file `.claude/hooks/tests/landing-writer-context.test.ts` has these tests:
   - **(a)** For each route `prep`, `execution`, `default` and `targeted`, it spawns the real CLI `bun .claude/skills/_shared/scripts/inject-context.ts write-draft-landing-copy <handoff> <route>`. The handoff is a direct-mode file shaped as in `inject-context.test.ts:24-29` (`{$schema:'handoff-v1', mode:'direct', route, inputs:{}, outputs:{}}`) written to a `fs.mkdtempSync(os.tmpdir())` dir. Assert exit 0.
   - **(b)** Each route's stdout, and the SKILL.md body (text after the closing frontmatter `---`), contains none of the forbidden tokens below.
   - **(c)** The `execution` stdout contains the `sections/hero` subroutine document, and that document has a Page Title field (match `/page title/i` inside the hero section of stdout).
   - **(d)** The `execution` stdout contains no `joanna-wiebe-methodology` library section.
2. Forbidden tokens, case-insensitive, matched on word boundaries where the token is a word:
   - Paths: `joanna-wiebe-methodology`, `framework/rule-of-one`, `validation/rule-of-one`, `validation/seven-sweeps`.
   - Retired names: `SPO`, `Trojan Horse`, `Russian Doll`, `Citation Nugget`, `Entity Anchoring`, `Bursty`, `Token Proximity`, `Simulated Specificity`, `Double Duty`, `vectorized`, `12 principles`.
   - Formula markers: `Rule of One`, `Sweep`, `PAS`, `Even If`, `I Want To`, `twist the knife`, `best friend`.
   - Word-cap regex: `/\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i`.
   - The failure message names the token and the route, so a red run says what leaked where.
3. Fail-first evidence: run the file on this pre-rewrite tree. It must be red, failing at least on `joanna-wiebe-methodology` and `Rule of One`. Paste the failing output into your report. Commit the test anyway: A runs it green after U1 lands.
4. The test is a pure local process run, with no network and no claude spawn, and it cleans up its temp dir.

The test checks absence and one field's presence, never exact wording.

## 3. Read first

- `.claude/hooks/tests/inject-context.test.ts` (pattern to copy: handoff writer and CLI spawn).
- `.claude/skills/_shared/scripts/inject-context.ts` (usage line: positional route override).
- `.claude/skills/_shared/scripts/context-build.ts:135-260` (what a build prints: Principles, Quick reference, Library, Subroutine sections).
- `.claude/skills/write-draft-landing-copy/SKILL.md` frontmatter `routes`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

- Add `.claude/hooks/tests/landing-writer-context.test.ts` (bun:test, strict types, no `any`). Use the `repoRoot = path.resolve(__dirname, '../../..')` pattern. Spawn with `Bun.spawnSync` or `child_process.spawnSync`, reading stdout as text.
- Owned path: that one file. Lands first: nothing. Shared test resource: none.
- Context: after U1 lands, `execution` routes to `sections/hero` and `sections/benefits`, and the library is unbound. Today `execution` routes to the three Rule of One / Seven Sweeps subroutines, so (c) is red now too. That is expected.
- How to cut the hero section from stdout: subroutine sections are printed as `## ` headings by context-build (check the actual heading text it prints for subroutines). Locate the heading naming `sections/hero` and take text up to the next `## ` heading of the same level.

## 5. Do-not

- Do not edit any skill, blueprint or script file. Reason: U1 owns the rewrite, and editing it here would collide on cherry-pick. Exception: none.
- Do not weaken a forbidden token or skip a route to make the test pass on this tree. Reason: red now is the fail-first proof. Exception: none.
- Do not assert exact sentences. Reason: function over form, and wording will change. Exception: none.
- If the injector cannot build a route from a direct handoff, return a mismatch with the exact stderr. Exception: a revised brief from A.

These protect U1's ownership, the fail-first proof and wording freedom. The only exception is a revised brief from A.

## 6. Ordered steps

1. `cd` to the worktree and run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.
2. Write the test (criteria 1, 2, 4).
3. Run `bun test --isolate .claude/hooks/tests/landing-writer-context.test.ts` and confirm it is red for the expected reasons (criterion 3). Paste the output.
4. Run `bun run hooks:typecheck` (the test must typecheck) and the section 7 command.
5. Commit with message `test(landing): injector context carries no formula stock`. Use no co-author line.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u2 && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report

Done when the test file exists, typechecks and runs red on this tree for the expected reasons, and one commit exists. Return the commit ID and the red output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
