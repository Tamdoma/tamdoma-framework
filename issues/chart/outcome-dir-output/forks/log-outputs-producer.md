# Design log outputs at the producer

## Question

1. How does the design-satellite-homepage worker get the `units[].outputs` list right? (a) a script in the design skill prints the exact lines, `manifest.json` plus every declared file joined to the design directory, and both `## Log` sections tell the worker to copy them; (b) `check-site-design.ts` prints them on exit 0, or behind a flag; (c) list only `manifest.json` and let the evaluator expand the package; (d) reword the prose.

### Carries

- Signposts (forks/signposts.md): 4a fix at the producer, remove the option or rule that makes the miss; 5a; 3a one executable contract.
- #413 K16 and K6 (`issues/chart/satellite-generated-design/forks/package-contract.md`): package files declared as outputs; one shared validator at save and build.
- forks/unit-verdict.md: a directory output now blocks with a named finding.

## Findings

- The worker hand-copies `manifest.json`'s file list into the log (`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `repairs/site-design-repair.md`, `## Log`). The prose already says "Never list the package directory" and the #875 worker listed `fonts/<family>` directories anyway (A,B,C). `issues/closed/satellite-generated-design/site-design-producer/review-B.md` F1 repaired this EISDIR once with prose (B).
- `declaredFiles` (`.claude/skills/_shared/libraries/site-design.ts`) computes the declared list (C) but returns package-relative paths and omits `manifest.json` (B M3): printed raw, no line resolves and every site design would block under forks/unit-verdict.md 1a.
- `check-site-design.ts` is the shared validator also run at build (`dev-render-satellite`, K6) (B M4) and is silent on pass, asserted by its tests (C rebuttal 4). Printing there gives it a second job; a flag adds a mode.
- Option c puts a package kind into the shared evaluator and reopens K16 (A,B).

## Charting proofs

None needed: no outside operation. `declaredFiles` existence and shape read 2026-11-24 at 5351fc6f3f.

## Taken

A's pick under full autopilot, 2026-11-24: 1a.

Reason: signpost 4a removes the hand derivation at the producer, and a script with one job keeps the shared validator unchanged (K6, silent on pass). It reuses `declaredFiles` (signpost 3a: one list, one home) and prints repo paths in the form `resolveDeclaredPath` accepts, `manifest.json` first (B M3). Rejected: 1b gives the shared gate a second job or a mode; 1c reopens K16 in the shared evaluator; 1d already failed. Cost: the worker still pastes; a late file write after the paste is caught by forks/unit-verdict.md 1a as a named missing file.

Standing consultant dissent: none.
