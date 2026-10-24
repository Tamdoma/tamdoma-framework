# Review A: declined-guide-publish

Base: `19818e28b6057914028b84262b69d1527ba8e926` · Reviewed head: `12896f606` · Reviewed diff: `19818e28...12896f606` (2 commits: `723126b95` test, `12896f606` template).

## Per-criterion

- C1 (final numbered step publishes after public-ID check, stops on mismatch): the template adds step 7 after step 6 as a numbered line — structurally outside the offer bullets — requiring `{analytics_public_id_value}` equality, stop-on-mismatch, and Submit → Publish otherwise. The assertion reads the last `^\s*\d+\.` line in the sliced section and requires `{analytics_public_id_value}` + publish + stop/mismatch + no offer slug; a regression to a publish step inside the offer bullets drops `numberedSteps[last]` back to the non-publish step 6, so it still fails. Pass.
- C2 (`Target container:` names `{analytics_public_id_value}`, not `{container_id}`): done in the diff; assertion checks presence of the new placeholder and absence of `{container_id}` on that line. The `{container_id}` in `## Configuration Summary` is a different row outside the sliced section and untouched. Pass.
- C3 (offer-specific lines keep meaning): zero change to those four bullets in the diff; the existing offer-gate assertions run in the same command and stay green (282 expects, 5 pass). Pass.

## Scope and design conformity

Design exclusions held: only the named section edited; `declined-import.md`, `offer-import.md`, `write-deliverables.md` untouched; `{analytics_public_id_value}` already resolves via `write-deliverables.md` Step 6 (design-confirmed); the `GTM-REAL1234` literal in `## GTM Installation` correctly left for a separate leaf; no `issues/` paths on the branch.

## Tests vs criteria

New assertions check properties (final numbered line, placeholder tokens, publish + stop-on-mismatch), not prose wording — consistent with the lesson on prose-coupled guide checks. One test proves all three criteria at the smallest real boundary (template text the writer reads). Red-on-base recorded (`check-guide-publish-red-...429870.log`, fails on C2), green on reviewed head (`check-guide-publish-proof-...462411.log`). Proof command used `./` per plan D4's recorded correction under the equivalence guard — same file and cases, deliberate break still red.

## Checks and docs

`akrogon verify` green on `12896f606` (receipt `check-cheap-1792450338286-3469978.log`). No `AREA.md` in the diff. No documented behavior claim changed in any doc page — no file quotes the section; SKILL.md/quickref/contracts untouched and unneeded.

## Findings

None.

## Verdict

`ready`
