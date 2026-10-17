# File shapes: focused final-shape check (B and C)

The operator answered the file-shapes round on 2026-10-16: "1a | 2a | 3a |". While asking how 1a works, the operator was shown one added mechanism, the invalid-file recovery rule (item 1.7 below), and the answer includes it. Check the final shape below once before A records it.

Context you may read: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/file-shapes-merged.md`, your own rebuttal in the same folder, `/home/ivan/Work/infra/tamdoma/framework/.claude/workflow/orchestrator/halt.md`, `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/blueprints/satellite-network-v2.md`, and the pilot scripts it names. Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`.

## Final shape A intends to record

1. 1a, the writer owns the check. It replaces shared-contracts systemic-structure Taken 2a, reads-declaration Taken 1a-3a, reads-coverage Taken 1a and 2a and the enforcement sentence of 3a (its Count stays as the migration list), and step-checks Taken 2a.
   1. One contract per machine-read file, owned by the writer's skill: the existing JSON Schema plus a loader that returns a typed value from the schema module or halts with a named code, the file path and the failing field. Script readers load through it in place of `readJson<T>` or `JSON.parse(...) as T`. Every writer of the file, including a later modifier such as `finalize-network.ts:425-426` for dilutors, parses before writing.
   2. Typed document by default, with a named helper only where it enforces an invariant such as must-not-be-empty. Typecheck covers the real reader entry points, with no import-spelling rule.
   3. No reads declaration, no pairing check, no import scanner.
   4. An agent-written, script-read file such as `chrome.json`: the writing subroutine runs an executable check using the same parser before finishing, and every reader load still parses. The admission fork owns how completion invokes it. Existing consumer checks such as `extract-unit-specs.md:137-140` stay.
   5. Prose read only by an agent: no schema, heading or section rule, only "exists and not blank" where the step expects it. Machine parts inside markdown (frontmatter, assembly sentinel, link targets) stay strict. `voc/research.md` keeps `check-voc-research.ts`.
   6. Expected work: the reader that needs items reconciles planned identities against produced work at its call site, and a missing file or field never becomes a no-op. The empty pending-update path (`prep.md:42`) stays valid. The `finalize-network.ts:383` zero-evidence skip is replaced only where the selected work requires evidence. The `verify-network.ts:322-342` sitemap catch and the `finalize-network.ts:387-388` missing-plan-as-null go. The zero-page pass at `verify-network.ts:1221` gets an execution case before it is called a defect.
   7. Invalid-file recovery (added by the operator's answer). A stop from the writer's own pre-save check means the writer or its input is wrong: fix it and rerun that step. A stop from a reader's load means the file changed after a valid write (hand edit, leftover from an older writer): the orchestrator reruns the step that wrote the file once, then the reader. A second failure stops the run and is reported as a defect (writer and reader disagree). An invalid-file stop is not a missing-input HALT, so the orchestrator does not ask the operator for input (`orchestrator/halt.md` covers only `MISSING_INPUT`). How the orchestrator maps the halt code to the writing step, and how the `pending-halt` gate clears, are settled in the admission fork.
2. 2a: the pilot switches sitemap, persona, link plan and dilutors, with sitemap as the first commit and the silent tolerances removed in the same leaf. One link-plan schema stays (network-plan's copy with the `allOf` rank rule), and a difference a live caller relies on is raised before the other copy goes. A `dilutors.json` shape change is agreed with satellite-deploy-truth first. The run ledger names the file behind each block. The implementing leaf lists every read and write the frozen tasks exercise as migrated, already checked, bytes only or agent-read, as a review artifact. Files already parsed with Ajv only lose duplicate copies. Results are reported honestly, including "detection improved, rounds did not fall".
3. 3a: closed schemas stay, with no reader-side tolerance of unknown keys. Link allocation's existing 0.1.0/0.2.0 handling stays and is not generalized. A later shape change is decided once in the writer's contract when a concrete need appears. If the pilot ledger shows form-only rounds caused by extra fields on a file, that file's shape is reopened on that evidence through check retirement. This goes against Fowler's TolerantReader because writer and reader share one repository and the error returns to the writer in the same session.

## What to check

1. Item 1.7 for files with more than one writer: `dilutors.json` is written by `network-plan.ts` and modified by `finalize-network.ts`. Which step does "the step that wrote the file" mean, and does rerunning it lose valid later changes?
2. Item 1.7: is rerunning the writing step safe and repeatable on the pilot's frozen inputs for each of the four files and `chrome.json`, and does a second identical failure always mean writer and reader disagree?
3. Item 1.7 against `halt.md`'s `pending-halt` gate and the blueprint's `repairs_with` repair rounds: any conflict or double handling?
4. Anything in 1-3 that contradicts what your rebuttal said, or a line you wrote that this shape misstates.

## Return

Write disagreements only, each with evidence (path:line), and a concrete change wanted. If you have none, write "No change." Return file:
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/file-shapes-final-check-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/file-shapes-final-check-C.md`
