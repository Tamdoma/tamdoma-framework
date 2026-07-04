# Freeze Artifacts — polish-workspaces-config

Workstream A evidence for `implementation/plan.md`. Captured in the managed worktree `issues/worktrees/polish-workspaces-config` (branch `worktree-polish-workspaces-config`, HEAD `145e4677`) before any edit.

## Baselines (pre-edit, worktree)

- `bun run framework:verify` — exit 0 (full log: session scratchpad `baseline-framework-verify.log`; run completed 2026-07-04 after `bun install` in the worktree).
- `bun run test:satellite-network-blueprint` — green, ends `PASS canonical-hash-semantics: json=true markdown=true dir=true`.

## Frozen Maps

Captured mechanically by `capture-freeze.ts` (session scratchpad) into `freeze-baseline/`; the closeout re-run must produce an identical `INDEX.sha256`. Fingerprints (sha256 of each normalized capture) are inlined below as the durable copy.

Surfaces per capture:

- `skeleton:<schema>` — the parsed schema with every `description` key stripped, re-serialized as sorted-input JSON. An unchanged skeleton hash proves keys/types/enums/defaults/constraints are byte-equivalent while allowing description-string edits. Covers all 14 `.claude/schemas/*.yaml` plus all 12 workspace `*.schema.json|yaml` files.
- `frontmatter:<blueprint>` — the verbatim `--- ... ---` block of every blueprint under `.claude/workspaces/**/blueprints/`. Must not change at all (satellite blueprint: 18 order-sensitive phases compared via `JSON.stringify` in `test-satellite-network-blueprint.ts:216`).
- `package:scripts` — the full `scripts` object of `package.json`. Frozen (names and bodies).
- `tsconfig:*` — verbatim contents of the three tsconfigs. Frozen.

