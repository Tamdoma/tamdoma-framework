# Review B: placeholder-binding-scope

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `000afa14becb59f38a970330c1fb3b86cdee25c1`
Verdict: **fix**

Read plan.md including N1–N4, design.md, brief.md, implementation/report.md, implementation/proof-test-audit-deliverable.md, reference-index and affected area/docs/contracts. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. Worktree was clean and HEAD remained unchanged.

## Fixes

### F1: Criterion 4 was run with the wrong audit child model

Source: the two actual audit sessions recorded in `implementation/proof-test-audit-deliverable.md`. Both child transcripts contain assistant messages only from `claude-opus-5-5`, confirmed by reading their message.model fields:

- `30d0d4ab-90d0-4b2e-9b3d-69c5002745b6/subagents/agent-ab3916b41685faa17.jsonl`
- `e27101b2-bf93-4142-84a3-03ad3717fbf1/subagents/agent-ad7fc3b0bee79057b.jsonl`

Both are under `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/`.

Consequence today: the acceptable/unacceptable outcomes demonstrate Opus completion judgment, not the required Sonnet child judgment. A Sonnet launcher does not satisfy the child-model requirement. `test-audit-deliverable/SKILL.md` currently pins Opus, explaining the mismatch but not satisfying the criterion.

Criterion: brief done-criterion 4 and plan D10 explicitly require the audit child on Sonnet 5.5. The report's “Unverified criteria: None” is therefore incorrect. Resolve the model/contract conflict and record the two required live runs with their actual child model. This requires live proof and potentially a plan/design decision, so it is work for A under the repair handoff rule, not a blind change to the skill's production model pin.

### F2: Empty config.started remains accepted

Source: `.spec/config.md` Write/Edit content. `.claude/schemas/config.schema.yaml` declares `started` in required_fields. This is also real producer content: `.claude/workflow/.spec-template/config.md` has `started: null`, copied by admin-project-init and ensureSpecExists. The changed required-field loop in `validate-yaml-frontmatter.ts` checks absence and bracket-shaped strings, but not null or empty strings. There is no date-validation branch for the schema's `type: date` that would reject them later.

Consequence today: a config Write can leave its declared required `started` binding empty and still return `allowed: true`, without naming the binding. This violates brief done-criterion 2 and the brief outcome that a truly empty required binding is blocked. Plan N1 scopes token checks to required bindings but does not authorize empty required values.

Owner-boundary reproduction, run from the worktree:

```sh
bun -e 'import { validateYamlFrontmatter } from "./.claude/hooks/validation/validate-yaml-frontmatter"; for (const started of ["null", "\"\"", "\"[start-date]\""]) { const content = `---\n_schema_version: "1.0.0"\nmode: direct\nstarted: ${started}\nvalidation_profile: balanced\n---\n# Config\n`; console.log(JSON.stringify({started, result:validateYamlFrontmatter(".spec/config.md",content)})); }'
```

Observed:

```text
started=null: allowed=true, message="Frontmatter valid"
started="": allowed=true, message="Frontmatter valid"
started="[start-date]": allowed=false, message names started
```

Reject empty values for this required binding at its owner and add a regression test naming `started`. Existing new config tests cover a bracket token, absent/placeholder blueprint, resolved config and quoted body text, but none catches null/empty started. Account for the existing template producer contract when repairing this requirement instead of treating its null as an invented input.

## Verification

- Targeted concern rerun: `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts ./.claude/hooks/tests/validate-deploy-accounts.test.ts ./.claude/hooks/tests/validate-partner-identity.test.ts`: exit 0, 32 pass, 0 fail.
- Binding consumer rerun: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`: exit 0, 301 pass, 0 fail.
- Config owner probe above: exit 0, reproduces F2. No source changes or temporary helpers were created.
- Deleted validator absent and no remaining retired code symbols. The prescribed grep has exactly two `user approved` hits in impeccable-design-contract reference prose. Neither is executable suppression logic, so these are not a defect.
- Report records full hooks:selftest at 2240 pass / 0 fail, parity 21/21, contracts: ok and hooks:typecheck clean at reviewed HEAD. Reused this unchanged-head evidence rather than repeating full checks. Merge checks remain for merge.
- Criterion 1 fixtures invoke the real stdin Write hook and assert exit codes for all four cases. Report records fail-before at base (exit 2) and pass-after. Criterion 2 has owner tests for partner, deploy registry and business inputs, plus config token tests, with the F2 gap above. Schema.md still has a preWriteValidation allow assertion.
- Documentation describing changed behavior was opened, including validation.md, config schema, partner producer schema and write-content contracts. Removed lexical-gate claims and completion-rule changes match the intended behavior. No AREA.md is changed in this diff, so the changed-area path-listing rule does not apply.
- `akrogon status placeholder-binding-scope` has no Missing lines. No live mutations were attempted during review. No operator-only findings.

## Test-Change trailers

