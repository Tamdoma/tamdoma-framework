# Plan: photo-generate

Slot A synthesis from `brief.md` and `design.md` (binding shape producer-shape-final.md with D1–D10 corrections). The design has no `Open for the plan:` questions; every design choice below is a plan decision implementing the locked design, not reopened scope.

## Decisions

- D1 — CLI surface: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts`, run as `bun .claude/skills/dev-render-satellite/scripts/photo-generate.ts --network <id> [--approve <sha256>]` from the repo root (design D9). Exports `runPhotoGenerate(options)` so tests inject `fetchImpl`, `getKey`, `warn`; `main()` supplies `fetch`, `() => resolveSecret('OPENAI_API_KEY')` and `console.warn`. `import.meta.main` gates the CLI entry (photo-gate.ts convention).
- D2 — Plan contract (design D3): `<networkArtifactRoot(networkId)>/00-network/photo-generation-plan.json`, shape `{network_id, sites: [{site_id, direction, jobs: [{slug, subject, treatment_visible}], skipped: [{slug, reason}]}]}`, parsed once at the boundary; a plan failing the shape halts `PHOTO_PLAN_INVALID`. `plan_hash` = sha256 of the plan file bytes via `../../../hooks/infrastructure/hash-canonical` `sha256` (same helper photo-gate.ts uses).
- D3 — CLI constants: `POST https://api.openai.com/v1/images/generations`, model `gpt-image-2.5-flare-2026-09-08`, `size 1536x1024`, `quality medium`, `n 1`, `output_format jpeg`, `MAX_REQUESTS_PER_JOB = 2`, request timeout 120 s via `AbortSignal.timeout(120_000)` (design D5). The printed dry-run summary is `{jobs, model, size, quality, max_requests, plan_hash}` built from these constants plus the parsed plan.
- D4 — Prompt (design D1/3a): `${subject}. ${direction}. ${constraints}` joined with `". "`. Constraint block is the P3-recorded constant verbatim (the test asserts equality against the recorded block); jobs with `treatment_visible: false` drop the sentence `Treatment or equipment visible.`
- D5 — Approval: with no `--approve` the CLI prints the summary and exits 0 without any call; an `--approve` unequal to `plan_hash` halts `PHOTO_APPROVAL_MISMATCH` (exit non-zero) naming both hashes, before any call. `--approve` equal to the hash runs every eligible job. There is no approval record file; provenance stores the plan hash.
- D6 — Eligibility per job before any call for it (design D5/D7): (a) the job's `06-images/pages/<slug>/` drop folder must exist or the job is refused `PHOTO_DROP_FOLDER_MISSING` before any call; (b) the job is skipped when its latest provenance entry under the same `plan_hash + site + slug` is `saved` with identical `prompt` and `settings` and a `sha256` equal to the file's current bytes; (c) the job is skipped when its latest entry under the same plan hash is `uncertain` (reported as possibly charged and needing a new plan approval); (d) the job is skipped when requests already recorded under the same plan hash reach 2 (counted across runs; the within-run retry also draws from this bound).
- D7 — Provenance: `<networkRoot>/00-network/photo-generation.json`, `{_schema_version: "1.0.0", attempts: [...]}`; each attempt records `plan_hash, site, slug, file, model, prompt, settings, request_id, started_at, finished_at, outcome (saved|failed|uncertain), usage, sha256`, plus `status` and `error` body on failure. Order (design D7): the JPEG is written first, then the whole provenance file is rewritten. An unparseable provenance file halts `PHOTO_PROVENANCE_INVALID` before any call.
- D8 — Retry/error policy (design D6): 429, 5xx and pre-send network errors (fetch throws before the request is sent) retry once within the 2-request bound, each retry emitting one `warn` JSON line `{warn: 'transient', status?, request_id?}`; any other 4xx is never retried. A timeout (`AbortSignal.timeout`) or socket error after send (fetch resolves but `res.text()`/`res.json()` rejects) is recorded `uncertain`, reported as possibly charged, never retried. When a job ends `failed` or `uncertain` the CLI records the attempt, continues remaining jobs, then raises `PhotoGenHalt` carrying the last error's request params (never the key), `status` and `body`, so the run exits non-zero.
- D9 — Key handling (design D9): `resolveSecret('OPENAI_API_KEY')` is called lazily once, only after approval matched and at least one job is eligible, so dry runs never touch the env. `readSecret` registers the value, so every stderr/error/provenance path goes through `redact`-able text and the key never reaches argv, output, error text or provenance.
- D10 — Response parsing: request id is the `x-request-id` header (design D8); `data[0].b64_json` is decoded to bytes and written to `06-images/pages/<slug>/generated.jpg` unchanged (no conversion, C3); `usage` is stored as returned.
- D11 — Test architecture: `test/photo-generate.test.ts` uses a minimal artifact root — a temp `CLAUDE_PROJECT_DIR` holding `seo/satellite-network/<NETWORK>/00-network` plus the drop folders the plan names; `beforeEach` wipes the network root. The criterion-1 gate half lives in `test/photo-gate.test.ts` and imports `runPhotoGenerate` dynamically inside that one case so the file's 27 existing tests still run while the module is unimplemented.
- D12 — `scripts/photo-generate.ts` is added to the `skills:typecheck` list in `package.json` (every dev-render-satellite script is listed there).

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — CLI conventions: PhotoGateHalt code+site shape, `parseArgs`/`usage`, `import.meta.main`, `networkArtifactRoot`/`siteArtifactRoot` use, ajv boundary parse, sha256 helper import path.
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts` — `validatePhotoEntries` JPEG/WebP + 1600px cap the saved bytes must pass; `PhotoEntry` shape the gate consumes.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — Procedure step 3 (the same-dispatch reply) and the placement lane block this leaf edits.
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `resolveSecret`/`readSecret`/`redact`/`SecretHalt` semantics.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot` resolution (CLAUDE_PROJECT_DIR → `seo/satellite-network/<id>`).
- `.claude/skills/dev-render-satellite/test/photo-generate.test.ts`, `test/photo-gate.test.ts`, `test/fixture-ctx.ts`, `test/photo-fixtures.ts` — committed criterion tests and fixture helpers.
- `.claude/skills/dev-render-satellite/test/fixtures/photo-generate/site-01-response.json`, `site-02-response.json` — P3 recorded responses (request ids `req_0777b128fe8f4f5993d2efdccbd006cb`, `req_c4693543a93247bca024804c39a709b1`).
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` — grounding; no lesson changes this leaf's mechanism.
- `issues/chart/image-generation-lane/slots/p3/p3.ts` (tracked in `issues/`, sparse-checkout-excluded in this worktree; read via `git show HEAD:...`) — the recorded request shape the body must equal.
- `design.md` — binding decisions and D1–D10 corrections.
- Root `.env.example` — where `OPENAI_API_KEY=` is added.

## Needed interfaces

- `runPhotoGenerate(options: {network_id: string; approve?: string; networkRoot?: string; fetchImpl?: FetchLike; getKey?: () => string; warn?: (line: string) => void}): Promise<PhotoGenerateResult>` — `FetchLike = (url: string, init?: {method?: string; headers?: unknown; body?: string; signal?: AbortSignal}) => Promise<Response>`; `PhotoGenerateResult = {jobs, model, size, quality, max_requests, plan_hash}`. Defaults: `networkArtifactRoot(network_id)`, `fetch`, lazy `resolveSecret`, `console.warn`.
- Throws `PhotoGenHalt(code, message)` for `PHOTO_PLAN_INVALID`, `PHOTO_APPROVAL_MISMATCH`, `PHOTO_PROVENANCE_INVALID`, `PHOTO_DROP_FOLDER_MISSING`, `PHOTO_JOB_FAILED`; `SecretHalt` for a missing key. CLI `main()` prints `HALT <code>: <message>` to stderr and exits non-zero.

## Implementation checklist

Serial-solo: every unit depends on the CLI landing first, so each wave holds one unit and implement-issue's serial-solo rule applies — A implements the plan itself.

### Wave 1 — U1: CLI + typecheck list

Owns: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts`, `package.json` (`skills:typecheck` line only).
Builds D1–D10: plan parse + hash, dry-run summary, approval gate, per-job eligibility, fetch loop with timeout/retry/outcomes, JPEG save, provenance rewrite, lazy key + redaction, `main()` CLI.

