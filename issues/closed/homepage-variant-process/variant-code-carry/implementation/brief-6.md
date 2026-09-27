# Brief 6: kit runtime fixtures + coverage self-tests

## 1. Goal

Implement plan D9: stagger and arming fixtures in both kits, exercised by the existing `test:motion-coverage` self-tests in real headless Chromium.

## 2. Numbered acceptance criteria

1. `.claude/skills/<skill>/kit/fixtures/motion-runtime/` exists in both skills with fixtures: stagger (`--motion-stagger-step: 40ms`, three elements get `--motion-delay` 0/40/80ms, one `data-delay` element keeps its own), js-disabled (all `[data-animate]` opacity 1), reduced-motion (all visible), init-failure (throw after arming leaves all visible, no `data-motion-armed` remains).
2. `verify-motion-coverage.js --self-test` and `verify-pitch-motion-coverage.js --self-test` run their kit's fixtures in headless Chromium (trace on, no video) and fail if any assertion fails; existing static pass/fail fixtures still run.
3. `bun run test:motion-coverage` exits 0.
4. Each fixture demonstrated fail-first where meaningful (e.g. stagger assertion fails against a hardcoded 100ms observer; state which were shown red).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` (selfTest block)
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js` (selfTest block)
- Both kits' `pattern-motion-observer.js` + `pattern-motion-styles.css` (brief-5 output)
- Copy pattern: `.claude/skills/dev-build-astro/test/mpa-navigation/` playwright usage; root `@playwright/test` 1.63.0 (`bun install` once if `node_modules` missing; Chromium already cached).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New fixture HTML files under both `kit/fixtures/motion-runtime/`, importing `../../pattern-motion-observer.js` (module script calling `initMotion()`) and `../../pattern-motion-styles.css` by relative path. Init-failure fixture: a module script that calls `initMotion()`, arms, then throws (simulate by throwing after init inside the test page script, or a broken observer URL variant; simplest: page script arms via real init then a test hook forces a second init with a sabotaged IntersectionObserver that throws mid-arm).
- One shared browser-runner helper (put it in dev-build-astro scripts and require it from the pitch self-test by relative path, or duplicate a tiny block; prefer one helper).
- Extend both selfTest functions: static checks first, then browser fixtures.

## 5. Do-not, reasons and exceptions

- Do not add a new package.json command: `test:motion-coverage` owns these. Exception: none.
- Do not record video: trace on, video off. Exception: none.
- Do not touch the kit observer/CSS: brief-5 owns them; if a fixture cannot pass, return a mismatch. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no new command (existing owns); no video (cost); kit files frozen (owned elsewhere); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. `bun install` at root if needed for `@playwright/test`.
2. Write build-kit fixtures + runner, run against brief-5 observer (criteria 1, 2).
3. Mirror to pitch kit (criterion 1).
4. Show at least the stagger fixture red against a sabotaged constant (criterion 4), then green.
5. Run `bun run test:motion-coverage` + section 7 (criterion 3).
Advisory size: ~8 files, under 24 turns. If clearly beyond, return a mismatch with evidence, not a hard stop.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste test:motion-coverage output + fail-first evidence + section 7 output + trace/artifact paths if written.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
