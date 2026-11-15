# Brief: update-fixture-portability

## What

The factory-update fixture suite (`test:factory-update`) works wherever it runs. A fixture that needs a framework repo to publish from builds it through one harness helper. The helper uses shared-object clones and a release that leaves out the updater's reserved paths. A pinned old commit that is absent produces a named SKIP. The release-strip workflow check reports a SKIP in an installed consumer. The runner owns all fixture temp space and removes it.

## Why

#618 and #629: in an installed consumer, the four fixtures that clone the live tree publish a release carrying `.spec/` and `.claude/installed-release`, so the real updater correctly refuses it. They also copy a multi-GB object store into tmpfs on every run and leave it behind on failure (7.3 GB, `EDQUOT` in unrelated tests). `workflowStep` reads `.github/workflows/release-branch.yml`, which every release strips, so it crashes with ENOENT. Ten fixtures remove their temp roots only on success.

## Done-criteria

1. Consumer-shaped checkout: a framework tree at a path containing a space, one tracked `.spec/` file, tracked `.claude/installed-release`, no `.github/workflows/release-branch.yml`, one committed consumer-authored file. There, `bun run test:factory-update` exits 0. bun-pin-drop, project-wrangler, transition-single and transition-five each pass, or report a SKIP naming the absent pinned commit. In the framework main checkout all four pass with no SKIP.
2. The release each of those four fixtures publishes contains no `.spec/`, `issues/` or `.claude/installed-release` path. The set of reserved paths is one exported record in `run-factory-update.ts`, read by both the updater's reserved-path refusal and the fixture helper. The refusal's behavior is unchanged.
3. No fixture copies the live repository's object store. The fixture framework repo and its consumer clones share the source's objects, so a fixture temp root holds working trees and installs, not a copy of `.git/objects`.
4. A fixture that cannot run because a pinned commit is absent is reported by the runner as SKIP with its reason. The SKIP is counted in the run summary, separately from PASS and FAIL. Any other fixture error still reports FAIL and fails the run. In a `git clone --depth 1` of the leaf head, the runner reports SKIP for bun-pin-drop, project-wrangler, transition-single and transition-five, each naming its absent commit (no claim on that run's exit code).
5. In an installed consumer (`.claude/installed-release` present), the release-strip workflow-shape check reports a named SKIP result and does not print PASS, whether the workflow file is absent or a stale copy. In a checkout without the marker, a missing workflow, or a publish step that does not delegate to the builder, fails. The standalone builder check (a package-free repo runs the builder from the publish command) runs in both shapes.
6. Temp directories the fixtures and their child processes create through the system temp dir live under one per-run root (the persistent package cache is out of scope). That root is removed when the run ends, after passing or failing fixtures. The run's log is written outside the root and its path is printed. A root left by a run whose process no longer exists is removed when the next run starts. The root of a run still in progress is never removed by another run.