### Wave 2 — U2: subroutine doc + env template

Prerequisite: U1 (doc text names the landed flags and codes).
Owns: `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.env.example`.
- Procedure step 3: how the orchestrating agent writes `00-network/photo-generation-plan.json` (per site one `direction`; per selected page a job `{slug, subject, treatment_visible}`; every other eligible page a `skipped` entry with a one-line reason; `treatment_visible` only on treatment/service jobs; a page whose subject is a named place or landmark is always skipped because a generated landmark is fabricated evidence — design D4), runs `photo-generate.ts --network <id>` for the printed hash, and relays the approval inside the same dispatch before answering `done` (the phase auto-advances; a later dispatch cannot carry it). Approval binds to the plan hash; `done`/`skip`/`keep` without a plan make no calls.
- Placement lane additions: the emitted placements carry every retained entry of each site the run touches so `done` cannot erase existing photos (C6); a generated file named in `00-network/photo-generation.json` that shows a recognizable face is left out of placements with a one-line reason in the run report (D1 — the face rule applies only to generated files; operator photos may show faces).
- `.env.example` gains `OPENAI_API_KEY=` with a blank value (design D9).

## Verification

Runner: `bun test` (repo toolkit `bun:test`; `test:render-satellite` script exists at AKROGON_BASE). All criterion proofs run through `akrogon run-check --name <label> -- <cmd>`.

