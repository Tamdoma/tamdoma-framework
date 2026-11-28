# Design: design-log-outputs

## Binding decisions, verbatim

From issues/chart/outcome-dir-output/forks/log-outputs-producer.md, `## Taken` (A's pick under full autopilot, 2026-11-24): 1a.

Reason: signpost 4a removes the hand derivation at the producer, and a script with one job keeps the shared validator unchanged (K6, silent on pass). It reuses `declaredFiles` (signpost 3a: one list, one home) and prints repo paths in the form `resolveDeclaredPath` accepts, `manifest.json` first (B M3). Rejected: 1b gives the shared gate a second job or a mode; 1c reopens K16 in the shared evaluator; 1d already failed. Cost: the worker still pastes; a late file write after the paste is caught by forks/unit-verdict.md 1a as a named missing file.

Session signposts (issues/chart/satellite-batch-state/forks/signposts.md, operator 2026-11-24): 1a one home per fact; 3a one executable contract; 4a fix at the producer; 5a a test exists only as a done-criterion's proof; 8a new walks only, no migration code.

Excluded here: how the evaluator and the completion hook treat a directory output or an unproven unit (leaf unit-verdict-blocks, forks/unit-verdict.md); `check-site-design.ts` stays unchanged and silent on pass (K6).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, interpreted for this leaf: criteria 1 to 3 are mechanical with one right answer and are proven by the script's own test on a committed site package, reading `declaredFiles` rather than a copied list; criterion 2 is the deliberate break; criterion 4 is skill prose read by the reviewing seat; no model choice, no paid or outside call, no new machinery.

## Leaf architecture

Owned surfaces: `.claude/skills/design-satellite-homepage/scripts/log-outputs.ts` (new), its test under `.claude/skills/design-satellite-homepage/test/`, `.claude/skills/design-satellite-homepage/test/package-log.test.ts` (replaced by criterion 3's proof, which proves the same result: it matches the placeholder lines this leaf removes, B F7, C 5; deleted with that reason), and the `## Log` sections of `subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md`.

Interfaces: `parseSitePackage` and `declaredFiles` from `.claude/skills/_shared/libraries/site-design.ts`, reused unchanged. Observed 2026-11-24 on `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1`: 14 package-relative entries, all regular files, `manifest.json` not among them.

Consumers: the worker's log `units[].outputs`, read by `evaluateUnits` in `.claude/skills/_shared/scripts/unit-outcomes.ts`, which resolves each line with `resolveDeclaredPath` and rebases under `manifest.output_dir` when the written form does not exist.

The worker receives `site_root` (`seo/satellite-network/<net>/<site>`, `design-prep.ts` spec emitter) and the fixed `output_dir` `05-design-system/site-design`; `outputs.deliverable_dir` carries the same design directory with a trailing slash (C 4). The script takes `site_root` like the final gate.

Open for the plan: how `site_root` maps to the path form `resolveDeclaredPath` resolves (`.spec/`-prefixed or repo-relative), proven by criterion 3.
Open for the plan: whether `vendored-skill.test.ts` pins the old `## Log` wording; any such pin is updated with the prose.
