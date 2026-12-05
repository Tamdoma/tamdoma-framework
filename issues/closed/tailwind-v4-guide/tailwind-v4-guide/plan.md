# Plan: tailwind-v4-guide

One serial-solo run. A implements the plan itself: every wave holds exactly one unit.

## Decisions

- D1. The test finds the guide's block without a hand-copied list by content, not by marker comment: of the css fences in `tailwind-integration.md`, exactly one carries `@utility` rules for role or surface names (`@utility (bg-surface|text-role)-*`); the test parses the utility names out of that same fence and compiles them. This answers the design's `Open for the plan` question. A marker line inside the guide would satisfy the design's wording too but adds a second thing to keep in sync; the content match already cannot hit the `@layer base` fence or the install fence, and exactly-one asserts the shape.
- D2. The negative half of criterion 1 is compiled from the same extracted block mechanically rewritten into the incumbent `@layer utilities` shape (`.` names under one `@layer utilities` wrapper), with the same wrapper and candidate list. No hand-maintained copy of the role list exists anywhere; the counterfactual CSS is exactly what an agent would have written following the old instruction.
- D3. Candidates are derived, not fixed: the plain name plus `hover:` per extracted utility name, plus `prose-headings:text-role-heading`. Extraction-shape assertions require `text-role-heading` and `bg-surface-base` present in the extracted block, so a renaming cannot silently shrink the proof.
- D4. `compile` from `@tailwindcss/node` is called with `{ base: <repo root>, onDependency: () => undefined }`. `onDependency` is required by the type and by the implementation (the first probe without it threw `TypeError: t is not a function` in `loadStylesheet`). `base` at the repo root resolves `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"` from the committed `node_modules`. Probe evidence 2026-12-03 in a scratch install of the pinned versions: `@utility` gives `.hover\:bg-surface-base:hover`, `.prose-headings\:text-role-heading :is(:where(h1..h6, th):not(:where([class~="not-prose"], ...)))`; the `@layer utilities` form gives plain rules only; `not-prose` itself emits no rule, it is an opt-out the plugin's `:not(:where([class~="not-prose"]` selectors respect; bun imports `@tailwindcss/node` and compiles fine.
- D5. Assertions match the compiled output as escaped substrings (`.bg-surface-base`, `.hover\:bg-surface-base`, `.prose-headings\:text-role-heading`, `[class~="not-prose"]`), verified against real 4.3.3/0.5.20 output in the D4 probe. Plain-name matching cannot false-positive on the escaped variant forms because `.hover\:` interrupts the substring.
- D6. The compile test lives at `.claude/hooks/tests/tailwind-integration-guide.test.ts` (doc-contract precedent: `url-rule.test.ts`, `page-identity.test.ts`); the selftest glob `./.claude/hooks/tests` picks it up with no wiring, and `tsconfig.hooks.json` typechecks it.
- D7. Framework devDependencies gain exactly `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3, `@tailwindcss/typography` 0.5.20, installed with `bun add --dev --exact` so the lockfile changes with `package.json`. DONE at plan time: `check dep-install: 0` (implementation/check-dep-install-1796330647282-3322902.log). `@tailwindcss/vite` is not needed: the compile test uses `@tailwindcss/node` directly.
- D8. Criterion 2 reads the installed version from `node_modules/@tailwindcss/typography/package.json` at test run time — the installed version the criterion names — not from `bun.lock` text. The install line the test requires is one pinned `@tailwindcss/typography@<version>` occurrence on an `install`/`add` line, and no unpinned install line for the same package. The implementer adds this line to the guide; the reference's install bullet points to it.
- D9. Criterion 3's test asserts no role or surface class definition inside any css fence of `tailwind-integration-reference.md` — both the `@layer utilities` shape the criterion names and the `@utility` shape, so the block cannot move instead of being deleted — and that the reference links `tailwind-integration.md` (its prose prose-instructions state must point to the guide for the definitions; exact wording is the implementer's judgment, review checks it). The `:root`/media-query variable examples in the reference stay: they are not role or surface class definitions.
- D10. Criterion 4's negative test flags a line holding both `custom utilities` and `@layer utilities` unless the line carries a negation (`never|do not|don't|instead of|rather than|forbidden`). The corrected contract line names `@utility` rules as the form for custom utilities; no mention of `@layer utilities` for custom utilities is needed at all.
- D11. Scope stands as designed: `design-create-components/libraries/tailwind-rule.md`, the `declared-surfaces` e2e fixture CSS generator, `kit/quickref.md` and `phases/tailwind-setup.md` mention layers or roles but are not in Owned; their lines are category guidance, not the `@layer utilities` role/surface block this leaf deletes. Where they restate a rule verbatim they defer to `tailwind-integration.md` (`quickref.md` "See libraries/tailwind-integration.md for full rule").
- D12. The `not-prose` criterion has two parts in the test: a guide line ties `not-prose` to a heading inside prose, and the compile proof shows the plugin's rules all carry `:not(:where([class~="not-prose"]` exclusions — the mechanism that makes the documented rule true. Computed style in a browser stays unproven per the design's standing-design line.

