# In what order does the lane flip happen?

## Question
One atomic cutover (delete the Agent lane and flip every skill in one leaf) or staged (injection first while `context: fork` stays inert, then flip, then batch skills, then teardown)?

### Carries
- Seed guideline: port authority to the Skill lane before removing it from the Agent lane.

## Findings
- (B, DB2/P2) Flipping before `!` injection exists gives forked workers no libraries: the `.libraries.md` sidecar is published only by library-injection.ts:323 (`tools: ['Agent']`) and SubagentStart fires only for Agent spawns.
- (B, P6) Skill frontmatter is snapshotted at session start, so a leaf cannot verify its own frontmatter edits in the session that made them. Verification needs a fresh session or a script that reads the files.
- (both) hooks:selftest is a `&&` chain. Each leaf must leave it green, so a half-deleted lane cannot be an intermediate merge state.
- (A) The website repo did the flip live in one day, but only for 4 batch phases, not 69 skills.

## Resolution
Operator 2026-09-12: "3a | 4a". Staged: injection first while `context: fork` stays inert, then flip, then batch skills, then teardown. Every leaf leaves hooks:selftest, hooks:parity and contracts:verify green (Q38a). Skill-frontmatter leaves ship a script check and one operator smoke dispatch in a fresh session, recorded in the leaf. Foreclosed: atomic cutover; script-only verification.
