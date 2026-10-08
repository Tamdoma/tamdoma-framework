# Brief U7: recorded worker runs — driver + replay checker

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u7`

## 1. Goal

Plan.md D5 + brief criterion 9: one recorded real worker run per existing-file kind (extraction review, satellite update application, rendered re-judgment), each replayed by a committed checker. You write the driver and checker; A runs the live driver afterward and commits the evidence.

## 2. Numbered acceptance criteria

1. `.claude/workflow/scripts/run-unit-outcome-proof.ts` — driver modeled on `run-log-facts-proof.ts`: `createAcceptanceConsumer` (default `CONSUMER_ROOT`), `launchSkillSession` with `skipPermissions: false`, one batch handoff per kind seeded inside the consumer, evidence written under `.temp/unit-outcome-proof/evidence/<kind>/` inside the consumer then copied to the committed fixture dir `.claude/hooks/tests/fixtures/unit-outcome/<kind>/` (evidence.json + handoff.json + log.md + child transcript copy + seeded-file manifests).
2. Slot choice per worker pin (design deviation, recorded): `dev-extract-batch` and `write-satellite-batch` → `meta-batch-slot-6` (sonnet/high); `test-rendered-satellite-batch` → `meta-batch-slot-1` (opus/medium). `checkChildTier` runs against each worker's own pin.
3. Per kind the driver seeds the minimal real workspace the worker's declared reads need (a `review_only` unit's `path` must already exist — that is the point of these kinds), writes `manifest.yaml` + the handoff (`inputs.manifest_path` + `batch_assignments_path` + `output_path`, `work.items[]` one unit, `outputs.log_path`), dispatches via the slot skill, then runs `evaluateAttempt(handoff, log)` from `.claude/skills/_shared/scripts/unit-outcomes.ts` and records the disposition. Evidence carries `argv, cwd, claude_version, session_id, started_at, finished_at, wall_seconds, dispatch record, log_path, log_sha256, facts, dispositions, model, effort, date, capture_command, source_revision` (git rev-parse of the lane HEAD).
4. Seeded workspaces satisfy the seed contracts (lesson 2026-10-07): `.spec/` workspace roots exist, `deliverable_dir`/`output_path`/`spec_path`/`path`/`context_paths` resolve to real files, and the `batch.reads` declared fields exist on disk before dispatch.
   - extraction-review: minimal astro-ish root with `src/data/<family>/<slug>.json` present (the review target), `spec_path` = a writer-content markdown, `context_paths` = `composition_maps/templates/<family>.json` (+ meta-lookup optional), `review_for` + `review_only: true` on the item.
   - satellite-update: minimal `seo/satellite-network/<net>/` artifact root: `satellite-network-config.json` under `.spec/workspaces/seo/satellite-network/<net>/`, one site with `04-content/pages/<slug>.md` present, `04-content/briefs/<slug>.json` valid against `data/page-brief.schema.json` carrying an `update` block, manifest `_content-manifest.yaml`. The worker runs `assemble-page.ts` — seed every input it reads (check `assemble-page.ts` imports: sitemap? persona? dilutors? read its real requirements and seed exactly those).
   - rendered-review: network root with `<site>/08-review/capture/manifest.json` + captured png/json files the subroutine reads, `<site>/07-build/build-record.json` + `dist/`, plus one peer site with its own capture manifest (peers are read-only inputs).
   - Scope each kind to ONE unit; the worker runs once. If a seeded input turns out to be unreachable without a second subsystem (e.g. `assemble-page.ts` needs a deep stack), seed the smallest superset that makes it run — or return a mismatch naming the blocker.
5. `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — replays each committed evidence dir: re-parse `log.md` via `parseLogFacts` + the stored handoff context, re-run `evaluateAttempt` into a temp store, assert `facts.units[]` accepted and `dispositions` match `evidence.json`, assert `checkChildTier` on the transcript passes against the worker's pin, and `log_sha256` matches. `PROOF_DIR` env override like the log-facts checker.
6. `--dry-run` on the driver prints the three handoff JSONs and launch argvs without building the consumer or launching claude.
7. `bun run hooks:typecheck` clean on the two new files; the checker test passes once evidence lands (A runs the driver; until then the checker may be written but is allowed to `test.skip` when a fixture dir is absent — no: commit the test asserting presence of fixtures and let it fail loudly? Decide: evidence dirs are committed BY A before this test must pass; write the checker to `describe` per kind and `test` asserting dir exists — A lands evidence right after, so a missing dir should fail, not skip).

## 3. Read-first list

