# Leaf review D: state-field-fixes

Head f6d78babaa. No draft surface appears in any `issues/open/*/*/design.md` (grep over the owned file names returned nothing). `unit-dispatch-signal`: no problems.

## All five leaves

- G1 Every `state.yaml` lists all five seeds under `sources`. The open leaves carry `sources: []` (`issues/open/satellite-proxies/satellite-spread-copy/state.yaml`), and the framework-model-judgment handoff kept #650 out of sources because sources close with the leaf. As drafted, the first leaf to merge could close all five reports. Each leaf should name its own seed only.

## anchor-peer-charge

- A1 Done-criterion 4 names a test count as the result ("109 pass at f6d78babaa"). The leaf adds tests, so the count changes. It also states a test rewrite as the criterion. Restate as the outcome: a fresh plan with no peers gives the same allocation as before, and a plan with spent peers reaches the desired counts with valid placements.

## finalize-single-writer

- F1 Criterion 1's recovery route has no home in the owned surfaces. `batch-lane.ts rewrite` needs nine positional arguments before `--units` (`rewrite` in .claude/skills/_shared/scripts/batch-lane.ts). The only documents that describe a rewrite dispatch are `write-content/subroutines/prep/init-manifest.md` and `parallel.md`, both for the write-content lane (`grep -rln "batch-lane.ts rewrite" .claude --include=*.md`). No satellite subroutine tells the orchestrator how to run it after re-entry. Either the leaf owns that dispatch text, or the halt prints the full command and the brief names where each argument comes from. "Open for the plan" covers prep state only.
- F2 "One named halt" has no name. `EVIDENCE_UNCOMMITTED` is removed by the same brief. Name the halt code so the three proofs and the halt text agree.
- F3 Unnamed text consumer: `.claude/skills/write-satellite-batch/SKILL.md` states that `finalize-network` fails `FINALIZE_MANIFEST_SCHEMA_INVALID` on evidence without a stamp. After the leaf, finalize halts with the new code first. The file is neither owned nor excluded.

## family-route-unit

- R1 The proof file holds paid recordings, and `grants` is empty. `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` says each stage is a real `claude -p` session. `schema-spine.test.ts` stage 6 asserts inline `item.schema_facts` in `work.items`, and the recorded pages were rendered from inline facts. Criterion 4 changes that assertion, and the leaf changes the worker instruction the recordings captured (`dev-assemble-batch/SKILL.md`, `schema-graph-rendering.md`). The brief must say whether stale recordings are re-captured (a paid launch, needs a grant row, signposts N2) or which stages stay valid without one.
- R2 "Custom and secondary pages are unchanged" conflicts with "emits only `schema_facts_path`" and "the worker never Reads the facts file". Today every page unit, custom ones included, renders from the inline bundle: `dev-assemble-batch/SKILL.md` Read stage and `schema-graph-rendering.md` ("render the `schema_facts` bundle attached to the worker's own `work.items[]` entry"). The brief must say whether custom units keep inline facts or also import the file.
- R3 Two consumers are not owned or named. `page-assembly.md` (Named Template Types) is where the route file's contents are specified, so "the route imports it at build time" has to land there. `page-assembly-finalize.md` describes a repair unit that "carries the route's `schema_facts` back".
- R4 Criteria 2 and 3 need a built family route. The route file is written by a model worker, so a fixture test proves a hand-written route, not the changed instructions. Say which one the criterion accepts.

## absolute-handoff-path

- H1 Criterion 4 cannot be met in one diff: "ends with `Applied <date> by <commit>`" needs the hash of the commit that contains the line. Existing lines that cite a hash were written afterwards. One existing line in `learnings/history` names the mechanism ("by biome.json recommended rules ..."). Use that form: "by `resolveRepoPath` in handoff.ts".
- H2 "`handoff-resolver.test.ts` (or `handoff.test.ts`)" forces a guess. Only `handoff.test.ts` imports `infrastructure/handoff`. Name it.
