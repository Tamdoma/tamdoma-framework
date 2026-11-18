# Intake: single-source-contracts

## Scope

Contracts restated by hand in docs, templates, catalogs and verifier copies that drift from their one source: env docs, mockup roles, runbook CLI usage, skill templates, skill lists, variant conditions, catalog key inputs.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#636 (mirrored seed issues/seeds/636-emdash-env-template-tells-authors-to.md)
- GitHub: Tamdoma/tamdoma-framework#637 (mirrored seed issues/seeds/637-emdash-admin-passkey-is-written-to-and.md)
- GitHub: Tamdoma/tamdoma-framework#638 (mirrored seed issues/seeds/638-env-example-lens-partner-key-comment.md)
- GitHub: Tamdoma/tamdoma-framework#639 (mirrored seed issues/seeds/639-emdash-env-naming-note-label-matches-the.md)
- GitHub: Tamdoma/tamdoma-framework#642 (mirrored seed issues/seeds/642-verify-mockup-fidelity-rejects-consumes.md)
- GitHub: Tamdoma/tamdoma-framework#653 (mirrored seed issues/seeds/653-orchestrator-runbooks-document-handoff.md)
- GitHub: Tamdoma/tamdoma-framework#663 (mirrored seed issues/seeds/663-skill-authoring-templates-still-teach.md)
- GitHub: Tamdoma/tamdoma-framework#664 (mirrored seed issues/seeds/664-test-satellite-network-blueprint-skill.md)
- GitHub: Tamdoma/tamdoma-framework#666 (mirrored seed issues/seeds/666-write-content-and-dev-build-astro-carry.md)
- GitHub: Tamdoma/tamdoma-framework#667 (mirrored seed issues/seeds/667-skill-md-catalog-key-inputs-columns-are.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#636

# emdash-env.template tells authors to append placeholder values to .env.example, which the secret-env verifier rejects

Source: Tamdoma/tamdoma-framework#636
URL: https://github.com/Tamdoma/tamdoma-framework/issues/636

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:3-6` says: "Append this section to the root .env.example once per registry account label ... then fill in the values." Its example block (`:20-26`) has non-empty placeholder values such as `TAMDOMA_EMAIL_SENDER_DOMAIN=<sender-domain>`. The root `.env.example` must have empty values: `verify-secret-env-index-shared.ts:80` throws "committed .env.example values must be empty". `.env.example` is also replaced in client projects on every framework update, and a client-side edit to it stops the update (`.claude/skills/admin-factory-update/SKILL.md:14`, `:31`).

## Location

`.claude/skills/dev-cf-workers-deploy/data/emdash-env.template`, cited as the values doc by `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:139` (`EMDASH_ENV_DOC_HINT`). Found while charting `dataforseo-integration` (fork env-example-format).

## Reproduction

Follow the template's instruction literally: append its example block to the root `.env.example`, then run `bun run validators:verify-secret-env-index`. Not run; derived from reading the files.

## Expected behavior

Not provided.

## Urgency

An operator who follows the template breaks the secret-env verifier, or, in a client project, blocks framework updates. Workaround: put the values in `.env`, not `.env.example`.

## Suspected cause

Supported hypothesis: the template predates or ignores the empty-value rule and the release-owned status of `.env.example`. It mixes two jobs: documenting names (which belong in `.env.example` with empty values) and holding filled values (which belong in `.env`).
Whose view: agent.
Files read: `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:1-30`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts:60-90`, `.claude/skills/admin-factory-update/SKILL.md:28-33`, `emdash-profile.ts:139`. `test/deploy-core.test.ts:6433` reads the template; not inspected further.
Not inspected or would disprove: whether any workflow actually runs the append step.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "emdash-env.template", limit 8; own reports since two days ago, limit 40).

## Source: Tamdoma/tamdoma-framework#637

# EMDASH_ADMIN_PASSKEY is written to and read from the client env file but is missing from .env.example; the index verifier does not see it