Test-red evidence at plan.synthesis (both red before any product code, committed in `test(photo-generate): criterion tests...`):
- `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` → `Cannot find module '../scripts/photo-generate'` — check `pg-cli-tests-red2`: 1.
- `bun test -t "photo-generate gate half" ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → same module error scoped to the new case, 27 existing cases untouched — check `pg-gate-half-red`: 1.
- Earlier attempt `pg-cli-tests-red` additionally exposed missing worktree deps, fixed by the configured setup `bun install --frozen-lockfile --backend=copyfile` (not a leaf change).
- Condition-case temporary edits: none run — no product code exists at plan.synthesis; per-decision violations are asserted as negative cases inside the committed tests below (each case fails on the violation named).

| # | Criterion proof (observation) | Test | Command | Size | Rerun trigger |
|---|------------------------------|------|---------|------|----------------|
| 1 | Approved run: `generated.jpg` bytes equal the recorded `b64_json` unchanged; one provenance entry with every required field (`saved`, request id from header, usage 467 tokens, sha256 of the file); then `runPhotoGate --reply done --placements` accepts it as `hero-image`/`hero`. | `photo-generate.test.ts` "criterion 1"; `photo-gate.test.ts` "photo-generate gate half" | `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts`; `bun test -t "photo-generate gate half" ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | seconds (CLI file); ~1 min (gate half: shared fixture build in beforeAll) | any change to save path, provenance schema, plan hash, or the replay fixtures |
| 2 | No approval → 0 fetch calls, summary fields, no files written; mismatched approval → `PhotoGenHalt` naming both hashes, 0 calls. | two "criterion 2" cases | `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` | seconds | any change to the approval gate |
| 3 | Same approval rerun: `saved`+matching entry → 0 calls; drifted file bytes → 1 call; `uncertain` latest → 0 calls + "possibly charged" on the raising run; 2 recorded requests → 0 calls; unparseable provenance → halt before calls. | five "criterion 3" cases | same | seconds | any change to resume/eligibility/provenance counting |
| 4 | 429 retried once (2 calls, one structured warning, outcome `saved`); 400 not retried (1 call) and raised error carries params+status+body, never the key; pre-send error retried once; post-send socket error → `uncertain` not retried; serialized error + provenance never contain the key. | four "criterion 4" cases | same | seconds | any change to retry classification, error shape or secret handling |
| 5 | Sent body equals `{model, prompt: subject+". "+direction+". "+constraints, size 1536x1024, quality medium, n 1, output_format jpeg}`, URL pinned, `Authorization: Bearer <key>`; `treatment_visible: false` drops the treatment sentence only. | two "criterion 5" cases | same | seconds | any change to the constraint constant, prompt join or request shape (a change needs a fresh paid capture per standing design) |
| 6 | `photo-gate.md` states the plan+hash+same-dispatch approval flow, the retained-entries rule and the generated-file face rule. | instruction text; shown by the diff (design: no vanity test) | `git diff $AKROGON_BASE...HEAD -- .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` reviewed at implement end | seconds | — |

