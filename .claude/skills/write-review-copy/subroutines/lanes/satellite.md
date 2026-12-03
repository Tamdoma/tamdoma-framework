# Subroutine: lanes/satellite

## Purpose

Map write-satellite-content output into the review, then rebind the page hashes so verification still passes.

## Input

- Target: `network_root` from the previous phase handoff. Each site's copy is under `<site>/04-content/`.
- Rule: `writer_brief_path` is `.claude/skills/write-satellite-content/kit/quickref.md`, section `## Writing brief`.
- Page job: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-<page_kind>.md`, with `page_kind` from the page brief. The page-kind template states the page's duties; a duty the body lacks is a brief miss to flag against the brief's `direction.section_intents`, not a part to restore. Briefs of the contact, thank_you and dilutor_choice kinds carry no `direction`; their duties stand alone.
- Voice: each page brief's `editorial_identity` in `<site>/04-content/briefs/<slug>.json`. It is the publication's voice, never the client's.
- Repair briefs: when a repair brief carries `copy_findings`, do not restore what an item removed; flag a conflict with the writer brief without editing.
- Facts: the brief and dossier facts bound through the evidence draft's `claim_bindings` in `<site>/04-content/evidence/<slug>.json`, plus the brief's `topic_facts` excerpt records and the draft's `topic_bindings`.

## Process

Pages under `pages/` are assembled output bound by hash to their evidence and the weave manifest. Never edit them directly. When the handoff sets `inputs.unit_ids`, pass `--units <unit_ids>` (ids `<site>/<slug>`) to SKILL.md Step 3's `record` command and the Exit `check` command below. Per edited page:

1. Edit `<site>/04-content/bodies/<slug>.body.md` per SKILL.md Step 4. Keep the `[[BODY_LINK_HOST]]` sentinel and every body link target.
2. Update the evidence draft: `claim_bindings` for any changed number, `topic_bindings` matching the facts the edited body states, and every `anchor_judgments` entry whose link sentence changed. Re-judge each stated fact against its `topic_facts` excerpt record — drop or narrow a statement the excerpt does not back — and update `topic_bindings` with the edits. Set `session_id` and `tool_use_id` to this review session's own.
3. Assemble until it prints `ASSEMBLY_OK`. The draft is read from `<site>/04-content/evidence/<slug>.json` by convention. Resolve the brief the page last assembled with — a swap-repaired page's brief sits at `briefs/repairs/<slug>.json`, not `briefs/<slug>.json`:

```bash
bun .claude/skills/write-satellite-content/scripts/assembly-brief.ts <site>/04-content <slug>
bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <resolved_brief_path> <body_path>
```

   An edited body first reports `anchor_judgment_body_mismatch: judgments cover <old> body hashes to <new>`. Once step 2's judgments match the edited body, set the draft's `anchor_judgments_body_sha256` to `<new>` and rerun. Fix any other `ASSEMBLY_FINDING` in the body or draft.

The frontmatter `title` keeps its value; equivalent YAML spellings pass the check. After all pages, finalize once so `weave-manifest.json` rebinds:

```bash
bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>
```

## Exit

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check satellite <network_root> <log_path stem>.before.json [--units <unit_ids>]
```

Then seal the review:

```bash
bun .claude/skills/write-review-copy/scripts/seal-copy-review.ts <network_root> <log_path stem>.before.json <log_path> <phase_handoff_path>
```

The seal writes the copy-review record of what the review read; when the network has no record, it prints a no-record line and exits clean. A refusal exits non-zero and writes nothing.

## Re-entry

A network whose assembled pages print the raw ranking criterion instead of a readable label re-enters `satellite-network-v2` at `content-review`; `content-verify` refuses the raw-criterion pages and emits the repairs that fix them.
