# Seed decision #937

## Question

Tamdoma/tamdoma-framework#937, heading line `## Operator decision (Ivan Juras, 2026-11-27)`

## Findings

- Pull start 2026-11-27T15:08:04Z (`akrogon pull` at /home/ivan/Work/infra/tamdoma/framework: "framework: 70 open issues pulled").
- `gh api graphql ... issue(number:937){author{login} lastEditedAt userContentEdits(first:50){...}}`: author `ivanjuras`, `lastEditedAt` null, `totalCount` 0.
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`: `admin`.

## Taken

## Operator decision (Ivan Juras, 2026-11-27)

- The mini-blueprint skill is `admin-mini-blueprint`. It is the one skill.
- `admin-design-mini-blueprint` is removed. Its planning folds into `admin-mini-blueprint`.

Operator's words: "the skill is admin-mini-blueprint. This other one (admin-design-mini-blueprint) is a leftover from before the update a week ago. We need to get rid of it."

seed decision from Tamdoma/tamdoma-framework#937, taken at import on 2026-11-27, not asked, decided by ivanjuras