Checked `<base>..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All changed existing test paths have trailers. Each is judged against the source below:

| Commit | Exact trailer path | Source/reason and judgment |
|---|---|---|
| 221aa1268 | `.claude/hooks/tests/hook-syntax.test.ts` | Removed retired validator registry entries. Plan D1/D2 and retired expectation authorize removal. Accepted. |
| 221aa1268 | `.claude/hooks/tests/write-lane-reachability.test.ts` | Removed validatePlaceholders import and obsolete negative wording assertions, retained root schema allow through preWriteValidation. Design's batch retirement and carried schema exemption authorize changes. Accepted. |
| 221aa1268 | `.claude/hooks/tests/validation-profile.test.ts` | Removed placeholders from canonical order and expected maps. Plan D3 authorizes changes. Accepted. |
| 221aa1268 | `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` | Four added allowed cases, no old expectation changed. Brief criterion 1 / #131. Accepted. |
| 84f623ee5 | `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` | Added cases only. Plan D4/N1. Accepted, with F2 coverage gap. |
| 84f623ee5 | `.claude/hooks/tests/validate-deploy-accounts.test.ts` | Added cases only. Plan D6/N2. Accepted. |
| 84f623ee5 | `.claude/hooks/tests/validate-handoff-schema.test.ts` | Added cases only, with an adjacent describe line joined but unchanged assertions. Plan D7/N3. Accepted. |
| 000afa14b | `.claude/hooks/tests/hook-syntax.test.ts` | Added new validator critical-hook/export entries. Plan D5. Accepted. |
| 000afa14b | `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` | Added partner blocked/allowed cases, no old expectation changed. Plan D5. Accepted. |
| 000afa14b | `.claude/hooks/tests/validate-partner-identity.test.ts` | New test file. No changed-old-test source required. Accepted. |

No Nits held and no reusable lesson identified beyond these leaf-specific fixes.

## 2026-10-07 check.repair

Repair base: reviewed head `000afa14becb59f38a970330c1fb3b86cdee25c1`.
Repair head: `4dadc3d40`.
Read all Fixes in both initial reviews. No operator actions are open.

### Repaired

- A:F1 — commit `511effd28`: README validation tree previously named the absent `validate-placeholders.ts`; now names the existing `validate-partner-identity.ts`. Verified new file exists and retired file is absent. Diff is one tree-entry replacement.
- A:F2 — commit `9b1067eae`: verification.md previously claimed “canonical deliverables do not contain placeholder text.” It now describes the surviving literal-token check accurately and assigns authored-completion judgment to test-audit-deliverable. Compared against `findPlaceholderPattern` in deliverable-verification.ts: `[TODO]`, `[PLACEHOLDER]`, `[Your ` and case-insensitive lorem ipsum. No executable check or token set was changed.
- A:F3 — commit `4dadc3d40`: ran `bun .claude/hooks/scripts/generate-checksums.ts`. Before: manifest included the deleted validator and omitted partner identity. After: 273 source files, partner entry present, retired entry absent. Read-back recomputed every source SHA-256 using the generator helpers: zero mismatches and zero stale entries. Full regeneration also refreshed pre-existing stale hashes and generator enumeration order; no source files were changed.

Each Fix has its own commit. No old tests or fixtures were changed, so no Test-Change trailer is required for these repair commits. No source comments, unrelated cleanup or dependencies were added.

### Handed to A

- B:F1 — required live runs and model/contract conflict: brief criterion 4 / plan D10 requires a Sonnet audit child, but the production skill pins Opus and both recorded audit children used Opus. Live proof and plan/design decisions are assigned to A by the repair rule. Resolve this conflict and correct the proof/report's claim that no criterion remains unverified.
- B:F2 — producer/required-binding contract conflict needs a plan decision: the required config.started binding currently accepts null/empty, but admin-project-init explicitly requires writing the identical checked-in template, whose started value is null, and ensureSpecExists copies that template unchanged. A validator-only repair would reject the prescribed project-init Write. Resolve the producer contract with the required-binding outcome before changing the validator. B does not edit plan.md/design.md or guess a static start date for the template. The owner probe remains allowed=true for started:null, so this Fix is still open.

### Verification of repair

Logs: `/tmp/akrogon-1000/placeholder-binding--1a35069a13b3/tmp.oTjcL32633/`.

- Configured parity: exit 0, 23 pass / 0 fail (`parity.log`).
- Configured contracts: exit 0, contracts: ok (`contracts.log`), unchanged backlink-portfolio contract warnings.
- Configured test: exit 0, parity 23/0 and contracts: ok (`test.log`; parity stderr was captured by the terminal).
- Configured test_changed: exit 0 with AKROGON_BASE exported to the full base SHA, parity 23/0 and contracts: ok (`test_changed.log`; parity stderr was captured by the terminal).
- Configured selftest: exit 0, 2240 pass / 0 fail across 147 files, 125.80 seconds (`selftest.log`).
- Done-criterion 1: parity reruns passed all four real stdin Write cases.
- Done-criterion 2: selftest rerun covers existing owner/schema exemption cases; the config.started negative outcome remains unfulfilled as B:F2, explicitly handed to A.
- Done-criterion 3: retired executable symbol grep empty, deleted validator absent. The prior two unrelated natural-language “user approved” hits are not suppression code.
- Done-criterion 4: inspected existing proof and child-model evidence; required Sonnet-child proof remains unfulfilled as B:F1, explicitly handed to A. No live mutation performed in this repair pass.
- Merge checks are deferred to merge. No Nit is held by B. Temporary checksum-generator log was deleted, and no temporary helper scripts were created.

Repair verification finished with a clean worktree. Requested check.fix because B:F1 and B:F2 require A's contract resolution.

## 2026-10-07 check.review after A's repair

Repair baseline: `4dadc3d40a36d33f71d1598bd750f5a1c6ef357f` (B's completed repair head).
Reviewed head: `6cca11c6d9d74c4dcd47419a78fa317af8fc759e`.
Verdict: **ready**.

Inspected only the two A repair commits and their evidence. No new blocking defect was found. Earlier A:F1–F3 remain repaired by B's three commits.

### Earlier findings resolved

- B:F2: `3ed3dd7a1` rejects empty started strings through the existing date helper and names started. The schema now explicitly permits null as the pre-start state, documenting the existing project-init/template producer contract. I accept that contract resolution: a declared nullable pre-start value is a permitted state, while missing, empty-string and bracket-token values remain invalid. The two new tests cover empty-string rejection and null acceptance, while existing tests retain resolved-date and bracket-token coverage. No template producer needs an invented start date.
- B:F1: `6cca11c6d` pins the actual audit child to Sonnet 5.5, keeps medium effort, updates the effort oracle and test expectations, and records new live evidence. Read both child transcripts: c19c7050-fbf1-4cfd-9f30-c787d187ae47 / agent-ad563bc5fa1feb553 and 1faa7847-2802-4637-a278-ad18fd0301df / agent-aaecb7dc7ec5d64f9, under the proof-34b-a-consumer project directory. Every assistant message in each is claude-sonnet-5-5. The acceptable child rechecked existing report/page content and reported pass with 0 findings rather than rewriting the report. Its report explicitly classifies Coming Soon / [Name] as quoted copy. The unacceptable child wrote a fail report with a Critical completeness finding for the unquoted `[Client Name] provides [service]` body. These are actual content judgments by the required model.

The proof used a private copy of the trusted consumer because the shared directory was being rebuilt by another leaf. Accepted on functional evidence: rebuilt .claude at reviewed commit, actual Sonnet-child transcripts, the launcher still calls launchSkillSession with skipPermissions:false, and `cmp` of checkout/private-consumer .claude/settings.json is identical. The directory change avoids concurrent fixture replacement and does not change the judgment being proven. Borderline wording remains explicitly unproven.

### Verification and trailers

- Reran `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts`: exit 0, 20 pass / 0 fail.
- Reran `bun run contracts:verify`: exit 0, contracts: ok; unchanged backlink-portfolio warnings.
- Recomputed all hook manifest hashes using generator helpers: zero mismatches. Worktree clean and HEAD unchanged.
- Reused A's final-head full-suite evidence: 2242 pass / 0 fail across 147 files, plus parity 23/23. No missing correctness evidence requires another full suite or live run. Merge checks remain for merge.
- `Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts adds started empty-string rejection and null acceptance cases`: additions only, justified by B:F2 and the real project-init template contract. Accepted.
- `Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts adds SONNET_MEDIUM grouping for the moved skill`: changes the old expected Sonnet set/model assignment to match brief criterion 4's actual audit-child model. The wrong-model fixture checks remain. Accepted.
- Opened the config schema, new effort-pin basis record, effort-oracle paired_check validation and actual launcher source. No AREA.md changed in the repair. No documented behavior contradicts the repaired nullable/model contracts.

No Fixes, Nits or operator actions remain in B's review. No reusable Nit needs a lessons entry.

## 2026-10-07 merge solo

Attempt: b9e88e9f-94c3-4c46-b6db-7e5b29a6026b.
Prior reviewed head: 6cca11c6d9d74c4dcd47419a78fa317af8fc759e.
Old base: 09f8b8047c826a5cc98d1d02b925427b3afcc062.
Rebase target: ba896a2fe4cbb4f0ad3350ff1eecd994881f5882 (origin/main).
Resolved head: edb4080d5.
Conflicts resolved by regenerating checksums and retaining both main's real effort counts (21 high, 4 low, 59 medium) and the leaf's Sonnet-medium audit pin. No existing assertion was removed. Count source: current main skill pins.

Range diff:

```text
 1:  221aa1268 =  1:  af4ab7787 Retire lexical placeholder scanner from Write/Edit enforcement
 2:  84f623ee5 =  2:  d3e65032b placeholder-binding-scope (U2): required-binding value checks at existing owners
 3:  665e30b44 =  3:  f65f29831 U3: authored-completion judgment in test-audit-deliverable; drop stale lexical-gate claims in docs
 4:  000afa14b =  4:  3f30a0a49 placeholder-binding-scope (U4): partner.yaml name binding at the Write boundary
 5:  511effd28 =  5:  e96f860ed Fix hooks README validator index (review A F1)
 6:  9b1067eae =  6:  c2d820c94 Describe surviving deliverable verification accurately (review A F2)
 7:  4dadc3d40 !  7:  f33b5afff Regenerate hook integrity manifest (review A F3)
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-05T04:06:18.164Z",
    -+  "_generated": "2026-10-07T12:35:18.136Z",
    +-  "_generated": "2026-10-07T12:15:00.000Z",
    ++  "_generated": "2026-10-07T16:00:00.622Z",
        "_version": "1.0.0",
        "files": {
     -    "index.ts": "ff265d1d0ff28d6b637cacea81e8a0eda2d851226ef2fd4feb9951d14afd527c",
    @@ .claude/hooks/checksums.json
          "infrastructure/browser-policy.ts": "6ba3add3a3e2897b7ea97e605453d07277fd179394b70627d12e83447e232768",
          "infrastructure/check-skill-deps-sync.ts": "036fd9bd2eab9aa5088a6434861b9907e27eda4b9f57ebee87427918a2ab6c8a",
          "infrastructure/checksum-utils.ts": "f0c1a0ddf9ce7d99590978b023e5ea7dfb4296ad2276d2d8a978f6f245832017",
    +-    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
     +    "infrastructure/context-delivery.ts": "174700c4d3cd5855c7a5c5b4f788b82a076c7337f3f2e36480bdfffffe0bbdf6",
    -     "infrastructure/default-browser-policy.ts": "dc25f587b3f3a925cea1862742b4b8c21a09d42b16a03a00f16be5a696b94a66",
          "infrastructure/deliverable-verification.ts": "b4d868b03d9eb229bc9f18069947e2f937f63d3b9900a852041c525fdb16da03",
          "infrastructure/effort-evidence.ts": "7c4063c4deb69f2b8ad284275a14f2e4d9d384807c3e653c35338633e573a7e6",
    +     "infrastructure/effort-guard.ts": "e7372ad468f09cbd64361839155e7c180cc28eedeb4350fd55900eeb46662a02",
     @@
          "infrastructure/git-config.ts": "44f325a1cf271e85462411730ba809f2a41c4c4105ad48b1c5072460f93aab80",
          "infrastructure/git-ops.ts": "509104e13f87d67d844df2031b72bc34904a4db6c28367124c94a5b4bbeac107",
    @@ .claude/hooks/checksums.json
          "infrastructure/verify-deliverables.ts": "961ec15609de43732d4f3e3c815bb4e506c9af0b9060d007e68c545a61647420",
          "infrastructure/walk-receipt.ts": "c8ed4d294652844076e8a743f1ed8212251644f4037b3ec6538cb4d2c8fc2863",
     -    "infrastructure/context-delivery.ts": "a52877870a21f3b72f88fe326182a8f361fe53d70b163e6f1b6290120c4ca300",
    ++    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
     +    "infrastructure/validation-profile.ts": "8691dba646bdeb3359e033a0af2bacf6f9eb98d184762307d8cf2ae8b329c5ff",
          "posttool/dispatch-costs.ts": "e34b8d27193f3d0329be726afc6c0572cbf2ebd4cb4bc3605bdfb76028609595",
          "posttool/posttool-core.ts": "e5aa47bdf10513da61b9fe9b32410772cb28e812eacf4915311bbb516fb90c15",
    @@ .claude/hooks/checksums.json
          "tests/activate-before-scaffold.test.ts": "5e4c953843324232b578c4e7f70388e2fe899abe3fc68c9fc996a6f933dab88b",
     -    "tests/analytics-config-contracts.test.ts": "e7d8ef785ee0550b9170cbb2e1be355073ad9d66ba33fe9ba3d1ea60eb0415f4",
     -    "tests/audit-routes.test.ts": "90c3020b81ccb2db0ad2100473810fde1a78356a26576267d5011a3806e6665f",
    -+    "tests/analytics-config-contracts.test.ts": "4fff56cac39b6c3ee4fd5f27a20bd64eb59a914d342e1d35e3f7c8dcddb73d76",
    +-    "tests/batch-lane-fixtures.test.ts": "5b098b2695bd5ae91d4dc037fca12b9781d2d2f319993c98ab45e7b5693438c5",
    +-    "tests/batch-scripts.test.ts": "735b2cf65b1e6ec63127b7a0b295af022f2baa0d32065553218a6f3b1cc7c5a4",
     +    "tests/audit-routes.test.ts": "06f6e8acc2ffcfb0924e8698052b3a428f888579a669c0310492df65ec62669b",
    -+    "tests/batch-assignment-staging.test.ts": "989e2ba1a33239c6d8d5c0a95772475db370e7ab40a325ccb6cd12b0f0ac6271",
    -     "tests/batch-lane-fixtures.test.ts": "5b098b2695bd5ae91d4dc037fca12b9781d2d2f319993c98ab45e7b5693438c5",
    -     "tests/batch-scripts.test.ts": "2679390b39a809699b15180e7ce886c154203a744962e6aa1e13a20c62fc32cc",
    -+    "tests/batch-size-fit.test.ts": "a499be0ac8135decc3214db74a06d93bac64f7b788b5f5990fe178f089b6dc6f",
          "tests/blueprint-call-refs.test.ts": "6da3a786b9ab9ed7f36099bc54d6e0367ff32afdf7591976792ed6ba98f3e423",
          "tests/blueprint-checkpoint-cadence.test.ts": "ea93c798a5717248311f66dc95b4e3f75042311b86174e0cc9d1ad123afe94c2",
          "tests/blueprint-pack-refs.test.ts": "aba521eb789c4a375b8c2b2c9470fbf66ea2271374648217028d810053bed435",
    @@ .claude/hooks/checksums.json
     -    "tests/contracts-verify.test.ts": "32fad6b26abb7bfd44bfa902494ab16b391599d9402b1e39639eb52122d0bcfa",
     +    "tests/contracts-verify.test.ts": "580350dc7581a121bd3e2d96408ad201c62783979a45afff17c4e9090fc9d234",
          "tests/declared-output-window.test.ts": "5390b5acbc264a631165d1f4086b9bcd8f59d4444d44d3060ed526d938d8def9",
    -     "tests/default-browser-policy.test.ts": "34bc2a538930bb294477c1c16e0b29af279c51fbe58b7801605b480c132ea722",
    +-    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
          "tests/deliverable-verification.test.ts": "2f9d0b70ff2019a184d5811d9133bbe16c0801ae75a67f53bc44e66b3bae635e",
          "tests/direct-variant-route.test.ts": "44f888bdc7243e224e01fbaf8594d346538ca023e56ae54bd0e1e39b230f431f",
     +    "tests/dispatch-outcome.test.ts": "53ef714edd9ff858862634f08796c6f5eb09638552f925589299746e3a939c38",
    @@ .claude/hooks/checksums.json
     -    "tests/hook-syntax.test.ts": "63fecb9835b930beef010cb6df992e7edc6058d5b376c3bb5153ed42bb916a9d",
          "tests/hooks-selftest-hermeticity.test.ts": "61a06c933570cb5ace27a98178363dbe5340b4cfe9e4a87a551743bd3fbb9889",
          "tests/hooks-verify-chain.test.ts": "1dcc8d2a3a7f30380546263e693899691ee4c355dd956dc2f9c06e96f446dce3",
    --    "tests/inject-context.test.ts": "8707a4dd8accacbe4f64067e333f9c83db4338ae46c4c32e4ae5b56ecdc90910",
    +-    "tests/inject-context.test.ts": "30c0d477b1f8ccca5d933324a8df685f790ede7b767cade6e9a9361951dd741d",
     -    "tests/integration-write-non-canonical.test.ts": "95c19b81f51c4d786989550f05701ecfb752befa082eaaaa29be200b6edd9b40",
    -+    "tests/inject-context.test.ts": "ffc2198d799b22b5ed1f6ae8fb519b5b462943291942c79fc9b222ae6ba5559c",
     +    "tests/integration-write-non-canonical.test.ts": "6132b86f82e4685115f0a20c66b67b9320babb7d1c1edf01c6ee024a75d26d65",
          "tests/manifest-enforcement.test.ts": "a92cfe570fb938de14f2c7726353103e3197e0b90c8684480a1fd5f3722c9f7f",
          "tests/manual-gate-entry.test.ts": "06b5268728ade1e962bb3804622792538c8b0e05d13a0d977a8c5c02dc1c07d9",
    @@ .claude/hooks/checksums.json
     +    "tests/session-lease-replay.test.ts": "68aa53928b35bfe95e4a9cfa841e88fcca06a82a91b31af2eac691909cfdebb9",
     +    "tests/shared-promotion.test.ts": "a515ad83334927f46cc80c63056d304e94c3d2c5e3e42cd04647dc61a0cccf5b",
          "tests/site-state.test.ts": "f0ebf69d2429235fef1bdfd660c213ca04fa757a0ffecd4d14a1b6dbcccca4b4",
    -     "tests/skill-effort-pins.test.ts": "c258ea490d9d35c2d100cdde27fe65f368960ddef2489c1b559d3e65f1646d09",
    +-    "tests/skill-effort-pins.test.ts": "144de32c6da0a3af98d76372170721aa2fc38459bf7c5800dd5d9af3257fd60d",
     -    "tests/skill-invocation-guard.test.ts": "7ae5bccc4d3e72183b4a983b2bedfd3873882338638884e116560893210cb33a",
     +    "tests/skill-invocation-guard.test.ts": "7f8cab8910ce97c8ed0bdf27a452994c106ca7ce7c2fc56ff09743b5daf562d1",
          "tests/skill-registry.test.ts": "b0e9ceeb1969b32f97c542194d011e8f42501cfa393ca8e43a152ed33da26236",
    @@ .claude/hooks/checksums.json
     -    "tests/dispatch-outcome.test.ts": "53ef714edd9ff858862634f08796c6f5eb09638552f925589299746e3a939c38",
     -    "tests/effort-failures.test.ts": "146a20b26ce119da4baa32fc7645651fa44106ce6bcfdd71c6b49fd5c7c1cff0",
     -    "tests/subagent-stop-completion.test.ts": "7af2dadb258be062bddf1047e50d2aa108a6ec838d186de66939c2ae297e0c76",
    ++    "tests/analytics-config-contracts.test.ts": "158cf30c079545b510c05995884c88a3bf218d92cb40edc7b08fa7ca7b7115c5",
    ++    "tests/batch-assignment-staging.test.ts": "44a710a12896993a18d8c7c65811c7135b453717c733f852b5cc50a70d9a5ced",
    ++    "tests/batch-lane-fixtures.test.ts": "707e99706501d5ea6f66a787a1fa299f5c7f6a392dfcebd2e429b301a2f43275",
    ++    "tests/batch-scripts.test.ts": "735b2cf65b1e6ec63127b7a0b295af022f2baa0d32065553218a6f3b1cc7c5a4",
    ++    "tests/batch-size-fit.test.ts": "7dc6a30cc886edf40b2ad9dd19b52f6370099d00ea3b4133171b96f4c40a359c",
    ++    "tests/context-acceptance-consumer-lock.test.ts": "41303c149c59a502f7593a5bdbea475697f0c99be99c2c4f04e2885205fd2bc2",
    ++    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    ++    "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    ++    "tests/inject-context.test.ts": "30c0d477b1f8ccca5d933324a8df685f790ede7b767cade6e9a9361951dd741d",
    ++    "tests/skill-effort-pins.test.ts": "144de32c6da0a3af98d76372170721aa2fc38459bf7c5800dd5d9af3257fd60d",
     +    "tests/validation-profile.test.ts": "3b5afcb0fe424b1ec4bcf1bdea3e224873ff87e690c91a7b18109054190a57e0",
     +    "tests/write-lane-reachability.test.ts": "8eab8b36edc268eeac5e30534e66b4305c023df6f15554747a2433974dee8690",
     +    "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    -+    "tests/validate-handoff-schema.test.ts": "0298ec9dca83ca0268f7b4d1c69cac9a23e0f7128ea03074346170c9e1e3c9f0",
    ++    "tests/validate-handoff-schema.test.ts": "c8abc10135222ba9e56000dc4c1a930037c6eedf0acb0d9b28cee068738b9376",
     +    "tests/validate-yaml-frontmatter.test.ts": "1c93a4549a63fd6e92c203ba75df2ecac5ea5dc615109f013052163978d3185e",
     +    "tests/hook-syntax.test.ts": "019a6a5fb5f4a3fd65b2082efabbb6105d3e46684fb85b8d39381b0a40e0a2d3",
     +    "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    @@ .claude/hooks/checksums.json
          "validation/validate-producer-consumer-bindings.ts": "d36a17d8a15b56ca2ea40cd24d6b63c1e53eea4987a53f5e4733e0d92fc366b4",
          "validation/validate-progression-tuple.ts": "e7e6f0efdb2dbea48efbfe9a2522637a38f549c078a60d452a37eccec51e12af",
          "validation/validate-section-contract.ts": "f9b7aad8be23b40b75e11e76d6178c9cbc8ce048c1b1608861773e6c052141d5",
    -@@
    +     "validation/validate-skill-deps.ts": "7272a6d5705495ddd1a014cc5d89932f3cfd029d393e1ff43121656b52306422",
    +-    "validation/validate-spec-path.ts": "2a1248ed3e28c31e3b075c078d8fc1904502e6f5772f06f0fc0e9aa96d8244b0",
          "validation/validate-state-transition.ts": "71e32a327c50c777e9e7e5b02233754525cc495366ca23d080eea0d781c20234",
          "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
          "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
     -    "validation/validate-yaml-frontmatter.ts": "5081accf5d2a3468006004cfb154308e154aa0f1d0cf8651a710688b5d3991c3",
    --    "validation/validate-handoff-schema.ts": "40eec8cb1521e6bdfc075e6a5150769093afc596dd32b0adc8ad77687a9e7d9b",
     -    "tests/batch-size-fit.test.ts": "a5141c52f7043b1711ede2dd3a9ab856b7ef8d46f2671f5d98fb56ea8b8c1a7a",
     -    "tests/batch-assignment-staging.test.ts": "989e2ba1a33239c6d8d5c0a95772475db370e7ab40a325ccb6cd12b0f0ac6271"
    ++    "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
     +    "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
     +    "validation/validate-handoff-schema.ts": "a311201fa2de19feba0e3560ee57fb09ad7fdb494398d8a555275dcb18643fab",
     +    "validation/validate-yaml-frontmatter.ts": "708642b9c966cb2c3f57f6c06ecec731d685a32506884eb234bbfc7607449222",
 8:  3ed3dd7a1 =  8:  d9fe9ef08 Enforce empty required bindings via type date (review B F2)
 9:  6cca11c6d !  9:  edb4080d5 Pin test-audit-deliverable to Sonnet 5.5 for the audit child (review B F1)
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T12:35:18.136Z",
    -+  "_generated": "2026-10-07T12:52:02.257Z",
    +-  "_generated": "2026-10-07T16:00:00.622Z",
    ++  "_generated": "2026-10-07T16:00:12.134Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/session-lease-replay.test.ts": "68aa53928b35bfe95e4a9cfa841e88fcca06a82a91b31af2eac691909cfdebb9",
    -     "tests/shared-promotion.test.ts": "a515ad83334927f46cc80c63056d304e94c3d2c5e3e42cd04647dc61a0cccf5b",
    -     "tests/site-state.test.ts": "f0ebf69d2429235fef1bdfd660c213ca04fa757a0ffecd4d14a1b6dbcccca4b4",
    --    "tests/skill-effort-pins.test.ts": "c258ea490d9d35c2d100cdde27fe65f368960ddef2489c1b559d3e65f1646d09",
    -+    "tests/skill-effort-pins.test.ts": "fbb0ac8dc279833fcaa79b32befd507327a66ce14b8d7b9e20705ddb983935cc",
    -     "tests/skill-invocation-guard.test.ts": "7f8cab8910ce97c8ed0bdf27a452994c106ca7ce7c2fc56ff09743b5daf562d1",
    -     "tests/skill-registry.test.ts": "b0e9ceeb1969b32f97c542194d011e8f42501cfa393ca8e43a152ed33da26236",
    -     "tests/slot-dispatch.test.ts": "bd153f4bc03f561f3b6928568877cd8673a654936fb635a11390a7c47a9b712a",
    -@@
    +     "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    +     "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    +     "tests/inject-context.test.ts": "30c0d477b1f8ccca5d933324a8df685f790ede7b767cade6e9a9361951dd741d",
    +-    "tests/skill-effort-pins.test.ts": "144de32c6da0a3af98d76372170721aa2fc38459bf7c5800dd5d9af3257fd60d",
    +     "tests/validation-profile.test.ts": "3b5afcb0fe424b1ec4bcf1bdea3e224873ff87e690c91a7b18109054190a57e0",
          "tests/write-lane-reachability.test.ts": "8eab8b36edc268eeac5e30534e66b4305c023df6f15554747a2433974dee8690",
          "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    -     "tests/validate-handoff-schema.test.ts": "0298ec9dca83ca0268f7b4d1c69cac9a23e0f7128ea03074346170c9e1e3c9f0",
    +     "tests/validate-handoff-schema.test.ts": "c8abc10135222ba9e56000dc4c1a930037c6eedf0acb0d9b28cee068738b9376",
     -    "tests/validate-yaml-frontmatter.test.ts": "1c93a4549a63fd6e92c203ba75df2ecac5ea5dc615109f013052163978d3185e",
    -+    "tests/validate-yaml-frontmatter.test.ts": "9760e30c68d742b54c40407bca56c1e3e9533b7ec269c92bfd9c7e1389810268",
          "tests/hook-syntax.test.ts": "019a6a5fb5f4a3fd65b2082efabbb6105d3e46684fb85b8d39381b0a40e0a2d3",
          "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    ++    "tests/validate-yaml-frontmatter.test.ts": "9760e30c68d742b54c40407bca56c1e3e9533b7ec269c92bfd9c7e1389810268",
    ++    "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
          "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    +     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    +     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
     @@
    -     "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    +     "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
          "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
          "validation/validate-handoff-schema.ts": "a311201fa2de19feba0e3560ee57fb09ad7fdb494398d8a555275dcb18643fab",
     -    "validation/validate-yaml-frontmatter.ts": "708642b9c966cb2c3f57f6c06ecec731d685a32506884eb234bbfc7607449222",
    -+    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
          "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    ++    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
          "index.ts": "126c55d13ac28f5d6e1dfbcf1eab458e186f4ca97ce77049c42ec7d076da47fd"
        }
    + }
    + \ No newline at end of file
     
      ## .claude/hooks/tests/skill-effort-pins.test.ts ##
     @@ .claude/hooks/tests/skill-effort-pins.test.ts: const SONNET_HIGH: ReadonlySet<string> = new Set([
    @@ .claude/hooks/tests/skill-effort-pins.test.ts: interface SkillPin {
     @@ .claude/hooks/tests/skill-effort-pins.test.ts: test('live pins match the design table', () => {
          if (pin.effort !== null) counts[pin.effort as Effort] += 1;
        }
    -   expect(counts).toEqual({ high: 19, low: 4, medium: 61 });
    +   expect(counts).toEqual({ high: 21, low: 4, medium: 59 });
     -  const sonnetHigh = pins
     +  const sonnet = pins
          .filter((pin) => pin.model === EXPECTED_SONNET_MODEL)
```

### Merge checks: red, returned to A

Tested head: `edb4080d55845845f63a31f7dd9ad04c381a3ac4`. Rebase target / AKROGON_BASE: `ba896a2fe4cbb4f0ad3350ff1eecd994881f5882`.
Logs: `/tmp/akrogon-1000/placeholder-binding--1a35069a13b3/tmp.Gweu3vxxKN/`.

All configured checks finished: parity exit 0 (23/0), contracts exit 0 (contracts: ok), test exit 0, test_changed exit 0, selftest exit 0 (2261 pass / 0 fail, 149 files).
Configured merge check `bun run framework:verify` finished with exit 1.

Blocking finding M1: `test:schema-version-bumps` rejects the modified `.claude/schemas/config.schema.yaml` because the repair added nullable/description without changing its top-level version. This is a leaf-caused failure of the configured merge check. Repair the schema version under the repository schema-producer contract.

Failing output:

```text
SchemaVersionBumpRequired
Schema content changed without a top-level version bump.
unbumped_paths: .claude/schemas/config.schema.yaml
repairs: Bump the top-level version: field in .claude/schemas/config.schema.yaml.
test:schema-version-bumps: Exited with code 1
framework:verify:core: Exited with code 1
error: script "framework:verify" exited with code 1
```

No push or completion call was made. Generated untracked backlink script __pycache__ from the check was removed. The checksum-generator temporary log was also removed. No broadcast applies because the issue has not merged.

## 2026-10-07 check.review: schema-version repair

Repair baseline: `edb4080d55845845f63a31f7dd9ad04c381a3ac4` (merge-tested head).
Reviewed head: `c1d5e1ce8346202bdc65d56067c7a66df5d635cf`.
Verdict: **nits**.

Inspected only the schema-version repair. M1 is resolved: config schema version is now 1.1.0, and the real project-init template and config test fixtures declare 1.1.0. Updating the fixture versions preserves enforcement rather than sending those tests through legacy compatibility. Existing assertions were retained.

Verification:

- `bun run test:schema-version-bumps`: exit 0, unbumped_paths empty and confirmation_required false. AKROGON_BASE exported as ba896a2fe4cbb4f0ad3350ff1eecd994881f5882; the gate independently uses its recorded main_ref 09f8b8047c826a5cc98d1d02b925427b3afcc062.
- `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`: exit 0, 15 pass / 0 fail.
- Reused implementation report's full current-head selftest evidence: 2261 pass / 0 fail across 149 files. Full framework verification remains for the next merge attempt.
- `Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts raises config fixtures to _schema_version 1.1.0 so they stay under enforcement`: accepted. Source is the real schema-version gate's SchemaVersionBumpRequired failure and current versioned schema. No assertions deleted or weakened.
- Worktree clean; no AREA.md or prose docs changed in this repair. Earlier binding, completion and live-model findings remain resolved.

Nit N1: checksum generation preceded the final test fixture edit, so the stored hash of tests/validate-yaml-frontmatter.test.ts is stale. Read-back using getTsFiles/generateChecksum finds exactly this mismatch. Deferred because the inspected runtime checksum utilities consume .spec/checksums.json, and no reader of .claude/hooks/checksums.json that blocks a real workflow was found. Evidence of an actual integrity consumer failing on this test hash would promote it to a Fix. The earlier A:F3 addition/deletion of validator entries remains repaired.

Reusable Nit recorded in the registered checkout's learnings/LESSONS.md by updating the existing checksum-after-final-edit mechanism, with history/2026-10-07-placeholder-scope-test-checksum-drift.md. Left uncommitted for the operator, per skill. No new blocking finding or operator action.

## 2026-10-07 merge solo, second attempt

Attempt: e0e1cf70-afbb-4991-bc2b-77e13c4492c0.
Prior reviewed head: c1d5e1ce8346202bdc65d56067c7a66df5d635cf.
Old base: ba896a2fe4cbb4f0ad3350ff1eecd994881f5882.
Rebase target: 52efcb8aea8355639ef94561ce31af95b8d687a7.
Resolved/test candidate head: a8b3e0516ff54bf92b8ffb85cce59c618f2714fa.
Only checksum-manifest conflicts; resolved using the existing generator against both true source trees. Final checksum regeneration after the schema-fixture edit resolves Nit N1 and is committed separately. No assertions changed during this rebase.

Range diff:
```text
 1:  af4ab7787 !  1:  70b6fdfa8 Retire lexical placeholder scanner from Write/Edit enforcement
    @@ .claude/hooks/tests/validation-profile.test.ts: const EXPECTED = {
          'section-contract': 'OFF',
     
      ## .claude/hooks/tests/write-lane-reachability.test.ts ##
    -@@ .claude/hooks/tests/write-lane-reachability.test.ts: const { decideSpecPath } = require('../validation/validate-spec-path') as typeof
    +@@ .claude/hooks/tests/write-lane-reachability.test.ts: const { decideSkillOutputPath } = require('../validation/validate-orchestrator-w
    + const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
      const { TEST_SPEC_ROOT_ENV } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
    - const { classifySpecBashMutation } = require('../validation/classify-spec-bash-mutation') as typeof import('../validation/classify-spec-bash-mutation');
      const { validateYamlFrontmatter } = require('../validation/validate-yaml-frontmatter') as typeof import('../validation/validate-yaml-frontmatter');
     -const { validatePlaceholders } = require('../validation/validate-placeholders') as typeof import('../validation/validate-placeholders');
      const {
 2:  d3e65032b =  2:  842b586e1 placeholder-binding-scope (U2): required-binding value checks at existing owners
 3:  f65f29831 =  3:  19f47b377 U3: authored-completion judgment in test-audit-deliverable; drop stale lexical-gate claims in docs
 4:  3f30a0a49 =  4:  5fe8102fb placeholder-binding-scope (U4): partner.yaml name binding at the Write boundary
 5:  e96f860ed =  5:  ff5ca5ca2 Fix hooks README validator index (review A F1)
 6:  c2d820c94 =  6:  4ce75aaf1 Describe surviving deliverable verification accurately (review A F2)
 7:  f33b5afff <  -:  --------- Regenerate hook integrity manifest (review A F3)
 -:  --------- >  7:  963ef8671 Regenerate hook integrity manifest (review A F3)
 8:  d9fe9ef08 =  8:  2c3b50ffc Enforce empty required bindings via type date (review B F2)
 9:  edb4080d5 !  9:  908af1959 Pin test-audit-deliverable to Sonnet 5.5 for the audit child (review B F1)
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T16:00:00.622Z",
    -+  "_generated": "2026-10-07T16:00:12.134Z",
    +-  "_generated": "2026-10-07T19:44:35.246Z",
    ++  "_generated": "2026-10-07T19:44:40.050Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    -     "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    -     "tests/inject-context.test.ts": "30c0d477b1f8ccca5d933324a8df685f790ede7b767cade6e9a9361951dd741d",
    +     "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    +     "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    +     "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
     -    "tests/skill-effort-pins.test.ts": "144de32c6da0a3af98d76372170721aa2fc38459bf7c5800dd5d9af3257fd60d",
          "tests/validation-profile.test.ts": "3b5afcb0fe424b1ec4bcf1bdea3e224873ff87e690c91a7b18109054190a57e0",
    -     "tests/write-lane-reachability.test.ts": "8eab8b36edc268eeac5e30534e66b4305c023df6f15554747a2433974dee8690",
    +     "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
          "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    -     "tests/validate-handoff-schema.test.ts": "c8abc10135222ba9e56000dc4c1a930037c6eedf0acb0d9b28cee068738b9376",
    +     "tests/validate-handoff-schema.test.ts": "9375d86979b6d9f9a12d5a4ac10d065460bb477ab43f784c9c3358f0370b29fe",
     -    "tests/validate-yaml-frontmatter.test.ts": "1c93a4549a63fd6e92c203ba75df2ecac5ea5dc615109f013052163978d3185e",
    -     "tests/hook-syntax.test.ts": "019a6a5fb5f4a3fd65b2082efabbb6105d3e46684fb85b8d39381b0a40e0a2d3",
    +     "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
          "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
     +    "tests/validate-yaml-frontmatter.test.ts": "9760e30c68d742b54c40407bca56c1e3e9533b7ec269c92bfd9c7e1389810268",
     +    "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    @@ .claude/hooks/checksums.json
          "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
          "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
     @@
    -     "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
    +     "validation/business-write-gate.ts": "e652ee459a9f0572cca30101dd0dfd7fe6890ca7c6ddf0d9829cd268a32c09f6",
          "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
    -     "validation/validate-handoff-schema.ts": "a311201fa2de19feba0e3560ee57fb09ad7fdb494398d8a555275dcb18643fab",
    +     "validation/validate-handoff-schema.ts": "43a9ec30fa5a4192dd8522b7d31ec539649f8c63afe09b6800683824a0ed1a9c",
     -    "validation/validate-yaml-frontmatter.ts": "708642b9c966cb2c3f57f6c06ecec731d685a32506884eb234bbfc7607449222",
          "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
     +    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
10:  c1d5e1ce8 = 10:  36e1b57a4 Bump config schema to 1.1.0 for the started nullable contract (merge M1)
 -:  --------- > 11:  a8b3e0516 Refresh hook integrity manifest after schema fixture repair
```

### Second merge attempt: all checks green

Tested head: a8b3e0516ff54bf92b8ffb85cce59c618f2714fa. AKROGON_BASE: 52efcb8aea8355639ef94561ce31af95b8d687a7.
Logs under `/tmp/akrogon-1000/placeholder-binding--1a35069a13b3/tmp.BezTe9Gk3R/`.
Configured parity, contracts, test, test_changed and selftest all exit 0; selftest 2221 pass / 0 fail across 149 files. Configured framework:verify finished exit 0; its core run took 1837.13 seconds. Schema-version-bumps has no unbumped paths. All required checks passed on this head. No advisory configured. Nit N1 resolved by final manifest regeneration commit a8b3e0516.
