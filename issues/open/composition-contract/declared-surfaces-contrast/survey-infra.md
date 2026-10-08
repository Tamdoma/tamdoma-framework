# Survey: test/recording infrastructure for declared-surfaces-contrast

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast
Brief: issues/open/composition-contract/declared-surfaces-contrast/brief.md (criterion 8 = 3 recorded real runs; criterion 9 = fixture site built from replayed outputs).

## 1. launchSkillSession

Defined in `.claude/workflow/scripts/lib/session-trace.ts` (230 lines, the only definition; only tests and capture drivers call it — nothing under .claude/hooks/ defines another).

Signature and types (verbatim):

    export interface SkillLaunch { consumer: string; prompt: string; model: string; effort: string; skipPermissions?: boolean }

    export interface SkillDispatchRecord {
      session_id: string; skill: string; handoff_path: string; tool_use_id: string; agent_id: string;
      child_transcript_path: string; dispatched_at: string; stopped_at: string;
    }

    export interface SessionRecord { argv: string[]; cwd: string; session_id: string; dispatches: SkillDispatchRecord[] }

skipPermissions flow — `buildArgv` verbatim:

    if (launch.skipPermissions === false) {
      argv.push('--allowedTools', 'Skill');
    } else {
      argv.push('--dangerously-skip-permissions');
    }

So `skipPermissions: false` = spawn `claude -p` with `--allowedTools Skill` only; every other tool is governed by the consumer's own permission settings (comment: "grants only the Skill tool, leaving every other tool to the consumer's own permission settings"). The session runs with `cwd = launch.consumer` and env `TAMDOMA_CAPTURE_HOOK_STDIN: '1'`; after exit 0 it parses session_id from stdout JSON, then collects Skill dispatches from `<consumer>/.temp/hook-capture/` (`pretool-<toolUseId>` names the dispatch, `posttool-<toolUseId>` carries `tool_response.agentId`, `subagentstop-<agentId>` carries `agent_transcript_path`). Session timeout 1_800_000 ms; subagentstop wait 120 s.

`checkChildTier` (same file) is the "child model that writes effort" check. Failure codes: `unrelated-child` (transcript path mismatch, or any entry with different agentId/sessionId), `no-assistant-requests`, `effort-missing` (any assistant entry without `effort`), `model-mismatch`, `effort-mismatch`. The expected pin is an argument — callers pass the skill's SKILL.md frontmatter pin (see §3).

### Trusted consumer / .temp/proof-34b

Two consumer builders exist:

1. `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — the one the leaf brief means. `CONSUMER_ROOT = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer'` — fixed path in the MAIN framework checkout, not the worktree. `createAcceptanceConsumer()`: refuses a dirty source tree (`DirtyWorktreeError`), reads HEAD as revision, runs `checkConsumerTrust` (read-only: requires `projects[<root>].hasTrustDialogAccepted === true` in `~/.claude.json`; throws `ConsumerTrustError` naming the operator action "run claude once at that path and accept the trust dialog (proof 35a)"), takes an flock at `<consumerRoot>.flock`, deletes the whole folder, extracts `git archive HEAD`, materializes scratch assets, rewrites SKILL.md injectors to the consumer path, `git init`, `bun install --frozen-lockfile`. Header: "This module NEVER writes the trust store and never passes a permission-skip flag." Returns `{ root, revision, env }` with `ANTHROPIC_API_KEY CLAUDE_PROJECT_DIR TAMDOMA_TEST_SPEC_ROOT CLAUDE_CODE_EFFORT_LEVEL` stripped.
2. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — exports `acceptConsumerTrust`, which WRITES the trust store. The composition-spine capture driver uses it for its lane-dedicated sibling `.temp/proof-34b/consumer-spine`. offer-prep-route/review-B flagged trust-writing as a contract violation; the spine gets away with it because its consumer is a private sibling path.

Known hazard (apply-change-routes/review-A.md N1): the shared `.temp/proof-34b/consumer` can be wiped mid-session by a sibling rebuild — "a mid-session rebuild can still orphan a launch ... Rerun is the recovery." The flock serializes rebuilds only, not sessions.

## 2. bun run hooks:selftest

package.json:8:

    "hooks:selftest": "bun test --isolate ./.claude/hooks/tests",

