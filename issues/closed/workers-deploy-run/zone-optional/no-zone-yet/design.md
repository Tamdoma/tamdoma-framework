# Design: no-zone-yet

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md source #251). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 3bbc65b06; the code has since moved (upload-deploy-record landed in `deploy-core.ts`), so the plan locates each place by function name.

Exclusions for this leaf: prep-carryover Q2 (deploy.yaml is machine-written) belongs to leaf prep-docs. Q3 needs no work. The `output_dir` doc lines in the same quickref and blueprint seed belong to leaf prep-docs.

### Fork: prep-carryover (issues/chart/workers-deploy-run/forks/prep-carryover.md)

#### Taken (Q1 and Q4)
Operator 2026-10-16: "1a, 2a, 3a, 4a"

Q1, 1a: prep maps the two known placeholder forms to "no zone yet". Reason: old configs heal on the next prep run and every failure names the cause, with no hand edits. Binding:
- `zone_id` is `string | null` in `contracts.ts:101,219,232,269` and `["string","null"]` with `minLength: 1` for strings in `data/project-deploy.schema.json:40` and `data/deploy-handoff.schema.json:81`; the key stays required and `null` means no zone yet.
- `projectConfigFromPrep` (`deploy-core.ts:401`) maps `""` and values starting `UNSET_` to `null` and records the mapping in prep evidence. No other value is guessed or rewritten (B,C).
- One go-live check at the top of `runGoLive` (`deploy-core.ts:3056`), before the DNS preview so dry-run and unconfirmed go-live stop there too, halts `INVALID_CONFIG` naming `worker.zone_id` when it is `null` or one of those placeholder forms (C). Downstream code keeps `string`.
- Blueprint seed (`local-business-website.md:1059`) and `kit/quickref.md:47` show `null` when no zone exists.

Q4, 4a: a project may have no custom domain before go-live. Reason: every `custom_domains` reader is go-live, and requiring one forces an invented domain like the fake zone id. Binding:
- Drop `minItems: 1` from persisted `custom_domains` (`data/project-deploy.schema.json:41`); the prep handoff already allows `[]` (`data/deploy-handoff.schema.json:82-85`).
- The same top-of-`runGoLive` check halts `INVALID_CONFIG` naming `worker.custom_domains` when it is empty, because the DNS read inside `.map` is skipped for `[]` (B).
- `canonical_host` stays required; bring-up reads it (`deploy-core.ts:2653,2689`).

#### Finding that corrects the Q1 wording (A, 2026-10-16)
- A check 2026-10-16 while drafting leaf no-zone-yet, at 7995328a3: (1) the handoff admission hook refuses `zone_id: null` and `""` for this skill's prep today, because `zone_id` is a required string in the prep variant of `subroutines/prep/emit-deploy-config.md` front matter (`validate-handoff-schema.ts` `validateManifestInput`: null is "Missing required input", `""` is "string cannot be empty"), while optional string inputs are not type-checked at admission (`manifestInputsToValidate`). So the leaf moves `zone_id` to that doc's optional inputs and the runner schema keeps the key required. `custom_domains: []` already passes admission (`validateArrayInput` has no length rule). (2) The Q1 binding puts `minLength: 1` on both schemas, but on the prep handoff schema it refuses `""` before `projectConfigFromPrep` can map it, the failure B R1 used against 1b. So only the persisted schema gets `minLength: 1`, and the handoff schema takes `["string","null"]` without it. (3) The binding's `contracts.ts` list includes the cutover-plan and pre-cutover snapshot types (`:219,232` at 3bbc65b06). They are built after the go-live check, so under "Downstream code keeps `string`" they stay `string`. These correct the wording to match the chosen behaviour, not a different decision.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Prep and go-live proofs are real runner invocations in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on its existing fixtures with the fake Cloudflare client, which records every DNS call, so "before any DNS read" is observed directly. Admission proofs run `validateHandoffSchema` in `.claude/hooks/tests/validate-handoff-schema.test.ts` against the live skill front matter.
- #251 is a proven bug: criteria 1 and 2 are shown failing on the base revision first.
- The go-live refusal (criterion 3) is new behaviour: one deliberate break (removing the check) turns its case red, observed as a DNS read on the fake client.
- Existing fixtures that use a real-looking zone (`"zone-1"`) and one custom domain stay as they are. They still prove the go-live path with a zone.

