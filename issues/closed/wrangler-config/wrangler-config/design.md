# Design: wrangler-config

## Binding decisions, verbatim

From issues/chart/seo-audit-pipeline/forks/wrangler-config.md, Taken (A's picks under full autopilot, 2026-11-18, not operator words), with the final-shape corrections:

A's pick under full autopilot, not operator words: `1a 2a`.

- 1a. `validateWrangler` parses by extension: `.toml` with `smol-toml` `parse`, `.json` and `.jsonc` with `jsonc-parser` `parse` (trailing commas allowed, any parse error a failure). Any other extension is a report error naming the path. `smol-toml` and `jsonc-parser` are declared in `package.json` `dependencies` at the lockfile versions. `stripJsonComments` is deleted. Every read or parse failure becomes an `errors[]` entry naming the path and the parser message, so the coverage report is always written. A config with no `assets` table gets an error that names the required static-assets shape (`[assets] directory` pointing at the dist folder) as the recovery. The three existing field rules stay as they are. Decided by fewest moving parts and the engine-floor evidence. Rejected 1b (native `Bun.TOML` and `Bun.JSONC`): `Bun.JSONC` is newer than the floor, and raising the floor blocks factory updates.
- 2a. An explicit `--wrangler-config` path still wins. Without it, the verifier looks for `wrangler.json`, `wrangler.jsonc` and `wrangler.toml` in the dist folder's parent directory. None found is a recorded skip in the report, saying the static-assets shape was not checked. One found is checked. More than one is an error naming the files. `extension.yaml:66` drops the hard-coded `wrangler_config_path`. The subroutine `redirect-continuity.md` input text says so. Decided by signpost 5a: no dead end on TOML sites, and framework-built sites keep the check. Rejected 2b (remove the default only): framework-built sites would silently lose the check.
- Pitfalls removed: a crash with no report (parse failures become report errors, a done-criterion); a TOML site failing on the default path (discovery, a done-criterion run through the extension's normal invocation shape, B).
- Recorded only, not in this leaf: the `run_worker_first` array form passing (C,E), and `main` failing assets-only Workers that keep `_redirects` (D). Standing dissent: E would fix both here.

Correction 2026-11-18, A's, adopted from the final-shape check (slots/final-check-{B,C,D,E}.md), binding over 2a's wording where they differ:

- The leaf owns `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json` and adds one optional root property, `wrangler_config: { status: "checked" | "skipped", path?: string, reason?: string }`. No config found writes `status: "skipped"` with the reason, and the verdict stays PASS when the redirect evidence passes. The skip is never an `errors[]` entry (B,C,E).
- The parse result must be a plain object. `null`, an array or a scalar is a path-specific error, so the report is still written (B).
- `jsonc-parser` `parse` is called with `{ allowTrailingComma: true }` and a `ParseError[]`, and a non-empty error list is a failure. `parse` never throws (C, matching Proof P1).

From forks/signposts.md, Taken (A's picks under full autopilot, not operator words), carried to every leaf: 2a delete a check that cannot prove its claim and name what still catches the failure; 3a add a check only with an owner, the evidence it reads, a failure that matters and a recovery, reading the one source; 4a a self-test is one passing case and one failing case on the property; 5a a check runs only on evidence the site can have, and a missing artifact gets a named recovery or a recorded skip; 7a one leaf per root mechanism. Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Excluded binding decisions: forks/orphan-rule.md belongs to leaf followed-orphans, forks/ingest-runner.md belongs to leaf ingest-runner; forks/promotion-consumers.md closed #693 with no leaf.

Leaf review, 2026-11-18 (issues/chart/seo-audit-pipeline/slots/leaf-review-{B,C,D,E}.md): corrections adopted as binding and tagged by slot in the brief and the architecture below (peer findings, no new mechanism).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: a parser and report-shape change proven through the verifier's existing fixture runner (`test:redirect-continuity:fixtures`, which imports the verifier) at the real CLI and function boundary, with synthetic configs written inside the runner's temp folders. Criterion 1 is a bug fix shown failing before and passing after. Criteria 2, 3 and 5 are edge cases with one right answer written here. Criterion 4 runs the extension step's own invocation shape so the removed default is proven, not assumed. No model choice, no outside call, no live deploy or redirect rerun.

## Leaf architecture

Owned surfaces: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (`validateWrangler`, `verifyRedirectContinuity`, the CLI argument handling), `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`, `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`, `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` (input text and command), `.claude/extensions/redirect-continuity/extension.yaml` (the one input line), and `package.json` `dependencies` plus `bun.lock`.

Literal interface: `VerifyInputs.wranglerConfigPath` stays optional. `CoverageReport` gains optional `wrangler_config: { status: "checked" | "skipped"; path?: string; reason?: string }`, and the schema gains the same optional property under `additionalProperties: false`.

Changed state and its consumers:
- Report shape: `validateCoverageReport` validates every report against the schema before writing, so the schema change lands with the type. Readers of `coverage-report.json`: a grep for `classified_200_count`, `emitted_rule_count` and `excluded_200` in `.claude/**/*.ts` returns only the verifier and its fixture runner, so no other code reads the report shape (D).
- Extension default removed: `.claude/hooks/tests/pretool-skill.test.ts` and `.claude/hooks/tests/validate-handoff-schema.test.ts` treat `wrangler_config_path` as optional and pass explicit paths, which still win (D). The subroutine command today always passes `--wrangler-config`, so its text must make the flag conditional.
- Discovery directory: dist's parent. For the extension's `dist_root: website/dist` that is `website/`, where `dev-cf-workers-deploy` writes `wrangler.jsonc`.

Exclusions: the `run_worker_first` array form and the `main` false fail are recorded only (standing dissent E). `admin-client-handover` `archive.ts` is outside. Native `Bun.TOML` and `Bun.JSONC` are foreclosed by the engine floor (`package.json` `engines.bun >=1.3.4`, `admin-factory-update` `root-files.ts` refusing older Bun).

Dependencies: none.
