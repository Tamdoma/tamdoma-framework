# Slot B leaf review: satellite-current

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sc/`. Repository citations are relative to the framework root. The cited implementation files are unchanged between the brief's base `edf36f806` and reviewed HEAD `162fa4a30`.

## cadence-inputs

### F1. Criterion 1 promises canonical-only execution before the approved-envelope dependency is removed

Draft: `cadence-inputs/cadence-inputs/brief.md:10`, versus the retained fixture envelopes at `cadence-inputs/cadence-inputs/design.md:25`.

Evidence: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:787` reads both approved-pool files before reaching site/page resolution. `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts:98` and `:119` author them. The settled split deliberately retains this dependency until cadence-ideation.

Change wanted: qualify criterion 1 with the same explicitly labelled fixture-envelope exception as the design. Put the canonical-only normal-entry acceptance requirement in cadence-ideation, after envelope retirement. Otherwise this leaf cannot satisfy its criterion without doing its sibling's work.

### F2. The published-page failure is reversed

Draft: `cadence-inputs/cadence-inputs/brief.md:13` and the unpublished-page variation at `cadence-inputs/cadence-inputs/design.md:26`.

Evidence: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:419` silently filters sitemap pages absent from the weave manifest. `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:22` defines the snapshot as the saved site artifact tree. The taken decision at `issues/chart/satellite-current/forks/drip-inputs.md:19` requires missing expected published pages to fail.

Change wanted: require a page present in the deployed snapshot's published set but missing from the current sitemap, manifest or body inventory to fail by identity. Use a removed published page as the deliberate break. The current criterion instead checks a current sitemap page absent from the snapshot, which does not catch the agreed omission.

### F3. Assign retirement of copied-domain and external-ban requirements

Draft: `cadence-inputs/cadence-inputs/design.md:30` owns schema changes for bans/page inventory and only config-alias seeding in the update replay. `cadence-inputs/cadence-inputs/brief.md:15` only requires page-inventory field retirement.

Evidence: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:345` still requires `banned_outbound_domains_path` and `site_domain_list_path`. `.claude/workflow/scripts/run-satellite-update-replay.ts:1669` requires both files before launching cadence. Removing the alias alone leaves this consumer dependent on the retired inputs.

Change wanted: explicitly assign removal of those two schema requirements/properties and their replay preflight checks to cadence-inputs, together with affected fixture/config references. Require a canonical config without either obsolete path to pass config validation and the cadence input boundary. Preserve the approved-pool requirements until cadence-ideation.

## cadence-capture

### F4. Name a usable starting network and its restore route

Draft: `cadence-capture/cadence-capture/brief.md:4`, `cadence-capture/cadence-capture/design.md:27` and `:32`. This also affects the claimed existing proof source at `cadence-inputs/cadence-inputs/design.md:25`.

Evidence: `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:4` describes a checkout plus dependency installation, not a completed network. Its seed helper at `:252` copies research observations only. The update replay constructs its live network through model sessions at `.claude/workflow/scripts/run-satellite-update-replay.ts:1268`, then purchase and deploy sessions at `:1408` and `:1424`, and requires published snapshots at `:1455`. That route cannot supply the stated starting state within the capture's no-purchase/no-deploy boundary or cadence-inputs' no-model proof.

Change wanted: name the retained framework-produced artifact set, its provenance and the existing restore invocation, including canonical config/ledger, site artifacts and deployed snapshots. If restoring that state needs new machinery, assign it to cadence-capture and reflect that prerequisite in cadence-inputs instead of calling the machinery existing. Keep recorded setup distinct from the real cadence session being proved. `createReplayConsumer` alone is not sufficient proof machinery for either draft.

## cadence-ideation

### F5. Envelope retirement must include its config and replay consumers

Draft: `cadence-ideation/cadence-ideation/design.md:46` assigns engine/schema/output retirement but omits the network config schema and the update replay's input preflight.

Evidence: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:343` requires both approved-pool path fields, with properties at `:384` and `:388`. `.claude/workflow/scripts/run-satellite-update-replay.ts:1669` requires both files. These consumers survive the owned engine changes and keep requiring envelopes that production no longer creates.

Change wanted: assign retirement of the two approved-pool path requirements/properties, their replay preflight checks and affected config fixtures to cadence-ideation. Require the normal entry to work without approved-pool files or path keys. Keep canned idea support for existing test modes as decided. This is separate from cadence-inputs' ban/domain retirement in F3.

No done-criterion names a particular test. The remaining split and the stated Sonnet launch hold are consistent with the taken decisions. No drafts, implementation files or launch state were changed.