```
01c0523f9183ac93b71425d8b69332eb7a3d2bb84fc78572f6be01257473873d  frontmatter:.claude/workspaces/website/blueprints/technical-seo-fix.md
03b929930bb7d048347b4ce9fc5af6433f00bfc99097a9ad4f6718af534b2a10  skeleton:.claude/workspaces/pitch/schemas/pitch-outline.schema.json
08617b5eaac8bd9f1e977c59f5f5830533982bfdb1f3030738d88065283bde86  skeleton:.claude/schemas/blueprint.schema.yaml
1768f5f867fbc01d8c28c401171e235db2e8c31ccaaf496dd7ce226f722a0421  frontmatter:.claude/workspaces/website/blueprints/local-business-website.md
17e0967a9ce79f7417983680f9a48fd5dffef8e34d261fd541a2f4cc778d3670  skeleton:.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json
28153801cceb383fd4e3d4495bbed0e0a85a0c044999ea5fd9e83739ab00e524  skeleton:.claude/workspaces/pitch/schemas/voice-config.schema.yaml
2bc101a930c185ff2abdeb9e815c180bf45f7c31d716c5d1c7b946ea83eabe15  tsconfig:tsconfig.tests.json
3109bf14ee7d85f35201463cfd02ac70c49a810c7c2ecddb0f1239d0ca78943b  tsconfig:tsconfig.hooks.json
31c4b45c9860f30d6263b06c02beaebdd8236ea24e556147484ba15d4cae0e85  skeleton:.claude/schemas/state-root.schema.yaml
34538c782d77077107fe92c1e7a788eaad0a904f43f1c41562805a2f9332ebd0  skeleton:.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json
3508d71ce2e844da1b6058b80d86e05382635cecf1749843a170d54c2f85d78b  frontmatter:.claude/workspaces/seo/blueprints/satellite-network.md
382586db2bae2c7702c8406592a6aa38cf57e34acc456469621fea20fe15182a  skeleton:.claude/schemas/browser-run-manifest.schema.yaml
38c9b2149a7512f23dfb181b010fb917c7fcf5e338cbe080871343f3f4d6e348  skeleton:.claude/schemas/skill.schema.yaml
3be596156fa3dfae5a3d3da1a16901d2fa31b807f45df04c89d68e457ea265bf  skeleton:.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json
3caac96a17893b3c256bb099ec1e3b36374ad623d0e51a25392b8a2840cd76bc  frontmatter:.claude/workspaces/website/blueprints/national-brand-website.md
4b6ff7a55f3c30b194bfd2af92fc37c88138801611f34ad2314c2ef8ff8288ec  frontmatter:.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md
4db194a18636e852331eef5948db7c9faab1c14bc36a9e41ce8e7db60443e90d  skeleton:.claude/workspaces/seo/satellite-network/schemas/site-domains.schema.json
50c0e1cd3cc9853837ea9e530ba9876e2ef86c8889e9ab2b6b405fa4c431c687  skeleton:.claude/schemas/browser-recipe.schema.yaml
55b2450ba55ae71c94ce1d5f34771deabd0d7c2ba61372a52fbaec6b2eef7fb0  skeleton:.claude/schemas/operator-invariant.schema.yaml
5850d9237f7e5f942b1aeffb3c89d750e92545f5cb8b6cd8d9f8088e82ed11cb  skeleton:.claude/schemas/resume-state.schema.yaml
702fc653bb21093ec202fa43e3363a5289dd6285862719337cfe5154c49b3ad9  frontmatter:.claude/workspaces/strategy/blueprints/journey-strategy-audit.md
80d5b0ba29f7a9460ebc18684a4adffaec8f7d565e0cc04e2d8b5859867faf20  skeleton:.claude/workspaces/pitch/schemas/clip-composition.schema.json
910d39c4654b9c9266fbe420ea528e31587809a1e4ef79f172267e934db31498  skeleton:.claude/schemas/extension.schema.yaml
93404bbbb17f36512b9c4497e5b369874b2e4d74901d69f9bfce971c0cc37daf  skeleton:.claude/schemas/config.schema.yaml
941783b3949402411e426bb7a7a7ad3477e0e56d7a3ca97a2aa061f88b518cd1  skeleton:.claude/schemas/browser-override.schema.yaml
963e5094936b3569e503d1b6cc4d9f9748ec6376d84cb0de24025666ad47f1c8  frontmatter:.claude/workspaces/seo/blueprints/technical-seo-audit.md
986e19b56a5ac703f1fb4ff5ef3b8e6bfca09498cdb90d7960b16fd373f188c1  package:scripts
9a2a2297a2317ed4466dd2048d6aeef3210b2a09ebb339396ed485d5c0b8a1a6  frontmatter:.claude/workspaces/global/blueprints/_template.md
9b60b4df9612ef44bcbc22528afda721d3eb846afd42d55d8112868ac16d523f  tsconfig:tsconfig.skills.json
a290b3a5a5bc2107554a37e86c390fd0a60224eca894654edc8e94c1bf341d2c  skeleton:.claude/schemas/state-workspace.schema.yaml
a5b8cb4b826bc52d3d4355d089414a8f45389ad759901d77a4aaca1311ac03d7  skeleton:.claude/schemas/batch.schema.yaml
a74b9f0ec18479ad207bb106338f31885a1f877bd2a2f7da5c000ba9e1c3eda2  frontmatter:.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md
a89ab319c0e29db49f396aaca13c9c8539989af4ea3035b23dce1254b79a0669  skeleton:.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json
b9beaed5417822a01459d7b9f34fc0fb64372237e5b49676686d3e288812705c  skeleton:.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json
b9ee09968b51a1197e42c72b9585d486f70cc244cb8ca49b14727ba080261c8b  frontmatter:.claude/workspaces/seo/blueprints/data-led-pr-campaign.md
cf6aace0b79a786135ddcedd5ca5d4490bd1fdc8bc068eee8bfaf0f8eb6e1469  skeleton:.claude/schemas/browser-pack.schema.yaml
dba936358f18f81c4e54a6a20309f19510bd506b66b8a9ac4c47ec11bb1b0f10  skeleton:.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json
dd660dd3c87c0c5bb30714079b88375f5154ef0bfa430eed2b6ac3b085c885b5  frontmatter:.claude/workspaces/global/blueprints/fixture-extension-proof.md
e2c37d950b6465a8d2e908e71710a5a554f46d290ecb24e2390cfd1e54de17b6  skeleton:.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json
f18df5cf026cbfbc81fb7cc8744c1d4a7fd52124234c2e65dbc07fc32c4958ea  skeleton:.claude/schemas/agent.schema.yaml
f950f02bccd2868bc14e074ffc21c8ccc7659ac3f3ec7444f5160e5f5ad2fe5f  skeleton:.claude/workspaces/seo/satellite-network/schemas/page-inventory.schema.json
fa5e03ad1647bf82554a14bbdf8aa6be412b18e3e9f4f34688ee4f107ee7e222  frontmatter:.claude/workspaces/pitch/blueprints/client-pitch-presentation.md
fd3ff02c939abf225d56e9c9cb7aa637f3129396e2665f7325515b1f6acdddb3  frontmatter:.claude/workspaces/website/blueprints/ecommerce-website.md
```