No dedicated runner file — bun's own test runner over every `*.test.ts` under `.claude/hooks/tests/`. Recordings live inside the test tree at `.claude/hooks/tests/fixtures/<name>/recordings/<stage>/`. There is NO global recording manifest or registry: a recording is "registered" by (a) its committed directory and (b) a test file that reads it. The spine fixture adds a per-fixture `stages.json` manifest, asserted by its own test but consumed by nothing else.

## 3. Recorded-skill-run precedent: composition-spine

Only precedent for recorded design-*/dev-* skill runs: `.claude/hooks/tests/fixtures/composition-spine/`, replayed by `.claude/hooks/tests/composition-spine.test.ts` (311 lines). Two committed recordings: `recordings/stage-2/` (design-create-compositions) and `recordings/stage-10/` (dev-assemble-batch).

Per-recording layout (stage-2):

- `meta.json` — the source/revision/date/capture-command carrier (verbatim):

      {
        "stage": 2,
        "skill": "design-create-compositions",
        "captured_at": "2026-10-07T14:51:08.183Z",
        "claude_version": "2.1.292 (Claude Code)",
        "revision_hint": "5f9e8a255879f027437064c3b302514d6cc64f41",
        "launch": { "model": "claude-sonnet-5-5", "effort": "medium", "skipPermissions": false,
                    "prompt": "Invoke the Skill tool with skill design-create-compositions and args ... Then stop." }
      }

- `session.json` — verbatim `SessionRecord` (argv incl. `--allowedTools Skill`, cwd, session_id, dispatches[]).
- `handoff.json` — the handoff sent verbatim.
- `transcript-child.jsonl` — the forked child transcript copied from `agent_transcript_path`.
- `captures/` — `pretool-*.json`, `posttool-*.json`, `subagentstop-*.json` hook-stdin snapshots.
- `output/` — what the skill wrote, plus `log.md`. stage-10 also carries `inputs/` (exact worker reads: composition.json, page-data, manifest, batch assignments, unit spec).
- `stages.json` — fixture-level manifest of 12 stages {n, name, mode (`recording`|`real`|`stand-in`|`script-backed stand-in`), provenance}.

Capture driver: `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (committed; run manually: `bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2`). It rsyncs the lane's `.claude/`, `integrations/`, `shared/` + dependency manifests into `.temp/proof-34b/consumer-spine` (own trusted sibling via `acceptConsumerTrust`), writes the handoff into the consumer, launches `launchSkillSession({ consumer, prompt, model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false })` with STRIPPED_ENV saved/restored, requires exactly one dispatch of the expected skill, runs `checkChildTier` against the pin read from the CONSUMER's `.claude/skills/<skill>/SKILL.md` frontmatter via `extractFrontmatter`, snapshots captures + outputs, writes meta.json (`captured_at`, `claude --version`, `git rev-parse HEAD`).

Replay (composition-spine.test.ts): pure offline replay — "no network, no claude spawn, writes only under os.tmpdir". Loads `session.json`, asserts exactly one dispatch of the named skill, argv contains model/effort/`--allowedTools`/`Skill`, reruns `checkChildTier(dispatch, {path, entries}, skillPin(skill))` against the LIVE repo's `.claude/skills/<skill>/SKILL.md` pin, then asserts on recorded outputs (composition schema, consumer-keyed joins in the built .astro page). A stage-6 "script-backed stand-in" reruns the real `extract-template-family.ts` and requires byte-equal output vs the recorded inputs.

Child-tier reality: the spine parent runs sonnet-5-5/medium; the recorded CHILD is opus-5-5/medium because `design-create-compositions`, `design-create-design-system` and `design-create-components` SKILL.md all pin `model: claude-opus-5-5`, `effort: medium` today. The child model comes from the dispatched skill's frontmatter, not the launch argv. Brief criterion 8's "(Sonnet 5.5)" therefore needs a decision: repin those SKILL.md frontmatters to claude-sonnet-5-5 (lookup-tools-webfetch did exactly this for arch-create-analytics-config — its implementation/brief-6.md), or accept opus/medium children (apply-change-routes/review-B bounced an unpinned opus child). checkChildTier requires effort present + model/effort equal to the expected pin argument; the plan should name the expected pin per recording.

## 4. Fixture sites

Two kinds exist:

- Hand-assembled `dist/` trees: `.claude/skills/dev-build-astro/scripts/fixtures/<case>/dist/` — 114 committed `.build-origin.json` files, all stamped e.g. `{"site":"https://example.com","base":"/","built_root":"dist","build_id":"fixture-real-id-pass","built_at":"2026-01-01T00:00:00.000Z","routes":["/"]}`. Consumed by self-test modes of the dev-build-astro verify scripts (verify-sitemap.js, verify-404.js, consent-lifecycle, nav-closure, ...).
- One real Astro project built in-test: `.claude/skills/dev-build-astro/test/mpa-navigation/` (committed package.json, bun.lock, astro.config.mjs, src/, component-library/, composition-maps/). Its `run.js` does `bun install`, `bunx astro build` into `dist-mpa/`, plants a decoy `dist/` ("a verifier that ignores --dist-root and joins project/dist itself lands on this foreign tree (no .build-origin.json) and fails"), runs `astro check`, serves dist-mpa over a real http server, and runs nav assertions. `build-origin.cjs` is registered as an Astro integration writing `.build-origin.json` + `.build-published.json` on `astro:build:done` with `{site, base, built_root, build_id: sha256 tree-hash, built_at, routes[]}`.

Canonical pattern file: `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — already extended by sibling leaf dist-root-binding (issues/open/verifier-boundaries/dist-root-binding): it now emits build_id + routes, newer than this leaf's design.md claims ("saves only site/base today").

