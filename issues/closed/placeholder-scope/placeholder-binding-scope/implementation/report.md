# Implementation report: placeholder-binding-scope

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062` → committed head `000afa14becb59f38a970330c1fb3b86cdee25c1` on branch `placeholder-binding-scope`. Delegated mode, 5 units in 3 waves per `plan.md`; implementation notes N1–N4 recorded in plan.md.

## Changed files and reasons

- `221aa1268` (U1): deleted `.claude/hooks/validation/validate-placeholders.ts`; unwired `index.ts` (import, `runProfiledCheck('placeholders')`, header renumber); removed `placeholders` from `validation-profile.ts`; updated `hook-syntax.test.ts`, `write-lane-reachability.test.ts` (schema.md exemption now asserted via `preWriteValidation` allow), `validation-profile.test.ts`; added the four criterion-1 cases to `write-edit-baseline.json`.
- `84f623ee5` (U2): `validate-yaml-frontmatter.ts` implements `required_when` + required-field bracket-token rejection; `validate-deploy-accounts.ts` enforces required non-env fields and required `*_env` presence; `validate-handoff-schema.ts` adds `validateBusinessBindings` (unresolved `inputs.business.name`/`usps` in `write-content` unit specs, fail-closed unreadable spec); tests added, none changed.
- `665e30b44` (U3): completion-judgment rule text in `test-audit-deliverable` (SKILL.md :235/:448, `checks/universal.md`); lexical-gate claims removed from `docs/validation.md`, `docs/concepts.md`, `docs/troubleshooting.md`, `guides/creating-skills.md`, `docs/system-diagrams.md`.
- `000afa14b` (U4): new `validate-partner-identity.ts` enforcing the `name` binding in `partner.yaml`; wired in `validatePathStateAndBatch`; `validate-partner-identity.test.ts` (11 cases), hook-syntax entries, two end-to-end fixture cases.
- U5: live proof only — no source commits; report at `implementation/proof-test-audit-deliverable.md`.

## Done-criteria proof

1. Four Write/Edit cases pass the real hook: fixture cases in `write-edit-baseline.json` exit 0; fail-first at base all exited 2 (BLOCKED placeholder). `bun run hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`): **2240 pass, 0 fail**, ~137s wall.
2. One negative case per binding rejects and names the binding through the owner's real function, positive + quoted-wording cases accepted — U2/U4 test files; full suite green.
3. `git grep` of retired symbols/patterns empty under `.claude/` (the two `user approved` prose hits in `impeccable-design-contract/reference/` are unrelated natural language, verified by inspection). `validate-placeholders.ts` deleted.
4. `implementation/proof-test-audit-deliverable.md`: trusted consumer rebuilt at `6cca11c6d` (includes the review-B pin of `test-audit-deliverable` to `claude-sonnet-5-5`); `launchSkillSession` `skipPermissions:false`, launcher `claude-sonnet-5-5`, child `claude-sonnet-5-5` (verified in both child transcripts). Acceptable run verdict **pass** (quoted copy classified, no completion finding); unacceptable run verdict **fail** with a Critical completeness finding on `[Client Name] provides [service]`.

## Review-B repairs (check.fix)

- `d9fe9ef08` (B:F2, rebased as `3ed3dd7a1` → `d9fe9ef08` on `ba896a2f`): `config.schema.yaml` `started` gains `nullable: true` (the shipped template's `started: null` contract) and `validate-yaml-frontmatter.ts` enforces `type: date`, rejecting `""` and unresolved tokens on required fields.
- `edb4080d5` (B:F1, rebased): `test-audit-deliverable` SKILL.md pinned to `claude-sonnet-5-5`/`medium`; `EFFORT_ORACLE` gains a `paired_check` entry with basis record `.claude/workflow/effort-pins/test-audit-deliverable.md`; `skill-effort-pins.test.ts` gains a `SONNET_MEDIUM` grouping; `checksums.json` regenerated.
- `c1d5e1ce8` (merge M1): `config.schema.yaml` bumped `1.0.0` → `1.1.0` for the `nullable`/`date` contract change, satisfying `test:schema-version-bumps`; `.spec-template/config.md` `_schema_version` raised to `1.1.0`; config test fixtures raised to `1.1.0` so they stay under enforcement rather than drifting into legacy-compat mode.

## Checks run

- `AKROGON_BASE=09f8b8047 bun run hooks:parity` — 23/23 pass after review-B repairs
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings: `test-audit-backlink-portfolio` subroutine `outputs_written` malformed entries; unrelated to this diff). Re-verified at `6cca11c6d` with the `paired_check` oracle entry
- `bun test --isolate ./.claude/hooks/tests` — 2261 pass / 0 fail (149 files, ~167s) at head `c1d5e1ce8`
- `bun run test:schema-version-bumps` — `unbumped_paths: []`, `confirmation_required: false` (the merge-check finding is repaired)
- `bun run hooks:typecheck` — clean (workers reported)

`merge_checks` (`framework:verify`) deferred to merge per rule.

## Known limitations

- Completion judgment is model-judged; only the two named cases proven. Borderline wording stays unproven (recorded in the proof file).
- `required_when` compares condition values via `String(...)`; covers both declared uses.
- The trusted consumer is shared infrastructure — another leaf's proof process rewrites its `.claude` between dispatches; the criterion-4 rerun used a private clone `.temp/proof-34b-a-consumer`. Evidence is preserved in the referenced child transcripts and `/tmp/u5v2-proof/` snapshots.


## Unverified criteria

None.
