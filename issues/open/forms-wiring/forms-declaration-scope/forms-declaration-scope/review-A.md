# Review A — check.review (initial, blind)

- Base: `54e114963`
- Head reviewed: `122271a2` (4 commits: test-first `66302846`, implementation `524fa314`, two machinery fixes `734517e9`, `122271a2`)
- Diff scope: `forms-declaration.md`, `test/forms-declaration/forms-declaration.test.ts` (new), `run-formspark-build-wiring-proof.ts`, `package.json` — 4 files, matches plan's change list.

## Verification evidence

- `akrogon verify` on `122271a2`: `verify leaf 122271a2: green` (`check-cheap-…1877973.log`; log line 664 confirms `test:sb-forms-declaration` ran 6/6 green inside the chain).
- Live evidence in leaf folder: `implementation/evidence/real-landing-noform/report.json` — 9/9 assertions PASS (`forms-yaml-empty`, `declare-output-clean`, `declare-log-result`, `zero-requests`); `implementation/evidence/real-site-repeat-empty/report.json` — 9/9 PASS (`prior-forms-yaml-preserved`, `no-offers-yaml`, `declare-output-clean`, `zero-provider-requests`). Both carry `consumer_revision`, `run_at_utc`, `command`.
- `akrogon run-check --name decl-scope-offer-forms` green — sibling doc-contract pin holds; `formsKeyEnvFor` verified present at `scripts/reserve-offer.ts:54` (doc step cites it literally).
- Read-back: `page-assembly-finalize.md` emits `form_entries:` always, empty block included → MISSING_INPUT halt's premise ("collector always emits the block") is true today.
- AREA.md check: no `AREA.md` exists under `.claude/skills/dev-build-astro/`; SKILL.md route table description ("Single-writer merge…") still accurate. Documented behavior changed on one page (`forms-declaration.md` itself), and it was updated. No stale claim found elsewhere.

## Criteria trace

- C1 (fresh empty → `forms: []`, sensors pass, zero requests): live `real-landing-noform` all green. ✔
- C2 (prior declarations kept): live `prior-forms-yaml-preserved` + suite case. ✔
- C3 (absent block fails by name, nothing written): doc Step 1-2 + suite halt-by-name case; labelled synthetic per plan (the real route always emits the block — absence is not a named-criterion live path). ✔
- C4 (no offer_slug → no offers.yaml; offer route still updates it): live `no-offers-yaml`; frontmatter removal verified; obligation on the offer route preserved via `prep/offer-reservation` still declaring offers.yaml, proven by the suite pin. Join code path (Step 3) untouched. ✔
- C5 (real session at leaf head with revision/date/command): recorded at `faaf2c8a9`; a subsequent clean rebase moved head to `122271a2` touching zero bytes in every file the cases exercise (`git diff faaf2c8a9 122271a2 -- <paths>` empty). Recorded product state under test is identical; substance of the criterion holds. Recorded in report.

## Findings

### Fixes

None.

### Nits

- N1. `runBlueprintBuildLeg` objective text still says "Write forms.yaml and offers.yaml through an Agent subagent" on every leg including non-offer routes. It is instruction prose for the subagent, not a declaration; the live `no-offers-yaml` assertion proves no undeclared write occurred. Deferred: doc-quality wording inside proof machinery; would promote if a leg ever writes offers.yaml without `offer_slug`.
- N2. The suite's `extractFormEntries` checks only the first fenced block for `form_entries:`; a real finalize log could carry an earlier fence. A first-fence-logs test could mask a regression. Deferred: all current fixtures place the block first; promotion evidence would be a real multi-fence log (today's collectors emit exactly one).
- N3. The recorded revision `faaf2c8a9` predates the post-review rebase head `122271a2`. Deferred per the byte-identical-product check above; a re-record costs ~15 min live for a hash change only.
- N4 (process, standing): `proof-34b` consumer pool[0] is shared across leaf worktrees — a sibling leaf's concurrent run wiped this leaf's mid-run evidence three times. Not a code defect in this diff; the report records it for the runner's owners.

## Verdict

**nits** — all done-criteria proven at the real boundary or by the labelled synthetic supplement the plan specifies; no realistic-source defect found.
