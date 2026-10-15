# Brief 3: astro playwright configs — remove fixed fallback ports

## 1. Goal

The four astro e2e configs keep no fixed fallback port and fail naming the missing allocated URL env var (plan D3, brief criterion 3). Their runners already serve on `listen(0)` and export the URL env var; only the configs change.

## 2. Acceptance criteria

For each of `mpa-navigation` (`MPA_BASE_URL`), `lead-trigger` (`LEAD_BASE_URL`), `hero-small-h1` (`HERO_BASE_URL`), `action-activation` (`ACTION_BASE_URL`):

1. `use.baseURL` is `process.env.<VAR>` with no `||`/`??` fallback.
2. Config load throws an error whose message names the missing variable (e.g. `MPA_BASE_URL is required: no allocated URL`) when the env var is absent — implement as a required-env read at module top: `const MPA_BASE_URL = process.env.MPA_BASE_URL ?? (() => { throw new Error('MPA_BASE_URL is required: playwright config needs the allocated URL its runner serves on 127.0.0.1:0') })()` or equivalent one-expression form.
3. With the var set, exported `use.baseURL` equals the env value exactly; no `4333/4334/4335/4336` remains in the file.
4. No runner file changes: `run.js` files are read to confirm they set the var (mpa-navigation/run.js:190-197, lead-trigger `serveSpec` env, action-activation/run.js:96-98, hero-small-h1/run.js:101-103); if one does not pass its var, that is a mismatch, not an edit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/{mpa-navigation,lead-trigger,hero-small-h1,action-activation}/playwright.config.ts` and their `run.js`.
- Planned proof (read, do not run): `.claude/hooks/tests/port-contract.test.ts` (the `astro playwright configs` describe).

## 4. Change list and needed interfaces

Paths this unit owns: the four `playwright.config.ts` files only. Same one-line shape each: required-env read at top, `baseURL: <VAR_CONST>`. Keep every other config field byte-identical (launchOptions, projects, timeouts).

No shared test resource; no prerequisites.

## 5. Do-not, reasons and exceptions

- Do not touch `run.js`, spec files, or any other file — runners already allocate.
- Do not leave a `||`/`??` URL fallback — that is the criterion's exact target.
- Do not write/edit tests.
- Do not restructure configs beyond the env read.
- Conflict → mismatch with evidence; exception: revised brief from A.

Restated: exclusions stand; only a revised brief authorizes deviation.

## 6. Ordered steps

1. Read all four configs + confirm each runner exports its var. (criterion 4)
2. Edit each config: required-env const + `baseURL`. (criteria 1-3)
3. Run §7 for all four. 
4. Commit one commit.

Advisory size: 4 files, under 12 turns.

## 7. Commands

Setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` at repo root.

Per config (from repo root), substitute the path and var:

- `bun -e "await import('<abs path to playwright.config.ts>')"` with the var unset → exit non-zero, stderr contains the var name.
- `<VAR>=http://127.0.0.1:49999 bun -e "const m = await import('<abs path>'); console.log(m.default.use.baseURL)"` → prints the env URL.

## 8. Done-when, evidence and report

All eight command results pasted; one commit; return commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
