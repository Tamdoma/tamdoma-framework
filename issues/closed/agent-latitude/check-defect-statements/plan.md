# Plan: check-defect-statements

Debate: no. Synthesized by A from brief.md, design.md and the live checkout at 26184ca0c (AKROGON_BASE 4eb9edec6).

## Decisions

- D1. Statement form. Plain sentences in the place the check already lives: what goes wrong without the check ("Prevents ...") and one valid case it must let through ("Accepts ..."). The leading words are a habit, not a grammar. Nothing parses them and no check looks for them (check retirement 1.3, 1b foreclosed).
- D2. Enforcement rules. The statement goes in each rule file's header comment, for the 10 files in `.claude/hooks/infrastructure/enforcement/rules/` other than `pending-log-read.ts`. When a rule refuses several distinct cases, each case gets its own Prevents/Accepts pair in the same header. `handoff-schema.ts` gets one statement that covers the validator's individual codes (design exclusion).
- D3. Non-engine block sites. A comment sits directly above each refusal in `runAdmission` and `main` (`.claude/hooks/pretool/pretool-skill.ts`), `main` (`pretool-read.ts`, `pretool-bash-lease.ts`) and `preWriteValidation` (`.claude/hooks/index.ts`). Invalid hook input counts as one check per file, and the fail-closed error exit counts as one check per file.
- D4. Gate entries (answers the design's open question). The statement is appended to the existing `description` string of each of the 38 blocking entries, and no new field is added. Evidence: neither loader rejects an extra key (`contracts-verify.ts` `checkVerificationGatesFile` and `run-gates.ts` `parseGates` read only named fields), and no schema file exists for `verification-gates-v1`. `description` is still preferred because it keeps one prose field per entry and adds no shape for a future strict schema to reject. Non-blocking entries are left alone.
- D5. Finding kinds. A comment sits beside each of the 23 members of `CoverageFindingKind` in `.claude/hooks/infrastructure/phase-contracts-coverage.ts`. No emit site is touched.
- D6. Repository-invariant tests (answers the design's open question). A repository invariant is a check in the `cheap` command (`framework:verify:cheap`) that fails on a property of the repository tree rather than on product behavior. Toolchain gates (`hooks:typecheck*`, `skills:typecheck`, `fingerprint:typecheck`, biome `lint`) are compilers and third-party rule sets. They are not tests and are out of scope. The python fixture verifiers and `disavow-build.test.ts` test product behavior and are out of scope. The set:
  - Landed in 26184ca0c (test name, comment above the case):
    - `.claude/hooks/tests/backlink-audit-spine.test.ts`: the 16 recording and doc cases that carry a statement, from "meta.json records source, revision, date, model, effort and the capture command" through "the fixture-only verifier and its fixture tree are deleted".
    - `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`: "the live skill tree pairs every mapped source with a writer declaration" and "smoke-promotion.ts is deleted and its package lane replaced".
    - `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`: "adoption: every .claude chromium.launch is wrapped, every playwright config tags launchOptions, the leaf is wired".
    - `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`: the `DOC_CONTRACTS` loop.
  - Remaining (statement in the script's header comment, one pair per distinct refusal): `.claude/hooks/scripts/verify-bun-pin.ts`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`.
  - The blocking contracts-verify checks that are not coverage kinds, as counted by `toExitCode`: skill-dependencies staleness, log-facts staleness, `collectHandoffInputDeclarations`, `collectLiveSingularSubroutineReferences`, `collectSkillFrontmatterFindings`, `collectVerificationGateFindings` and `collectEffortOracleFindings`. Each gets a statement in a header comment on its function in `.claude/workflow/scripts/contracts-verify.ts`. `subroutineWarnings` does not set the exit code and is out of scope.
- D7. No recorded defect. When an implementer cannot name a real outcome, the check is left unedited and goes into its unit report: location, plus what it refuses today. A gathers these under "no recorded defect" in the implementation report (criterion 2).
- D8. No test is added. Criteria 1 and 2 are judged by review against the report (design, standing interpretation). Criterion 3 is proven by the existing `cheap` checks and the diff-shape commands below. No new proof machinery is needed.
- D9. Protection checks (identity, target, approval, secrets, destructive or public effects) are described by the behavior they guard. They carry no category word or marker.

## Read first

- `brief.md`, `design.md` (this folder)
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/hooks/types/index.ts` (`Rule`)
- `learnings/LESSONS.md`: the 2026-10-07 checksum lesson. If any generated hash covers an edited file, regenerate it after the final edit.
- Commit 26184ca0c is the style reference for statement wording.

## Interfaces

None changed. JSON keys, rule objects, the `CoverageFindingKind` members, and emitted messages and output stay byte-identical outside comments and the `description` strings.

## Units and waves

Each unit writes a unit report: one row per check with location, statement, and any "no recorded defect" entries.

Wave 1 (disjoint paths, no shared test resource, no prerequisites):
- U1 Enforcement rules. Owns the 10 rule files under `.claude/hooks/infrastructure/enforcement/rules/` (D2).
- U2 Non-engine block sites. Owns `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/pretool/pretool-bash-lease.ts`, `.claude/hooks/index.ts` (D3).
- U3 Gate entries. Owns `.claude/skills/{dev-build-astro,dev-build-emdash,dev-create-pitch,arch-create-analytics-config,design-create-design-system}/verification-gates.json` (D4).

Wave 2 (disjoint from wave 1, placed second only because of the 3-per-wave limit):
- U4 Finding kinds and contracts-verify blocking checks. Owns `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts` (D5, D6).
- U5 Repository-invariant scripts. Owns the six scripts in D6. The test-file part landed in 26184ca0c.

Wave 3:
- U6 Implementation report (A). Owns `implementation/report.md` under this leaf folder. Needs U1–U5. It merges every unit's list grouped by the brief's five places and adds the "no recorded defect" section (criteria 1, 2).

Docs: no agent or human doc is affected. The statements live in the checks themselves, and no doc describes their format.

## Criteria and evidence

| Criterion | Boundary and observation | Product failure caught | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Review reads `implementation/report.md` against the diff. Before: rule headers, gate descriptions and kinds name only what they verify. After: each listed check names a prevented outcome and an accepted variation. | A check that a reviewer cannot judge for retirement, or a vague "prevents problems" statement | review (no command, D8) | minutes | any statement edit |
| 2 | The report's "no recorded defect" section lists each check with its location and what it refuses | An unnameable check silently dropped or invented | review | minutes | any unit report change |
| 3a | The TS diff has comment lines only | A rule condition, refusal, finding trigger or assertion changed | `akrogon run-check --name c3-comment-only -- sh -c "git --no-pager diff 4eb9edec6 -U0 -- '*.ts' \| grep '^[+-]' \| grep -v '^\(+++\|---\)' \| grep -v '^[+-][[:space:]]*\(//\|\*\|/\*\|\$\)'; test \$? -eq 1"` | seconds | any `.ts` edit |
| 3b | Every gate file differs from base only in `description` | A gate command, argument, route, timeout or blocking flag changed | `akrogon run-check --name c3-gates-shape -- bash -c 'for f in $(git diff --name-only 4eb9edec6 -- "*verification-gates.json"); do diff <(git show 4eb9edec6:$f \| jq "del(.gates[].description)") <(jq "del(.gates[].description)" $f) \|\| exit 1; done'` | seconds | any gate edit |
| 3c | Every live gate file still loads: contracts-verify parses each `verification-gates.json` and checks its routes. The full cheap check also covers typecheck and the existing tests. | A gate file that no longer parses or loads | `cheap` command from config (`akrogon run-check --name cheap ...`) | minutes | any edit |

3a baseline at 26184ca0c: `check c3-comment-only: 0 .../implementation/check-c3-comment-only-1792159244510-1667207.log`. The landed test-file statements are comment-only.

No planned test needs a red run. No test is added (D8).

## Credentials and blockers

The design names no credential. `akrogon status check-defect-statements` shows no `Missing:` lines. There are no blockers.

## Open limitation

The statement wording is checked only by review, by design. A later edit can remove a statement without any check failing.

## Implementation notes

2026-10-16 B check.repair: include the live-doc, kit-index and fixture-integrity repository checks inside the two mixed Python verifiers, as brief category 5 and done-criterion 1 require, correcting D6's whole-file exclusion; leave their product-behavior cases unchanged.