Source: Tamdoma/tamdoma-framework#637
URL: https://github.com/Tamdoma/tamdoma-framework/issues/637

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:11` and `:288` write `EMDASH_ADMIN_PASSKEY` to the client env file. `.claude/skills/dev-build-emdash/scripts/admin-session.ts:345` reads it back and throws `LAUNCH_CLAIM_REFUSED` when missing; `:409` rewrites it. The root `.env.example` has no `EMDASH_ADMIN_PASSKEY` row, and `bun run validators:verify-secret-env-index` passes (2026-11-14), so no source the index verifier scans declares the name. Its sibling `EMDASH_TOKEN` is listed, because it is declared in `.claude/skills/_shared/libraries/secret-env/index.ts:32`.

## Location

EmDash launch setup claim and admin session (`dev-build-emdash`); root `.env.example`; secret-env index verifier. Found while charting `dataforseo-integration` (fork env-example-format).

## Reproduction

`grep -n EMDASH_ADMIN_PASSKEY .env.example` finds nothing; `bun run validators:verify-secret-env-index` passes.

## Expected behavior

Not provided.

## Urgency

Low. The value is machine-written, so an operator rarely fills it by hand. But the file described as listing every env var the framework reads misses one secret-bearing name, and the verifier cannot catch it.

## Suspected cause

Supported hypothesis: the verifier collects names from `resolveSecret` literals, browser-pack `secret_env`, deploy accounts, framework defaults and integration profiles. `admin-session.ts` reads the name through its own `readEnvValue` helper, which none of those sources cover.
Whose view: agent.
Files read: `setup-claim.playwright.ts:1-20`, repo grep for `EMDASH_ADMIN_PASSKEY`, `secret-env/index.ts:32`.
Not inspected or would disprove: the verifier's full source list; whether the omission is intentional for a machine-written value.
Related reports: Tamdoma/tamdoma-framework#354 (closed; the same passkey value, but about passkeys failing after go_live, a different defect). Searched all states, "EMDASH_ADMIN_PASSKEY", limit 8.

## Source: Tamdoma/tamdoma-framework#638

# .env.example Lens partner-key comment lists fewer commands than integrations/lens/README.md

Source: Tamdoma/tamdoma-framework#638
URL: https://github.com/Tamdoma/tamdoma-framework/issues/638

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The root `.env.example:52-53` says `LENS_PARTNER_API_KEY_PROD` is "consumed command-locally by mint-key, rotate-key, and the ensure-* provisioning commands". `integrations/lens/README.md:42` lists `mint-key`, `rotate-key`, `partner`, the guarded `ensure-*` commands, and `refresh-mockup-host`.

## Location

Root `.env.example`, Lens section; `integrations/lens/README.md`. Found while charting `dataforseo-integration` (fork env-example-format). The tidy there keeps the existing names as written and does not complete the list.

## Reproduction

Compare the two lines.

## Expected behavior

Not provided.

## Urgency

Low. An operator reading only `.env.example` may not know the partner key is also needed for `partner` and `refresh-mockup-host`. Workaround: read the Lens README.

## Suspected cause

Supported hypothesis: commands were added to Lens after the `.env.example` comment was written, and only the README was updated.
Whose view: agent.
Files read: `.env.example:46-53`, `integrations/lens/README.md:36-44`, `integrations/lens/shared.ts:181-183`.
Not inspected or would disprove: each listed command's code path that reads the partner key.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "LENS_PARTNER_API_KEY_PROD", limit 8).

## Source: Tamdoma/tamdoma-framework#639

# EmDash env naming note ("<LABEL>_ matches the account label") does not match the deploy-accounts registry

Source: Tamdoma/tamdoma-framework#639
URL: https://github.com/Tamdoma/tamdoma-framework/issues/639

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The root `.env.example` EmDash note says: "Names follow the accounts registry: <LABEL>_ matches the account's label." `emdash-env.template:3-5` says to replace `<LABEL>` with the account label in UPPER_SNAKE_CASE "(for example TAMDOMA)". The registry example `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml:3` has `label: tamdoma-primary`, which in UPPER_SNAKE_CASE is `TAMDOMA_PRIMARY`, while its env fields name fixed strings (`TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, ... at `:4-14`). So names are set per field, not derived from the label.

## Location

Root `.env.example` EmDash note; `dev-cf-workers-deploy/data/emdash-env.template`; `deploy-accounts.example.yaml`. Found while charting `dataforseo-integration` (fork env-example-format). The tidy there keeps the note as written.

## Reproduction

Compare the three files.

## Expected behavior

Not provided.

## Urgency

Low. An operator adding a second agency account may name env vars after the label and find the registry expects whatever names its `*_env` fields hold. Workaround: copy names from the registry fields.

## Suspected cause

Supported hypothesis: the registry moved to explicit `*_env` fields per account while the note and template kept the earlier label-prefix rule.
Whose view: agent.
Files read: `.env.example:14-31`, `emdash-env.template:1-26`, `deploy-accounts.example.yaml:1-17`.
Not inspected or would disprove: the deploy-account resolver code, in case it derives names from labels somewhere.
Related reports: Tamdoma/tamdoma-framework issue filed alongside this one about the same template's placeholder values (different defect). Searched all states, "LABEL env.example", limit 8: none.

