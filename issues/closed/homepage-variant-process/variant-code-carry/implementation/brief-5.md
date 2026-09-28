# Brief 5: kit observer stagger + arming (both kits)

## 1. Goal

Implement plan D8 in both `dev-build-astro/kit` and `dev-create-pitch/kit`: stagger from computed `--motion-stagger-step`, per-element arming via `data-motion-armed`, failure cleanup.

## 2. Numbered acceptance criteria

1. Both `pattern-motion-observer.js` read the stagger from the computed `--motion-stagger-step` value; the 100ms constant is gone; `data-delay` still overrides.
2. Both observers set `data-motion-armed` per element only after runtime ready; both `pattern-motion-styles.css` hide only `[data-animate][data-motion-armed]`; on init throw the observer removes every arming it set; reduced-motion block still forces visible; JS-off leaves `opacity: 1`.
3. The two kits stay byte-identical (they are today; keep them so).
4. `bun run test:motion-coverage` and `bun run validators:verify-motion-vocabulary-fixtures` exit 0 (the contract parser must still find selector, visibleClass, delayAttribute, reducedMotionQuery in the rewritten observer).

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` + `pattern-motion-styles.css` (whole, small)
- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` `extractObserverContract` (~804-850): keep `querySelector('[data-animate]')`, `classList.add('motion-visible')`, `matchMedia('(prefers-reduced-motion: reduce)')`, and `style.setProperty('--motion-delay', ... element.dataset.delay ...)` shapes parseable.
- Copy pattern: current `normalizeDelay(element.dataset.delay, index)` call shape; keep dataset access inside the setProperty value expression.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Rewrite both `pattern-motion-observer.js` identically: computed stagger via `getComputedStyle(document.documentElement).getPropertyValue('--motion-stagger-step')` parsed to ms (fallback 0ms when unparseable, not 100); arm each element with `setAttribute('data-motion-armed','')` after observer creation; wrap init body so a throw removes all arming set so far then rethrows.
- Both `pattern-motion-styles.css`: change `[data-animate]` hiding rule to `[data-animate][data-motion-armed]`; keep everything else including reduced-motion block.

## 5. Do-not, reasons and exceptions

- Do not rename the data attributes, visible class, or CSS variables: the vocabulary contract pins them. Exception: none.
- Do not let the kits diverge: one logical runtime, two copies. Exception: none.
- Do not add a fallback stagger constant: unparseable means 0ms per brief. Exception: mismatch to B with evidence.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: names frozen (contract); kits identical (one runtime); no new constant (brief pins 0ms); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Rewrite the build observer + styles (criteria 1, 2).
2. Copy both files to the pitch kit verbatim, diff to prove identical (criterion 3).
3. Run `bun run test:motion-coverage` + `bun run validators:verify-motion-vocabulary-fixtures` (criterion 4). If the contract parser fails, adjust the observer shape until it parses; do not touch the parser.
4. Run section 7.
Advisory size: 4 files, under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste diff proof + both validator outputs + section 7 output. Browser proof of stagger/arming belongs to brief-6, not here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
