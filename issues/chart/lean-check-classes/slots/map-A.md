# Map A: lean-check-classes (2026-12-04)

Written before reading any other slot's map. Evidence is repo state at 9e0b7d8aa7 and the block logs named below.

## 1. Pain: where checks actually stop work

Block logs (`.git/tamdoma-blocks.jsonl`, rows with `test_run` null; test rows are 9,639 of 9,777 in the framework log and are excluded):

- Framework repo, 2026-10-16..2026-12-04: 110 hook blocks. 75 are `fail-closed` crashes (`pretool-write-error` 55, `pretool-skill-error` 20), and all 75 have one cause: `_shared/libraries/repo-paths/index.ts` throws "CLAUDE_PROJECT_DIR ... differs from the current directory's checkout" when a session's shell is in another repo (cwd framework 25, akrogon 22, a client repo 11, blepsis 8). The hook turns that throw into a block of every Write/Edit. Others: `bash-lease selection-writer` 17, `fork-scratch` 16.
- Four local consumer repos (local copies, older than GitHub; N4): Buffalo Exterminators 2026-11-10..12-01, Yale Pest 10-19..11-28, Stopsol 12-03..12-04, website 11-28..11-30. About 170 blocks. Top codes: `fork-scratch` 48, `spec-path` 40 (mostly "Malformed structured qa/context path"), `handoff-schema-invalid` 25 (mixed reasons: removed fields such as `handoff.subroutines`, missing inputs, path traversal, phase scope, skill not allowed in phase), project-dir crash 11, `undeclared-agent` 8, `log-route` 7 (log-facts form: "inventory must be a YAML list of strings"), `effort-failure` 5, `session-lease` 5, `orchestrator-work` 5, `phase-sequence` 3, `checkpoint-ambiguous` 2, `selection-writer` 2, `file-read-scope` 2, `parallel-execution` 1, `browser-path-policy` 1.