## Source: Tamdoma/tamdoma-framework#642

# verify-mockup-fidelity rejects consumes_shape "hero" as unresolved although section-shape-contract.ts declares the hero role (7 COMPONENT_SHAPE_UNDECLARED errors)

Source: Tamdoma/tamdoma-framework#642
URL: https://github.com/Tamdoma/tamdoma-framework/issues/642

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

The dev-build-astro fidelity gate fails the component build with 7 errors for components whose `_component-map.json` entry declares `consumes_shape: ["hero"]`:

```
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-block-price-origin" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-hero" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-hero-image" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-hero-minimal" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-hero-minimal-image" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-listing-intro" has unresolved consumes_shape "hero"
COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-listing-intro-image" has unresolved consumes_shape "hero"
```

`hero` is a declared public section role in the shared contract. The checker's own role list does not contain it. The failed gate fails the whole dispatch (`LOG_RESULT_FAILED`), so the `development-component-build` phase cannot close without operator acceptance.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:66-70` (`SECTION_SHAPE_ROLES`, 12 roles, no `hero`) and `:507` (the membership test that raises the error)
- `.claude/skills/_shared/schemas/section-shape-contract.ts:196` (`role: 'hero'`, the 13th declared role)
- Blueprint ecommerce-website, phase `development-component-build`, dev-build-astro route component-build, phase `fidelity-gate`

## Reproduction

1. Have a component library whose `_component-map.json` gives any hero component `consumes_shape: ["hero"]`.
2. From the site folder run `bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <final.html> --component-library-path <library folder> --strict`.

Seen on both runs of the phase on 2026-11-14 (Linux). Frequency: every run.

## Expected behavior

Every role the shared section-shape contract declares is a resolved `consumes_shape` value. The checker reads the role list from the contract instead of keeping its own copy.

## Urgency

Blocks the component build phase on every site with a hero component that declares its shape, which is close to every site. Declaring no shape or a wrong role to get past the check would break the shape contract downstream. Workaround used: operator acceptance of the failed dispatch through `record-residue-acceptance.ts`. The fidelity script runs only in this phase.

## Suspected cause

Supported hypothesis: `SECTION_SHAPE_ROLES` in `verify-mockup-fidelity.js` is a hand-kept copy of the contract's role list and was not updated when `hero` was added to `section-shape-contract.ts`. The copy lists exactly the first 12 roles of the contract in the same order and stops before `hero`.
View: agent, confirmed by reading both files.
Files read: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (lines 60-72, 500-512), `.claude/skills/_shared/schemas/section-shape-contract.ts` (role list, lines 190-200), the project's `_component-map.json` and the build log. The `.claude/` copies are the installed framework snapshot in the consumer repo, not the destination source; no diff against the source was made.
Not inspected or would disprove: the framework source at head (a fix may already exist there); whether other checkers keep their own copy of the role list; whether `hero` is meant to be excluded from `consumes_shape` on purpose (no comment in either file says so).
Related reports: Tamdoma/tamdoma-framework#154 (closed; build shape check and hero subheadline, different defect). Searched Tamdoma/tamdoma-framework, all states: author @me created since 2026-11-14 (limit 30), "SECTION_SHAPE_ROLES hero", "consumes_shape hero", "COMPONENT_SHAPE_UNDECLARED" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#653

# Orchestrator runbooks document handoff-resolver --overlay/--existing-handoff/--delta-scope/--state as <json>, but the CLI reads them as file paths, so inline JSON fails with ENOENT or ENAMETOOLONG

Source: Tamdoma/tamdoma-framework#653
URL: https://github.com/Tamdoma/tamdoma-framework/issues/653

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

Following `invoke-contract.md` Step 2, the orchestrator passed inline JSON to the resolver:

- `--overlay '{"inputs":{"target_url":"https://glowbyelenareitmanmd.com"}}'` failed with `ENOENT: no such file or directory, open '{"inputs":{...}}'`.
- `--existing-handoff "$(cat <handoff>.json)"` failed with `ENAMETOOLONG: name too long, open '{ ... }'`.

Passing the handoff file path worked. The resolver's own usage line says `--overlay <json-file> [--existing-handoff <json-file>] [--delta-scope <json-file>] [--state <json-file>]`, while the runbooks say `<json>`.

## Location

