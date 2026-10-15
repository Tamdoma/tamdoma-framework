# Leaf drafts review 2: form-uploads prerequisite and L3 changes

Same role as leaf-drafts-brief.md: review as the implementer. Do not edit the drafts or any repo file. Write only your return file.

Operator answers at the handoff review, 2026-10-15, "1a | 2a |":
- Q1 1a: L3's real forms-provision run stays. The runner's `file_upload_field` check ships first as a new prerequisite leaf, `formspark-proof-upload-field`, proven by one good and one broken output. Recorded in issues/chart/form-uploads/forks/declaration.md Taken (Q1 amendment).
- Q2 2a: on a mixed upload result, successful links stay, failed files are named, submit is allowed. Recorded in issues/chart/form-uploads/forks/storage-abuse.md Taken (Q4 amendment).

Drafts (scratchpad, read-only for you):
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/form-uploads-drafts/form-uploads/drawing-uploads/
- NEW formspark-proof-upload-field/ (brief.md, design.md, readiness.yaml, state.yaml), blocked-by none
- CHANGED upload-form-declaration/ (brief.md What and done-criteria 1 and 6, design.md tail, readiness.yaml, state.yaml blocked-by [upload-kit, formspark-proof-upload-field])
- ISSUE.md leaf list

Your earlier review return is still in issues/chart/form-uploads/slots/leaf-drafts-<slot>.md. A corrected all six drafts from both returns. Only flag those corrections if one is wrong in these two leaves.

Check:
1. Can the new leaf be implemented without guessing at 28d1f011c? Are its line references right (`run-formspark-build-wiring-proof.ts:235`, `:246-284`, `:269`, `check-formspark-build-wiring-proof.test.ts:169-217`)?
2. Is the new leaf the smallest change L3's done-criterion 1 needs, or does L3 need more from the runner than the field check (for example a seed shape)?
3. Do L3's changed lines match both operator answers and the amended Taken lines?

Return: disagreements and gaps only, each with leaf, file, the exact draft line, your evidence and the change you propose. Write "No disagreements." if none. Write it to:
- slot B: issues/chart/form-uploads/slots/prereq-draft-B.md
- slot C: issues/chart/form-uploads/slots/prereq-draft-C.md
