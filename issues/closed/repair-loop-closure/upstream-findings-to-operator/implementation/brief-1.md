# Brief 1 — U1: finished-site-review Step 4 upstream redirect

## 1. Goal

Rewrite Step 4 of `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` so a `write-batch` or `design-compose-batch` finding resolves its unit as before, then gets `producer: operator` with a runnable repair lane (plan decisions D1–D5, D7; seed #779 D2/D3 plus corrections Q3).

## 2. Numbered acceptance criteria

1. Step 4 states, in this reading order: the existing per-producer unit binding bullets (`dev-assemble-batch`, `design-compose-batch`, `write-batch`) stay verbatim; a `write-batch` or `design-compose-batch` finding that resolved a unit then gets `producer: operator`, and the finding's producer is updated in `site-review.json` before the final verdict is computed.
2. The redirect paragraph states the evidence the emitted finding carries: the original producer, the resolved `unit_id` and `path`, the blueprint phase that admits the original producer (`write-batch` → `content-writing`; `design-compose-batch` → `composition-maps`), and the lane:
   - `write-batch` → the operator reruns the page through Selected-page rewrite (`.claude/workflow/orchestrator/parallel.md` steps 1–5: writer re-spec/rewrite/review, extraction rewrite + sync, `data-extraction-finalize` rerun, approved-page-data save, build), then the gate reruns.
   - `design-compose-batch` → `design-create-compositions` route `apply-change` (dispatched as an earlier-phase handoff naming `phase: composition-maps`), then the `composition-maps-finalize` and `composition-maps-impeccable-audit` phases, then Selected-page rewrite steps 3 to 5 with the extraction row ids resolved from the affected units' member data paths — the finding's copied `content_files`, not the step-3 changed-writer-page selector, since a composition-only edit changes no writer page — then rebuild and gate rerun. The lane contains no page-assembly step: a page still missing the section returns as an ordinary `dev-assemble-batch` repair.
3. When the composition unit does not bind (or the route carries no composition), the disposition cites the file that renders the route — a finalize-generated status page or a project override file — in place of a lane unit.
4. The paragraph states the operator may instead sanction the finding.
5. A redirected finding keeps `kind: rendered_review`, its resolved `unit_id`/`path`/`spec_path`, the compose `reads.repair` copies (`content_files`, `component_map_path`, `tokens_path`, `wireframe_path`) for `design-compose-batch`, `producer_output_dir`, and populated `items` (the emit boundary requires non-empty `items` on dispositions).
6. The `fail`-on-unsanctioned-batch-producer verdict bullet, the `dev-assemble-batch` binding bullet, the `producer_output_dir` gain paragraph, the unbound operator-finding shape paragraph (token `unit_id`, `OPERATOR_DISPOSITION` print description) and the 404/thank-you finalize-ownership paragraph stay verbatim in substance; the unbound paragraph may gain the D4 citation sentence only.

## 3. Read-first list

- The file itself: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, Step 4 (start at the `## Step 4` heading, read the whole step).
- `.claude/skills/test-verify/SKILL.md` — Repairs epilogue (~L247–290): `write-findings`/`emit` flow, operator findings listed on pass.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `mapFindings`: disposition routing reads `producer === 'operator'` + `kind === 'rendered_review'`; `checkFinding` requires non-empty `items` on dispositions.
- `.claude/workflow/orchestrator/parallel.md` — `### Selected-page rewrite` steps 1–5.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — phase names `content-writing` (skill `write-batch`), `composition-maps` (skill `design-compose-batch`), `composition-maps-finalize`, `composition-maps-impeccable-audit`, `development-render-verify` (`repairs_with: dev-assemble-batch`).
- `.claude/skills/design-create-compositions/SKILL.md` — `apply-change` route → `targeted/apply-change`.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` only.
- One added paragraph block inside Step 4, placed after the per-producer binding bullets and before or merged with the paragraphs that follow them (the `producer_output_dir` gain paragraph and the unbound-`operator` paragraph), so the document reads: bindings → redirect → `producer_output_dir` → unbound → route-not-in-manifest paragraph.
- Shared test resource: none. Must land first: nothing. Worker worktree creation commit: `d022697433` (leaf HEAD at wave start).

## 5. Do-not, reasons and exceptions

- Do not touch `dev-assemble-batch` mapping text, the repairs mapping table, verdict bullets beyond what criterion 6 allows, or Step 3 — out of scope (leaf `page-unit-from-page-map` owns the assemble mapping).
- Do not add the redirect to `dev-assemble-batch`: it is the phase's `repairs_with` and stays a batch repair.
- Do not edit tests or code — this unit is document text only; a worker writes and edits no test.
- Do not invent phase names: cite `content-writing` and `composition-maps` as the admitting phases (evidence names "the phase that admits that producer"); the lane names the skills/routes.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand (one shared stash across worktrees); to check base behavior use a second worktree of the base. To set work aside: commit as WIP, then before returning `git reset --soft d022697433` and make the unit's one returned commit.

## 6. Ordered steps

1. Read Step 4 fully; mark the two paragraphs after the binding bullets (`Each emitted batch-producer finding gains producer_output_dir…` and `A rendered finding that resolves no owning batch unit…`).
2. Insert the redirect paragraph per criteria 1–5 after the binding bullets. Keep it instruction text, same register as the rest of the file, no new headings.
3. Re-read the whole Step 4 to confirm order and no contradiction (e.g., the verdict bullet must still make sense with `write-batch`/`design-compose-batch` never reaching verdict as batch producers — the bullet names all three producers and stays verbatim, since a sanctioned finding also never reaches it; the redirect paragraph may state that explicitly in one clause).
4. `git --no-pager diff` self-review against criteria 1–6, then commit the file alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

No test commands for this unit (document text; criterion 1's proof is the reviewing seat's diff read). Optional self-check: `git --no-pager diff HEAD -- .claude/skills/test-verify/subroutines/verify/finished-site-review.md`.

## 8. Done-when, evidence and report

- Step 4 contains the redirect per criteria 1–6 in one commit on the detached HEAD; return the commit ID.
- Keep command output only through `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line. None required beyond the optional diff read.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
