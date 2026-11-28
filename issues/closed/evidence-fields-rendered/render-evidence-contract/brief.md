# Brief: render-evidence-contract

## What

The write-satellite-batch worker context renders the writer-facing fields of each evidence-draft array (`claim_bindings`, `anchor_judgments`, `applied_ideas`, `refusals` and the rest), with their meaning, from `write-satellite-content/data/page-evidence.schema.json`, leaving out fields scripts stamp (`generation`, `session_id`, `tool_use_id`, `_schema_version`, `slug`). Meaning that today lives only in prose (what `dossier_ref.key` must be per kind, a `topic_bindings` `passage` equal to the printed text) moves into the schema's `description` keys, so the schema is the one home; the hand-copied field lists in write-satellite-batch SKILL.md, write-satellite-content kit/quickref.md and repair-page-procedure.md are deleted. The block is injected only for write-satellite-batch handoffs carrying a page unit or page repair. The two inline `bun -e` hash one-liners are replaced by one committed command with two modes, draft (re-injects the brief's client link, honoring `client_anchor_text`) and swap repair (hashes the published body as is), each printing the hash `assemble-page.ts` accepts.

## Why

Tamdoma/tamdoma-framework#879: workers had to guess `anchor_judgments` entry fields from assembly errors because the context never stated them and they may not read other files. Hand-copied lists already drifted (repair-page-procedure.md lists 7 of 8 refusal fields). The long inline hash commands also drove workers to write helper scripts in the shared scratchpad (#880).

## Done-criteria

1. The rendered write-satellite-batch worker context lists the `anchor_judgments` entry fields (`anchor_text`, `target_url`, `verdict` with YES or NO, `rationale`), the full `refusals` field set and the `dossier_ref.key` rule per kind as the schema defines and describes them, lists no script-stamped field, and is absent from a write-satellite-batch handoff holding only `dilutor_choice` units. Proof: own test that renders the context and reads the schema for the expected fields and descriptions.
2. write-satellite-batch SKILL.md, kit/quickref.md and repair-page-procedure.md hold no hand-copied evidence-draft field list and no inline `bun -e` hash block. Proof: the reviewing seat reads the three texts.
3. The committed hash command prints the hash `assemble-page.ts` accepts in both modes: draft, on a body with `client_link` and `client_anchor_text`; swap repair, on a `brief.update` body with an applied `dilutor_refresh` that already carries the client link. Proof: own test.
4. The batch-size fit still passes for the existing write-satellite-batch fixtures with the rendered block. Proof: the existing batch-size-fit tests pass.
