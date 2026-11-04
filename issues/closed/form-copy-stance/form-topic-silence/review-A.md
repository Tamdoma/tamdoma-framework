# Review A: form-topic-silence

Slot A `check.review`, 2026-11-04. Base `eb9831cc7341fa614f788c49a42f1964451fbd06`; reviewed head `18169991fe6172d47d49f5a8cb4d064046c2be33` (5 commits: red-first test batch `01dd747b`, expectation correction `fde3afe7`, and product commits `c3aa965`, `93b9ec9`, `1816999`).

## Verdict: ready

## Evidence

- `akrogon verify` receipt green on the reviewed head (`check-cheap-1793800881226-2846896.log`; `test:satellite-fixture-network`, typechecks, scans all `Done`).
- All 8 plan proof commands rerun green on the head with logs cited in `implementation/report.md`; spot-read `check-silence-render-*.log` (4 pass incl. both fixture-network renders) and `check-silence-direction-*.log` (2 pass; the `contact|thank_you` filter does exercise `KIND_DUTIES` — line 77 applies it inside the parameterized tests that ran).
- `git diff $AKROGON_BASE..HEAD` inspected in full, product and tests.

## Findings checked, all clear

F1 — **Wording correction is correct.** Plan prescribed `say nothing` (Taken 1a verbatim); the planned patterns wrongly required `says`. Correction `fde3afe7` matches the canonical clause, carries `Test-Change:` trailers citing design Taken 1a, and the corrected proofs reran after it (green above). No proof stale.

F2 — **Design-vs-plan phrasing.** The duties sentence lands `and nothing about what the form does` (design 1a verbatim) while the contact validation bullet lands `or about what the form does or does not do` (plan D2 verbatim). Both are prescribed forms; meaning identical; tests assert by meaning per the design's interpretation note.

F3 — **No producer of the retired key.** `grep` over `.claude/skills/*/scripts` and `subroutines/` finds zero `contact_form_fact`; only the optional schema key, tests asserting absence/validity, pinned recordings and historical fixtures retain it — all per plan.

F4 — **Kept protections intact.** Vendor (`form service or provider`), privacy (`data collection, storage or privacy handling`), `No invented phone…`, `noindex`, `[[BODY_LINK_HOST]]` bans, `entity_intake` gating, sentinel/disclaimer lines all still in the files; asserted green in `silence-render`/`silence-reader`.

F5 — **Schema and compat.** `page-brief.schema.json` byte-unchanged (`additionalProperties: false` + optional key); `assemble-page`/`repairBrief` untouched; the three compat cases (fresh-absent, stored-validates, repair-keeps-key) green.

F6 — **Fenced rule block.** Silence sentence appended inside each `contact_profile` paragraph outside the fence; `checkRuleBlock` sweep green in `silence-design` (13 pass); `SITE_PACKAGE_RULES` untouched.

F7 — **D4 verify judge.** Appended sentence on the same bullet, kept phrase `drafting inputs, missing sources or drafting constraints` verbatim; regex assertion green.

F8 — **Test changes.** Every changed/deleted expectation cites the brief criterion it contradicts (trailers on `01dd747b` and `fde3afe7`); no test mocks its unit — all run real `prepareBriefsMain`, `assembleMain`, `verifyMain`, `inject-context` render or file text.

F9 — **Docs/index.** `docs/` and the kits name neither the retired key nor the old wording; plan's "no other doc names it" holds on the live tree. No documented behavior outside the five instruction files changed — one line accordingly: **no documented behavior changed outside the files the diff owns**.

F10 — **No `AREA.md` in the diff** — the AREA listing step is vacuous.

F11 — **Covered operations.** `grants[]` empty, `env_names: []`, design forbids paid launches; launch-count audit vacuous — nothing to count, nothing unexplained.

F12 — **Report.** `implementation/report.md` records base/head, units, the U2 mismatch and its resolution, proof table with log paths, refresh record, verify result, wall time, limitations and zero unverified criteria; `brief-1..3.md` under `implementation/`.

## Operator actions

None.

## Verdict

`ready` — every done-criterion has a green real-boundary proof on the head, the diff is the plan verbatim, and no Fix or Nit holds.
