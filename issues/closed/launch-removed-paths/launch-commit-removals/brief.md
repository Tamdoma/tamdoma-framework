# Brief: launch-commit-removals

## What
`runLaunch` (`.claude/skills/dev-build-emdash/scripts/launch-core.ts`, the conversion-receipt read at about lines 580-599) commits the conversion receipt's `removed_paths` entries that Git tracks, together with its `written_paths`, in the one scoped conversion commit it already makes through `commitExactFiles`. Untracked `removed_paths` entries, such as `dist/` build output, are left out. A converted site whose conversion deleted `src/pages/about.astro` then launches without the stale static page.

## Why
In the emdash-offer-join U7 live run 1 (2026-10-02), launch committed only `written_paths`. The deleted `src/pages/about.astro` stayed in the pushed tree and shadowed `[slug].astro`, so `GET /about` returned 200 with an empty body and first-boot failed `FIRST_BOOT_COLLECTION_DRIFT` (Tamdoma/tamdoma-framework#119). This blocks emdash-offer-join, which the operator restarts after this leaf merges.

## Done-criteria
1. A new case in `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` runs `runLaunch` with the real `commitExactFiles` and the real HEAD-membership query against a temporary Git repository as the project root. The receipt's `written_paths` include a new file. Its `removed_paths` include `src/pages/about.astro` (tracked in HEAD, deleted on disk and unstaged), `dist/about.html` (untracked and present on disk) and `dist/missing.html` (untracked and absent). The repository also has an unrelated modified tracked file. After the commit step, the HEAD tree lacks `src/pages/about.astro` and holds the written file. `dist/about.html` is not in HEAD and is still untracked, the unrelated file is still modified and uncommitted, and the run does not halt on either `dist/` entry. The case fails on the current code (before/after proof recorded in the report). (A,B)
2. A receipt whose `removed_paths` is absent, or an empty array, still commits exactly `written_paths`, as today. A receipt whose `removed_paths` is present but not an array of strings halts `LAUNCH_GUARD_FAILED` naming `removed_paths`. Both are tested in the same file.
3. The existing `launch-sequence.test.ts` cases pass, with the recorded call order unchanged.
4. Every command in `issues/config.yaml` `checks` passes.

Credentials: none. The leaf calls no outside service.
