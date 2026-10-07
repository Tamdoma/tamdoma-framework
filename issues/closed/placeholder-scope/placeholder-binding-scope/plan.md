# Plan: placeholder-binding-scope

Synthesis for `debate: "no"`; no positions or rebuttals exist. Built from brief.md, design.md and live surfaces at HEAD `09f8b8047`. Debate is off per handoff decision O4a.

## Decisions

- D1: Delete `.claude/hooks/validation/validate-placeholders.ts` entirely: the module, its three pattern arrays, `DEFERRAL_PATTERNS_REQUIRING_APPROVAL`, `USER_APPROVAL_PATTERN`, `findPlaceholders`, `getAllPlaceholders`, `isTemplatePath`, `shouldEnforcePlaceholders`, `validatePlaceholders`. The `schema.md` exemption needs no successor: nothing checks placeholder wording after removal, so the exact exemption holds by construction (carried lock stays honored).
- D2: Rewire `.claude/hooks/index.ts`: drop the `validatePlaceholders` import and the `runProfiledCheck('placeholders', ...)` line in `validateProfiledFrontmatter`; update the header comment ordering list (drop "1. Placeholder validation"). `validateProfiledFrontmatter` keeps the yaml-frontmatter check; do not rename the function.
- D3: Remove `'placeholders'` from `validation-profile.ts` `SAFETY_BASE`, `PROFILES.fast` and `VALIDATOR_CATEGORIES`.
- D4: `.spec/config.md` owner check in `validate-yaml-frontmatter.ts` (schema `config.schema.yaml`, required `mode`, `started`): after existing required-field errors, a required field whose string value is an unresolved template token (`^\[.*\]$` bracket token) is rejected with the field name. Applies to all frontmatter schemas uniformly; `mode` and `started` already reject tokens via enum/date rules, so the check is the named-binding guard for fields like `blueprint` whose rules don't reject a token.
- D5: `partner.yaml` `name` gets a new Write-boundary validator `.claude/hooks/validation/validate-partner-identity.ts`, wired in `index.ts` next to `validateDeployAccounts`. It parses `.spec/shared/infrastructure/partner.yaml` writes and rejects a `name` failing `/^[a-z0-9][a-z0-9-]{1,39}$/` or equal to `master`, naming the field. That is the admin-activate-partner `SKILL.md:83-90` schema applied at write time; the doc already owns the rule text.
- D6: `validate-deploy-accounts.ts` gains resolution checks for the non-env required account fields from `dev-cf-workers-deploy/data/deploy-accounts.schema.json` (`label`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`, and `emdash.email_sender_domain_env` stays env-name): each must be a non-empty string and not a bracket token. Env fields keep the existing `^[A-Z][A-Z0-9_]*$` check only. Schema-required fields absent keep failing nothing here (document shape stays with the consumer schema); this check only rejects an unresolved value where the field is present.
- D7: Business binding at the consumer boundary in `validate-handoff-schema.ts`: on a `units/*` dispatch of `write-content` (handoff `inputs.unit_spec_path` present and a `units/` route entry resolves), read the unit spec YAML and reject the dispatch when a required `inputs.business.*` key per `write-content/kit/contracts.md` is absent or holds an unresolved value (empty or bracket token). Named keys: `inputs.business.name` (all unit types) and `inputs.business.usps` where the unit-type block declares it required (local and national blocks). The error names `inputs.business.<key>`. No general wording scan.
- D8: `test-audit-deliverable` owns the completion judgment, one statement of it: update `SKILL.md` Phase-2 completeness bullet (`:235`), report checklist (`:448`) and `subroutines/checks/universal.md:112` to the same rule — authored content left unfinished is a finding; quoted client copy ("Coming Soon", "[Name]" inside quotation) is not; framework runtime records (state, logs, receipts, captured evidence) are outside the content review. No script duplicates this rule.
- D9: Fail-first acceptance: the #131 `state.md` phase-log quote and the quoted "Coming Soon" report cases are added to `write-edit-baseline.json` and must fail at HEAD then pass after removal. All tests asserting bracket/semantic/HTML-comment/deferral blocks are deleted as one batch (design standing decision).
- D10: Criterion-4 live proof: rebuild the trusted consumer at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` from the leaf commit (operator-trusted path, proof-34b; framework settings byte-identical), then run two real `launchSkillSession` sessions (`skipPermissions: false`, `claude -p`, Sonnet 5.5 child = `claude-sonnet-5-5`): test-audit-deliverable on a known-acceptable deliverable (quoted "Coming Soon" client copy → no completion finding) and a known-unacceptable one (published body left as "[Client Name] provides [service]" → completion finding). Write the report under the leaf `implementation/` folder with model, date, capture command, both outputs and what stays unproven (borderline wording). Restart boundaries: consumer rebuild → acceptable run → unacceptable run → report.

## Read-first paths

- `.claude/hooks/index.ts` — PreToolUse orchestration; `validateProfiledFrontmatter`, `validatePathStateAndBatch`, stdin CLI.
- `.claude/hooks/validation/validate-placeholders.ts` — the retired module (delete).
- `.claude/hooks/infrastructure/validation-profile.ts` — `SAFETY_BASE`, `PROFILES`, `VALIDATOR_CATEGORIES`.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — config.md owner path (`SCHEMA_MAP`, `validateFrontmatter`).
- `.claude/schemas/config.schema.yaml` — required `mode`, `started`.
- `.claude/hooks/validation/validate-deploy-accounts.ts` + `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — required account fields.
- `.claude/skills/admin-activate-partner/SKILL.md:83-90` — partner `name` schema.
- `.claude/hooks/validation/validate-handoff-schema.ts:1600-1660` + `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — consumer dispatch boundary.
- `.claude/skills/write-content/kit/contracts.md` — required `inputs.business.*` per unit-type block.
- `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`, `.claude/hooks/tests/hook-syntax.test.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`, `.claude/hooks/tests/validation-profile.test.ts` — test surfaces.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `skipPermissions` argv shape.
- `.claude/skills/test-audit-deliverable/SKILL.md:235,448`, `subroutines/checks/universal.md:112` — completion rule text.
- `.claude/docs/validation.md:83`, `.claude/docs/concepts.md:7`, `.claude/docs/troubleshooting.md:33-38`, `.claude/guides/creating-skills.md:31` — docs describing the removed rule.
- `learnings/LESSONS.md` — 2026-09-13 `bun test` needs `./` prefix; 2026-09-12 done-criterion items must land verbatim.

## Interfaces

- `validatePartnerIdentity(filePath, content): { allowed: boolean; message: string }` in `validate-partner-identity.ts`; wired into `preWriteValidation` beside `validateDeployAccounts` under `runProfiledCheck` is NOT required — deploy-accounts runs unprofiled in `validatePathStateAndBatch`; put the partner check there too and give it hook id `partner-identity` in results only (no new profile entry unless tests show the profile table is asserted — validation-profile.test.ts pins validator ids, so keep the list unchanged beyond removing `placeholders`).
- `validateDeployAccounts` extended inside its existing loop; keep the same result shape.
- `validate-yaml-frontmatter.ts`: add the unresolved-token rule inside `validateFrontmatter` where `errors` already collect; message names the field.
- `validate-handoff-schema.ts`: new private check invoked after `validateBusinessDataPath`, reading `h.inputs.unit_spec_path`; failures push `errors` entries naming `inputs.business.<key>`.

## Checklist

### Wave 1

- U1 (owns `.claude/hooks/validation/validate-placeholders.ts`, `.claude/hooks/index.ts`, `.claude/hooks/infrastructure/validation-profile.ts`, `.claude/hooks/tests/hook-syntax.test.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`, `.claude/hooks/tests/validation-profile.test.ts`, `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`):
  - Delete `validate-placeholders.ts`; remove import, `runProfiledCheck('placeholders', ...)` and header line from `index.ts`; remove `placeholders` entries from `SAFETY_BASE`/`PROFILES.fast`/`VALIDATOR_CATEGORIES`.
  - `hook-syntax.test.ts`: delete `validate-placeholders.ts` from `CRITICAL_HOOKS` and `EXPECTED_EXPORTS`.
  - `write-lane-reachability.test.ts`: drop the `validatePlaceholders` import; replace the `derived root schema is exempt from placeholder enforcement` test with a `preWriteValidation('.spec/schema.md', content)` allow-only assertion (the exemption now holds by construction).
  - `validation-profile.test.ts`: remove `placeholders` from `CANONICAL_ORDER` and all three `EXPECTED` maps.
  - Delete as one batch every test asserting bracket, semantic, HTML-comment or deferral blocks and the `user approved` suppression.
  - `write-edit-baseline.json`: add the four criterion-1 cases — report quoting "Coming Soon", intended published text containing "Coming Soon", report quoting "[Name]", and a workspace `orchestrator/state.md` phase log quoting client placeholder text — each expected `exitCode: 0`. Verify each fails at HEAD before implementing.
- U2 (owns `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/hooks/validation/validate-deploy-accounts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `.claude/hooks/tests/validate-deploy-accounts.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`):
  - D4 config.md required-field token rejection; D6 deploy-accounts required-field resolution; D7 business-binding check at the `units/*` dispatch boundary.
  - Tests: one negative case per binding through each owner's real function (token/unresolved rejected, error names the binding), one positive case per owner (real value accepted), plus the free-text quoted-wording case through `validateYamlFrontmatter` config.md path accepted.
- U3 (owns `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/subroutines/checks/universal.md`, `.claude/docs/validation.md`, `.claude/docs/concepts.md`, `.claude/docs/troubleshooting.md`, `.claude/guides/creating-skills.md`):
  - D8 completion-rule text at the three test-audit-deliverable sites.
  - Doc updates: `validation.md:83` drop the placeholder bullet; `concepts.md:7` drop "placeholder" from the deterministic-verification row; `troubleshooting.md` replace the placeholder fix steps with the required-binding message; `creating-skills.md:31` align the checklist line with the new rule (authored-completion judgment, not lexical scan). No agent docs are affected beyond these.

### Wave 2 (needs U1: `index.ts` wiring)

- U4 (owns `.claude/hooks/validation/validate-partner-identity.ts`, `.claude/hooks/index.ts` second edit, `.claude/hooks/tests/` — extend `write-edit-baseline.json` or a new `validate-partner-identity.test.ts`):
  - D5 partner `name` check wired into `validatePathStateAndBatch` next to `validateDeployAccounts`.
  - Tests: `name: "[Client Name]"` or `name: "master"` rejected naming `name`; valid slug accepted; quoted wording elsewhere in the file accepted.

### Wave 3 (needs all of wave 1 + U4 landed)

- U5 (owns `implementation/` proof report file in the leaf folder; no source edits; shared resource: trusted consumer `.temp/proof-34b/consumer`):
  - D10 consumer rebuild at the leaf commit, two recorded `launchSkillSession` runs, report with model/date/capture command/both outputs/unproven scope.

## Done-criteria → proof

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Quoted/write cases pass real Write hook | `bun run hooks:selftest` (new `write-edit-baseline.json` cases) | Any surviving lexical block on the four paths | minutes | any edit to `index.ts`, validators, or fixture |
| 2. Unresolved binding rejected, names binding; free-text accepted; schema.md exempt | `bun run hooks:selftest` (U2/U4 negative+positive cases; schema.md allow test) | Missing owner check or over-broad scan | minutes | owner validators or specs change |
| 3. No lexical rule / `user approved` suppression remains | `git grep -nE "BRACKET_PLACEHOLDER_PATTERNS|SEMANTIC_PLACEHOLDER_PATTERNS|HTML_COMMENT_PATTERNS|DEFERRAL_PATTERNS|USER_APPROVAL_PATTERN|user approved|unapprovedDeferral|findPlaceholders|getAllPlaceholders|validatePlaceholders|isTemplatePath|shouldEnforcePlaceholders" -- .claude/` returns empty (plus `! test -f .claude/hooks/validation/validate-placeholders.ts`) | Retired code left behind | seconds | before every verification pass |
| 4. One acceptable + one unacceptable real test-audit-deliverable run recorded | `implementation/` report inspection; replay `bun .claude/workflow/scripts/lib/session-trace.ts`-based launcher command recorded in the report | Rule text wrong or launch mode broken | hours | rule text, launcher, or consumer rebuild |
| Leaf checks (named by brief checks) | `bun run hooks:parity`, `bun run contracts:verify`, `bun test --isolate ./.claude/hooks/tests` | Regression in enforcement parity/contracts/hook suite | minutes | any code change |

No `merge_checks` beyond the configured `bun run framework:verify` is added.

## Acceptance criteria (pre-test)

- The four criterion-1 Write/Edit stdin payloads exit 0 through `index.ts`; the two fail-first cases are red at HEAD.
- Each bounded binding (`config.md` required frontmatter fields, `partner.yaml` `name`, `deploy-accounts` required non-env fields, `inputs.business.name`/`usps` on `units/*` dispatches) rejects an unresolved value naming the binding, and accepts a quoted-wording value in a free-text field.
- `git grep` of the retired patterns is empty; `.spec/schema.md` writes still pass.
- The criterion-4 report exists, records model/date/command/both outputs, and states borderline wording stays unproven.
- Credentials: none named by the design; `akrogon status` shows no `Missing:` lines — no operator blockers.

## Implementation notes

Constraints discovered at implement start (2026-10-07), refining D4/D6/D7 without touching locked scope:

- N1 (refines D4): `config.schema.yaml` declares `blueprint.required_when: "mode == blueprint"`, but `validate-yaml-frontmatter.ts` never implements `required_when` — only `required_unless` exists. With `mode: blueprint` and no `blueprint`, the binding is left unresolved with no error. U2 implements `required_when` in the existing conditional-required lane and rejects an absent or bracket-token `blueprint` when it fires. Token rejection on present values is also scoped to required bindings: `required_fields` entries and fields required by a firing condition; already-rejecting rules (enum/datetime/pattern) cover `mode` and `started` unchanged.
- N2 (refines D6): the required non-env account fields are `label`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain` (plus `emdash.email_sender_domain_env` only when an `emdash` object is present). Absent = unresolved, so the Write boundary rejects absence too — the leaf is the declared owner of these bindings, and deploy-time schema rejection is downstream, not the boundary. Credential `*_env` fields additionally keep `^[A-Z][A-Z0-9_]*$`.
- N3 (refines D7): scope is handoffs whose skill is `write-content` (the only skill whose `units/*` contract is `kit/contracts.md`) with `inputs.unit_spec_path` present. Spec unreadable fails closed naming `unit_spec_path`. Required `inputs.business.*` keys: `name` for every `unit_type`; `usps` for `service-page`, `location-page`, `solution-page`, `industry-page`, `resource-page`, `case-study-page`, `core-pricing` (the contracts.md blocks declaring `usps` under the required `business:` mapping). `usps` must be a non-empty array whose elements are non-token strings.
- N4 (U5 artifact): the consumer proof's raw session records go to `$TMPDIR`; U5 composes `<leaf>/implementation/proof-test-audit-deliverable.md` from them.

## Open limitation

The completion judgment is a model judgment (D8); only the two named cases are proven. Borderline wording between quoted client copy and authored incompleteness is explicitly unproven and recorded in the report.
