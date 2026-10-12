# Plan: backlink-run-identity

## Scope (locked)

One resolver script derives the backlink run's `site_slug` and `run_id` before every phase dispatch; handoffs carry the bound identity so `outputs_written` paths admit; setup's manifest init becomes a script step that refuses overwriting an existing manifest unless resume is explicit. `debate: no`; synthesis direct from brief, design, and live surfaces.

## Decisions

- D1 — Resolver CLI `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts`, run by the orchestrator before each phase handoff. Modes: new audit `bun resolve-run-identity.ts --root <workspaceRoot> --target-url <url> [--site-slug <override>] [--run-id <override>]`; resume `bun resolve-run-identity.ts --manifest <path/to/manifest.json>`. Success prints `{"site_slug","run_id"}` JSON on stdout, exit 0. Failures exit non-zero with a named reason on stderr: `RUN_FOLDER_OCCUPIED`, `MANIFEST_IDENTITY_MISMATCH`, `MISSING_TARGET_VOCABULARY`, `INVALID_TARGET_URL`, `SITE_SLUG_OVERRIDE_REJECTED`, `MANIFEST_NOT_FOUND`, `MANIFEST_UNPARSEABLE`, `USAGE`. The script is read-only in every mode: it never writes a file (design 3a).
- D2 — Slug rule lives once in the resolver (library 16-25 transcribed, no PSL): protocol-relative → `https:`; bare host → `https://`; host-only parse (path, query, fragment, credentials, port ignored); lowercase; strip one leading `www.`; strip trailing dots; reject IP literals and non-Punycode labels; `site_slug` = last two dot-segments; `target_url` = `https://<site_slug>/`. An override is accepted only when it is the host or a dot-suffix parent of the host (`host === override || host.endsWith("." + override)`); otherwise `SITE_SLUG_OVERRIDE_REJECTED`.
- D3 — `run_id` minting: `YYYY-MM-DDTHH-MM-SSZ-<8 random hex>` (fixture shape `2026-04-29T12-00-00Z` plus a random tail so two calls in the same second differ). `--run-id` preserves the existing optional setup override and makes the `RUN_FOLDER_OCCUPIED` refusal testable.
- D4 — `outputs_written` respelling: `<site-slug>` → `[site_slug]`, `<run_id>`/`<timestamp>` → `[run_id]`, `<run_root>` → `[run_root]`. The substitution engine (`substituteTemplateSegments`, subroutine-registry.ts:74) replaces `[key]` from `h.inputs`; angle spellings were never resolved (the cause of #222's parity refusal). The same respelling applies to prose in owned subroutine files, docs, and the blueprint so one spelling means one rule. `prep/target-resolution`'s `seo/<site-slug>/target-vocabulary.template.yaml` becomes `seo/[site_slug]/target-vocabulary.template.yaml`.
- D5 — Required-input declarations (criterion 8): setup requires `target_url`, `site_slug`, `run_id`; `resume` is added as an optional input. Pull requires `manifest_path`, `site_slug`, `run_id`. Analysis requires `manifest_path`, `backlink_pull_result`, `site_slug`, `run_id`. Review requires `manifest_path`, `site_slug` (binds its declared `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/` destination; `run_id` is not declared — no key consumes it). Setup's old optional `run_id`/`site_slug` overrides are removed: identity now arrives bound, minting moved out (D6).
- D6 — Manifest-init script `.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts`: `--root <dir> --site-slug <s> --run-id <r> --target-url <url>` creates `seo/<s>/backlink-pulls/<r>/raw/` plus `manifest.json` (same skeleton fields setup wrote today: `run_id`, `site_slug`, `target_url`, `input_source: null`, `target_resolved_at: null`, `preflight_doctor_status/notes: null`, `toxicity_window_days: 90`, `target_site_tokens`, `disavow_justification.status: unevaluated`, optional `discovery.*` via `--setup-fields-json`). Existing `manifest.json` in that run folder → `MANIFEST_EXISTS` exit 1, byte-identical. `--resume` keeps the recorded identity: verifies manifest's `site_slug`/`run_id` equal the args (`IDENTITY_MISMATCH` exit 1 otherwise) and writes nothing. `whole-skill-setup` steps 2-3 become this script invocation with the bound inputs; the manifest path `seo/[site_slug]/backlink-pulls/[run_id]/manifest.json` and the folder both appear in `outputs_written` via the template.
- D7 — Vocabulary gate: the resolver (new mode) checks `<root>/seo/<site_slug>/target-vocabulary.yaml` before printing identity; on absence it exits non-zero, prints the exact expected path and the template content (the `prep/target-resolution` step-7 shape), and writes nothing — the tree is unchanged. Resume mode skips the check (the run already passed setup; the manifest is the identity source). `prep/target-resolution` keeps its own missing-vocabulary HALT and template write for direct leaf dispatch; its step 7 text names the resolver's printed template as the same content.
- D8 — Admission handoff shape (test seam): `writeActiveWorkspaceState(.spec/orchestrator/state.md, 'seo')` at file top per `apply-change-routes.test.ts:63` so `deliverable_dir` under `seo/` passes `isActiveNamedWorkspaceArtifactPath` (path-security.ts:35,107). `deliverable_dir` is the resolved run dir `seo/<site_slug>/backlink-pulls/<run_id>/` for setup/pull/analysis and `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site_slug>/` for review. Resume-mode inputs are built by spawning the real resolver against the committed fixture manifest (LESSONS.md:108 lesson — proof uses resolver-built handoffs, never a fixture supplying identity).
- D9 — `scripts/smoke-promotion.ts` unchanged: its executable paths use concrete `seo/<fixture-site>/backlink-pulls/<name>/` joins already (line ~228 `createRun`); the angle spellings live in declarations and prose, not this script.
- D10 — Verifier literals follow the respelling (check.fix correction: merge `verify` red, review-B F3/F4 — `assert_subroutine_contract` and `assert_endpoint_default_context_docs` actively compare the live declaration text, so the literals are enforced contracts, not illustrative): `scripts/verify-toxicity-and-spam-signals-kits.py` expected paths → `seo/[site_slug]/backlink-pulls/[run_id]/raw/...`; `scripts/verify-canonical-pull-fixture.py` competitor endpoint literal → `@competitor:[slug]`. Only the literal expectation strings change; the compared declarations and endpoint behavior are untouched. Both scripts sit under `scripts/` (no test-segment basename), so no `Test-Change` trailer applies.
- D11 — New-test layout: `.claude/hooks/tests/backlink-run-identity.test.ts` (admission + declaration + angle scan; runs under blocking `selftest`), `.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts` and `init-run-manifest.test.ts` (CLI boundary per design; run directly and under `test:ahrefs-env-runner` which globs the directory, package.json:140). `bun test` spawns the scripts via `Bun.spawnSync(['bun', scriptPath, ...])` with `cwd: repoRoot` per `apply-change-routes.test.ts:40` convention.

## Read-first

- `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md` — rules 1-10 to move into the resolver; competitor-slug section stays
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` — frontmatter inputs, steps 1-4 to rewire to `init-run-manifest.ts`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` — slug-rule steps 2-4 become path/bound comparison; template step 7 keeps the same content
- `.claude/hooks/validation/validate-handoff-schema.ts:300-380` — substitution, unresolved `[key]` errors, `output-parity-mismatch`
- `.claude/hooks/infrastructure/subroutine-registry.ts:74-105` — `substituteTemplateSegments`, `outputPathSatisfiesDeclaredPath`, `resolveRouteEntries`, `loadSubroutineInputs`
- `.claude/hooks/infrastructure/path-security.ts:35-110` — `isActiveNamedWorkspaceArtifactPath`, `validateOutputPathPolicy`
- `.claude/hooks/tests/apply-change-routes.test.ts:40-63` — `writeActiveWorkspaceState`, spawn `cwd: repoRoot`, handoff shape
- `.claude/hooks/tests/audit-phase-inputs.test.ts` — sibling admission-test pattern
- `.claude/hooks/tests/harness/state-fixtures.ts:32` — `writeActiveWorkspaceState`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` — skill-side test conventions (mkdtemp workspaces, manifest fixtures)
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — Handoffs section to name the resolver
- `learnings/LESSONS.md:108` — share one derivation between writer and checker; fixtures from real upstream output
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json` — fixture `site_slug`/`run_id` shape

## Needed interfaces

- `validateHandoffSchema(handoff, skill, createHandoffValidationContext())` → `{ valid, errors, warnings }`
- `resolveRouteEntries(skill, null, route)` → `{ route, entries }`
- `loadSubroutineInputs(skill, entry)` → `InputManifest | null` (declaration assertion for criterion 8)
- `canonicalSubroutineMarkdownFiles()` → `{ skill, subroutine, path }[]` (angle scan)
- `writeActiveWorkspaceState(path.join(rootSpecDir(), 'orchestrator', 'state.md'), 'seo')`
- New: `bun scripts/resolve-run-identity.ts --root … --target-url … | --manifest …` → JSON `{site_slug, run_id}` / non-zero named errors
- New: `bun scripts/init-run-manifest.ts --root … --site-slug … --run-id … --target-url … [--resume] [--setup-fields-json …]` → manifest written / `MANIFEST_EXISTS` / `IDENTITY_MISMATCH`
- `bun run contracts:verify` — accepts the new `site_slug`/`run_id`/`resume` input declarations (criterion 8)

## Waves

### Wave 1 (disjoint owned paths, no shared test resource)

- U1 — New scripts `scripts/resolve-run-identity.ts` and `scripts/init-run-manifest.ts` (D1-D3, D6-D7).
- U2 — Phase-declaration edits: `whole-skill-setup.md` (frontmatter required/optional, steps 2-3 → manifest-init invocation, HALT list, outputs tables, verification), `whole-skill-pull.md` (+`site_slug`,`run_id` required; outputs_written respelled), `whole-skill-analysis.md` (+`site_slug`,`run_id` required; respelled), `whole-skill-review.md` (+`site_slug` required; respelled).
- U3 — Respell every `<site-slug>`/`<run_id>`/`<timestamp>`/`<run_root>` occurrence (frontmatter and prose) in: `scripts/verify-toxicity-and-spam-signals-kits.py` + `scripts/verify-canonical-pull-fixture.py` (D10) and `subroutines/analysis/{competitor-benchmark,diff-vs-prior-run,disavow-tail-build,findings-consolidate,toxicity-tiering}.md`, `subroutines/data/{ahrefs-anchors-pull,ahrefs-backlinks-pull,ahrefs-competitor-pull,ahrefs-referring-domains-pull,csv-normalise}.md`, `subroutines/finalize/promote-deliverable.md`, `subroutines/prep/csv-ingest-doctor.md`, `subroutines/report/{render-client-report,render-team-report}.md`, `subroutines/validation/{anti-ai-smell,source-citation-check}.md`, `docs/diff-resolution.md`, `libraries/url-normalisation.md` (slug-rule body reduced to the resolver pointer per design; competitor rules and Outputs section stay).
- U4 — Prep edit: `subroutines/prep/target-resolution.md` (steps 2-4 point at resolver rule / compare bound identity; template path respelled; step 7 names resolver template) — disjoint from U3 because url-normalisation lives in U3 and this file's `<site-slug>` edits ride with its semantic change.
- U5 — Orchestrator-facing text: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (Handoffs section names the resolver run before each phase boundary; `<site-slug>` respelled) and `SKILL.md` (Dispatch section + Input section describe resolver-bound `site_slug`/`run_id`/`manifest_path`, optional `resume`).

No dependencies between wave members by path ownership; the admission suite is red until every member lands, which is the intended red→green story rather than a unit ordering. One wave up to 3 workers: U1, U2, U3 run parallel; U4 and U5 are a second parallel pair (same wave budget — five units total split 3+2 by file count).

### Wave 2

- U6 — (only if merge order makes it needed: none) — all five units are path-disjoint; U4/U5 share Wave 1's second half of the 3-worker limit rather than a hard sequence. Marked wave-2 for the worker scheduler only when a slot frees.

## Checklist

- [ ] `scripts/resolve-run-identity.ts` — new + resume modes, JSON stdout, named non-zero errors, read-only, vocabulary gate prints path + template
- [ ] `scripts/init-run-manifest.ts` — creates run dir + skeleton manifest; `MANIFEST_EXISTS` byte-identical without `--resume`; `--resume` keeps recorded identity; `IDENTITY_MISMATCH` on disagreement
- [ ] Four phase files: `site_slug`/`run_id` (and review `site_slug` only) in `inputs.required`; `resume` optional on setup; respelled `outputs_written`
- [ ] 16 respelled files from the U3 list + `target-resolution.md` + blueprint + SKILL.md; grep `outputs_written` blocks for `<` returns zero
- [ ] `.claude/hooks/tests/backlink-run-identity.test.ts` + fixture manifest dir `fixtures/backlink-run-identity/seo/fixture-run.test/backlink-pulls/2026-04-29T12-00-00Z/manifest.json`
- [ ] `scripts/test/run-identity.test.ts`, `scripts/test/init-run-manifest.test.ts`
- [ ] Blueprint Handoffs section names resolver per boundary; SKILL.md dispatch names resolver before scope dispatch

## Done-criterion → proof map

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (new-audit JSON identity; deterministic slug; fresh run_id; override) | `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts` | slug-rule drift, run_id collision, override mis-accept/reject | seconds | resolver edits |
| 2 (setup handoff admitted; paths resolved; base red `output-parity-mismatch`) | `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts` (inside `selftest`) | declaration respell regression, missing required-key substitution, parity drift | seconds | phase frontmatter or validator edits |
| 3 (pull/analysis/review admitted; zero angle placeholders in outputs_written) | same hooks test (route cases + `canonicalSubroutineMarkdownFiles` scan) | any `<...>` path left in a subroutine declaration; review `site_slug` unbound | seconds | any subroutine frontmatter edit |
| 4 (missing `site_slug`/`run_id` refused naming the key) | same hooks test (negative cases) | declaration dropping the required key; error naming the wrong key | seconds | phase frontmatter edits |
| 5 (manifest init refuses existing; `--resume` keeps identity) | `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts` | overwrite regression, identity mismatch acceptance | seconds | init script edits |
| 6 (new mode refuses occupied run folder; resume returns recorded identity; mismatch refusal) | `bun test …/run-identity.test.ts` | missing occupancy check, path/identity parse drift | seconds | resolver edits |
| 7 (missing vocabulary: non-zero, prints path + template, tree unchanged) | `bun test …/run-identity.test.ts` | silent pass, file writes, missing template text | seconds | resolver or template edits |
| 8 (required declarations; contracts checker accepts) | `bun run contracts:verify` (inside `contracts` check) + declaration assertions in the hooks test | malformed frontmatter, checker refusal, key typo | seconds | phase frontmatter edits |

Recorded intended reds at test commit (`bun test` on the three new files): 18 fail / 0 pass.
- `backlink-run-identity.test.ts` (8 fail): 4 admission cases die spawning the absent resolver (`Module not found .../resolve-run-identity.ts`); the two missing-key cases die on the same spawn before asserting `site_slug`/`run_id` naming; the angle scan lists ~40 `seo/<site-slug>/...` and `<run_root>` declarations; the declaration assertion finds no `site_slug`/`run_id` in any phase manifest.
- `run-identity.test.ts` (6 fail): every case exits non-zero on `Module not found`; the refusal cases additionally miss the named reasons `RUN_FOLDER_OCCUPIED` / `MANIFEST_IDENTITY_MISMATCH` / vocabulary path+template output.
- `init-run-manifest.test.ts` (4 fail): `Module not found .../init-run-manifest.ts` on all four cases, including the `MANIFEST_EXISTS` / `IDENTITY_MISMATCH` named-reason assertions.

Base evidence for criterion 2's red side (probe against live validator before any edit): setup handoff with bound inputs is refused `output-parity-mismatch: outputs.deliverable_dir seo/example.com/backlink-pulls/... does not cover ... seo/<site-slug>/backlink-pulls/<run_id>` plus the same class for analysis (`findings.json`, `report-team.md`, `report-client.md`) and review (`.spec/.../<site-slug>`); pull passes only because it declares no `outputs_written`.

Full-suite run at test commit (`bun test --isolate --parallel=8 ./.claude/hooks/tests`): 3678 pass / 10 fail — the 8 planned admission reds plus two environment flakes in `bun runtime pin` (spawnSync/finalizer, unrelated surface, seen on base). `bun run contracts:verify` and `bun run hooks:parity` both pass at test commit.

## Verification

- `akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:selftest'"'"''`
- `akrogon run-check --name contracts -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run contracts:verify'"'"''`
- `akrogon run-check --name parity -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:parity'"'"''` (frontmatter edits can shift parity)
- `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` (direct; the scripts/test files also run inside merge verify via `test:ahrefs-env-runner`)

## Human docs

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — Handoffs section updated (resolver per boundary) — owned by U5.
- No other doc affected: `grep backlink` over `.claude/docs`, `.claude/guides`, `.claude/README.md`, `.claude/workflow/{AREA,spec,skill-shape-contract,phase-decomposition-rules}.md` finds only `docs/secret-env-operator-setup.md` (Ahrefs env doc, no path contract) and `orchestrator/extension-composition.md` (fixture-shaped illustrative example naming the skill id, not path spellings).

## Implementation notes (2026-10-12)

- U4/U5 run as Wave 2 (3-worker cap): no path or resource dependency on Wave 1 — the split is the wave size limit only, so both waves start from the same lane HEAD lineage.
- `init-run-manifest.ts` failure token for the identity disagreement is `IDENTITY_MISMATCH` (the tests' spelling); `MANIFEST_EXISTS` covers the refuse-without-resume case.
- `resume` is declared as an optional `boolean` input — `boolean` is in `MANIFEST_INPUT_TYPES` (`.claude/hooks/types/contracts.ts:1`) and `dev-build-emdash/subroutines/upgrade.md` already uses it.
- Workers write/edit no test. The three committed test files are A's proof surface; a red planned test after a unit lands returns as a mismatch, never a worker fix.
- The `.pi-command-logs/` directory in the worktree is agent tooling output; it is gitignored and never part of a commit.

## Known limitation (preserved, not fixed)

- `prep/target-resolution` still writes `target-vocabulary.template.yaml` and HALTs `MISSING_TARGET_VOCABULARY` on direct leaf dispatch; the resolver's earlier gate makes that path unreachable through the blueprint. The resolver only prints the template (design 3a — no new write authority).
- The promoted-pack path in `finalize/promote-deliverable` and `whole-skill-review` binds `[site_slug]` only; `run_id` never appears there by design (shared destination is per-site, not per-run).
- The two python verifiers' expectation literals were corrected to the `[key]` spellings at check.fix (D10); they enforce the live declarations textually, which the original D10 note missed.
