# Subroutine: lanes/satellite

## Purpose

Map write-satellite-content output into the review, then rebind the page hashes so verification still passes.

## Input

- Target: `network_root` from the previous phase handoff. Each site's copy is under `<site>/04-content/`.
- Rule: `writer_brief_path` is `.claude/skills/write-satellite-content/kit/quickref.md`, section `## Writing brief`.
- Voice: each page brief's `editorial_identity` in `<site>/04-content/briefs/<slug>.json`. It is the publication's voice, never the client's.
- Facts: the brief and dossier facts bound through the evidence draft's `claim_bindings` in `<site>/04-content/evidence/<slug>.json`.

## Process

Pages under `pages/` are assembled output bound by hash to their evidence and the weave manifest. Never edit them directly. Per edited page:

1. Edit `<site>/04-content/bodies/<slug>.body.md` per SKILL.md Step 4. Keep the `[[BODY_LINK_HOST]]` sentinel and every dilutor link target.
2. Update the evidence draft: `claim_bindings` for any changed number, and `anchor_judgments_body_sha256` for the new final body. Compute that hash with the command in `.claude/skills/write-satellite-batch/SKILL.md` `## Work`. Set `session_id` and `tool_use_id` to this review session's own.
3. Assemble until it prints `ASSEMBLY_OK`. On an `ASSEMBLY_FINDING` line, fix the body or evidence draft and rerun.

```bash
bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <brief_path> <body_path> <evidence_path>
```

Never edit the frontmatter `title`. After all pages, finalize once so `weave-manifest.json` rebinds:

```bash
bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>
```

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check satellite <network_root> <log_path stem>.before.json
```