- `.claude/workflow/scripts/run-log-facts-proof.ts` — copy this structure verbatim where it fits.
- `.claude/workflow/scripts/check-log-facts-proof.test.ts` — checker shape.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `checkChildTier`, `buildArgv`, `SkillDispatchRecord`.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`.
- The three SKILL.md files (landed U4 edits on lane HEAD) + `compute-content-batch-assignments.md` (`review_for`/`review_only`), `rendered-satellite-review.md` (capture/peer/hash inputs), `write-satellite-batch/SKILL.md` + `assemble-page.ts` real input surface.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `.claude/hooks/tests/fixtures/unit-outcome/` (fixture dirs + README naming capture command per kind; actual evidence files land via A's driver run).

Interfaces: reuse `context-acceptance-consumer` + `session-trace` as-is. The consumer is rebuilt from the lane's committed HEAD — the driver may read lane files to seed into the consumer but the seeded tree must be self-contained inside the consumer.

## 5. Do-not, reasons and exceptions

- Do not launch `claude` or run the live recording — A owns live runs.
- Do not edit `unit-outcomes.ts`, the SKILL.md files, or the proof libs; a needed change is a mismatch return.
- Do not hand-write `log.md` fixture content — recordings only, never hand-patched.
- No new deps; `bun:test` + node stdlib.
- A conflicting requirement returns a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. `bun install`.
2. Read `run-log-facts-proof.ts` end to end; then each worker's input surface; write the checker first (it defines the evidence schema).
3. Write the driver with per-kind seed functions.
4. `bun run hooks:typecheck` + `bun .../run-unit-outcome-proof.ts --dry-run` pasted.
5. Commit (fixtures dir carries `README.md` per kind naming source, revision, date placeholder, capture command — evidence files land later).

Advisory size: 3-4 files, under 90 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u7 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:typecheck && bun .claude/workflow/scripts/run-unit-outcome-proof.ts --dry-run`

## 8. Done-when, evidence and report

Commit: `4b632371669d7931261ed7ad304739e3c8402ae0` — `feat: unit outcome proof driver + replay checker (U7)`

Changed files and reasons:
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — driver: `createAcceptanceConsumer` (throws on dirty tree), per-kind seed functions (extraction astro-ish tree; satellite update net with schema-valid `update` brief; rendered net with synthesized capture manifests, prior `site-review.json`, one peer), direct-mode batch handoffs matching `batchHandoffJson` emission, slot dispatch via `launchSkillSession` (`skipPermissions: false`, meta-batch-slot-6/6/1 per worker pin), in-process `evaluateAttempt` + `parseLogFacts` pinned to the consumer via `CLAUDE_PROJECT_DIR` + `resetRepoRootCache()`, post-run seeded-file snapshot (`seeded-files.json` + `files/` byte mirror) copied to fixture dirs, `--kind` filter + `--dry-run`.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — replay checker: materializes the snapshot into a temp root with sha256/byte-length verification, re-derives facts and dispositions through the shared parsers/API, replays `checkChildTier` against each worker's pin, asserts `log_sha256`; `UNIT_OUTCOME_PROOF_DIR` env override; per-kind tests fail loudly while evidence is absent (criterion 7 decision).
- `.claude/hooks/tests/fixtures/unit-outcome/{extraction-review,satellite-update,rendered-review}/README.md` — fixture contracts naming source/revision/date placeholders + capture command; evidence files land via A's live run.