## Satellite Verifier Needles (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`)

Walker keying confirmed live: the blueprint walk keys on frontmatter only (`validateBlueprint`, `:208-220`); body structure is otherwise free. Whole-body/whole-file needle assertions that bind this leaf's prose surfaces:

- `satellite-network.md` body: must contain `foundation-init` (`:217`, `:571-573`); must NOT contain `pbn-init` or `network-init` anywhere (`:217-218`) — not even as historical mentions.
- `runbook.md` (`.claude/workspaces/seo/satellite-network/runbook.md`): must contain the substrings `dev-cf-domain-purchase` and `sequential` (`:377`) and `admin-bootstrap-operator-ds` and `idempotent no-op` (`:379`).
- Absence assertions: `.claude/commands` must not exist; `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` must not exist (`:280-285`).
- `issues/**/*.md` (excluding `issues/worktrees/`) must not contain the coordination-ask-registry table header (`:247-278`) — binds this leaf's own issue artifacts.

## Path-Freeze List (grep-built, external consumers named)

Every workspaces file referenced by path or import from outside its own package. Paths rename-frozen; Decision 8's `git mv` allowance suspended.

| Frozen path | External consumers |
|---|---|
| `seo/satellite-network/schemas/pbn-network-config.schema.json` | `arch-define-entity/scripts/check-leaf-9-dependency.ts`, `cast-pbn-status-report/scripts/lib/paths.ts`, `test-audit-pbn-network/test/fixtures/cross-leaf-enum-inventory.json`, `write-pbn-content/test/content-weaver-contract.test.ts`, `seo/blueprints/satellite-network.md`, `reference-index.md` |
| `seo/satellite-network/schemas/ledger.schema.json` | `cast-pbn-status-report/scripts/lib/paths.ts`, `dev-cf-pages-deploy/scripts/libraries/ledger.ts:2` (ES import), `dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts:4`, `test-audit-pbn-network/subroutines/validation/post-audit.md`, `test-satellite-network-blueprint.ts:164`, `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/schemas/page-inventory.schema.json` | `write-pbn-drip-cadence/scripts/validate-schemas.ts:15`, `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/schemas/site-domains.schema.json` | `write-pbn-drip-cadence/scripts/validate-schemas.ts:16`, `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/schemas/page-kind-anatomies.schema.json` | `write-pbn-content/test/content-weaver-contract.test.ts:76`, `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/schemas/voice-seed.schema.json` | `write-pbn-content/kit/quickref.md`, `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/phase-input-map.json` | `orchestrator-wrapper.ts:53` (runtime read, in-package), `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/scripts/orchestrator-wrapper.ts` | `test-satellite-network-orchestrator-wrapper.ts:7` (import; in `hooks:selftest`), `test-satellite-network-blueprint.ts:13` (import), `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/scripts/pbn-ledger.ts` | `test-satellite-network-blueprint.ts` (import), `seo/blueprints/satellite-network.md` |
| `seo/satellite-network/lib/origin.ts` | `reference-index.md` |
| `pitch/schemas/pitch-outline.schema.json` | `dev-create-pitch/subroutines/composition/draft-pitch-outline.md`, `pitch/blueprints/client-pitch-presentation.md` |
| `pitch/schemas/clip-composition.schema.json`, `pitch/schemas/voice-config.schema.yaml` | `pitch/blueprints/client-pitch-presentation.md` |
| `seo/data-led-pr-campaign/schemas/*` | package-internal only (`README.md`, sibling schemas via `$ref`, `seo/blueprints/data-led-pr-campaign.md`) — still rename-frozen per Non-Goals |

