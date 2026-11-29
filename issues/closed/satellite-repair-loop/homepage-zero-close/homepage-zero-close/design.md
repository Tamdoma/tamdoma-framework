# Design: homepage-zero-close

## Binding decisions, verbatim

### Homepage design zero-work close (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/homepage-zero-close.md, `## Taken` and chosen option)

- 1a (recommended) One close command for every entry: `advance-phase --from network-homepage-design --manifest ...`. SKILL.md step 7 loses its enter-blueprint branch. Done when a re-entry after a rewind with nothing owed leaves `units: []` and closes through advance-phase, proven red-first by a fixture; the plan finds and fixes the cause the fixture shows.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a (delete the bypass, one close path) and 6a (prove the reported sequence red first). Rejected 1b: anchors the plan on a cause the evidence contradicts. Rejected 1c: adds routing. Standing dissent: C wanted the guard locked (map-rebuttal-C.md F5). Binding: the pooled-only shortcut in run-satellite-live-replay.ts (replay-no-design.test.ts) is excluded; it skips design-prep on legacy fixtures and is not this route.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one close path, delete the bypass. 6a: reproduce the reported sequence before fixing.
- Exclusion: 5a, 7a (no outside calls, no recorded model text).

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: a bug whose cause is not yet proven: the done-criterion is the reported sequence, red first, at the real boundary (prep plus advance-phase), and the fix lands where the reproduction points. No new machinery: the existing design-prep test harness.

## Leaf architecture

- Owned: `.claude/skills/design-satellite-homepage/SKILL.md` step 7, `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (manifest rewrite on entry), `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`; and only if the reproduction points there, `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/rewind-phase.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (C).
- Consumers: `advance-phase.ts` `checkManifestRule` (zero-unit manifests skip the admitted-record rule), `design-prep.ts` same-entry detection (`phase_entered_at` compare against the effective phase snapshot), `rewind-phase.ts` and the hook-state checkpoint entry stamps.
- Open for the plan: why the reported manifest kept the earlier entry's numeric `phase_entered_at` across rewind, photo gate and re-entry (C's candidates: missing phase check and `null === null` in the same-entry compare; B: the reported stamp was numeric, which the null case does not fit).
- Exclusions: `run-satellite-live-replay.ts` pooled shortcut and `replay-no-design.test.ts`; manifests already stuck on consumer networks (signposts 4a).