Tests run:
- `bun run hooks:typecheck` — both new files clean; one pre-existing error at HEAD unrelated to this change: `.claude/skills/_shared/scripts/context-build.ts(215,50) TS2366` (reached via `validate-handoff-schema.ts` import chain; byte-identical at `eb76eccd8`).
- `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --dry-run` — all three handoff JSONs + launch argvs; exits 0, no consumer build, no claude. Output pasted below.
- `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — 15 tests, all fail on missing `evidence.json` (intended pre-evidence state per criterion 7).
- `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --help` — usage prints.

Known limitations:
- Handoffs carry `mode: 'direct'` (real batch emits `blueprint`) so the consumer needs no blueprint-state gate; every other field matches `batchHandoffJson` emission.
- Live run, evidence capture, and a green checker pass are unverified here — A owns the live recording; seeds encode verified input surfaces, but first-run worker behavior could expose a seed gap (a re-seed, not a driver change).
- `checkChildTier` path comparison replays the recorded transcript path verbatim (same convention as the log-facts checker).
- `source_revision` in evidence is the consumer's recorded lane HEAD (`createAcceptanceConsumer` returns it).

Unverified criteria: live-run portions of criteria 3/4/5 (dispatch, dispositions, replay equality) — pending A's recording; everything checkable without claude is verified above.

## Dry-run output

```
=== extraction-review ===
handoff .temp/unit-outcome-proof/handoffs/extraction-review.json:
{
  "$schema": "handoff-v1",
  "id": "unit-outcome-extraction-review-r1-b1",
  "mode": "direct",
  "skill": "dev-extract-batch",
  "objective": "Review the script-extracted data file for the unit the batch handoff carries.\n",
  "blueprint": "website/local-business-website",
  "phase": "development-data-extraction",
  "inputs": {
    "batch_id": 1,
    "manifest_path": ".temp/unit-outcome-proof/extraction/manifest.yaml",
    "batch_assignments_path": ".temp/unit-outcome-proof/extraction/_content-batch-assignments.yaml",
    "output_path": "/.temp/unit-outcome-proof/extraction/"
  },
  "verified_inputs": [
    "manifest_path",
    "batch_assignments_path",
    "output_path"
  ],
  "outputs": {
    "deliverable_dir": "/.temp/unit-outcome-proof/extraction/",
    "log_path": "/.spec/development/logs/dev-extract-batch/2026-10-08-unit-outcome-extraction-review-r1-b1.md"
  },
  "work": {
    "batchId": "b1",
    "parallel_max": 5,
    "items": [
      {
        "unit_id": "services-plumbing",
        "unit_type": "page",
        "page_type": "services",
        "path": "/.temp/unit-outcome-proof/extraction/site/src/data/services/services-plumbing.json",
        "output_path": "/.temp/unit-outcome-proof/extraction/site/src/data/services/services-plumbing.json",
        "spec_path": ".temp/unit-outcome-proof/extraction/writer-content/service-pages/services-plumbing.md",
        "context_paths": [
          ".temp/unit-outcome-proof/extraction/composition_maps/templates/services.json",
          ".temp/unit-outcome-proof/extraction/site/src/data/shared/meta-lookup.json"
        ],
        "review_only": true,
        "review_for": "services"
      }
    ]
  }
}
argv: claude -p --output-format json --model claude-sonnet-5-5 --effort low Invoke the Skill tool with skill "meta-batch-slot-6" and args ".temp/unit-outcome-proof/handoffs/extraction-review.json". Then stop. --allowedTools Skill
=== satellite-update ===
handoff .temp/unit-outcome-proof/handoffs/satellite-update.json:
{
  "$schema": "handoff-v1",
  "id": "unit-outcome-satellite-update-r1-b1",
  "mode": "direct",
  "skill": "write-satellite-batch",
  "objective": "Write the unit body and evidence draft per its spec_path brief, then run assemble-page.ts for the page unit.\n",
  "blueprint": "satellite-network-v2",
  "phase": "content-writing",
  "inputs": {
    "batch_id": 1,
    "manifest_path": "seo/satellite-network/u7-update-net/_content-manifest.yaml",
    "batch_assignments_path": "seo/satellite-network/u7-update-net/_batch-assignments.yaml",
    "output_path": "/seo/satellite-network/u7-update-net/"
  },
  "verified_inputs": [
    "manifest_path",
    "batch_assignments_path",
    "output_path"
  ],
  "outputs": {
    "deliverable_dir": "/seo/satellite-network/u7-update-net/",
    "log_path": "/.spec/writing/logs/write-satellite-batch/2026-10-08-unit-outcome-satellite-update-r1-b1.md"
  },
  "work": {
    "batchId": "b1",
    "parallel_max": 5,
    "items": [
      {
        "unit_id": "u7-update/drain-service",
        "unit_type": "service",
        "group": "u7-update",
        "path": "/seo/satellite-network/u7-update-net/u7-update/04-content/pages/drain-service.md",
        "output_path": "/seo/satellite-network/u7-update-net/u7-update/04-content/pages/drain-service.md",
        "spec_path": "seo/satellite-network/u7-update-net/u7-update/04-content/briefs/drain-service.json",
        "evidence_path": "seo/satellite-network/u7-update-net/u7-update/04-content/evidence/drain-service.json",
        "review_only": true
      }
    ]
  }
}
argv: claude -p --output-format json --model claude-sonnet-5-5 --effort low Invoke the Skill tool with skill "meta-batch-slot-6" and args ".temp/unit-outcome-proof/handoffs/satellite-update.json". Then stop. --allowedTools Skill
=== rendered-review ===
handoff .temp/unit-outcome-proof/handoffs/rendered-review.json:
{
  "$schema": "handoff-v1",
  "id": "unit-outcome-rendered-review-r1-b1",
  "mode": "direct",
  "skill": "test-rendered-satellite-batch",
  "objective": "Judge the assigned site against the injected rendered-satellite-review subroutine: P1 functional verdicts per captured page and P2 distinctness per shared page kind against the peer sites, then write site-review.json through the records module.\n",
  "blueprint": "satellite-network-v2",
  "phase": "network-rendered-review",
  "inputs": {
    "batch_id": 1,
    "manifest_path": "seo/satellite-network/u7-review-net/08-review/review-manifest.yaml",
    "batch_assignments_path": "seo/satellite-network/u7-review-net/08-review/_batch-assignments.yaml",
    "output_path": "/seo/satellite-network/u7-review-net/"
  },
  "verified_inputs": [
    "manifest_path",
    "batch_assignments_path",
    "output_path"
  ],
  "outputs": {
    "deliverable_dir": "/seo/satellite-network/u7-review-net/",
    "log_path": "/.spec/testing/logs/test-rendered-satellite-batch/2026-10-08-unit-outcome-rendered-review-r1-b1.md"
  },
  "work": {
    "batchId": "b1",
    "parallel_max": 5,
    "items": [
      {
        "unit_id": "u7-judge",
        "unit_type": "site",
        "path": "/seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json",
        "output_path": "/seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json",
        "spec_path": "seo/satellite-network/u7-review-net/u7-judge/08-review/capture/manifest.json",
        "review_only": true
      }
    ]
  }
}
argv: claude -p --output-format json --model claude-sonnet-5-5 --effort low Invoke the Skill tool with skill "meta-batch-slot-1" and args ".temp/unit-outcome-proof/handoffs/rendered-review.json". Then stop. --allowedTools Skill
```
