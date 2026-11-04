# Design: optional-evidence-ids

## Binding decisions, verbatim

### Fork: evidence-provenance (issues/chart/satellite-walk-unblock/forks/evidence-provenance.md), Taken verbatim

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: session_id and tool_use_id leave required in page-evidence.schema.json and weave-manifest.schema.json and stay declared as optional properties. The write-satellite-batch brief and dilutor-choice stop asking workers for them, and assemble-page.ts stamps generation without them. The repair subroutines stop telling workers to preserve them. Rationale quality stays with the existing review, with no uniqueness gate.

Reason: workers cannot know these ids, and nothing reads them (only generation.body_sha256 is read, finalize-network.ts:309). additionalProperties false sits on every object carrying them (page-evidence.schema.json:6,83-88,96-111; weave-manifest.schema.json:85-100,168-197), so loosening keeps old files valid under the same _schema_version while deleting the properties would reject them (B, C).

Rejected: a framework-attributed stamp (B's earlier pick, now withdrawn: assembly cannot see harness ids either). Format validation of ids (A,B,C reject). A rationale uniqueness gate (A,B,C reject).

Standing dissent: none.

Correction 2026-11-01 while drafting, A's pick under autopilot: assemble-page.ts copies session_id and tool_use_id into generation only when an old draft still carries them, and omits them otherwise. Recorded fixture drafts under test/fixture-network/sites/*/04-content therefore assemble byte-identically, while new drafts carry no ids. The schemas live under .claude/skills/write-satellite-content/data/, outside the .claude/schemas/ version gate (schema-producer-gate.ts header).

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: the two schemas named above; the draft type and `generation` stamping in `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (types near `:159-160`, stamp near `:700-705`, validation near `:708`); the worker and repair instruction files named in What.
- Consumers: `finalize-network.ts` copies `generation` and `anchor_judgments` into the manifest and validates them (`:249-252`, `:444-445`); `verify-network.ts` and `finalize-network.ts:309` read only `body_sha256`; `content-weaver-contract.ts` reads `probe_response` (unchanged).
- The schemas are outside `.claude/schemas/`, so the schema version gate does not apply. `_schema_version` stays, because this is a loosening.
- Rationale quality stays with the existing review. No uniqueness or wording gate is added.
- Exclusion: rewriting existing evidence files.
