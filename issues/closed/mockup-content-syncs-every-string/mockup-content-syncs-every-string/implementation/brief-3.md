# Brief 3: U3 prose (refine subroutine, apply-change, blueprints)

## 1. Goal

Model-facing prose describes a refine round that records every string an annotation changes as a list of replacement pairs, and writer syncs that apply each pair. Plan decisions D5 and D6. These texts are model inputs of recordings that A re-records after this wave, so the wording must be exact and complete.

Interface: a mockup `applied_content` entry carries `replacements: [{"replaced_text": "...", "applied_text": "..."}, ...]` instead of the single `applied_text`/`replaced_text`. The old single pair is refused at parse and refine reruns. Built-site entries (written by `dev-build-astro/.../apply-site-annotations.md`) keep their single pair and are out of scope.

## 2. Acceptance criteria

1. `whole-skill-mockup-refine.md` (D5):
   - Step 7: each string an annotation changes is one replacement pair (approved literal or derived edit, per string); several changed strings make several pairs in one entry. Each pair's `applied_text` is written into the HTML; its `replaced_text` is the exact writer-page text it replaces, read from the writer page and never written.
   - Each literal (`applied_text`, `replaced_text`, `present`, `absent`) is text only, with no HTML tags and no markdown syntax, so one literal matches the decoded `final.html` and the markdown writer page.
   - Step 8 JSON block: replace the `applied_text`/`replaced_text` lines with a `replacements` array of `{replaced_text, applied_text}`; `present` holds every `applied_text`; `absent` holds a literal containing each `replaced_text`.
   - Paths: `final.html` is relative to its own directory; the writer page path in `paths` and `touched_files` is relative to `content_path`. Remove "deliverable-relative" and "writer deliverable relative path" wording.
   - Every parse rule that named `applied_text` names each pair: "each `applied_text` equals a member of `present` verbatim"; "each `replaced_text` lies inside a member of `absent`". The widening rule applies per pair (`replaced_text` stays exact; `absent` may widen).
   - State that the old single-pair shape is refused at parse and refine reruns.
   - Line 63 "One-shared-string parity" and line 186 PROHIBITED paragraph read per replacement.
2. `.claude/skills/write-content/subroutines/targeted/apply-change.md` `## Refine sync` (D6): for each entry and each of its `replacements`, find an `edit_evidence.absent` literal in the content region (before `<!-- METADATA -->`) that contains `replaced_text`, and replace `replaced_text` with `applied_text` inside it, byte for byte. `"approved": true` wraps each `applied_text` in the approved marker (existing marker rules unchanged, applied per pair). A pair whose literal is not on the page changes nothing and is listed in `## Handoff Notes`. Change nothing else.
3. `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` `## Refine sync`: same per-pair loop and not-on-page note, no marker step.
4. The `**Writer sync:**` line in `.claude/workspaces/website/blueprints/local-business-website.md` (~1077), `national-brand-website.md` (~1050), `ecommerce-website.md` (~1052) and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (~737): "applies each entry's `applied_text`" becomes "applies each entry's `replacements`". Change nothing else in the blueprints.
5. `bun run contracts:verify` and `bun run skills:scan` exit 0.

## 3. Read first

- The seven files above (only the named sections).
- `plan.md` decisions D5, D6: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-syncs-every-string/mockup-content-syncs-every-string/plan.md`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- Pattern to copy: the current Step 8 JSON block and parse-rule bullet list; keep their structure, change only the shape.

## 4. Change list

- Owned paths: the seven files above. Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 0a80daf92a5659e0ebcabc2d37632d9b0628dd8b.

## 5. Do-not

- Do not touch `apply-site-annotations.md`, closure-proof.ts, verify-refine-fixtures.ts, any test, fixture or recording. Built-site keeps its pair (design exclusion); other files belong to other units.
- Do not widen into cleanup or rewording beyond the single-pair to replacements change and the D5 path/literal rules. These files are model inputs of paid recordings; every extra word is a model input change.
- Do not describe a fallback for the old single pair (design: fail loud).
- Never run any `git stash` subcommand (shared stash). Use a WIP commit, then before returning `git reset --soft <creation commit>` and commit the unit once.
- Never stop processes by pattern.

Reasons restated: design exclusions and unit scope; prose is a paid model input; fail-loud design; shared stash. Exception: a revised brief from A. Return a mismatch with evidence if a criterion conflicts with the text you find.

## 6. Steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `whole-skill-mockup-refine.md` (criterion 1).
3. Edit both apply-change files (criteria 2, 3).
4. Edit the four Writer sync lines (criterion 4).
5. Run section 7 commands (criterion 5).
6. Commit once: `docs(refine): record and sync every replacement per annotation` (no co-author line).

Advisory size: 7 files, under 28 turns.

## 7. Commands

- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-skills-scan -- bun run skills:scan`
- `git grep -n "applied_text\|replaced_text\|deliverable-relative\|writer deliverable relative" -- <the seven files>` should show only per-pair wording.

## 8. Report

Paste the `check <label>: <exit> <path>` lines and the final grep. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
