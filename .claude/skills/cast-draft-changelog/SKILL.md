---
name: cast-draft-changelog
description: |
  Drafts client-facing changelog artifacts from a session narrative and real workspace file changes. It reconciles every claim to changed files, derives canonical links when site URLs are needed, runs deterministic humanizer validation, and writes an unpublished markdown deliverable for operator review. Use it for honest client update notes, not developer release notes or Discord broadcast sending.
version: "1.0.0"
_schema_version: "3.0.0"
model: sonnet
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: cast
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
context_loading:
  mode: legacy_full
---

# Client Changelog Draft

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `phases/draft-changelog` | Run the full verified changelog pipeline and write the markdown deliverable. | The operator wants a client changelog artifact created. | ordered-only | workspace_root, narrative, proof_source | deliverable path, log |
| `phases/dry-run` | Run the full pipeline without writing. | Tests, previews, or review need the rendered markdown only. | ordered-only | workspace_root, narrative, proof_source | rendered markdown |
| `prep/gather-change-proof` | Observe or validate the changed-file proof set. | Claims need file-backed evidence before render. | ordered-only | proof_source | changed file list |
| `mapping/render-changelog` | Convert sourced narrative claims into grouped client-facing changelog markdown. | Proof exists and changelog body must be produced. | ordered-only | change_narrative, changed files | claim map, body markdown |
| `validation/preflight` | Validate handoff inputs and writable output location. | Every invocation before proof or render. | ordered-only | handoff | preflight evidence |
| `validation/post-render` | Enforce claim sourcing, link structure, and humanizer validation. | Changelog claims and body have been rendered. | ordered-only | claim map, body markdown | validation result |
| `finalize/atomic-write` | Atomically write the verified markdown deliverable. | Draft mode passed every validation gate. | ordered-only | rendered document | write result |

When `handoff.subroutines` is omitted or empty, use `handoff.inputs.mode` or the operator objective to select `phases/draft-changelog` or `phases/dry-run`. Non-empty `handoff.subroutines` arrays execute exact targets in order. Never use `Task` or `Agent` from inside this leaf skill.

## Dispatch

Run startup before dispatch. Read the handoff JSON from `$ARGUMENTS`, validate `$schema: "handoff-v1"`, extract `handoff.inputs.*` and `handoff.outputs.*`, then run the selected subroutine procedure.

## Purpose

This skill authors one unpublished client changelog markdown artifact under `/.spec/broadcasting/deliverables/client-changelog/`. It treats the session narrative as drafting input, never proof; proof comes only from real modified files in the target workspace.

## Input

Required handoff inputs:
- `workspace_root`
- `proof_source`: `{ "type": "git-workspace" }` or `{ "type": "provided-file-list", "files": [...] }`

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
7. Write the execution log and return `DONE`.

## Validation Checklist

- [ ] Handoff JSON was read before work began.
- [ ] `change_narrative` or a captured live-session narrative exists before rendering.
- [ ] Every rendered claim has at least one changed source file.
- [ ] `provided-file-list` paths exist and, in git workspaces, are actually changed.
- [ ] Cited links are well-formed, canonical-domain scoped, and mapped to changed page files.
- [ ] Humanizer validator is invoked via its existing CLI and exit `1`/`2` blocks output.
- [ ] Write mode emits only after validation succeeds.
- [ ] `bun run test:cast-draft-changelog` passes.