Recorded-output binding (standing design): the replay fixtures are byte-copies of P3 captures (`issues/chart/image-generation-lane/slots/p3/site-{01,02}-response.json`, two real 200 responses under the final request shape); model-facing inputs replayed are the P3 subject/direction/constraint strings as sent; consumers replaying them are the CLI tests above. The non-`treatment_visible` prompt variant was never sent to the model and stays an unproven open limitation — recorded here for review, per the brief's permission to preserve real limitations.

Condition tracing (per-criterion conditions vs the decision that can reachably break them; each violation named gets a case above):
- Between approval and call nothing may reach the API (D5): mismatch/no-approval cases run through the full run path and count calls — break = any call.
- A job must not exceed 2 requests total or re-call after `uncertain` (D6/D8): the cap case records 2 attempts across a run and asserts a third run sends 0; the uncertain case asserts a rerun sends 0 and the raise names possibly charged. Break = a third sent request or a re-call.
- Resume must not re-spend on an unchanged job (D6b): saved-skip case asserts 0 calls; drifted-bytes case asserts 1 call so the skip is pinned to the sha256 equality, not folder occupancy. Break = a call, or silence after drift.
- Retry only by status class (D8): 429/5xx/pre-send each assert exactly one warning and at most 2 calls; 400 asserts 1 call and no warning. Break = any retry of a non-transient status or a second retry.
- The key must never leave the process boundary (D9): error and provenance serialization are searched for the key value; `resolveSecret` is reached only after approval and eligibility (untestable timing detail traced: dry-run paths return before `getKey` is invoked — the criterion-2 cases pass a `getKey` that would still return KEY, so a leak there would surface in output). Break = key substring anywhere in serialized error/output/provenance.
- Provenance must reflect every attempt, including failed and uncertain ones (D7): the 400 and socket cases assert `failed`/`uncertain` entries with status/error. Break = a sent request with no recorded attempt.
- A dropped `generated.jpg` must satisfy the gate's `validatePhotoEntries` as `hero-image`/`hero` (D10/C3): the gate-half case runs the real validator through `runPhotoGate`. Break = `PHOTO_ENTRY_INVALID` or `PHOTO_TARGET_UNRESOLVED` on the recorded bytes.
- File-write order JPEG→provenance (D7): a crash between them leaves bytes without an entry; the job then re-runs and overwrites — a permitted state by design D7 (bytes are identical input-derived output, provenance stays the count of record). Traced, no case: no test can observe the interleaving without fault injection machinery the brief does not buy.

Operator blockers: none. `akrogon status photo-generate` prints no `Missing:` env lines; `OPENAI_API_KEY` is read only at consumer-run time inside the process (D9), and the root `.env.example` documents the name — nothing a seat must obtain now.

Docs affected: `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (one line per edit above) and `.env.example`. No agent or other doc is touched; `SKILL.md` and the parent handoff text need no change because the gate's subroutine doc is the dispatch's operative text.

Conflicts brief vs design: none — the design's D1–D10 corrections are the locked surface and win where they refine the brief (e.g. D8 request id via header, D7 provenance rewrite order).

Kept outputs this pass: `pg-cli-tests-red`, `pg-cli-tests-red2`, `pg-gate-half-red` (paths in the run log lines above; also under `implementation/check-*.log`). No paid launches, no grants consumed, count lines: none.
