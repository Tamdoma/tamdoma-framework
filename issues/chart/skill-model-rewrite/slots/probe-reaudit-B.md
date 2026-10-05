# Slot B: repaired probe re-audit

Checked all 36 earlier findings and all 79 hunks across 28 files against HEAD `debdc6494`. Patch reconstruction matches the read-only repair worktree. No disagreement with the listed F1–F30/F35–F40 restorations. Remaining disagreements follow.

Skill paths below are relative to `.claude/skills/arch-create-ia/`. Before means HEAD, after means the repair worktree. `P` means `slots/probe-repair.patch`.

1. **F41 Lost example, K1.** `subroutines/mapping/plb-locations.md`, before:32–43, after:30. Hunk `@@ -23,47 +23,15 @@` (`P:3754`). The tree illustrated Category A → Services 1/2, B → 3, C → 4/5. “Services Hub → Category → Service” preserves levels but loses the worked branching example. Rule 1a includes examples. Keep the allocation in one sentence. The separate pillar/spoke placeholder sketch repeats relationships retained in `libraries/content-hub-guide.md:3`, so that deletion is acceptable.

2. **F42 Lost data key, K2.** `libraries/product-page-guide.md`, before:176–212, after:63–68. Hunk `@@ -31,272 +22,67 @@` (`P:2653–2685`). The schema table retains types and restored example values, but deletes the literal `@type` key for Product, Brand, Offer, AggregateRating, Review, Person and Rating. It occurs nowhere in the repaired skill. A data key is information, not JSON punctuation. State that the Type column and nested type names are `@type` values. My earlier audit missed this omission.

3. **F43 Meaning changed: industry link recommendation.** `subroutines/mapping/industry-verticals.md`, before:92–96, after:62 (`P:3710–3715`). “Each industry page should link to” becomes “Each industry page links to” 2–4 solutions, 1–3 case studies, related resources and adjacent industries. This turns advice into an unconditional prescription, including case studies despite the retained availability exception at after:43,77. Keep “should”.

4. **F44 Meaning changed: sibling-link force.** `subroutines/mapping/content-hub.md`, before:71, after:39–43 (`P:3526–3535`). “Spokes can cross-link” and related spokes “should link” become unqualified cross-linking under “must follow”. Preserve the permission/recommendation. The library still permits sibling links at `libraries/content-hub-guide.md:19`, so the stronger subroutine also creates a disagreement between loaded instructions.

5. **F45 Measurement baseline mixes line endings.** `probe-repair-C.md:9–18`: the whole-skill total reproduces exactly, **173,591 → 147,331 = 15.1%**. The reported route lengths also reproduce using the current checkout before and the repair worktree after. However, checkout documents contain CRLF while Git HEAD and the repair use LF. This explains all four unexplained HEAD increases. Using Git HEAD text consistently gives:

| Route | HEAD, LF | Repaired, LF | Cut |
|---|---:|---:|---:|
| default | 36,670 | 30,863 | 15.8% |
| ecommerce | 65,908 | 54,143 | 17.9% |
| national-brand | 69,756 | 58,468 | 16.2% |
| targeted | 61,588 | 49,087 | 20.3% |

Measured JavaScript `.length` using HEAD's `buildContext` renderer with read-only file readers and an in-memory `{"objective":"measure"}` handoff. The reported route savings include removal of carriage returns. Use LF consistently for comparison. No tests or model sessions were run.