## Notes for review

- Brief vs design: no conflict found. The design's T1 line says surface classes move to `@utility` by this chart's choice even though Buffalo's live `app.css` still carries them in `@layer utilities` (only the five `text-role-*` moved there). The design wins for the guide: criterion 1 requires `hover:bg-surface-base` rules, impossible in the layered form.
- The plan is stricter than the brief's letter in one place: criterion 3 is tested as "no role/surface definition at all in the reference's css fences" (D9), implementing the design's "duplicate block is deleted" instead of only the `@layer utilities` form.
- `env_names` in state.yaml (GOOGLE_OAUTH_*) belong to the repo config, not this leaf. `readiness.yaml` has no inputs, grants or produces; the only proof (npm compile probe) is already consumed. No credential, grant or paid call is involved anywhere in this leaf.
- The redesign touches two always-loaded context files; `inject-context.test.ts` asserts library paths, not content, and no test in the repo pins the old `@layer utilities` wording (verified by grep over `.claude/hooks/`).

## Read-first paths

- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` — the guide being edited (semantic binding block at the `@layer utilities` fence under "Runtime Binding", contract line 9, prose rules section).
- `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` — duplicate block under "Semantic Surface Implementation" (the `@layer utilities` fence after the `:root`/media examples) plus its typography install bullet in "Preflight And Prose".
- `docs/reference-index.md` — repo grounding index; `.claude/hooks/AREA.md` — test conventions (one file per module, `bun test` from repo root, `./` prefix).
- `issues/chart/build-gate-port/forks/seed-811.md` — the charting compile probe record (pinned versions, variant behavior, not-prose mechanism).
- `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/styles/app.css` — the canonical shape: `@utility text-role-*` one rule per class with the comment "Registered with @utility so variant forms ([&_a]:, prose-a:, prose-headings:) compile too."
- `.claude/hooks/tests/tailwind-integration-guide.test.ts` — the criterion test committed by this plan.

## Interfaces

- `@tailwindcss/node` `compile(css, { base, onDependency })` → `.build(candidates): string` (verified in the D4 probe against 4.3.3).
- Repo test runner: `bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts` from the repo root; `bunfig.toml` preload applies.
- `node_modules/@tailwindcss/typography/package.json` `version` — installed version source.

## Waves

### Wave 1 — U1 deps and lockfile (DONE at plan time)

- Owns: `package.json` (devDependencies), `bun.lock`.
- `bun add --dev --exact tailwindcss@4.3.3 @tailwindcss/node@4.3.3 @tailwindcss/typography@0.5.20` — exit 0, `check dep-install: 0` (implementation/check-dep-install-1796330647282-3322902.log); installed tree verified 0.5.20/4.3.3/4.3.3. Committed `bf71a4b364 chore(tailwind-v4-guide)`.
- Prerequisite of U2's proof runs (compile resolves `@import "tailwindcss"` from the root `node_modules`).

### Wave 2 — U2 criterion tests, red-first, committed before product code (DONE at plan time)

- Owns: `.claude/hooks/tests/tailwind-integration-guide.test.ts`.
- Red run on the unfixed tree: `check criterion-tests-red: 1` (implementation/check-criterion-tests-red-1796331119922-3384396.log) — 6 fail, 3 pass. Failing per criterion: extraction (no `@utility` fence in the incumbent guide), compile positive (`prose-headings variant of text-role-heading` — the variant set is empty when no names extract), criterion 2 pin count 0, criterion 3 definitions list `.bg-surface-base`, `.bg-surface-card`, `.bg-surface-elevated`, `.text-role-body/heading/muted/link/inverse` found in the reference fence, criterion 4 `not-prose` absent, criterion 4 faulty line `- Put every global element selector inside @layer base, component classes inside @layer components, and custom utilities inside @layer utilities.`
- Violation run on a mechanically layered rewrite of the fixed shape (temporary edit, restored): `check criterion-compile-red: 1` — extraction count 0, compile positive red, negative control red on its own guard (`control needs the guide @utility names`). The control is never vacuous: it asserts names extracted before asserting absence.
- `check typecheck-probe: 0` for `bun run hooks:typecheck` with the new test file in scope (implementation/check-typecheck-probe-1796331482460-3530851.log); `biome lint --diagnostic-level=error` on the file is clean (two info-level `useNodejsImportProtocol` notes consistent with the repo's existing test style).
- The tests are committed on the leaf branch before any doc edit: `c1b7b15769 test(tailwind-v4-guide)`. New test file: no `Test-Change` trailer needed (the trailer rule covers cases added to existing files; precedent `0e07d7de0e`).

### Wave 3 — U3 guide rewrite

- Owns: `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`.
- Edits:
  1. The "Runtime Binding" css fence: the `@layer utilities` block becomes one `@utility` rule per class, top level — `@utility bg-surface-base` carrying `background-color` and the five `--role-*` bindings, then the five `@utility text-role-*` rules. Buffalo's shape is the reference (T1: surface classes move too, per the locked correction).
  2. Contract bullet line 9 corrected: custom utilities are written as `@utility` rules (no `@layer utilities` directive remains).
  3. "Component And Prose Rules" gains the not-prose rule: a carried mockup heading inside a `.prose` wrapper takes `not-prose` so the typography plugin's heading rules (which exclude `[class~="not-prose"]`) do not override it. Ties the rule to the mechanism proven in criterion 1.
  4. The typography install instruction becomes a pinned install line `@tailwindcss/typography@0.5.20` (the version the compile test runs; the test reads the installed version, so the line must track the dependency).
- The prose body may note why `@utility` (variant forms compile; `@layer utilities` classes get none) — Buffalo's own comment is the model — but no line may direct custom utilities into `@layer utilities`.

### Wave 4 — U4 reference dedup

- Owns: `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md`.
- Edits:
  1. The `@layer utilities` fence in "Semantic Surface Implementation" is deleted; the section points to `tailwind-integration.md` for the class definitions (the `:root` and dark-media variable examples stay).
  2. The "Preflight And Prose" install instruction points to the guide for the pinned typography install line instead of restating the install.

### Wave 5 — U5 green proof and verification

- Owns: nothing new; runs the recorded proof commands (below) and confirms green.

## Criterion proofs

Proof command for all four criteria, one invocation (runner exists at base; no new machinery):

```
akrogon run-check --name criterion-tests -- bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts
```

from the worktree root. Size: seconds (the red run above took 137 ms of test time; dominated by two compiles). Rerun trigger: any change to the two library files, the test file, or the three tailwind dependencies.

### Criterion 1 — compile yields variant rules; layered form yields plain only

- Boundary: real `@tailwindcss/node` 4.3.3 compile of the guide's own css fence, wrapped with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"` exactly as a project's `app.css` composes them — no mock compiler.
- Before state: guide block in `@layer utilities` → extraction finds no `@utility` fence; compile positive red. After state: extraction finds exactly one block; compile output contains `.bg-surface-base`, `.hover\:bg-surface-base`, `.hover\:text-role-heading`, `.prose-headings\:text-role-heading` and the plain role rules; the mechanically layered counterfactual compiles to plain-only.
- Product failure it catches: #811 — an agent copies the guide into `app.css` and `prose-headings:text-role-heading` / `hover:` compile to nothing (the exact Buffalo failure), or the plugin overrides a carried heading.
- Condition trace per the plan rule: criterion 1 states one condition beyond the result — the layered form must NOT yield variants (the counterfactual stays true). D2's control is generated in the same invocation as the positive compile, so no state can cross between them; the case that fails on violation is the control test itself (red when variants appear in the layered form), and its guard (`names.length > 0`) keeps it non-vacuous. No other freshness/retry/refusal condition is reachable: the compile inputs are the files read in the same test process. Red evidence recorded above (criterion-tests-red, criterion-compile-red).
- not-prose mechanism: the plugin's compiled selectors carry `:not(:where([class~="not-prose"], [class~="not-prose"] *))`; asserted in output. Unproven per design: browser computed style (the standing-design line excludes it; the compile proves the exclusion exists).