## Leaf architecture
Owned surfaces, all in `.claude/skills/dev-cf-workers-deploy/` unless named:
- `scripts/libraries/contracts.ts`: `ProjectDeployConfig.worker.zone_id` and the prep handoff `zone_id` become `string | null`. The cutover-plan, pre-cutover snapshot and readiness-collector types keep `string`.
- `data/project-deploy.schema.json`: `zone_id` becomes `["string","null"]` with `minLength: 1` for strings, still required, in the base worker block and the EmDash branch. `custom_domains` loses `minItems: 1`.
- `data/deploy-handoff.schema.json` (prep): `zone_id` becomes `["string","null"]` with no `minLength`, still required.
- Front matter of all three docs that declare the prep inputs: `subroutines/prep/emit-deploy-config.md` (`:93-95` at 7190ac4b6), `subroutines/prep/resolve-deploy-target.md` (`:86-88`) and the prep variant in `SKILL.md` (`:65-67`). In each, `zone_id` moves from the prep variant's required inputs to its optional inputs, with a description saying `null` means no zone yet. Reason: routed prep validates against the entry doc, but the skill-level manifest is the fallback when no entry resolves (`validate-handoff-schema.ts:1326`) and a targeted `prep/resolve-deploy-target` invocation uses its own doc, and either would still refuse `zone_id: null` as a non-string (`validate-handoff-schema.ts:891-894`). The three declarations of one prep contract stay in agreement. (A,C)
- `scripts/deploy-core.ts` `projectConfigFromPrep`: maps `""` and `UNSET_*` to `null`. The prep evidence gains an optional field recording the replaced value, added to the prep branch of `data/deploy-log.schema.json` (which forbids unknown keys). Open for the plan: the field name and whether the evidence `_schema_version` changes.
- `scripts/deploy-core.ts` `runGoLive`: right after its own `readProjectConfig` and before the registry read, Cloudflare client creation and the DNS preview, one check halts `INVALID_CONFIG` (context names `worker.zone_id` or `worker.custom_domains` and the value). It hands the narrowed zone id (`string`) to the code below it.
- Docs: `kit/quickref.md` example and `.claude/workspaces/website/blueprints/local-business-website.md` deploy.yaml seed show `zone_id: null` with a note that go-live needs a real zone and at least one custom domain.

Consumers of the changed state:
- Go-live DNS preview, cutover plan, rollback state, pre-cutover snapshot and readiness collection all read `zone_id` after the new check. Open for the plan: how the narrowed type reaches them (a go-live config type or passing the checked value), with no cast and no second null check.
- `libraries/cf-rest.ts` canonical-redirect code reads `config.worker.zone_id` and `custom_domains` and is called only from go-live after the check. Same open question as above.
- `libraries/hub-check.ts` already treats an empty `custom_domains` as "no recorded hub", which matches "no domain yet". Reusable as is.
- Join go-live returns before the project's own config is read and uses the hub's recorded config. Excluded.
- Bring-up and review deploy never read `zone_id` or `custom_domains`. `canonical_host` stays required.
- The admission hook (`.claude/hooks/validation/validate-handoff-schema.ts`) is not changed. Moving `zone_id` to optional means admission accepts `null`, `""` and a missing key, and the runner's handoff schema then refuses a missing key with `INVALID_HANDOFF` before any write.

Exclusions: no migration of saved configs beyond the prep mapping (prep rewrites deploy.yaml on every run). No change to how go-live chooses or attaches domains.
