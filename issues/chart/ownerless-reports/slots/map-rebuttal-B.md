# Map rebuttal, slot B (ownerless-reports)

Disagreements only. Evidence tiers: T1 = this session's locks, T2 = code or a local run on de118ad040 today (2026-12-01), T3 = older chart records. I drop my own leaves for #677 and #856: A's evidence holds (checked below).

## R1. N3/N4 "covered by the standing grant" reverses signpost 5a without marking it

- T1: `forks/signposts.md` Taken 5a: "every wait only the operator can answer, paid runs included, is a row on this session's needs sheet now (A grants no money)" and "A grants no money: approvals stay operator-only". The same file lists N3 and N4 as pending rows.
- T3: the cited text "3b: every money or usage limit (paid runs, paid launches, nested runs), no operator approval" exists only as `by: standing` entries in other charts' draft `readiness.yaml` files (for example `issues/chart/independent-fixes/slots/waiting/office-coordinates-reach-schema/readiness.yaml`). The merged map cites "SKILL.md `## Take`". A grep for that text in `akrogon/skills/` finds nothing. `assets/autopilot.md` says a `by: standing` entry "is the door's to write", so it is a door record, not operator words.
- Consequence: the #682 leaf and fork 2 would spend on a grant that today's lock says A cannot give. Either mark this as a change to 5a and name the operator words behind "3b" (who, date, where), or keep N3 as a row.
- Cheaper route that needs neither: cut #682 to the local proof. The report's Expected ends at `findings.json`, and `ingest-spider-findings.ts` emits `schema-review` from flags by script. The triage row ships as text. Only its recording waits.

## R2. Fork 2: a money grant does not lift a host-permission denial

- T3: `walk-stop-truth/CHART.md` Off route: the probe "could not run (needs row N5 observed denied, 2026-11-23)".
- The merged map says the denial came from the host permission layer, not money. If so, the standing grant changes nothing and "run the probe now" fails the same way. The blocker is then a human click or setting, which is a needs row (5a).
- Consequence: fork 2 option 1 is not runnable as written. Options are a row for the permission, or the 5a cut: the hook's block decision proven by a local test on a recorded stop event, with the host's hook documentation as the contract for "block is honoured" (free read, 6a).

## R3. #856 close does not fit 1a

- T2: the reported behaviour still reproduces. The skill keeps Bash (`arch-discover-providers/SKILL.md` frontmatter `tools:`), and nothing ties pool entries to this session's searches. The Expected line "reuse of another client's research is not recorded as complete" is not met.
- I concede my leaf: captures are fetched fresh per `source_url` by script (`SKILL.md` output list `captures/`, `subroutines/finalize/topic-facts.md` run paragraph, both checked), so a capture check cannot tell reuse from research.
- 1a closes fixed, duplicate or not-a-defect. This is none of them. The remaining fix is the operator's `additionalDirectories` setting (`satellite-state-truth/CHART.md` Off route), a wait only the operator can answer.
- Consequence: a close drops a cross-client data-mixing defect and the operator is never asked for the one setting. Make it a needs row ("remove the parent folder from `additionalDirectories`, or accept the risk"). If A still closes, the comment must say "not fixable in the framework, Bash route stays open" and not "fixed".

## R4. #677 close comment must not read as fixed, and one check is missing

- I concede the leaf: the report's own Urgency says "page bindings come only from page assembly", so writing the record in the build entry leaves `PAGE_MAP_MISSING` (`verify-page-map.js` `verifyDist`, checked).
- T2: a direct `build-verify` on a pre-build-origin site still refuses (`verification-gates.ts` missing-record branch). The report's Urgency names "technical-seo-fix with redirect-continuity, likely others".
- Missing: the merged map shows only `redirect-rebuild` was moved off the gates. No slot checked whether another blueprint or extension still dispatches `build-verify` on an existing site.
- Consequence: if one does, the close leaves the same block in place under a closed report. Run one grep of blueprints and extensions for routes that bind `build-verify` on a built site before the close. The comment should state the remainder as decided not to fix, naming installed-site-recovery.

## R5. #723: "the silent-green case no longer happens" is too strong

- T2, my runs, bun 1.4.5: `bun test ./<a>.test.ts hooks/tests/verify-aliases` ran 1 file, exit 0. `bun test ./<a>.test.ts ./.claude/hooks/tests/does-not-exist.test.ts` ran 1 file, exit 0. An argument that matches nothing is dropped without a word when another argument matches, with or without `./`.
- T2: `package.json` `engines.bun` is `>=1.3.4`. The report says the bare-path exit was 0 in September. A's probe covers 1.4.5 only.
- I accept the close for the titled defect: an existing bare dot-path now runs or fails with bun's own fix-it line, and both guards B and C proposed would miss the case above anyway.
- Consequence: the close comment should claim only that, with the bun version. The dropped-argument case is the harm the report's Urgency names (a proof that looks green) and is a new observation for akrogon's `run-check` (files run versus files named), recorded only.

## R6. #955 autostash: a conflict is the likely case, and it stops sync

- T2: `akrogon/src/sync.ts` runs `git rebase --autostash` and throws when unmerged paths remain (checked).
- The leaf will differ in bytes from the working copy if it acts on F-955b (shared `${samplesPath}.tmp`) or review changes anything. Then the stash pop conflicts in three files in the main checkout and every later sync throws until a person resolves it.
- Consequence: a human step on the path of every later leaf. Add a Pending step at handoff: the operator's three uncommitted files are reset before this leaf lands. Or state in the leaf that the landed bytes equal the working copy unless a named defect forces a change.