NO shared "build a consumer site fixture end to end" helper exists — no site-fixture.ts / run-fixtures.ts builds an Astro site; skill run-fixtures.ts files are corpus runners for agent subroutine specs. Each fixture rolls its own driver. The spine stage-10 recording produces an assembled .astro page but no built site — its stage 11 render verification is an explicit stand-in. Closest precedent for criterion 9: a committed Astro fixture project whose src/data are seeded from the recorded outputs, built in-test via `bunx astro build` with the build-origin integration — mpa-navigation's shape, fed by spine-style recorded outputs.

## 5. development-render-verify wiring

Phase declarations (verbatim), local-business-website.md:195-201:

      - name: development-render-verify
        skill: test-verify
        checkpoint: false
        scope: render
        route: render
        repairs_with: dev-assemble-batch

advertising-landing-page.md:151-158 — identical except `route: render-minimal`.

Route lists live in `.claude/skills/test-verify/SKILL.md` frontmatter (verbatim excerpt):

    routes:
      default:        [verify/render-coverage, verify/image-coverage, verify/meta-content-coverage, verify/nav-render-coverage]
      render:         [same four]
      render-minimal: [verify/render-coverage, verify/image-coverage]
      fixture-final:  [verify/render-coverage]

Subroutines are markdown files at `.claude/skills/test-verify/subroutines/verify/*.md` (15 today: render-coverage, image-coverage, meta-content-coverage, nav-render-coverage, css-output-coverage, ...). A new contrast measurement = a new `verify/<name>.md` subroutine + route-list additions (render, render-minimal; likely default/fixture-final too) + blueprint coverage rows.

Coverage/PCC table header (local-business-website.md:1482; identical at advertising-landing-page.md:1323):

    | id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |

Existing development-render-verify rows (local-business 1534-1546):

    | local-business-rendered-output-omission-example | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-904 | .claude/skills/test-verify/subroutines/verify/render-coverage.md |
    | local-business-image-slot-coverage | development-page-assembly-finalize | development-render-verify | handoff:fidelity_sources->approved_image_sources | runtime:image-coverage-report | test-verify | verification-phase | development-render-verify | PCC-LBW-911 | .claude/skills/test-verify/subroutines/verify/image-coverage.md |
    | local-business-section-markdown-piping | development-page-assembly-finalize | development-render-verify | - | - | skill-gate-script | skill-gate-script | markdown-leak-dist | MLP-LBW-001 | .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js |

Landing equivalents: `landing-image-slot-coverage` PCC-LAND-027 (test-verify/verification-phase, line 1360), `landing-section-markdown-piping` MLP-LAND-001 (skill-gate-script, 1366).

Valid enums (contracts-verify.ts): enforced_by = `handoff-schema | hook | deterministic-deliverable-verification | skill-gate-script | test-verify | framework-verify`; blocks_at_kind = `phase | checkpoint | hook | verification-phase | skill-gate-script | framework-verify-script`. A "one function script in development-render-verify" row would most likely take `test-verify | verification-phase | development-render-verify | <new code> | .claude/skills/test-verify/subroutines/verify/<name>.md` in BOTH blueprints — and check ecommerce-website.md + national-brand-website.md, which also exist in .claude/workspaces/website/blueprints/.

