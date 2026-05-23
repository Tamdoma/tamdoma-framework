# Series Import Fixtures

These fixtures document the prompt-native walkthrough matrix for the complex issue-series import branch. Fixture files live in the framework checkout under `.claude/skills/_fixtures/series-import/`; the skill instructions being checked live in the global user-skill roots:

- `C:\Users\ijura\.claude\skills\`
- `C:\Users\ijura\.codex\skills\`

The walkthrough matrix has twelve confirmations: three fixtures times two consult variants times two installed agent roots.

| # | Fixture | Skill root | Variant | Expected result | Confirmation |
|---|---------|------------|---------|-----------------|--------------|
| 1 | `complex-seed/P-draft-fixture-complex.md` | `.claude/skills/` | `consult-issue` | Expected series tree; parent seed preserved. | Confirmed by instruction walkthrough. |
| 2 | `complex-seed/P-draft-fixture-complex.md` | `.claude/skills/` | `tamdoma-consult-issue` | Same tree; leaf seeds carry `## Framework Anchors` and `## Doc/Code Tensions`; `SERIES.md` has no anchors; `Grounding:` lists only `.claude/docs/reference-index.md` when that is the only doc read. | Confirmed by instruction walkthrough. |
| 3 | `ordinary-seed/P-draft-fixture-ordinary.md` | `.claude/skills/` | `consult-issue` | Existing single-issue scaffold path. | Confirmed by instruction walkthrough. |
| 4 | `ordinary-seed/P-draft-fixture-ordinary.md` | `.claude/skills/` | `tamdoma-consult-issue` | Existing single-issue scaffold path; Tamdoma footer behavior unchanged. | Confirmed by instruction walkthrough. |
| 5 | `malformed-seed/P-draft-fixture-malformed.md` | `.claude/skills/` | `consult-issue` | Structured halt names the offending field; no scaffold; parent seed unchanged. | Confirmed by instruction walkthrough. |
| 6 | `malformed-seed/P-draft-fixture-malformed.md` | `.claude/skills/` | `tamdoma-consult-issue` | Same halt; `Grounding:` remains tied to activation docs read before halt. | Confirmed by instruction walkthrough. |
| 7 | `complex-seed/P-draft-fixture-complex.md` | `.codex/skills/` | `consult-issue` | Expected series tree; parent seed preserved. | Confirmed by instruction walkthrough. |
| 8 | `complex-seed/P-draft-fixture-complex.md` | `.codex/skills/` | `tamdoma-consult-issue` | Same tree; leaf seeds carry `## Framework Anchors` and `## Doc/Code Tensions`; `SERIES.md` has no anchors; `Grounding:` lists only `.claude/docs/reference-index.md` when that is the only doc read. | Confirmed by instruction walkthrough. |
| 9 | `ordinary-seed/P-draft-fixture-ordinary.md` | `.codex/skills/` | `consult-issue` | Existing single-issue scaffold path. | Confirmed by instruction walkthrough. |
| 10 | `ordinary-seed/P-draft-fixture-ordinary.md` | `.codex/skills/` | `tamdoma-consult-issue` | Existing single-issue scaffold path; Tamdoma footer behavior unchanged. | Confirmed by instruction walkthrough. |
| 11 | `malformed-seed/P-draft-fixture-malformed.md` | `.codex/skills/` | `consult-issue` | Structured halt names the offending field; no scaffold; parent seed unchanged. | Confirmed by instruction walkthrough. |
| 12 | `malformed-seed/P-draft-fixture-malformed.md` | `.codex/skills/` | `tamdoma-consult-issue` | Same halt; `Grounding:` remains tied to activation docs read before halt. | Confirmed by instruction walkthrough. |

Worked halt example:

```text
Halt: `### Issue Series Breakdown` block missing required fields: `acceptance_independent` on phase 02. No scaffold created. Parent seed unchanged.
```
