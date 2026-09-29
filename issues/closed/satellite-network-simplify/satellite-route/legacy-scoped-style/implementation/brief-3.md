# Brief 3: scoped-style fixture project and test script wiring

## 1. Goal

Plan D4 plus the script-wiring half of D5: a checked-in minimal Astro fixture (one page, one component, one scoped rule on a distinctive property) that builds with both the satellite class strategy and Astro's default strategy, and the `test:legacy-scoped-style` package script wired into `framework:verify:core`. Covers C3 partially (the runner script itself is brief 4).

## 2. Numbered acceptance criteria

1. `bunx astro build` of the fixture with the class-strategy config exits 0, and no file under its dist contains `data-astro`.
2. `bunx astro build` of the fixture with the default-strategy config exits 0, and its dist contains `data-astro`.
3. The scoped rule is exactly `.scoped-card { letter-spacing: 7px }` (or equivalent single-class selector with `letter-spacing: 7px`) in the component's scoped `<style>`, applied to one element carrying readable body copy.
4. The page contains `<a href="https://client.example/">Client</a>`, at least 4 sentences of body copy with varied lengths (audit sentence-variance band 0.35-0.85 applies), no banned word from `.claude/skills/test-audit-satellite-network/data/llm-tic-bans.json`, and valid JSON-LD shaped per that skill's schema check.
5. `package.json` has `"test:legacy-scoped-style": "bun .claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts"` and `framework:verify:core` ends with `&& bun run test:legacy-scoped-style`. (The runner file lands in brief 4; this brief only wires the script.)
6. No fixture-local `package.json` or nested install exists; no new dependency is added to root `package.json`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-package.json` (astro version pin `7.3.3`; the fixture builds through the repo-root `astro` dev dependency, it does not declare its own)
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` and `check-schema-validity.ts` (shapes the anchor and JSON-LD in criterion 4)
- `.claude/skills/test-audit-satellite-network/data/llm-tic-bans.json` (words the copy must avoid)
- `package.json` (script block and `framework:verify:core` tail)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the smallest real `astro build` layout: `astro.config.mjs` + `src/pages/index.astro` + `src/components/*.astro`, no integrations.

## 4. Change list and needed interfaces

- New dir `.claude/skills/dev-anonymize-dom/test/_fixtures/scoped-style/` with exactly: `astro.config.class.mjs` (`export default defineConfig({ scopedStyleStrategy: 'class' })` importing `defineConfig` from `astro/config`), `astro.config.default.mjs` (`export default defineConfig({})`), `src/pages/index.astro` (full HTML document rendering the component), `src/components/ScopedCard.astro` (one element with the scoped `<style>` rule from criterion 3 plus the criterion 4 copy and anchor; page or component also carries the JSON-LD script).
- Edit `package.json`: add the script from criterion 5 in the `test:*` block, append `&& bun run test:legacy-scoped-style` to the end of `framework:verify:core`.
- Build invocation: run from the worktree root as `bunx astro build --root <fixture> --config <config-file>`; confirm flags with `bunx astro build --help` first. Authorized fallback if the flags do not exist in 7.3.3: copy the fixture to a `.temp/` dir with the chosen config as `astro.config.mjs` and run `bunx astro build` there (this is not a mismatch).
- Downstream needs the same fixture will serve (brief 4): valid html/head/body structure, at least one stylesheet link or inline style in output, one `index.html` at dist root.

## 5. Do-not, reasons and exceptions

- Do not add a fixture-local `package.json`, lockfile, or `node_modules`: the repo-root astro resolves through normal node lookup and a nested install doubles build time and review surface. Exception: none.
- Do not add integrations (svelte, tailwind, sitemap) to the fixture configs: the bug class needs only scoped styles. Exception: none.
- Do not touch `kit/pattern-astro-config-template.mjs`: shared template, stays byte-unchanged. Exception: none.
- Do not reorder `framework:verify:core`: append at the end only. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: no nested install because root astro resolves; no integrations because minimal repro; template untouched because shared; append-only because stable chain; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. Run `bun install` in the worktree root if `node_modules` is absent; confirm `bunx astro --version` prints 7.3.3.
2. Write the five fixture files (criteria 3, 4, 6).
3. Build with both configs into `.temp/` dirs (outside the fixture dir so dist output is never checked in); grep each dist for `data-astro` and record criterion 1 (absent) and criterion 2 (present).
4. Edit `package.json` per criterion 5; validate JSON parses.
5. Run the section 7 command.

Advisory size: 6 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold and the section 7 command passes. Paste both build tails, both `data-astro` grep results, and the command result. Name the exact build command used (flags or fallback) so brief 4 reuses it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
