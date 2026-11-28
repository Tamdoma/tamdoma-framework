# Seed decision: Tamdoma/tamdoma-framework#932

## Question

Tamdoma/tamdoma-framework#932, heading line `## Operator decision (Ivan Juras, 2026-11-26)`.

## Findings

Check record (door t1xr, 2026-11-26):
- Pull time 2026-11-26T09:35:39Z, captured immediately before `akrogon pull` (framework: 66 open issues pulled).
- `gh api graphql ... issue(number:932){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}` → author `ivanjuras`, `lastEditedAt` null, `totalCount` 0, created 2026-11-26T09:31:53Z.
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission` → `admin`.
- Counts: the only login reads `admin`, no body edit at or after the pull time.

## Taken

## Operator decision (Ivan Juras, 2026-11-26)

- Drop the consumer's local `admin-mini-blueprint` version and take the release's thin `admin-mini-blueprint` entry plus `admin-design-mini-blueprint`.

seed decision from Tamdoma/tamdoma-framework#932, taken at import on 2026-11-26, not asked, decided by ivanjuras

Reason: not stated. Alternatives: not stated.

## Findings against the decision

A's reading, labelled: the decision settles what the consumer (Tamdoma/yale-pest-control) keeps for this clash, so no fork asks whether the updater should ever keep or merge the consumer's version of a clashing path. It does not name the mechanism, so how the updater lets the consumer take the release version stays an open fork (forks/stop-recovery.md).
