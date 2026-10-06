# Brief 2: row W1 — correct stale contrast ratios in wcag-contrast.md

## 1. Goal

Make every Ratio cell and pass mark in `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` equal the value computed by `contrastRatio` from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (plan D3). Change only cells that differ; the table keeps its existing precision (1 decimal, `21:1` integer).

## 2. Acceptance criteria

1. Every Ratio cell in the file's three tables equals `contrastRatio(hex(fg), hex(bg))` rounded to the cell's precision, computed with `alpha: 1` and 0-255 sRGB channels.
2. The Green 600 row's marks change to Body Text `❌ Fail`, Large Text `✅ AA` (computed 3.30:1). All other rows' pass marks stay unchanged because their thresholds do not move.
3. Only differing cells change; no reformatting, no wording changes outside the Ratio/Status cells.
4. One commit containing all edits in the file.

## 3. Read-first list

- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` (whole file, 136 lines)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` lines 186-198 (`linearChannel`, `relativeLuminance`, `contrastRatio`)
- `.claude/skills/implement-issue/ponytail.md` (skip if unreachable; rule: smallest working diff)

## 4. Change list and needed interfaces

Owned path: `.claude/skills/design-create-design-system/libraries/wcag-contrast.md`.

Interface: `contrastRatio(left: Rgba, right: Rgba): number`, `Rgba = { red: number; green: number; blue: number; alpha: number }`.

Corrections (claimed → computed, rounded to table precision):

### On White (#FFFFFF) table
| Row | Old | New | Marks |
|-----|-----|-----|-------|
| Gray 900 #171717 | 18.1:1 | 17.9:1 | unchanged |
| Gray 800 #262626 | 14.7:1 | 15.1:1 | unchanged |
| Gray 600 #525252 | 7.5:1 | 7.8:1 | unchanged |
| Gray 500 #737373 | 4.6:1 | 4.7:1 | unchanged |
| Gray 400 #a3a3a3 | 2.7:1 | 2.5:1 | unchanged |
| Blue 600 #2563eb | 4.5:1 | 5.2:1 | unchanged |
| Blue 500 #3b82f6 | 3.1:1 | 3.7:1 | unchanged |
| Green 600 #16a34a | 4.5:1 | 3.3:1 | Body ✅ AA→❌ Fail, Large ✅ AAA→✅ AA |
| Red 600 #dc2626 | 4.5:1 | 4.8:1 | unchanged |

### On Black (#000000) table
| Row | Old | New | Marks |
|-----|-----|-----|-------|
| Gray 50 #fafafa | 19.9:1 | 20.1:1 | unchanged |
| Gray 100 #f5f5f5 | 18.1:1 | 19.3:1 | unchanged |
| Gray 200 #e5e5e5 | 14.2:1 | 16.7:1 | unchanged |
| Gray 300 #d4d4d4 | 11.0:1 | 14.2:1 | unchanged |
| Gray 400 #a3a3a3 | 7.8:1 | 8.3:1 | unchanged |
| Gray 500 #737373 | 4.6:1 | 4.4:1 | unchanged |
| Gray 600 #525252 | 2.8:1 | 2.7:1 | unchanged |

### On Dark Surfaces table
| Row | Old | New | Status |
|-----|-----|-----|--------|
| White / Zinc 900 #18181b | 18.4:1 | 17.7:1 | unchanged |
| Zinc 500 #71717a / Zinc 900 | 4.1:1 | 3.7:1 | unchanged (⚠️ Large only) |
| White / Zinc 950 #09090b | 20.4:1 | 19.9:1 | unchanged |
| Zinc 400 #a1a1aa / Zinc 950 | 7.6:1 | 7.8:1 | unchanged |

Unchanged cells (do not touch): Black/White 21:1, White/Black 21:1, Gray 700 10.4:1, Zinc 400/Zinc 900 6.9:1.

## 5. Do-not, reasons and exceptions

- Do NOT change any mark whose threshold did not move, even if the new value is close to a boundary — a mark changes only when the computed value crosses the AA 4.5:1 / 3:1 lines the column header states.
- Do NOT touch sections outside the three tables (formulas, tools, palettes all stay).
- Do NOT reformat table whitespace, emoji, or headers.
- Verify each "Old" value above against the live file before editing; if any differs, recompute that row yourself with the section-6 snippet and return a mismatch listing every divergence, rather than guessing.

Restated: marks move only on a real threshold crossing, and any divergence between the brief's quoted old values and the file is a mismatch return, not an improvisation.

## 6. Ordered steps

1. Read `wcag-contrast.md` fully.
2. Run this verification snippet from the worktree root and paste output (it recomputes every row):

```
bun -e '
import { contrastRatio } from "./.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts";
function hex(h) { const n = parseInt(h.slice(1), 16); return { red: (n>>16)&255, green: (n>>8)&255, blue: n&255, alpha: 1 }; }
const rows = [["#171717","#FFFFFF"],["#262626","#FFFFFF"],["#404040","#FFFFFF"],["#525252","#FFFFFF"],["#737373","#FFFFFF"],["#a3a3a3","#FFFFFF"],["#2563eb","#FFFFFF"],["#3b82f6","#FFFFFF"],["#16a34a","#FFFFFF"],["#dc2626","#FFFFFF"],["#fafafa","#000000"],["#f5f5f5","#000000"],["#e5e5e5","#000000"],["#d4d4d4","#000000"],["#a3a3a3","#000000"],["#737373","#000000"],["#525252","#000000"],["#FFFFFF","#18181b"],["#a1a1aa","#18181b"],["#71717a","#18181b"],["#FFFFFF","#09090b"],["#a1a1aa","#09090b"]];
for (const [fg,bg] of rows) console.log(fg, "on", bg, "=", contrastRatio(hex(fg), hex(bg)).toFixed(2));
'
```

3. Apply the cell edits from section 4 (criteria 1-3).
4. Re-run the snippet and confirm each new cell value matches a rounded output; confirm Green 600's marks per criterion 2.
5. Run the command in section 7 and paste its tail.
6. Commit in one commit; message: `fix(design): correct stale WCAG contrast ratios to computed values (contrast-core.ts)` or similar naming the formula source.

Advisory size: 1 file, under ~12 turns.

## 7. Commands

`bun install` first if `node_modules` is absent, then:

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` exported in the environment.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the section-7 command passes. Report below:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
