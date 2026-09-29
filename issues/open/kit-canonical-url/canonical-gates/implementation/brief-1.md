# Brief U1: build origin record (canonical-gates)

## 1. Goal

Implement plan D1 plus checklist items 1-2: new kit file `kit/pattern-build-origin.cjs` exporting the `build-origin` integration, wired into `kit/pattern-astro-config-template.mjs`. All paths below are under `.claude/skills/dev-build-astro/` in your worktree.

## 2. Numbered acceptance criteria

AC-U1.1: `kit/pattern-build-origin.cjs` exports `{ name: 'build-origin', hooks: { 'astro:config:done': fn, 'astro:build:done': fn } }`. The config hook stores `String(config.site)` and `String(config.base)` in module state. The build hook receives `{ dir }` and writes `<dir>/.build-origin.json` containing exactly `{"site": "...", "base": "..."}` plus a trailing newline. No dependencies beyond `node:fs`/`node:path`.
AC-U1.2: Hook names confirmed against the installed astro@7.3.3 hook types in `test/mpa-navigation/node_modules/astro/` after install; the type evidence is pasted in your report. Fallback to reading the `config` param of `astro:config:setup` (without calling `updateConfig`) only when `astro:config:done` is absent from the installed types.
AC-U1.3: `kit/pattern-astro-config-template.mjs` imports the sibling file and registers the integration, mirroring the existing `sitemap-finalizer` block shape.
AC-U1.4: Red/green from a temp script under `os.tmpdir` (deleted after the run) that requires the module, invokes the two hooks with a fake config and a tmp dir, and asserts the record bytes. Red before the file exists (`MODULE_NOT_FOUND`), green after; both outputs pasted.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` (the cjs kit-file pattern to copy: requires, exports shape, zero deps)
- `.claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs` (consumer-side shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Prerequisite chunks: none. First-wave unit.
- Owned paths: `kit/pattern-build-origin.cjs` (new), `kit/pattern-astro-config-template.mjs` (import plus integration block only).
- Produced interface, consumed by U5 after landing: record file `dist/.build-origin.json`, JSON shape `{"site": string, "base": string}`.
- Shared test resource: none; the temp check leaves nothing behind.

## 5. Do-not, reasons and exceptions

- Do not touch `pattern-sitemap-finalizer.cjs`, `pattern-site-url.cjs`, or any verifier. Reason: Checks 26/27 enforce byte parity on those files and U2 owns verifiers; one owner per file avoids conflicting picks.
- Do not add an architecture check for the new file. Reason: plan D1 locked the missing-record finding as the enforcement.
- Do not change hook semantics: no `updateConfig` call, no sitemap mutation. Reason: minimal diff.
- On a scope or interface conflict, return a mismatch with evidence instead of changing scope. The exception is a revised brief from B authorizing that change.
- Restated: reasons keep ownership single and the diff minimal; the only exception path is a revised brief.

## 6. Ordered steps

1. Run `bun install` at the worktree root, then in `test/mpa-navigation`, and grep the installed astro types for the config hook name (AC-U1.2).
2. Write the temp hook-simulation script; run it against the missing module for red evidence (AC-U1.4).
3. Write `kit/pattern-build-origin.cjs`; rerun the temp script for green (AC-U1.1, AC-U1.4); delete the temp script.
4. Edit the config template (AC-U1.3); `node --check` both touched files.
5. Run the section 7 command; commit only the two owned paths.

Advisory size: 2 files, under 12 turns.

## 7. Commands

From the worktree root, with this exact base (the resolved `test_changed`; do not run the full suite):

```bash
AKROGON_BASE=17c2d82de9db17824adeaa42f7c846a21c4862bb : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC-U1.1 through AC-U1.4 hold, section 7 is green, and only the owned paths are committed. Paste the hook-type evidence, the red/green outputs, and the section 7 output. Full log to `/tmp/canonical-gates-u1.log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
