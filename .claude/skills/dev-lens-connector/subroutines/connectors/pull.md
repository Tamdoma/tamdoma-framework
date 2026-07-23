---
name: connectors/pull
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Run the integration pull and copy the snapshot byte-identically into the
  round-stamped durable artifact consumed by refine's annotations_path.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Review deliverable folder owning mockup or built-site session state."
outputs:
  - key: annotations_path
    type: path
    description: "`_lens-review/round-NNN/annotations.json` — the path to hand to refine."
---

# Subroutine: connectors/pull

## Purpose

Make the client's annotations durable. The runner's `pull` overwrites `.temp/integrations/lens/<project-id>/annotations.latest.json` in place on every run, so round N-1's snapshot is destroyed by round N unless copied out. This subroutine copies the snapshot into the round-stamped deliverable artifact and reports that path for the refine handoff's `annotations_path`. This is a leaf-static executable subroutine.

## Process

### Step 1: Runner Pull

```bash
bun run integration lens pull
```

Requires `LENS_PROJECT_API_KEY_PROD` and `LENS_PROJECT_ID_PROD`; a missing env or HTTP failure propagates as `HALT: LENS_RUNNER_COMMAND_FAILED` with the runner's typed context. The command writes `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`.

### Step 2: Byte-Identical Copy-Out (BLOCKING)

Resolve the parsed session variant and active round through `scripts/libraries/review-state.ts`. Use `_lens-review/` for `lens-review-state-v1` and `site-review/` for `lens-site-review-state-v1`. Copy `.temp/integrations/lens/<project-id>/annotations.latest.json` byte-identically to that subject's `round-NNN/annotations.json`.

```text
<subject-review-dir>/round-NNN/annotations.json
```

**PROHIBITED: any reshaping, filtering, reformatting, or key normalization.** Refine's parser is strict — `annotations_path` must parse as a JSON object with an `annotations` array or refine halts with `INVALID_ANNOTATIONS_ARTIFACT` — and the snapshot already has that shape. The copy is `cp`-equivalent; verify source and destination SHA-256 match. `.temp` stays the integration's own scratch surface.

### Step 3: Report The Refine Path

Report the destination path explicitly as `annotations_path`: mockup review hands it to design-create-mockup `phases/whole-skill-mockup-refine`; built-site review hands it to dev-build-astro `targeted/apply-site-annotations`.

### Step 4: Freshness Write

Through `scripts/libraries/review-state.ts`, record the facts this subroutine owns: the round's `annotations_path` on the session round row and the snapshot's `pulledAtIso` in the log. Atomic whole-file rewrite; no secret values.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
