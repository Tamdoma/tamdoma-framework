# Brief: dist-root-binding

## What
dev-build-astro's build publishes the root it actually built, with a completed-build identity and the expected route inventory. The parent passes that exact path as `inputs.dist_root` to every verifier, runner and gate that reads built output. `dist-dir.js` stops joining a folder name under the project. A missing, nonexistent, wrong-type, empty or foreign folder is a named error. There is no fallback and no rebuild. Direct CLI calls, gate entries, subroutine commands and fixtures migrate in the same change, with no alias for the old form. `project_path` stays the input for source and config reads.

## Why
#166, #170 and #174 trace back to verifiers guessing the built folder (`dist-dir.js:13-15` joins `dist` under the project). They then read a stale build, the project root's unrelated HTML or nothing at all, and pass or fail on output that is not the build just produced. The build record keeps only `site` and `base` today (`pattern-build-origin.cjs:15-21`), so nothing ties a folder to its build.

## Done-criteria
1. After a real fixture build, the published build record names the built root, a completed-build identity and the route inventory, and the parent-supplied `inputs.dist_root` is the only built folder each built-output verifier, runner and gate reads.
2. Each of these stops with its own named error and no output read: a missing `dist_root` input, a nonexistent path, a file instead of a folder, an empty folder, a project root holding unrelated HTML, and a populated folder from another build while a newer build is published (two populated builds).
3. No verifier falls back to the project root, `deliverable_dir` or a previous phase's folder, and no verifier or test-verify subroutine (including `css-output-coverage.md:42`) triggers a build when the folder is wrong.
4. No framework verifier, gate entry, subroutine command or fixture still names the built folder as a project path plus a folder name, and the old `--dist-dir` form is refused rather than aliased. (A,B)
5. Source and config reads in the same verifiers still resolve from `project_path`. Mixed validators (architecture, script execution) receive both inputs, and source-only gate arguments (composition coverage, motion coverage) are unchanged. (B)
6. A fixture build with a nondefault output directory is read correctly by every built-output reader, including script execution and the architecture font-delivery check, and none of them reads the conventional folder. (B)
