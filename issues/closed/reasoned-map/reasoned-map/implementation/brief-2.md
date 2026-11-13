# Sub-brief 2: redirect-map phase text rewrite (docs)

Worktree: /home/ivan/.akrogon/worktrees/framework/reasoned-map-u2 (detached at leaf HEAD 5c78d233fd).

## 1. Goal

Implement plan decision D7 for leaf reasoned-map (criterion 4): the redirect-map phase text says the agent drafts a reasoned decision for every `unresolved` row, an existing decisions file is kept and extended, the checkpoint approves, and the review step reads the fan-in view and applies Google's site-move guidance where exclusions are judged.

## 2. Acceptance criteria

1. `subroutines/phases/propose-map.md` instructs the agent to draft a decision with a `reason` for every `unresolved` row, using the old path, the new route list and the built pages; states the script supplies facts only and the checkpoint approves; states an existing decisions file is kept and extended, never rewritten from scratch, so a rerun keeps earlier decisions. It no longer contains "operator-authored" or "Do not infer decisions" (or equivalents forbidding the agent from deciding).
2. `subroutines/phases/review-and-freeze.md` tells the reviewing agent to read the `fan_in`/`live_routes` fields in the result line, and states where exclusions are judged: map old URLs one by one to the most relevant new page, consolidate only content that truly merged, and keep redirects in place for at least a year (Google site-move guidance).
3. `SKILL.md`: input descriptions no longer say "Operator-authored mapping-decisions.yaml" (agent-drafted instead), the `description:` frontmatter stops attributing decisions to the operator, and the Invariants list gains that `redirect`/`merged`/`external` entries require a reason (mirroring the existing `excluded` invariant line).
4. `kit/quickref.md` states the reason requirement and the fan-in view where it restates these rules.
5. `.claude/extensions/redirect-continuity/extension.md`: the proposal sentence no longer says "operator-authored" or "refuses to invent mappings"; it describes agent-drafted reasoned decisions plus the checkpoint approval, and the review/exclusion area states the same Google one-by-one / consolidate-only-merged / keep-a-year guidance.
6. `grep -rn "operator-authored\|Operator-authored\|infer decisions\|invent mappings" .claude/skills/dev-build-redirects/ .claude/extensions/redirect-continuity/` returns no hits outside schema files and unchanged unrelated uses (there are none expected).

## 3. Read-first list

- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — current body: "The command normalizes and schema-validates... Do not infer decisions for URLs that are not unchanged live routes."
- `.claude/skills/dev-build-redirects/subroutines/phases/review-and-freeze.md` — current body mentions halt evidence and the checkpoint.
- `.claude/skills/dev-build-redirects/SKILL.md` — frontmatter `description:`, `inputs.optional.mapping_decisions_authoring_path.description` ("Operator-authored mapping-decisions.yaml"), Invariants list.
- `.claude/skills/dev-build-redirects/kit/quickref.md` — 4-line rules.
- `.claude/extensions/redirect-continuity/extension.md` — one long paragraph + Phase Contracts table; keep the table untouched.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`
- `.claude/skills/dev-build-redirects/subroutines/phases/review-and-freeze.md`
- `.claude/skills/dev-build-redirects/SKILL.md`
- `.claude/skills/dev-build-redirects/kit/quickref.md`
- `.claude/extensions/redirect-continuity/extension.md`

Interface the text must match (already committed by sibling unit; copy these facts, do not guess):
- Result lines gain `fan_in: [{ target, count, share_of_all, share_of_redirected, sources: [{ source, disposition, reason }] }]` and `live_routes: [source]`; `share_of_all` is the fraction of all old URLs, `share_of_redirected` of rule-emitting rows; largest count first; nothing blocks on a count or share.
- `reason` is required on `redirect`, `merged`, `external` rows in all three schemas and refused with a listing before schema validation.

Chunks that must land first: none (wave 1). Shared test resource: none — this unit runs no test suite.

## 5. Do-not, reasons and exceptions

- Do NOT edit `extension.yaml`, `emit-map.md`, schemas or any `.ts` file — out of scope.
- Do NOT add thresholds, blocking rules or new script behavior — text only.
- Do NOT change frontmatter keys other than the `description:` text where it attributes decisions to the operator; preserve every `inputs`/`outputs`/`routes` key.
- Do NOT remove the unresolved-source/dynamic-pattern evidence sentences in propose-map.md — keep them and add the drafting instruction.
- Do NOT delete the checkpoint-approval sentence in review-and-freeze.md — keep it.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A.
- Restated: text-only edits inside the five owned files, keep all existing true statements, no scope creep; mismatches return to A.

## 6. Ordered steps

1. Rewrite the body paragraph of `propose-map.md` and its `mapping_decisions_authoring_path` description (AC 1).
2. Rewrite the body of `review-and-freeze.md` and its authoring-path description (AC 2).
3. `SKILL.md`: frontmatter description and input description + Invariants line (AC 3).
4. `kit/quickref.md`: one line noting required reasons and the fan-in view (AC 4).
5. `extension.md`: proposal and review sentences + exclusion guidance (AC 5).
6. Run the grep in AC 6 to confirm no stale wording.

Size: 5 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u2-stale-wording -- grep -rn "operator-authored\|Operator-authored\|infer decisions\|invent mappings" .claude/skills/dev-build-redirects/ .claude/extensions/redirect-continuity/` (expect exit 1, no hits — record that as the pass)

## 8. Done-when, evidence and report

AC 1–6 verified by reading the files and the grep. One commit on detached HEAD containing only the five owned paths. Report the commit ID and paste the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
