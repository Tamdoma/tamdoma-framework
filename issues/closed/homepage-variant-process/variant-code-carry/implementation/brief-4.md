# Brief 4: motion mount check + self-test

## 1. Goal

Implement plan D7: extend `checkMotionMount` for the variant mount and extend `runMotionMountSelfTest` with both-mounts and no-variant-code fixtures.

## 2. Numbered acceptance criteria

1. `checkMotionMount` fails when `variant.css` is imported twice, when variant files exist but are not mounted, when scripts load out of manifest order; passes with both mounts present and with no variant code at all.
2. The component `.astro` `IntersectionObserver` check still fails as before.
3. `runMotionMountSelfTest` gains a both-mounts pass fixture and a no-variant-code pass fixture; `node .../verify-astro-architecture.js --self-test-motion-mount` exits 0.
4. Each new negative assertion is demonstrated red-then-green (fixture fails before the check, passes after, or a temporarily broken fixture fails).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` (whole, ~120 lines)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runMotionMountSelfTest` ~193-238)
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` (brief-3 wording for mount contract)
- Copy pattern: existing self-test `writeProject` helper and pass/fail fixture style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- motion-check.js: add variant checks. Inputs on disk: `src/styles/variant.css`, `src/styles/app.css` (single `@import "./variant.css"` inside `@layer components`), `src/scripts/variant/*`, `BaseLayout.astro` script tags in manifest order. Where no manifest exists on disk in the checked project, order is the filename/`<script>` document order vs the `_variant-code/manifest.json` when present; simplest consistent rule: if a manifest file is supplied alongside the project use it, else check that every file under `src/scripts/variant/` is referenced. Keep it small: fail on double import, on existing-but-unmounted variant files, on order mismatch vs manifest when manifest present.
- verify-astro-architecture.js: extend `writeProject` with variant files + manifest; add fixtures; keep existing fixtures green.

## 5. Do-not, reasons and exceptions

- Do not change the generic reveal assertions (import shape, lifecycle listeners, reduced-motion CSS): pinned contract. Exception: none.
- Do not add a new CLI flag: the existing `--self-test-motion-mount` covers this. Exception: none.
- Do not weaken the component-observer check. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: generic assertions frozen (pinned); no new flag (existing covers); observer check stays (no-duplicate rule); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Write the new fixtures first, watch them fail against the current check (criterion 4, red).
2. Extend motion-check.js (criteria 1, 2, green).
3. Extend runMotionMountSelfTest (criterion 3).
4. Run the self-test command + section 7.
Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste self-test output (red then green) + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