### Criterion 2 — install line version equals installed version

- Boundary: string comparison between the guide's pinned install line and `node_modules/@tailwindcss/typography/package.json` `version` in the same checkout.
- Before: no pinned install line (count 0). After: exactly one pin, at the installed version, no unpinned install line.
- Failure caught: a reader installs a different typography version than the compile proof ran (the pin drift that motivated T4).
- Condition trace: static doc equality, no time, retry or ordering condition — no case beyond the direct assertion. Red evidence: `exactly one pinned typography install line / Expected length: 1 / Received length: 0` in criterion-tests-red.

### Criterion 3 — reference holds no layered role/surface block, points to guide

- Boundary: content of the reference's css fences plus the markdown link check.
- Before: fence defines all three `.bg-surface-*` and five `.text-role-*` inside `@layer utilities`. After: zero role/surface definitions in any fence (any form), link present.
- Failure caught: the duplicate copy drifting from the guide again — the drift the leaf exists to remove.
- Condition trace: static doc content; the test scans every css fence so reordering sections cannot hide a definition. Red evidence: the ten-name definitions list in criterion-tests-red.

### Criterion 4 — not-prose stated; no layered-utilities directive

- Boundary: line scan of the guide.
- Before: no `not-prose` mention; the faulty contract bullet present. After: a line ties `not-prose` to a heading inside prose; zero directive lines.
- Failure caught: a future edit reintroducing the v3-era instruction (the exact wrong instruction that produced #811).
- Condition trace: the negation exemption in D10 is the only judgment call; it is intentional (a "never" line is not a directive to do it). Red evidence: `the guide mentions not-prose / Received: 0` and the faulty-line diff in criterion-tests-red.

## Affected docs

Agent docs: `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` and `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` are the leaf's owned edits themselves. Consumers referencing them (`dev-build-astro/SKILL.md` route maps, `kit/quickref.md`, `phases/tailwind-setup.md`, `phases/font-setup.md`, `phases/post-build-gate.md`, `design-create-components/libraries/tailwind-rule.md`) point at the files or defer to them without restating the changed rules — no edit needed. Human docs (`docs/`, `.claude/docs/`): no tailwind-integration content, no doc affected. `.claude/hooks/tests/context-loading-coverage.md` lists library paths, unchanged.

## Verification

- Primary: the criterion proof command above, green after U3+U4.
- `bun run hooks:typecheck` — already green with the test file (`check typecheck-probe: 0`); rerun after final state as part of implement end.
- No `merge_checks` addition: the brief names no whole-suite run. The compile test joins `hooks:selftest` through the existing glob at merge time.
- No restart boundaries needed: no slow run in this leaf (all proofs are seconds).

## Implementation notes

- 2026-12-03 (check.fix, B's F1): criterion 4 is read in the model-choice form. It decides whether the guide *states* the `not-prose` rule and whether any line *tells* a reader to put custom utilities inside `@layer utilities` — a judgment of instruction meaning with no named one-right-answer source (no literal sentence, schema or grammar the brief supplies). The scripted keyword/negation matching planned under D10/D12 is removed from the test as a proxy for that choice under standing-design's model-choice line. The choice, its reason and the evidence weighed are recorded in `implementation/report.md` — the writer reads the final guide text itself — and the reviewing seat reads it there. What the compile tests already prove mechanically stays: the typography plugin's compiled rules carry the `[class~="not-prose"]` exclusion selectors, the mechanism the documented rule relies on. Unproven: no automated check stops a future edit from reintroducing the v3-era directive or deleting the `not-prose` line; the reviewing seat's read of the diff is the only guard, as standing-design prescribes for model choices. The failing-test evidence that the removal leaves criterion 4 without its planned regression scans is accepted under the same line: "a proxy for a model's choice is a false expectation under this line even when added after a past regression."
