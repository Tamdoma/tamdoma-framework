# Implementation report: ranked-row-data

Serial-solo run (one unit, plan wave 1) — implemented during plan.synthesis,
finalized and verified in this implement pass.

## Changed files

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (+148/−13):
  `positionedPageSentences` tags every collected sentence with `(olOrd, liOrd)`
  — structural position inside top-level `<ol>`s (markdown `ordered_list_open`
  plus `html_block` roots), mirroring `ol.closest('li') === null` DOM semantics;
  `rankedDataRows` finds the page's one ranked list via `rankedListItems` and
  maps its `<ol>` ordinal plus per-item provider dossier-row forms;
  `dossierRowForms` builds `norm(name) / norm(name + city) / norm(name + " based in " + city)`
  with the provider's own `city.value`; `isDossierRow` drops only occurrences
  inside ranked items matching their own row's forms. `collectPageCopy` derives
  `client_mentions`/`exempt_sentences` from the full list, then filters
  `sentences` — `evidence_sha256`, `copy-evidence.json` and bound verdicts
  unchanged (design 3a). Peers resolve geography through the same `siteCity`
  path `loadSite` uses; `main` passes `inputs.dossier` to `collectCopyEvidence`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (+212/−4):
  new `describe('ranked row data exclusion')` — 5 tests covering all six
  done-criteria; second commit aligns expectations (verbatim prose legitimately
  flags) and fixes fixture bugs (dossier moved out of the shared helper).

## Commits (on branch `ranked-row-data`, rebased)

- `d2a5cd5c73` test red — reproduce dossier-row repeats flagged as copy
- `aa158cfa68` fix — treat pure dossier rows in ranked lists as data, not copy
- `1651ea3d00` test — align fixture expectations to authored-repeat truth
  (`Test-Change:` trailer)

Base `2a503ab6f4` (post-refresh `AKROGON_BASE`); head `1651ea3d00`.
Refresh: rebased `d2939bbfed` → `2a503ab6f4`, clean, no conflicts.

## Criterion → proof

All proofs: `check ranked-row-data-tests: 0` —
`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ranked row data"`
(log: `implementation/check-ranked-row-data-tests-1793892038317-3968719.log`, head `1651ea3d00`).

1. Identical "Name (City)" / "based in" rows on two sites → no finding:
   test `identical dossier rows on two sites produce no repeat finding` — PASS.
2. Dotted-credential name judged as one data row:
   `a dotted-credential provider name is one data row` — PASS.
3. Authored row, wrong city, blurb, prose, other list, elsewhere sentence all flag:
   `authored rows, wrong city, blurbs, prose, other lists and elsewhere sentences still flag` — PASS (7 distinct assertions).
4. No findable list / no geography → today:
   `a page with no findable ranked list and a site with no geography behave as today` — PASS.
5. Affected + read-only peer classify alike; null-provider item checked:
   `affected and read-only peer sites classify rows alike; a null-provider item stays checked` — PASS.
6. Stored verdict survives next run:
   bound `writeVerdict` rerun accepts, no `COPY_VERDICT_STALE`; evidence
   `exempt_sentences`/`client_mentions` carry no data-row leakage — inside test 1 — PASS.

## Other checks run

- `check skills-typecheck: 0` (head before rebase; file unchanged by rebase —
  same tree content replayed onto new base).
- `test:satellite-content` full suite on pre-rebase head: 740 pass / 0 fail.
  Reran the leaf's own tests green on the rebased head (above).
- `akrogon verify` on `1651ea3d00`: **green** receipt (every `checks` command
  on fresh checkout — install guard, own-modules, `framework:verify:cheap`).

## Regression / red-first evidence

- Red recorded in `plan.md`: the three positive tests failed as
  "Expected 2, Received 12" (rows flagged like copy) before the fix.
- Deliberate-break evidence: the two 0/1-based ordinal mismatches found during
  red→green (token `olOrd` 1-based vs DOM `indexOf`; close-reset before `pop`)
  each turned tests red until fixed — the mapping is checked positionally, not
  by a count of coincidental passes.

## Known limitations

- Raw HTML `<ol>` inside `html_block` advances the token ordinal per `<ol`
  tag; a pathological block that unbalances list depth falls back to keeping
  sentences checked (no false exclusion).
- An `li` naming two providers maps to `itemProvider`'s earliest-name rule —
  same owner as `checkRankedList`, consistent by construction.
- `exempt` flags are unchanged: a data row marked exempt on one site still
  contributes nothing to `sentences`, same as today's exempt semantics.

## check.fix round 1 (2026-11-05)

B's check.review verdict `fix`; B repaired F1 itself in check.repair
(`003e561308` reproduction + `a404edf063` fix: `entry.kind === 'topn_list'`
gate on `rankedDataRows`, design 2a boundary, plus a dated plan.md
implementation note correcting D4's contradiction).

Handed to A: **F2** — criterion 6 lacked a compatibility case on existing
tools. Added `a verdict bound before the change accepts the same run without
rebinding` in the same describe (commit `49c5e2f7c6`, `Test-Change:` trailer):
fixture page carries `Client Co (Tucson)` (a client-mention data row) and
`Rival Air (Tucson)` bound as a quotation (an exempt data row); baseline
`evidence_sha256` + `sites` captured, verdict bound to it, rerun asserts
unchanged serialized evidence, no `STALE`, no rebind. Deliberate-break proof:
filtering data rows out of `client_mentions` in `collectPageCopy` turns the
case red at `expect(page.client_mentions).toContain('Client Co (Tucson)')` —
recorded live during this pass, reverted before commit.

Plan corrected: `## Implementation notes` 2026-11-05 check.fix A line names
the F2 case (handed plan-correction rule).

Post-repair proofs on `49c5e2f7c6`:
- `check ranked-row-data-tests: 0` — 7 pass / 0 fail / 36 expects
  (`implementation/check-ranked-row-data-tests-1793892804946-4004180.log`)
- `akrogon verify` on `49c5e2f7c6`: green receipt.

No refresh moved the branch this round (fetch clean, rebase no-op — base
`2a503ab6f4`, head `49c5e2f7c6`).

## Docs

- No agent/human doc touched: `cross-site-copy-rule.md` and lockstep copies
  excluded by design; no AREA.md in scope became stale (single file change
  inside an existing surface).