`contracts:verify` parses every workspace blueprint's coverage tables (`parsePhaseContractsCoverage` / `runPhaseContractsCoverageChecks` in `.claude/hooks/infrastructure/phase-contracts-coverage.ts`), and `.claude/hooks/tests/contracts-verify.test.ts` exercises the parser inside hooks:selftest. New rows are validated (columns, enums, evidence paths). Upkeep-owner footer lines under the table name which meta skill owns each row.

## 6. Exact script names (package.json verbatim)

- `"hooks:parity": "bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts"`
- `"contracts:verify": "bun .claude/workflow/scripts/contracts-verify.ts"`
- `"hooks:selftest": "bun test --isolate ./.claude/hooks/tests"`
- `"framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core"`
- `"framework:verify:fast": "bun run --sequential --no-exit-on-error hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index"`
- Existing contrast-adjacent: `"test:token-contrast": "bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test && bun test ./.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts"` (in framework:verify:core). verify-token-contrast.ts currently imports `parseContrastTokens` from test-audit-satellite-network's contrast-core — design.md says it gains an "own website reader, stops importing contrast-core.ts:98-119".

## What new work must register with

- R1 — Recordings: new `.claude/hooks/tests/fixtures/<name>/recordings/<stage>/` dirs in the spine shape (meta.json: stage/skill/captured_at/claude_version/revision_hint/launch; session.json; handoff.json; transcript-child.jsonl; captures/; output/; inputs/), a capture script following `composition-spine/scripts/capture.ts`, and a replay `*.test.ts` under `.claude/hooks/tests/` (picked up automatically by hooks:selftest). If reusing the spine, extend stages.json + composition-spine.test.ts; brief criterion 8 explicitly allows the composer recording to BE spine stage-2 if its fixture is extended to cover all three background states (current stage-2 sections exercise content_mapping forms, not background states).

- R2 — checksums.json: `.claude/hooks/checksums.json` pins every `.claude/hooks/**/*.ts` EXCLUDING `scripts/` (272 files, includes `tests/`), regenerated by `bun .claude/hooks/scripts/generate-checksums.ts` (README "Adding New Hooks" step 6). New .ts files under hooks (a new replay test) need it regenerated. Fixture data (json/jsonl/md) is not covered. No automated freshness check was found — it is a manual-step convention. `hooks:typecheck:state-fixtures` compiles only 4 named harness files; other fixture .ts is covered by tsconfig.hooks.json scope.

- R3 — Contrast script + subroutine: new subroutine md + runner script, route-list additions in test-verify SKILL.md, coverage rows in the blueprints with a new failure_code prefix (existing prefixes: PCC-*, MLP-*, NVC-*, IPW-*, MDC-*, DSM-*, CLC-*), a package.json script + framework:verify:core entry if it carries a self-test mode like sibling gates (test:sb-* pattern), and a fixtures dir (dev-build-astro/scripts/fixtures or test-verify/test pattern).

- R4 — Playwright/live boundary: design.md requires the measured-contrast proof "end to end on a built fixture site with Playwright (headless Chromium, trace on, no video)". Existing e2e precedent: `test:e2e:*` scripts using playwright test with an evidence dir. These are NOT inside hooks:selftest or framework:verify — the replay in selftest is offline; the live build+measure needs its own script entry.

- R5 — Consumer: `createAcceptanceConsumer` gives the trusted `.temp/proof-34b/consumer` (read-only trust; DirtyWorktreeError means recordings must run after the lane commits; CONSUMER_ROOT points at the MAIN checkout). The spine used a dedicated sibling + acceptConsumerTrust because it needed uncommitted lane files rsynced in. Either pattern is established; a dedicated sibling avoids the shared-path wipe race.

- R6 — Child-tier decision (see §3): all three target skills pin opus-5-5/medium in SKILL.md today; the recorded child's model is whatever the skill frontmatter says. A literal "Sonnet 5.5 child" requires repinning those files; "child that writes effort" is satisfied by the existing pins as long as checkChildTier is given the SKILL.md pin. The plan must pick one and record the expected pin in each recording assertion.

- R7 — dist_root contract: dist-root-binding (sibling leaf) owns publishing the build record + `inputs.dist_root`; pattern-build-origin.cjs in this worktree already emits build_id/routes. The contrast script should read `inputs.dist_root` only, with named errors for missing/empty/wrong folder per criterion 6 — the mpa-navigation decoy-dist pattern is the established test for it.