`.claude/workflow/orchestrator/invoke-contract.md:44`, `.claude/workflow/orchestrator/input-resolution.md:52`, `.claude/workflow/orchestrator/handoff-drafting.md:11` (all `[--overlay <json>] [--existing-handoff <json>] [--delta-scope <json>] [--state <json>]`), versus `.claude/hooks/infrastructure/handoff-resolver.ts` usage (`<json-file>`) and its `JSON.parse(fs.readFileSync(filePath, 'utf8'))` reader.

## Reproduction

1. `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint technical-seo-audit --phase seo-spider-crawl --scope crawl --workspace seo --overlay '{"inputs":{"target_url":"https://example.com"}}'`
2. Observe ENOENT. Passing a JSON string to `--existing-handoff` gives ENAMETOOLONG once it is long.

Frequency: every time an orchestrator follows the runbook text literally.

## Expected behavior

Not provided.

## Urgency

Low. Each occurrence costs a failed call and a retry with a file. Known workaround: write the JSON to a file and pass its path. `parallel.md:106` and `admin-mini-blueprint/SKILL.md:19` already describe a file.

## Suspected cause

The three runbooks carry the placeholder `<json>` for flags whose CLI contract is a file path. Agents read the runbook (the entry point named by `orchestrator.md`) rather than the script usage, so they pass inline JSON.
Whose view: agent.
Files read: the three runbook lines above, `handoff-resolver.ts` usage at line ~1244 and reader at ~1216 on `tamdomasource/main` 11a141f1d, where the mismatch is unchanged; `parallel.md:106`; `admin-mini-blueprint/SKILL.md:19`.
Not inspected: other docs quoting the resolver command.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 6: "handoff-resolver overlay", "existing-handoff json", "ENAMETOOLONG".

## Source: Tamdoma/tamdoma-framework#663

# Skill authoring templates still teach manifest_path_pattern shapes that decideSpecPath blocks

Source: Tamdoma/tamdoma-framework#663
URL: https://github.com/Tamdoma/tamdoma-framework/issues/663

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-14-template-path-convention-drift.md

Unverified intake.

## Observation

`.claude/skills/meta-create-skill/kit/partitioned-skill-template.md:38-39` and `.claude/skills/_template/SKILL.md:131-132` still teach `/.spec/[workspace]/context/[project]/manifest.yaml` for manifest_path_pattern and batch_assignments_pattern. decideSpecPath blocks that shape. No check runs the template patterns through decideSpecPath.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 63 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

meta-create-skill kit, `_template/SKILL.md`

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#664

# test-satellite-network-blueprint skill lists omit admin-satellite-republish and admin-satellite-network-decommission

Source: Tamdoma/tamdoma-framework#664
URL: https://github.com/Tamdoma/tamdoma-framework/issues/664

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-satellite-skill-enumeration-drift.md

Unverified intake.

## Observation

`.claude/workflow/scripts/test-satellite-network-blueprint.ts:119-145` hardcodes satelliteSkillNames and satelliteAliases. Both lists omit `admin-satellite-republish` and `admin-satellite-network-decommission`, whose skill folders exist. Registry and discoverability checks stay green while leaving those skills out.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 64 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`.claude/workflow/scripts/test-satellite-network-blueprint.ts`

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#666

# write-content and dev-build-astro carry variants[].when keyed on the removed subroutines input

Source: Tamdoma/tamdoma-framework#666
URL: https://github.com/Tamdoma/tamdoma-framework/issues/666

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-14-variant-when-dead-after-field-removal.md

Unverified intake.

## Observation

`.claude/skills/write-content/SKILL.md:61-62` (and :74, :86, :98, :110, :122) and `.claude/skills/dev-build-astro/SKILL.md:92-110` carry `variants[].when: {subroutines: [...]}`. `subroutines` is rejected as an input (`validate-handoff-schema.ts:1069-1076`), so these variants are dead. Manifest validation never compares `when` keys with declared inputs.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 89 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

write-content and dev-build-astro SKILL.md manifests, manifest structure validation

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#667

# SKILL.md catalog key-inputs columns are not checked against subroutine manifests

Source: Tamdoma/tamdoma-framework#667
URL: https://github.com/Tamdoma/tamdoma-framework/issues/667

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md

Unverified intake.

## Observation

`.claude/skills/arch-create-analytics-config/SKILL.md:213` lists container_type, tracking_spa_mode and consent_mode for a row whose subroutine `subroutines/api/fetch-docs.md:9-15` no longer takes them. contracts-verify has no catalog cross-check, and 45 skills carry key-inputs catalog tables.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 105 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

SKILL.md catalog tables, contracts-verify

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

pending map
