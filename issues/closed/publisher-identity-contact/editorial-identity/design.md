# Design: editorial-identity

## Binding decisions, verbatim

### About facts (framework chart publisher-identity-contact, operator 2026-09-28, "qq a |")
- QQ-O1: each site gets a generated editorial identity (why the site exists, topic focus, research method, voice), drawn deterministically from a file of complete identity records and unique per network with read-only peers reserved first. Headcount, staffing and personal background appear only when the operator supplies them as real facts. No invented names, credentials, dates or treatment claims. The writer gets the identity in every page brief. About sections vary by identity, and disclaimers are phrased from it. A pre-build check flags sentences repeated across sites as repair entries, skipping operator-supplied strings.

### Excluded decisions
- QU-O1 (contact page) belongs to `contact-page`.

## Merge notes
- (C) Deterministic pool draw inside `generate-persona.ts`, which makes no LLM calls (`arch-define-entity/SKILL.md:4`). (B) Pool entries are complete agent-authored records, not independent field draws.
- (C) Repeats are repair entries in `verify-network.ts`, which already writes repair briefs. (B) Operator-supplied strings are skipped.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 8 runs the real persona generator, planner, brief preparation and repeat check.
- Negative and edge cases: criteria 1, 3, 4 and 8.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `arch-define-entity`: `generate-persona.ts`, persona schema, the identity pool file, tests.
- `arch-plan-satellite-network/scripts/network-plan.ts`: identity reservation.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`: optional supplied facts per site.
- `write-satellite-content`: `prepare-briefs.ts`, `data/page-brief.schema.json`, `data/page-evidence.schema.json` and its assembly path, the persona prompt fragment, `page-kind-about.md`, the disclaimer instruction, `verify-network.ts`, `test/content-batch-schemas.test.ts`.

Dependencies: none. `contact-page` is blocked by this leaf.

Scope: newly planned networks. Existing networks keep snapshot-covered personas (`network-plan.ts:416-417`) until a separate migration is settled (B).

Exclusions:
- No change to business_name, archetype or voice seed generation.
- No structured-data author change. `schema-mapper.ts:332` keeps its current author source.
