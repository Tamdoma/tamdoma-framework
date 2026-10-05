---
name: cast-draft-changelog
description: |
  Drafts client-facing changelog artifacts from a session narrative and real workspace file changes. It reconciles every claim to changed files, derives canonical links when site URLs are needed, runs deterministic humanizer validation, and writes an unpublished markdown deliverable for operator review. Use it for honest client update notes, not developer release notes or Discord broadcast sending.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: cast
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/draft-changelog
  dry-run:
    - phases/dry-run
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS" --page 10`


# Client Changelog Draft

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `phases/draft-changelog` | Run the full verified changelog pipeline and write the markdown deliverable. | The operator wants a client changelog artifact created. | ordered-only | workspace_root, narrative, proof_source | deliverable path, log |
| `phases/dry-run` | Run the full pipeline without writing. | Tests, previews, or review need the rendered markdown only. | ordered-only | workspace_root, narrative, proof_source | rendered markdown |
| `prep/gather-change-proof` | Observe or validate the changed-file proof set. | Claims need file-backed evidence before render. | ordered-only | proof_source | changed file list |
| `mapping/render-changelog` | Convert sourced narrative claims into grouped client-facing changelog markdown. | Proof exists and changelog body must be produced. | ordered-only | change_narrative, changed files | claim map, body markdown |
| `validation/preflight` | Validate handoff schema and narrative-lane inputs. | Every invocation before proof or render. | ordered-only | handoff | preflight evidence |
| `validation/post-render` | Enforce claim sourcing, link structure, and humanizer validation. | Changelog claims and body have been rendered. | ordered-only | claim map, body markdown | validation result |
| `finalize/atomic-write` | Atomically write the verified markdown deliverable. | Draft mode passed every validation gate. | ordered-only | rendered document | write result |

When the resolved route carries no entries, use `handoff.inputs.mode` or the operator objective to select `phases/draft-changelog` or `phases/dry-run`. A resolved route with entries executes exact targets in order. Never use `Agent` from inside this leaf skill.

## Dispatch

Run startup before dispatch. Read the handoff JSON from `$ARGUMENTS`, validate `$schema: "handoff-v1"`, extract `handoff.inputs.*` and `handoff.outputs.*`, then run the selected subroutine procedure.

## Purpose

This skill authors one unpublished client changelog markdown artifact under `/.spec/broadcasting/deliverables/client-changelog/`. It treats the session narrative as drafting input, never proof; proof comes only from real modified files in the target workspace.

## Input

Required handoff inputs:
- `workspace_root`
- `proof_source`, one of:
  - `{ "type": "git-workspace" }` — observe live working-tree changes (default posture)
  - `{ "type": "provided-file-list", "files": [...] }` — listed files must exist and be working-tree changed
  - `{ "type": "committed-range", "pre_ref": "...", "post_ref": "..." }` — proof is the two-tree diff between commits; `post_ref` defaults to `HEAD`; git-required
  - `{ "type": "attested-file-list", "files": [...], "lookback_commits": 50 }` — listed files must exist and appear in the last `lookback_commits` commits; git-required
  - `{ "type": "trusted-claim-set", "files": [...] }` — existence floor only; the change claim is trusted, and the mode never reads `change_narrative`

Narrative input:
- Direct/operator invocation captures the live-session narrative at the invocation boundary.
- Spawned, headless, deterministic, or rerun paths provide `change_narrative`.
- If neither narrative lane is available, halt with `MISSING_NARRATIVE`.

Optional handoff inputs:
- `mode`: `write` or `dry-run`
- `change_narrative`
- `canonical_domain`
- `link_overrides`
- `frozen_date`
- `slug`

Required narrative line format for deterministic scripts:

```text
- Plain client-facing change text. [area:Area Name] [source:path/to/file] [url:/optional-path]
```

Multiple sources use comma-separated paths inside one `[source:...]` token.

## Process

1. Run `scripts/preflight.ts`.
2. Run `scripts/reconcile.ts` to observe or validate changed-file proof.
3. Run `scripts/render-changelog.ts` to create a typed claim-to-source map and markdown body.
4. Run `scripts/link-check.ts` when links are present.
5. Run `scripts/humanizer-wrapper.ts` through the shared validator CLI.
6. In write mode, run `scripts/atomic-write.ts`.
7. Write the execution log and return `DONE`. `scripts/run-changelog.ts` composes steps 1-6 and stamps `proof_source_type`, `evidence_tier`, the proof file list, run mode, and the write result into the JSON log at `outputs.log_path` (default `.spec/broadcasting/logs/client-changelog/run.json`). Only completed runs log; a halted run throws its halt code and writes nothing.

## Validation Checklist

- [ ] Handoff JSON was read before work began.
- [ ] `change_narrative` or a captured live-session narrative exists before rendering.
- [ ] Every rendered claim has at least one changed source file.
- [ ] `provided-file-list` paths exist and, in git workspaces, are actually changed.
- [ ] `committed-range` refs resolve to commits, the range diff is non-empty, and the working tree is never consulted.
- [ ] `attested-file-list` paths exist and each appears within the committed-history lookback window.
- [ ] `trusted-claim-set` paths exist on disk.
- [ ] Git-backed proof modes halt with `NOT_GIT_WORKSPACE` on non-git roots.
- [ ] Every completed run stamps its proof mode and evidence tier into the execution log; no tier text lands in the client deliverable.
- [ ] Cited links are well-formed, canonical-domain scoped, and mapped to changed page files.
- [ ] Humanizer validator is invoked via its existing CLI and exit `1`/`2` blocks output.
- [ ] Write mode emits only after validation succeeds.
- [ ] `bun run test:cast-draft-changelog` passes.
