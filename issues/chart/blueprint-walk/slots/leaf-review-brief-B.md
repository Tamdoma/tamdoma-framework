# Slot B leaf review: blueprint-walk

Read as the implementer of each leaf. Drafts live in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/bw/`: `EPIC.md`, per leaf `<leaf>/brief.md`, `design.md`, `readiness.yaml`, and per issue `<issue>/ISSUE.md`. Issue `landing-verify` holds two leaves, landing-census and landing-copy-verify. Every other issue holds one leaf of its own name.

Leaves, sources and blocked-by:
- landing-capture: no seed, blocked by nothing. Prerequisite machinery under standing design line 10.
- receiving-contract-draft: #277, blocked by nothing.
- landing-copy-sequence: #259, blocked by receiving-contract-draft, landing-capture.
- landing-census: #260, blocked by nothing.
- landing-copy-verify: #260, blocked by landing-census, landing-capture.
- landing-composition: #273, blocked by landing-census, receiving-contract-draft, landing-capture.
- producer-walk-check: no seed, blocked by receiving-contract-draft, landing-copy-sequence, landing-copy-verify, landing-composition.

The four live-run leaves link the `claude -p` launch proof recorded in `forks/landing-source.md` `## Proofs`.

Binding inputs: `issues/chart/blueprint-walk/CHART.md`, `slots/forks-merged.md`, your `slots/forks-rebuttal-B.md` (R1, R2), and the three fork files under `forks/`. The standing design is `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Check each leaf for:
1. A done-criterion that cannot be met inside the leaf's owned surfaces and dependencies, or that names a test file, assertion or test count.
2. A binding decision from the fork files, the merge or your rebuttal with no home or a wrong home.
3. A real good case whose provenance does not hold (open the cited recording's `meta.json` or README), or a synthetic case not labelled synthetic.
4. A consumer of a changed state that the design misses.
5. A criterion that needs proof machinery absent on main and not delivered by landing-capture.
6. A wrong or missing blocked-by edge, or a missing seed close path.

Return only disagreements, each with the leaf, the draft file and line, the evidence (path:line), and the exact change wanted. Say "agree" for a leaf with none. Do not edit the drafts or any repo file. Do not read `.env*` files or `.spec/orchestrator`, and pass `--exclude='.env*'` to any recursive grep.

Write the result to `issues/chart/blueprint-walk/slots/leaf-review-B.md`.
