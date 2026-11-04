# Brief: optional-evidence-ids

## What

`session_id` and `tool_use_id` leave `required` in `.claude/skills/write-satellite-content/data/page-evidence.schema.json` and `data/weave-manifest.schema.json` at every level that requires them (draft root, `generation`, each anchor judgment), and stay declared as optional properties. `assemble-page.ts` copies them into `generation` only when a draft still carries them, and omits them otherwise. The write-satellite-batch worker brief (`SKILL.md` near `:74` and `:100`), `subroutines/units/dilutor-choice.md`, and the repair subroutines (`targeted/repair-links.md`, `repair-review.md`, `repair-paragraphs.md`) stop asking workers to write or preserve them.

## Why

#519: 13 workers wrote 84 pages whose evidence carried invented ids such as `write-satellite-batch-b10`, because the schema requires ids a forked worker is never given. Assembly and finalize accept any non-empty string. Nothing downstream reads the ids: only `generation.body_sha256` is read (`finalize-network.ts:309`, `verify-network.ts`). `additionalProperties: false` sits on every object carrying them, so deleting the properties would reject existing files, while loosening `required` keeps them valid.

## Done-criteria

1. A draft without `session_id` and `tool_use_id` assembles `ASSEMBLY_OK`, and its page evidence and the finalized manifest validate. Before the change, the schema rejects the draft.
2. Existing evidence and manifest files that carry the ids still validate and finalize, including the recorded fixture content under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/04-content/`, which assembles byte-identically.
3. A page assembled from a draft without ids has a `generation` stamp with no `session_id` or `tool_use_id`.
4. The batch worker brief, dilutor-choice and the repair subroutines no longer ask workers for session or tool ids (agent-judged, with the grep used recorded in the report).
