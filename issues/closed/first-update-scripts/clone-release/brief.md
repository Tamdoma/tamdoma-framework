# Brief: clone-release

## What

The install page tells a new project to clone the `release` branch, remove the cloned `origin`, name the branch main and install. It says that `main` is the framework's development tree and never goes into a project. The two troubleshooting entries that tell people to `git pull` main name `/admin-factory-update` instead. No code changes.

## Why

Tamdoma/tamdoma-framework#1074. The page clones `main`, so a new project starts with 153 scripts the release drops, and the first update leaves them in `package.json`. `framework:verify:cheap` then fails in a fresh project. The same start also leaves 8663 of the framework's own `issues/` files in the project. The release branch holds none of this.

## Done-criteria

1. The install block of `.claude/docs/getting-started.md`, run exactly as written, followed by `bun run framework:update`, gives a project whose `package.json` has no script the release lacks. The update exits 0 and a second one reports nothing to do. The local branch is main, and the only remote is `tamdomasource` with its push block. On the base revision the same run leaves 153 such scripts.
2. The install section says which branch is the published framework, that the framework's `main` never goes into a project, what the first `/admin-factory-update` does, and that `origin` is free for the project's own repository. Nothing on the page still describes an `origin` that points at the framework or a remote that needs repair.
3. In `.claude/docs/troubleshooting.md`, "No blueprints available" and "How do I update the framework?" name `/admin-factory-update`, and no entry tells the reader to run `git pull`.
