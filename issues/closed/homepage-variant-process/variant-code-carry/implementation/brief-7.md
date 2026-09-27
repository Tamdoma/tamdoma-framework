# Brief 7: motion-vocabulary README + typed-nav runtime vars

## 1. Goal

Implement plan D12: point the motion-vocabulary README and typed-nav at runtime CSS variables.

## 2. Numbered acceptance criteria

1. `_shared/libraries/motion-vocabulary/README.md` lines 15, 21, 39, 46 name runtime CSS variables (`--motion-reveal-distance`, `--motion-stagger-step`, etc. from `pattern-motion-styles.css:2-11`), not `motion.*` tokens.
2. `typed-nav-rendering.md:46` uses `--motion-duration-fast` and `--motion-ease-out`.
3. `grep -rn "motion.stagger_step\|motion.duration_scale\|motion.easing\|motion.reveal_distance\|motion.enabled_by_default"` over this leaf's owned files returns nothing.
4. `bun run validators:verify-motion-vocabulary-fixtures`, `bun run skills:scan`, `bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` (whole, ~60 lines)
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (40-55)
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` (:2-11, variable source of truth)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Two doc edits. Runtime vars: `--motion-duration-fast`, `--motion-duration-base`, `--motion-duration-slow`, `--motion-ease-out`, `--motion-ease-in-out`, `--motion-spring`, `--motion-reveal-distance`, `--motion-stagger-step`.

## 5. Do-not, reasons and exceptions

- Do not run a repo-wide token removal: the check is leaf-scoped only. Exception: none.
- Do not touch `motion-vocabulary/index.js`: prose change only. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: leaf scope only (no repo-wide); index.js frozen (prose-only); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Edit README (criterion 1).
2. Edit typed-nav-rendering.md (criterion 2).
3. Run the leaf grep (criterion 3) + validators + scans (criterion 4) + section 7.
Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste grep output (empty) + validator/scan outputs + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
