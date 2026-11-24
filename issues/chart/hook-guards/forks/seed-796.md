# Seed decision #796

## Question

Tamdoma/tamdoma-framework#796: Checkpoint approval is a word match on the whole prompt (A/APPROVE), so an "approve" meant for something else clears the open checkpoint and advances the blueprint

Heading: `## Operator decision (Ivan Juras, 2026-11-21)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-21)

- Checkpoint approval no longer depends on a fixed letter or word. The deterministic approval ceremony (the `A` / `APPROVE` match and the A/B/C/D option menu it serves) is removed.
- Any word of approval counts. It is enough that the agent recognizes the operator approved.
- Approval is still required at every checkpoint. Only the ceremony goes.
- This applies across the framework.

Not in scope: changing this on the Buffalo Exterminators project. It is for future projects.

seed decision from Tamdoma/tamdoma-framework#796, taken at import on 2026-11-22, not asked, decided by ivanjuras
