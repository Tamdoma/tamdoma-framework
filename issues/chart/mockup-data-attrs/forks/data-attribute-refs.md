# Which data-* attributes count as file references

## Question

Q1. Which attributes should the scanner read as file links? The shared mockup scanner (`.claude/skills/_shared/scripts/mockup-dependencies.ts` `mapMockupReferences`) matches `src|href|poster|action` and `srcset` with no left boundary, so every `data-<name>=` with those suffixes is read as a local file. Which attribute forms should count as file references after the fix?

### Carries

- Intake: INTAKE.md `Source: Tamdoma/tamdoma-framework#395` (reporter's patch adds `(?<![\w-])` to line 53 only).
- Opening map: `issues/chart/satellite-slugs/slots/map-merged.md` line on #395 (A,B): no fork found then.
- Locks: operator 2026-10-26 "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work." A's reading under autopilot: no live or model runs; the leaf's own deterministic tests stay (B dissent recorded in `issues/chart/lens-gallery-restyle/CHART.md`).
- Prior fix on the same scanner: commit 8ce4ac0ff (#271), one classification inside `mapMockupReferences` drives both the dependency set and import rewriting.

Q2. Should the second scanner, `localAssetRefs` in `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`, use the same attribute rule?

## Findings

Notes: [A](../slots/data-attrs-A.md), [B](../slots/data-attrs-B.md), [merged](../slots/data-attrs-merged.md), [B rebuttal](../slots/data-attrs-rebuttal-B.md).

- `mockup-dependencies.ts:53,56` match any name ending in `src|href|poster|action` and `srcset`. (A,B)
- Background video puts its file on `<video data-src>` only (`kit/video-playback.md`), and `media-intake-spine.test.ts:1048` relies on "deferred data-src via the same src= match". (A; B as R4/Q2)
- `localAssetRefs` has the same suffix defect and reads variants for `record-mockup-video.ts:1103` and `record-mockup-bundle.ts:768`, which fail on any skipped (root-absolute) ref. (B, recording callers verified by A)
- `integrations/lens/shared.ts:623,743,775` checks complete parsed names: no Lens change and no Lens seed. (B)
- Rebuttal: `(?<![\w-])` still matches after `:` or `.` (`data-widget:src`). Adopted. (B)

## Taken

A's pick under autopilot, 2026-10-26: `1a 2a`.

1a: an attribute is a file reference only when its exact name, preceded by whitespace inside a tag, is one of `src`, `href`, `poster`, `action`, `srcset`, `xlink:href`; `data-src` is a file reference only on a `<video>` element. Every other attribute, all other `data-*` included, is ignored by collection and left byte-identical by import rewriting. `navigationReference` classification and the missing/outside refusals are unchanged. Reason: exact names remove the suffix class, and the video rule keeps the framework's own background-video contract working. Rejected: 1b reporter's lookbehind patch (drops background video, still matches after `:`/`.`); 1c data-src/data-srcset/data-poster on any element (JS hooks fail again); HTML parser rewrite (B O4, work beyond the defect). `imagesrcset` loses accidental coverage; no producer emits it.

2a: both scanners read one exported attribute rule from `mockup-dependencies.ts`; each keeps its own skip and stage logic. Reason: same defect class on a variant-reading path, and one definition prevents drift. Rejected: 2b leave `localAssetRefs` (recorders keep failing on `data-href="/x/"`).

Consultant dissent: none standing.
