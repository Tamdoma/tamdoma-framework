# Design: dist-root-binding

## Binding decisions, verbatim

### Canonical dist root (verifier-boundaries chart fork dist-root)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

Taken:

Operator 2026-10-06: Round 23 "1a | 2a".

Reason (operator, recommended option): one input names the built site, tied to the build that produced it, and a missing or wrong folder is a named error instead of a guess.

- inputs.dist_root everywhere built output is read. project_path stays for source and config reads.
- The build owner publishes the actual built root with a completed-build identity and expected route inventory after the build finishes (pattern-build-origin.cjs:15-21 saves only site/base today). The parent passes that exact path.
- dist-dir.js stops joining under the project (:13-15). Gate calls pass it (post-build-gate.md:178,193,196). Paragraph coverage (handoff.ts:48-58), image coverage (:151,207-227) and consent (verify-consent-lifecycle.js:37-38,207-229) read only dist_root.
- Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase, and no silent rebuild (css-output-coverage.md:42 included).
- Old direct CLI calls and fixtures migrate together. No alias.
- Negative cases: missing folder, empty folder, project root with unrelated HTML, two populated builds.

Foreclosed: dist_path name (2b); permanent alias; directory fallback; verifier-triggered rebuild.

Exclusions:
- verifier-boundaries chart fork schema-format Taken (machine plan, #169 injection, ID/token binding, plain repairs, form verdicts) is not owned here. schema-machine-plan and verifier-function-repairs own it and consume this leaf's `inputs.dist_root`.
- split-phase-gates chart fork gate-binding Taken (route binding, input validation, gate enablement) is owned by gate-route-binding and deferred-gates-enable. This leaf owns only the built-folder argument inside each dev-build-astro gate entry and inside the post-build-gate.md commands, so both callers pass `dist_root`.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secret, outside call or model stage is involved.
- Cheapest sufficient test: each verifier's own fixture run against real folder trees and a real fixture build record. No mocked filesystem.
- The guessed-path bug is a fix. Show one verifier passing on a project root with unrelated HTML before the change and stopping with the named error after.
- Negatives are the Taken list (missing, empty, project root with unrelated HTML, two populated builds) plus nonexistent path and wrong type. Each proves criterion 2.
- A nondefault output directory (Astro `outDir` changed in the fixture) runs through every built-output reader, including script execution and the architecture font check. It proves criterion 6. (B)
- Writer and checker share one rule. The build record format is defined once, written by the build integration and read by one shared reader that every verifier imports. Expected results in tests stay independent.
- Old expectations that pass `--dist-dir` names or rely on the project join are deleted with their reason, and fixtures migrate rather than gaining an alias.
- This leaf owns no stage of the schema chain spine. schema-machine-plan runs this leaf's build publication and reader as a real stage.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` and the build integration wiring that writes the completed-build record (built root, completed-build identity, route inventory, plus today's `site` and `base`). Templates that install it migrate with it.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, which becomes the shared reader for `dist_root` and the build record.
- Built-output verifiers that call it: `verify-astro-data-granularity.js`, `verify-analytics-id.js`, `verify-consent-lifecycle.js` (:37-38, 207-229), `verify-h1-meta-content.js`, `verify-markdown-leak.js`, `verify-archetype-intent.js`, `verify-schema-conformance.js`, `verify-nav-closure.js`, `verify-404.js`, `verify-sitemap.js`, `verify-page-map.js` (all under `.claude/skills/dev-build-astro/scripts/`), and their self-test fixtures.
- Built-output readers that join the folder themselves today (B): `verify-script-execution.js:284,300-305` (and its callers `dev-build-emdash/scripts/gate-script-execution.ts`, `dev-build-emdash/test/gates/script-execution-base-url.test.ts`, `test/mpa-navigation/run.js:216`), `scripts/lib/architecture/css-checks.js:226-250` (font-delivery check, called by `verify-astro-architecture.js:80`), and `prune-sitemap-noindex.js:23,94`. Each reads `dist_root` and keeps `project_path` for its source and config reads. (B)
- Argument migration is limited to built-output inputs (B). Gate entries in `verification-gates.json` that stay source-only: `verify-composition-coverage.js` (source plus composition maps) and `verify-motion-coverage.js` (reads `src/`). Mixed entries that gain `dist_root` while keeping `project_path`: `verify-astro-architecture.js` and `verify-script-execution.js`. `verify-mockup-prefix.js` (self-test over its own fixture folders) and the mockup transform (`transform-mockup-prefix.js`) are mockup tooling and out of scope. (B)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:48-58` and `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:151, 207-227`.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md:42` and every test-verify route that reads built output, which declares `dist_root` as an input.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:178, 193, 196` and the built-folder argument of each entry in `.claude/skills/dev-build-astro/verification-gates.json`.
- dev-build-emdash callers of the shared verifiers and their tests (`.claude/skills/dev-build-emdash/test/gates/`).
- The handoff input contract that carries `inputs.dist_root` from the parent to these consumers.

Literal interfaces:
- `inputs.dist_root`: absolute path of the built root, taken by the parent from the build owner's published record. It is never derived from `project_path`.
- Completed-build record: one file written by the build integration when `astro:build:done` fires. It holds at least `site`, `base`, `built_root`, a build identity and the route inventory. The plan fixes the file name and where the published pointer lives, so a later build cannot leave an earlier pointer looking current. The record also carries the build's completion time, and the shared reader exposes one function that returns the published record for a `project_path`. gate-route-binding's completion hook consumes it. (B)
- Named errors, one per case: `DIST_ROOT_MISSING` (no input), `DIST_ROOT_NOT_FOUND`, `DIST_ROOT_NOT_DIRECTORY`, `DIST_ROOT_EMPTY`, `DIST_ROOT_FOREIGN_BUILD` (no record, or a record whose identity is not the published build). Each error message carries the path received and the identity expected.

Existing helpers: `.claude/skills/_shared/libraries/tree-hash.ts` can supply the build identity. The satellite `build-record.ts` is a separate contract for satellite sites and stays unchanged.

Exclusions: schema plan reading, form-verdict changes, gate route binding and gate enablement.

Dependencies: none. gate-route-binding waits on this leaf, because its completion hook consumes the completed-build record and shared reader. It merges second and rebases its route binding onto this leaf's argument change in `verification-gates.json`. (B)
