# Chart: photo-use-rule

## Destination

Satellite photos show no object in an impossible use: the photo relevance rule names wrong use of a possible object (a capped needle at the lip, paper overhanging a clipboard, an upside-down clipboard) so the photo gate and rendered review refuse it (#1009). From the shared map, issues/chart/walk-exits/slots/map-merged.md.

Route: lifecycle

## Forks taken

- [Wrong-use photo rule](forks/wrong-use-rule.md): 1a 2a 3a 4a (A's picks)

## Open forks

none

## Fog

none

## Off route

- No change to photo-generate.ts: the reported photos are not its output; their origin is unrecorded (fork Q3).
- The face rule covers only files named in photo-generation.json, so a face in a photo with no generation record is not checked (B X1). Outside #1009, recorded only; no seed filed under autopilot.
- The upside-down clipboard is not caught by the production judge under any wording tried. No text or crop option removed it (fork Findings). The human gate stays the catch for this case.

## Pending steps

none

## Mode record

- mode 2026-12-03T10:41:22Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e5ee056e-4f44-447d-b202-8e5f2c513292.jsonl: handover 2026-12-03T10:41:22Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-use-rule/door-reset.log: handed photo-use-rule (#1009); consultants B t4w1 (claude claude-fable-5-2 medium), C t4w2 (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide: "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."
- mode 2026-12-03T10:42:04Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: continue full autopilot (handover 2026-12-03T10:41:22Z)

## Autopilot

- switch-on: issues/chart/walk-exits/INTAKE.md `## Source: operator 2026-12-03 chart-issues door message` (copied verbatim into this INTAKE.md)
- signposts: A (original in issues/chart/walk-exits/forks/signposts.md)
- consultant: B t4w4 (claude claude-fable-5-2 medium) and C t4w5 (agy gemini-4-neon-high high), restarted on entry from t4w1 and t4w2
- route: lifecycle
- handed off: photo-wrong-use (#1009) under issues/open/photo-use-rule
- usage: chart photo-use-rule - operator wait 20.2 min, operator turns 1; A=70143, B=31379, C=unmeasured output
- friction: A's nested `claude -p` judge launch was denied by the harness auto-mode classifier on 2026-12-03; the measurement moved to Agent-tool subagents. A's first judge runs used file names that named the answer; rerun with neutral names.

## Left open

- none

Handed off 2026-12-03
