# Evidence provenance

## Question

Q1. What replaces worker-invented session_id and tool_use_id in page evidence (#519), and what, if anything, checks stock rationales?

### Carries

- Only generation.body_sha256 is read downstream (A,C).

## Findings

See ../slots/map-merged.md Forks: evidence-provenance.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: session_id and tool_use_id leave required in page-evidence.schema.json and weave-manifest.schema.json and stay declared as optional properties. The write-satellite-batch brief and dilutor-choice stop asking workers for them, and assemble-page.ts stamps generation without them. The repair subroutines stop telling workers to preserve them. Rationale quality stays with the existing review, with no uniqueness gate.

Reason: workers cannot know these ids, and nothing reads them (only generation.body_sha256 is read, finalize-network.ts:309). additionalProperties false sits on every object carrying them (page-evidence.schema.json:6,83-88,96-111; weave-manifest.schema.json:85-100,168-197), so loosening keeps old files valid under the same _schema_version while deleting the properties would reject them (B, C).

Rejected: a framework-attributed stamp (B's earlier pick, now withdrawn: assembly cannot see harness ids either). Format validation of ids (A,B,C reject). A rationale uniqueness gate (A,B,C reject).

Standing dissent: none.

Correction 2026-11-01 while drafting, A's pick under autopilot: assemble-page.ts copies session_id and tool_use_id into generation only when an old draft still carries them, and omits them otherwise. Recorded fixture drafts under test/fixture-network/sites/*/04-content therefore assemble byte-identically, while new drafts carry no ids. The schemas live under .claude/skills/write-satellite-content/data/, outside the .claude/schemas/ version gate (schema-producer-gate.ts header).
