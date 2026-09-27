# Effort enforcement, slot A

## Findings
- The framework ships to partner machines, where env vars, `maxEffortLevel` or org caps can silently change every pin. Background forks clamp silently.
- Frontmatter is the one place a skill's tier lives. A second table file would duplicate it.

## N1
- A (recommended): contracts-verify requires every live skill to pin `model: claude-opus-5-5` and an effort in {low, medium, high}. No xhigh/max. Slots must equal every `batch:` worker's pin. The satellite generator's API model and effort come from one constant that the check reads. Frontmatter stays the only tier table.
- B: add a separate tier table file and check frontmatter against it. Easier to review in one place, but two sources of truth.

## N2
- A (recommended): the orchestrator preflight stops a lifecycle run when `CLAUDE_CODE_EFFORT_LEVEL` is set or a readable `maxEffortLevel` is below high, naming the value and the file. Org caps can't be read locally, so they are documented as a known limit.
- B: warn only and let the run continue. Runs never block, but skills can run at the wrong tier without anyone noticing.

## N3
- A (recommended): the model is proven from the fork's transcript (the model recorded on its replies). Effort is proven by the one scratch run from slot-execution and by W4 paired checks, since docs show effort only in the header and `/status`.
- B: add a hook that records model and effort per fork on every run. Only if the host exposes effort to hooks, which is unverified.
