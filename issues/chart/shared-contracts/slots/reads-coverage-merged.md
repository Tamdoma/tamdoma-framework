# Reads-declaration writer coverage, merged notes (A, B, C), 2026-10-16

Sources: [B](reads-coverage-B.md), [C](reads-coverage-C.md), A's reading at main 35ac65ec9 (two Explore counts, 2026-10-16). Tags name the slots whose notes hold the line.

## Agreed facts
- Taken 2a's seed set misses #184 (A,B,C). write-network-link-plan declares dilutors.json and link-plan.json only as skill-level `outputs:` (`SKILL.md:61-67`); the skill body writes them (`process.md:13-17`, C) and validates against `dilutors.schema.json` and `link-plan.schema.json` in its skill root; none of its subroutines declares `outputs_written`.
- Writer declarations live in four forms (counts differ by slot and parse rules): subroutine `outputs_written` (A,B: 65 non-empty in 8 skills, 122 entries; C: 49, 102), subroutine `outputs:` of `type: path` (B: 183 entries; C: 156 in 110 subroutines), skill-level `outputs:` (A,B,C: 1 skill, 2 entries), skill `produces:` (B: 16 skills, 40 entries; A: about 50, no `type` field; C: not counted). None carries `schema:` (A,B,C).
- Cross-skill reads concentrate on a few files. A: 23 skill-local schemas whose data file is named in another skill's non-test scripts (for example persona.json 11 files, sitemap.json 12, link-plan.json 9, dilutors.json 6). B: 342 cross-owner mentioning files as an inspection queue, not proven readers.
- Two differing `link-plan.schema.json` copies describe one file: `write-network-link-plan/link-plan.schema.json` and `arch-plan-satellite-network/schemas/link-plan.schema.json`; `arch-plan-satellite-network/scripts/link-allocator.ts:117` validates against its own copy (A). `write-satellite-content/scripts/finalize-network.ts:425-426` modifies dilutors.json, so it is a second writer (B).
- `_shared/subroutines/forms/formspark.md` reads `formspark.yaml`, not forms.yaml; the forms.yaml mention is not a read (B).

## Pick (A,B,C)
Start the scan from the union of file outputs skills already declare, not only `outputs_written`. A declared output that another skill reads must become a full writer contract: an `outputs_written` entry with `schema:` on the unit that writes it, which is a subroutine or `SKILL.md` when the skill body writes (C; B "at the actual writing operation"). A schema file is created only when none exists for that file (B,C). An output no other skill reads needs nothing (C; A agrees). The check is symmetric: a `reads:` with no matching writer declaration is the unpaired-read finding (C). Every writer of one file, including a later modifier, pairs on the same schema and location (B).
- Seed forms: `outputs_written`, subroutine `outputs:` of `type: path`, skill-level path `outputs:` (A,B,C); `produces:` entries (B, resolved from their owners to a path; A: only when the key resolves to a declared path; C: not raised).
- `_shared` counts (A,B,C). A shared subroutine declares its `reads:` once and the check attributes it to each invoking skill; a shared library script follows its caller (B,C).
- Tails with a placeholder segment use the literal suffix (C Q-b; A agrees).
- A library writing on behalf of a caller: the caller is the writer (C Q-c).

Rejected (A,B,C): keep 2a and hand-add the dilutors writer (fixes one case, the next skill-body writer is invisible again); seed from readers as the standing check (false positives from configs and fixtures, misses prose reads); seed from schema files (a schema is the pairing key, not proof of a writer or location); canonize skill-level `outputs:` (one skill uses it); add schemas to every declared output up front (most have no reader).

## Pitfalls and what removes each
- Both sides silent (neither writer nor reader declares): not caught by the standing check (A,B,C). C: a reader-side scan run once when the check ships, filed as findings; B: compare production write call sites with declarations during the first inventory.
- Generic tails flood the scan: group findings by writer file; a hit is a candidate until pairing fails (C).
- Split path building (`join(root, '04-content', 'dilutors.json')`) or a handoff variable hides a reader: discovery also reads path construction and prose mentions, then candidates are reviewed (B).
- Prose readers have no script to load a schema (B, C P2). See the open question.

## Open questions for the operator
1. Prose readers (A,B,C raised): reads-declaration 1a says the reader's script loads the schema. A prose subroutine has no script. B: prose readers declare the schema and are told to validate before use, no new script. A: step-checks 2a already says a prose consumer "validates it on load"; one shared validate command run by every prose reader gives both rules one mechanism.
2. First-pass sequencing (C Q-a): Taken 2a makes findings block. C: a report-only first run sizes the work before findings block. A: blocking from the leaf's merge, with the leaf fixing every finding it raises; the size is known only after the scan runs.

## Points where slots differ
1. `produces:` in the seed set: B yes (resolved to paths), A only when resolvable to a declared path, C not raised.
2. Both-silent residual: C one-off reader-side scan; B inventory of write call sites.
3. Prose readers: B instruction only; A one shared validate command.
4. Sequencing: C report-only first run; A blocking at merge.
5. Counts: `outputs_written` 65/122 (A,B) vs 49/102 (C); path `outputs:` 183 (B) vs 156 (C).
