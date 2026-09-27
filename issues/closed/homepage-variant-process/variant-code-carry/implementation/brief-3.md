# Brief 3: build-side docs (mount guide, phases, gates)

## 1. Goal

Implement plan D6 (build mounts carried code) and D11 (verification-gates drift definition + parity gate).

## 2. Numbered acceptance criteria

1. `motion-mount-guide.md` documents the variant mount: `_variant-code/styles/` to `src/styles/variant.css` imported once from `app.css` inside `@layer components`; `_variant-code/scripts/` to `src/scripts/variant/` loaded from `BaseLayout.astro` in manifest order with kind kept; deps before users; init on load + `pageshow` restore, cleanup on `pagehide`; empty manifest generates no variant files.
2. Build `whole-skill-default.md` Phase 5 items (755, 761) and component rules 804-810 carry the same mount.
3. `verification-gates.md` 141 and 426 treat styling drift as drift from Tailwind classes or carried CSS, whichever the library uses.
4. `verification-gates.md` near 227 runs `verify-variant-parity.ts` on the real build and blocks on non-zero exit.
5. `bun run skills:scan` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` (whole)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (745-770, 795-815)
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` (130-150, 215-240, 415-435)
- Copy pattern: existing MPA lifecycle snippet in motion-mount-guide.md.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Three doc edits per criteria 1-4. CLI spelling (owned by brief-8, pinned by design): `verify-variant-parity.ts --variant <html> --dist <dir> --code <manifest.json> --record <json> --out <dir>`. Targets: `src/styles/variant.css`, `src/scripts/variant/`.

## 5. Do-not, reasons and exceptions

- Do not write the parity script or motion-check code: later briefs own them. Exception: none.
- Do not change the generic reveal mount (motion.css/motion-observer.js): it stays as-is beside the variant mount. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: docs only (code has owners); generic mount frozen (parallel mounts coexist); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Edit motion-mount-guide.md (criterion 1).
2. Edit build whole-skill-default.md (criterion 2).
3. Edit verification-gates.md (criteria 3, 4).
4. Run `bun run skills:scan`, `bun run contracts:verify` (criterion 5).
Advisory size: 3 files, under 14 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste skills:scan + contracts:verify + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