Reading (A's): the biggest stops in this chart's scope are not wording checks. They are path-shape checks (`fork-scratch`, `spec-path` malformed lane), mixed handoff shape (`handoff-schema`) and one crash cause. The wording checks named in earlier maps (`body-blocks`, `section-contract`, `yaml-frontmatter`, `log-size`) already only warn under the default `balanced` profile (`.claude/hooks/infrastructure/validation-profile.ts`) and do not appear in any block log.

## 2. Boundary: what belongs here

Test (A's): a check belongs to lean-walk-control when it reads or writes walk state: `orchestrator/state.md` progression or selection fields, phase index and sequence, dispatch, checkpoint or completion records, effort evidence. It belongs to lean-astro-lane when it lives in `dev-build-astro` or `dev-build-emdash`. Everything else is here.

- Walk-control: `validate-state-transition`, `validate-progression-tuple`, `validate-selection-fields`, `validate-phase-sequence`, rules `phase-sequence`, `checkpoint-gate`, `user-phase-gate`, `manifest-enforcement`, `verification-gate-failure`, `effort-guard`/`effort-evidence`, `pretool-bash-lease` (`selection-writer`), the `log-collision` admission and the phase-scope and skill-in-phase parts of `handoff-schema`.
- Here: the other Write/Edit validators in `.claude/hooks/validation/` (`spec-path`, `fork-scratch`, `batch`, `log-size`, `log-route`, `body-blocks`, `section-contract`, `yaml-frontmatter`, `tool-budget`, `skill-naming`, `orchestrator-work` business-window half, `business-write-gate`, `deploy-accounts`, `partner-identity`, `photo-intake`, `video-intake`, and the unreached `write-lane-reachability`, `producer-consumer-bindings`, `handoff-fixtures`); rules `handoff-schema` (non-walk parts), `parallel-execution`, `context-embed`, `browser-path-policy`; pretool `agent` (`undeclared-agent`), `read` (`file-read-scope`, `business-read-undeclared`, `artifact-size`), `personal-browser`, `declared-output-window`, `handback`; the hook crash policy in `index.ts` and `enforcement/engine.ts`; 15 gate entries in 7 `verification-gates.json` files outside astro/emdash (arch-create-analytics-config 1, arch-create-wireframe 2, design-create-design-system 4, dev-create-pitch 3, write-satellite-content 3, dev-render-satellite 1, design-satellite-homepage 1).
- Mixed files cross the boundary: `handoff-schema` (1,718 lines) and `orchestrator-work` (580) hold protection, form and walk parts together.

## 3. Forks

### F1 · Which classes go, with one approval (5a)

Options:
- a (rec) Five classes, each with a predicate: (1) checks that already only warn under the default profile (delete; a warning nobody reads catches nothing); (2) checks with no live caller (delete, "part deleted"); (3) form of text an agent writes where no script reads the field (log-facts form in `log-route`, body blocks, section contract, frontmatter form); (4) path-shape checks on files that are not deliverables or are not read by a script at that path (`fork-scratch`, `spec-path` malformed-lane for qa/context); (5) removed-field and repeated type checks in `handoff-schema` where the consumer parses the field itself. Each deletion names what still catches the failure. Cost: needs the per-class member list and a "what catches it" line per member.
- b Same classes, but change to "record and do not stop" instead of delete. Cost: keeps code and its tests; a recorded warning nobody reads is the same as deletion with more lines.
- c By name only. Cost: dozens of operator decisions on form checks; signposts 5a rejected this.

Pitfall: specification satisficing (Purdue, arXiv 2611.16289, 2026-11-12, in practitioners-C.md section 2): agents drop explicit requirements when nothing checks them. Removed by keeping every check that decides an objective fact a script or a later phase consumes (a required input exists, a path a script reads matches), and cutting only form no consumer reads.

### F2 · Protection list (N3, operator confirms)

A's proposal by file: `settings.json` `permissions.deny`; `validate-spec-path` traversal and client-original parts; `business-write-gate`; `orchestrator-work` business write windows; `validate-deploy-accounts`; `validate-partner-identity`; `session-lease`; `pretool-read` `file-read-scope-outside` and `business-read-undeclared` (not `artifact-size`); `pretool-personal-browser` and `browser-path-policy`; `secret-field-registry`; the external push and approval gates. Each stays with one known-bad input proven to refuse after the cut (a charting probe per protection check, recorded, no new permanent test unless one is missing).

### F3 · Hook crash policy and the project-dir crash

Today a throw inside the Write/Edit or Skill hook blocks (`fail-closed`), while Read and Bash hooks pass. 75 of 110 framework blocks and 11 consumer blocks are one throw: the repo-root resolver refusing a shell in another checkout.
- a (rec) Fix the cause: the hook resolves the root from `CLAUDE_PROJECT_DIR` and judges the target file's own path, so a shell in another repo no longer throws; then a crash blocks only in protection hooks and is logged and passed elsewhere. Cost: a fail-open crash in a form hook lets one write through, which the form class already accepts.
- b Fix the cause only; keep fail-closed everywhere.
- c Fail open everywhere. Rejected: a crashing protection hook would let a secret or client-original write through.

### F4 · Outcome checks by name

In scope: the 15 non-astro gate entries; `handoff-schema` missing-required-input; `undeclared-agent`; `parallel-execution`/`unit-execution-required` and batch file length (process shape; earlier map V4); `photo-intake`, `video-intake`. Shown to the operator as one table per area: name, what it stops, block count from the logs, false-stop examples, what catches it if cut, recommendation. Recommendation default: keep objective outcome checks; process-shape checks (how work is done, not what came out) go to record-only.

### F5 · Quality judges outside astro/emdash

`test-verify/scripts/check-writing-pages.ts`, `write-review-copy/scripts/check-review-edit.ts`, `design-create-compositions` checkers, `test-audit-design-impeccable` scoring, satellite audits. Options: a (rec) this chart sorts them by the 4a rule and hands the measurements to the reviewing model as evidence, website-lane ones to lean-astro-lane when they sit in its phases; b all to lean-astro-lane; c leave. Needs the consultants' inventory before a recommendation is firm.

### F6 · Leaf split and overlap with lean-tests

A check's tests go with the check (carry 2026-11-09 4a). lean-tests leaves `hook-guard-test-audit`, `hook-cli-test-audit`, `hook-lane-test-audit` audit the same hook test files. Options: a (rec) each check-cut leaf deletes its check's own test files; the lean-tests audit leaves are told the check-cut list so they skip those files, and a leaf here is `blocked-by` nothing; b check-cut leaves wait for the audits to merge first. Merge conflicts are the risk of a, removed by naming file ownership in each design.

Proposed leaves (A's draft): (1) warn-only and unreached validators deleted with their tests and profile entries; (2) form-of-text class (`log-route` facts form and the like); (3) path-shape class (`fork-scratch`, `spec-path` malformed lane) with the protection half of `spec-path` kept; (4) `handoff-schema` split: protection and objective halves kept, removed-field and repeated type checks cut, walk parts marked for lean-walk-control; (5) crash policy and project-dir fix; (6) outcome checks by name (operator table); (7) quality judges per F5.

### F7 · Regrowth

A new blocking check returns. Option a (rec): one rule in the hooks area doc plus the block-log code: a new block must name its class (protection or objective outcome) and its block code; form checks are written as warnings to the record, never blocks. The akrogon part, if any, is a seed per 8a.

## 4. Needs and proofs

- N3 pending: handoff waits on the operator's protection list.
- N5 pending for this chart: deleting hook and checker files ships to consumers through the automatic release on push to main (lean-tests correction 2026-12-04). This chart needs the same operator answer for its deletions before handoff.
- Proofs (3a): plumbing level. For each cut class, the kept spines and replays plus one known-bad input per protection check. Paid runs only if a cut changes what a model reads (none proposed).

## 5. Research

Session files only: Hamel Husain and Shreya Shankar, "AI Evals" FAQ, 2026-09-18 (deterministic checks only where an objective rule identifies the failure; prune checks whose signal is dead; flips for rare protection boundaries); Google, Mullen and Gunderman, 2026-09-09 (strict asserts for simple behavior, outcome checks for complex work; noisy checks report a rate, not a block); Purdue satisficing, 2026-11-12 (keep explicit-requirement checks). No in-window source with before and after numbers on retiring a blocking check (practitioners-B.md). The consultants' searches extend this.

## 6. Fog

- How many `handoff-schema` reasons are form versus objective; needs a per-reason sort.
- Whether consumer GitHub copies show different block mixes than local copies.
- Whether `fork-scratch` protects against a real collision between parallel forks (no recorded case found yet).
