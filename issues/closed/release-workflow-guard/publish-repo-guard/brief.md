# Brief: publish-repo-guard

## What

The `publish` job in `.github/workflows/release-branch.yml` gets a job-level condition so it starts only when the repository is `Tamdoma/tamdoma-framework`. In any other repository the whole job is skipped.

## Why

Tamdoma/tamdoma-framework#1067. A consumer installed by cloning main keeps this workflow. Pushing its main to GitHub would run the framework's release build there with write access and push a `release` branch to the consumer's own repository.

## Done-criteria

1. The `publish` job carries the condition `github.repository == 'Tamdoma/tamdoma-framework'`, so no step of it starts in another repository, including one with the same owner or the same name.
2. The existing check of the live release workflow fails when that condition is missing or names another repository, and passes with it.
