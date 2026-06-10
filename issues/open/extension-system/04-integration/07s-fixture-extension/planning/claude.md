# Position

The fixture should be the smallest honest extension that still exercises every mechanism surface at once: one inserted phase, one downstream contribution, one attach point in one fixture blueprint. It doubles as the verification corpus's end-to-end proof and as the worked example every doc points at. Anything richer (multiple phases, multiple contributions) proves nothing extra and becomes a second thing to maintain.

# Recommended Direction

- Fixture extension: a registry-resident definition (e.g., `fixture-banner` in the global workspace package, since fixtures should not pollute a client-facing workspace) whose single phase uses an existing harmless skill and whose single contribution appends one real, existing subroutine plus one `inputs` key to a named downstream phase.
- Fixture blueprint: one minimal blueprint declaring one `extension_points:` entry offering the fixture extension, living alongside the existing blueprint fixtures/template under the global workspace package (`.claude/workspaces/global/blueprints/_template.md` is the authoring reference; the fixture is a sibling artifact, not a template edit).
- End-to-end proof, scripted where deterministic and documented where operator-driven: (1) "no" walk equals baseline sequence; (2) "yes" walk shows the inserted phase and the downstream handoff carrying the contributed subroutine and input; (3) resume proof — re-derive the same effective sequence from blueprint + state alone after a simulated session boundary; (4) `framework:verify` green on the fixture, red on its mutated fail variants (shared with the verify-gates corpus).
- Docs sweep, exactly one new concept: a quick-reference row in `framework-overview.md`, a definition in `concepts.md`, and reference-index rows for every new file this series created (`.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`).

# Risks

- A fixture whose phase invokes a real skill can rot when that skill's handoff contract evolves; pick the most stable, least coupled skill surface available and record the choice's rationale in the fixture's prose doc.
- The "resume proof" risks becoming a hand-waved manual step; insist on a written replayable procedure (state file before/after, expected derived sequence) even if not fully scripted.
- Docs sweep scope creep: this leaf updates three named surfaces and the reference index only; deeper doc restructuring is out of scope.

# Simpler Alternative

Skip the fixture blueprint and attach the fixture extension to an existing live blueprint. Rejected: it would edit a client-facing blueprint for test purposes and violate the series-wide constraint that no existing blueprint changes.

# Checklist

- [ ] Fixture extension definition in the registry (global workspace package), schema-valid.
- [ ] Fixture blueprint with one attach point offering it.
- [ ] Walk proof both ways (no = baseline; yes = inserted phase + contributed handoff fields visible).
- [ ] Resume proof from blueprint + state alone, written as a replayable procedure.
- [ ] `framework:verify` green/red proof against the gates from the verification leaf.
- [ ] Docs: `framework-overview.md` quick-reference row, `concepts.md` entry, reference-index rows for all new series surfaces.
- [ ] Exactly one new concept name ("extension") introduced across all docs.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
