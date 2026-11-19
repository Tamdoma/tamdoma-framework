# Review A: mockup-content-closes

- Base: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`. Reviewed head: `80507d9dd48bd7e32918dc85648e6413f9d73787`.
- Verdict: **nits**

## Verification evidence

- Criterion 1: `check criterion-1: 0 .../implementation/check-criterion-1-1795064385105-3903043.log` ran on the reviewed head with 76 pass and 0 fail. The tests last changed in the test commit `6024c25c7`, and `git diff 6024c25c7..HEAD -- integrations/tests` is empty, so this run proves the current cases. The red run on base is recorded in plan.md.
- `akrogon verify` on `80507d9dd`: green. Its `cheap` check includes `fingerprint:typecheck`, and `tsconfig.fingerprint.json` includes all four changed code files, so the new types are typechecked. A spot run I made also passed: `check a-review-tsc-lens: 0 .../implementation/check-a-review-tsc-lens-1795064507613-4049765.log`.
- No grants. No paid or live operation ran, so there are no count lines to audit.

## Criteria

1. Criterion 1 holds by test. I traced D1 to D7 in the diff:
   - Routing sends a path to `content` only when all three hold: a content root is supplied, the disposition is `applied_content`, and the path is not rendered. This keeps `applied_design` assets on the deliverable root.
   - Containment is per root, using realpath and a prefix check against that root.
   - The observed map is keyed by root, then by path.
   - The mockup-shape refusal runs before any read and names `--content-dir`.
   - The per-root present rule applies only when the located paths span two roots, so single-root wording and behavior are unchanged.
   - Absolute paths and `..` are still refused by the parser.
2. Criterion 2 holds by reading:
   - The four blueprints' `route: resolve` dispatch sentences each name `content_dir` as "the folder refine received as `content_path`". `content_path` is a folder: refine reads `content_path/manifest.yaml`.
   - The schema adds an optional `inputs.content_dir`.
   - `resolve.md` and `verify-closures.md` declare `content_dir` in their own frontmatter, pass `--content-dir` when it is set, and state the D8 remedy.
   - plan.md and report.md list the four known limits from design decision 6.

## Docs

- `integrations/lens/README.md` now lists the flag in the usage lines and explains the refusal under Write Guard.
- `dev-lens-connector/SKILL.md` describes routes, not flags, so it stays accurate.
- No blueprint dispatches `route: verify-closures`. It runs only on operator request, so the new halt on a mockup entry without `content_dir` cannot fire from a blueprint walk.
- No other doc describes the resolve or verify-closures flags.
- The diff has no `AREA.md`.

## Findings

No Fixes.

### Nits

- N1. `loadObservedContent` uses two non-null assertions: `observed.get(location.root)!` and `roots.content!`. They hold because `locateEvidencePaths` returns `content` only when a content root is supplied. Biome warns on them, and warnings are allowed. Deferred because nothing fails today. A Fix would need a caller that passes `contentRootSupplied` without a content root, and none exists.
- N2. `AuthorizedClosureProof.verifiedPaths` stays an unqualified `string[]`. When the same relative path is used under both roots, the proof record lists it twice and does not say which root each copy came from. Deferred because no consumer reads roots from `verifiedPaths`, and plan D7 kept the shape. A Fix would need a consumer that keys on `verifiedPaths` per root.
- N3. `verify-closures` halts the whole read-only audit when any resolved mockup content entry lacks `--content-dir`. It does not list that entry as unsubstantiated. This matches plan D5 and the connector doc. Deferred because it is the planned loud refusal. A Fix would need an operator run where a partial audit was required.

## Lesson

A's brief-3 command had no `./` before its path, so bun read it as a name filter and the run exited 1 with no tests. This matches the active lesson at `learnings/LESSONS.md:61`, so I appended the case to `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` and added no new line. The lesson is checkable and had no report link, so I filed https://github.com/Tamdoma/tamdoma-framework/issues/723 and linked it in the history file. The operator needs to commit both learnings edits.
