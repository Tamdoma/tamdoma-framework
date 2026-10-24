# Rebuttal C: design-profiles

Disagreements only. Main 042d4644d, 2026-10-21.

## Misstated or wrongly attributed

- Pool size: the merge lists "15 (C) vs 16 (B)" as a difference. My note said at least 15, the floor set by the `package.size` enum [5, 10, 15]. 16 satisfies the floor and matches the existing 16-pair pools with one spare. No disagreement exists.
- Rotation and weights: rotation by network seed and the weights budget were questions I raised as unasked, not positions. The merge lists rotation as mine under Q3 and "two weights per family" as (A,B,C). My answers now: yes, rotate like variant pairs, so site-1 is not profile-1 in every network; yes, two weights (regular, bold), no italics.

## Disagreement with A: font storage

Keep fonts inside each frozen closure, against A's append-only shared store referenced by sha.

- A's precedent does not cover a frozen bundle reading shared files. The favicon font is consumed by current unfrozen code and verified before the bundle runs, halting on drift (`scripts/favicon-assign.ts:6,257`). It is absent from the 1.9.1 closure (no `fonts/` entry in `renderers/1.9.1/closure.json`, checked 2026-10-21). Nothing proves a frozen bundle in a consumer install can rely on a shared file that a later framework update may rename or replace.
- With a sha-checked shared store, a renamed or replaced font halts a pinned rebuild even though the recorded renderer version is intact. That breaks the Q16 promise in practice: rebuild with the recorded version should only need that version.
- The byte cost is small and mostly illusory. All 25 frozen versions together are 18M (`du` on `renderers/`, 2026-10-21), about 720K each. A subset pool (4 families, 2 weights, roughly 30K a face) adds about 240K per new freeze, and identical font files across versions are one blob in git, so repo growth is paid once, not per version. Self-containment is worth the working-tree bytes.

## Open questions raised: my answers

- Palette source: the profile owns colour relationships and a hue band; the persona seed picks the hue inside that band and the existing solver stamps contrast, so acceptance captures stay meaningful without fixing one palette per profile.
- Who accepts the pool as finished: the operator, per profile, from its acceptance captures when it enters the pool, before any review enforcement points at it.
- Weights per family: regular and bold only; italics synthesized or omitted until a profile proves it needs a real italic file.

## Where slots differ: my answers

- Font storage: inside each closure (C), for the evidence above.
- Pool size: 16 accepted; 15 was a floor, not a rival pick.