`draft-script-shared.mjs` has zero pre-existing references (fresh name for Gate C1).

## Per-Schema Hash/Snapshot-Sensitivity Verdicts

Grep across `.claude/` for `createHash`/`JSON.stringify`/snapshot patterns over schema files found no consumer that hashes or serializes any schema object:

- `ledger.schema.json` (guilty-until-proven-innocent) — CLEARED. `ledger.ts:2` imports it solely to pass into `writeJsonAtomic` → `assertValidSchema` (ajv validation; `atomic-write.ts:5-9` stringifies the *value*, never the schema). `test-satellite-network-blueprint.ts:163-167` compiles it with ajv to validate sample ledgers per state. Descriptions are ajv annotations; validation results unaffected.
- `pbn-network-config.schema.json` — CLEARED. All consumers `ajv.compile`/validate (`content-weaver-contract.test.ts:82`); `test-pbn-approve-trust-boundary.ts` asserts the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` const/default values (structure, frozen anyway).
- `page-inventory` / `site-domains` — CLEARED. `validate-schemas.ts:23-26` runs `ajv.validateSchema` only.
- `page-kind-anatomies`, `voice-seed`, pitch schemas, data-led schemas — CLEARED. Validation/prose consumers only.
- `.claude/schemas/*.yaml` — CLEARED. Hook consumers parse and validate; `hash-canonical.ts` and `checksums.json` cover `.claude/hooks/**` files only, not schemas.
- `hooks:parity` / `checksums.json` — scoped to `.claude/hooks/**`; no surface this leaf edits is checksummed.

Verdict: description-string additions are hash-safe in every schema, provided skeletons stay frozen (proven by the skeleton hashes above).

## Lane Classification

- **prose-only**: all blueprint `.md` bodies (frontmatter frozen); `seo/satellite-network/{README.md,runbook.md}` (needles above bind runbook); `seo/data-led-pr-campaign/README.md`; `examples/*.example.md`; `.claude/{agents,browser-packs,extensions}/README.md` + `pack.md`/`extension.md`/`agent.md`; `.claude/guides/*.md`; `.claude/shared/section-catalogs/README.md`; `.claude/README.md`; root `CLAUDE.md`, `README.md`.
- **description-only**: 14 `.claude/schemas/*.yaml` (description strings/comments; includes the `browser-override.schema.yaml:3` fact fix); workspace `*.schema.json` description strings (high-traffic fields only).
- **code-polish (gated)**: `seo/data-led-pr-campaign/scripts/*-draft.mjs` + new `scripts/draft-script-shared.mjs` (Gate C1); `seo/satellite-network/scripts/orchestrator-wrapper.ts` (Gate C2); `pbn-ledger.ts`/`lib/origin.ts` format-only; `.claude/scripts/preview-server.ts` docs-only.
- **shared-data (frozen)**: `.claude/shared/**/*.{mjs,json}` asset/catalog content; `templates/**` under data-led; `*.example.json`; `pack.yaml`/`extension.yaml`/`manifest.yaml`; `phase-input-map.json`; `*-deliverables.mjs` (out of extraction scope, diagnostic only).
- **root-config (freeze-only, no diff expected)**: `package.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`.

## Gate C1 Evidence

Reference captures were taken before any extraction edit by `capture-c1.mjs` (session scratchpad, `c1-before/`), which reuses each test file's own fixture builders (`artifact`/`createRuntime`/`validDraft` or `validArticle`) extracted verbatim from the unmodified test sources. Per draft script it captured: `--help` stdout, no-arg stderr/status, and one full fixture success run (status, stdout, produced artifact bytes, runtime file listing), with the mkdtemp suffix and run date normalized.

Extraction result: 11 helpers moved to `scripts/draft-script-shared.mjs` — `requireStringFlag`, `optionalStringFlag`, `readText`, `writeText`, `readMarkdownArtifact`, `writeMarkdownArtifact`, `getStringField`, `sha256`, `extractSection`, `normalizeClaimText`, `sendPromptToBrowserCore`. All were byte-identical (JSDoc included) across the three drafts, verified mechanically before extraction.

`assertTokenAlignment` was byte-identical but was **excluded**: it calls `meaningfulWords`/`normalizeWords`, which differ per draft (domain-specific stopwords), so extracting it would rebind those references to a single implementation and change validation semantics. It stays in each draft. (The first extraction attempt included it; the test run caught the `ReferenceError` immediately and the helper was restored verbatim from HEAD.)

Proceed criteria, all met:

- All helpers package-local (`scripts/` sibling; the package has no shared-module primitive, so the new file follows the package's flat `scripts/` layout).
- `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/*.test.mjs` — 55 pass, 0 fail, test files unmodified (`git status` clean on `tests/`). Note: `node --test <dir>/` fails on this Node version (24.18.0) when passed the bare directory; the explicit `*.test.mjs` glob is the working invocation.
- Post-change captures (`c1-after/`) byte-match `c1-before/` for usage stdout, no-arg status and error message, fixture status/stdout/artifact/file listing (after mkdtemp-suffix normalization; the fixture sha256 values in stdout are byte-equal). The only divergence is stack-trace file/line locations in the no-arg trace, which moved into `draft-script-shared.mjs` — an inherent, expected consequence of extraction; the thrown message is identical.

Deliverables-sibling diagnostic (out of extraction scope): the three `*-deliverables.mjs` share 13 same-named top-level functions, of which 6 are byte-identical across all three (`formatDeliverableDate`, `getStringField`, `optionalStringFlag`, `requireRunDate`, `requireStringFlag`, `writeText`); they also duplicate 6 helpers now in `draft-script-shared.mjs` (`getStringField`, `optionalStringFlag`, `readMarkdownArtifact`, `readText`, `requireStringFlag`, `writeText`). Recorded as a deferred finding — the package tests cover the deliverables scripts only through the draft pipeline, so extraction there lacked the plan's instrumentation.

## Gate C2 Evidence

`loadPhaseInputMap()` (`orchestrator-wrapper.ts`) now caches the parsed map in a module-level promise (`phaseInputMapCache ??= readFile(...)`). Contract recorded in a code comment at the cache site: `phase-input-map.json` is static within a process run — one reader (this module), no writer anywhere in the tree. Proceed criteria met: `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` ok and `bun run test:satellite-network-blueprint` 23/23 PASS, both unmodified; `bun run hooks:typecheck` clean.

## Parity Notes Per Family

- **Strays/guides**: `pack.md` empty `## Signoffs` heading filled with the factual promotion bar (prose only; pack registry reads `pack.yaml`, reports only `pack.md` presence); `creating-agents.md` description comment corrected from "one sentence summary" to the 40-80-word semantic format `agent.schema.yaml` actually enforces (min 200/max 600 chars); `creating-skills.md` folder-structure fence given a `text` language tag. No validator consumes guide prose. `preview-server.ts`, `.claude/README.md`, `agents/README.md`, `_template/agent.md`, extensions READMEs: already conforming, no edit.
- **Schemas (.claude/schemas)**: `browser-override.schema.yaml:3` one-word fact fix ("issue" → "schema") in the top-level description; no test asserts that string (`test-browser-override-schema.ts` uses synthetic descriptions). Skeleton hash unchanged. Other 13 YAML schemas already carry accurate field descriptions; no edit.
- **Blueprints**: ecommerce `## Verification Strategy` drift repaired — its "Manual/system phases such as project-init, info-gathering, and deployment" sentence wrongly listed deployment (deployment phases are skill-bound to `dev-cf-workers-deploy` in all three website blueprints); normalized to the national-brand/local-business sentence, making the shared `## Architecture` + `## Verification Strategy` blocks byte-identical across the three (verified by diff). Cross-reference dedup rejected as planned: blueprints are read standalone. All frontmatter blocks byte-unchanged (hash map). Satellite blueprint body already conforming — no edit, needles intact.
- **Satellite workspace prose**: `README.md` stale schema versions corrected to live consts (`pbn-network-config` 0.4.0→0.5.0, `ledger` 0.2.0→0.3.0, matching the schema files and `ledger.ts`'s `upgradeLedgerForWrite` "0.3.0"); dead pointer to nonexistent `issues/satellite-network/SERIES.md` removed. `runbook.md` Phase Reference table completed from 16 to the frozen 18 phases (the two `test-audit-design-impeccable` phases were missing) and renumbered; "phase 15" corrected to "phase 17 (`per-site-deploy`)". Verifier needles preserved verbatim; `test:satellite-network-blueprint` 23/23 immediately after.
- **Workspace schema descriptions**: `pbn-network-config.schema.json` — description strings added to 10 top-level operator-facing fields (`_schema_version`, `network_id`, `package`, `client`, `geography`, `strategy`, `drip_cadence`, `sites`, `network_concurrency_cap`, `per_site_overrides`), grounded in the schema's own constraints and the foundation README's init-time invariants. Structural skeleton hash unchanged; consuming tests green (`content-weaver-contract.test.ts`, `test-pbn-approve-trust-boundary.ts`, satellite verifier). `ledger.schema.json` cleared but deliberately not enriched: it is machine-written, its validation errors are tool-facing, and enrichment there is authoring, not polish.
- **Workspace code**: Gate C1/C2 above; `pbn-ledger.ts` and `origin.ts` already conforming — no edit, exported shapes byte-frozen by inspection.
- **Shared**: `section-catalogs/README.md` already conforming; catalogs/assets untouched.
- **Root files**: root `README.md` — doc link moved below the H1 into the closing sentence (heading-first file shape); root `CLAUDE.md` no edit (lean by design); `.claude/README.md` no edit; `package.json`/tsconfigs zero diff (frozen-map proof).
- **Reference index**: one row added for the new `draft-script-shared.mjs` (skill-mandated for new indexed-scope files); no other row's purpose changed.

## Escalations (filed, not executed)

1. **Tsconfig strictness tension** (inherited): `quality-standards.md` Part I mandates `noUncheckedIndexedAccess`/`verbatimModuleSyntax`; live tsconfigs omit both and `tsconfig.tests.json` sets `strict: false, noImplicitAny: false`. Default: no change. Operator decision needed for any tightening (new compile errors across the tree).
2. **`hooks:selftest` runner sketch**: the 68-entry `&&`-joined chain in `package.json` is order-bearing and fail-fast-bearing. Proposed shape: `scripts/run-selftests.ts` reading an ordered manifest and reproducing `&&` short-circuit semantics exactly. Deferred for separate operator approval.
3. **`test-preview-server.ts` deletion proposal**: zero references (no package script, hook, or doc points at it; its sibling `preview-server.ts` is referenced by `interaction-checkpoints.md` and `browser-default.md`). Left untouched this leaf; proposed for deletion on that evidence.

## Deferred Findings

- Section-catalogs lack the `version.json` their sibling shared asset folders carry — consistency gap, not fixed (a new file could affect folder-enumerating consumers).
- `pbn-ledger.ts` writes live operator state under `.spec/` — live-state surface note; format-only posture holds (no edit was needed this leaf).
- Deliverables-sibling duplication (measured above, Gate C1 Evidence).
- `.claude/docs/browser-project-overlays.md:58` repeats the "This issue supports ..." wording fixed in `browser-override.schema.yaml`; that file is leaf 14's surface — flagged for `polish-framework-docs`, not edited here.
- The runbook's Failure Modes table does not list the two impeccable-audit phases; recovery guidance for them was not invented this leaf.

## Closeout

- Frozen-map recapture after all edits: `INDEX.sha256` identical to baseline (all 43 surfaces).
- `bun run framework:verify` at closeout: exit 0.
- Final diff review: every hunk matched its file's assigned lane (see lane classification).
