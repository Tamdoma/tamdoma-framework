# Review A: page-noun-builder (initial, slot A)

- Base: `155e9a11379874e23fd349ef66f6aa9d77cb751b` (post-rebase AKROGON_BASE)
- Reviewed head: `8728ea4c59` — 7 commits: criterion tests, U1 contract/records, U2 prep, U3 assemble, U4 verify, U5 display+docs, 1 test-correction commit.

## Evidence

- Criterion proofs on head: `check c1: 0` (239 tests), `check c2: 0` (262), `check c3: 0` (287) + `check c3-liveplan: 0`, `check c4: 0` (323) — logs under `implementation/check-*.log`.
- `akrogon verify` on `8728ea4c`: green (fresh-checkout cheap suite).
- Violation demos at planning prove the new negative cases can fail: `check v1-nojoin-red: 1`, `check v2-domain-red: 1`, `check v3-region-red: 1`, `check v4-display-red: 1`.
- Report: `implementation/report.md` maps each criterion to its proof; diff matches the plan's owned surfaces; shared-file rule held (contract changes are additive optional args in the proper-noun region only).

## Doc check

SKILL.md, quickref.md, display-copy.md, repair-display.md updated and verbatim-equal to `DISPLAY_COPY_RULE` (test-pinned). No AREA.md touched; `docs/reference-index.md` names none of the changed scripts, so no index pointer went stale. No documented behavior changed elsewhere.

## Findings

### Nit 1 — dead re-export of `unknownProperNoun` in `assemble-page.ts`

Reproduction: `assemble-page.ts` carries `export { unknownProperNoun };` with a comment claiming home-display and verify-network import it from here; both now import from `content-weaver-contract` directly (grep shows zero importers of it from assemble-page). Deferred because: no behavior difference, no caller uses the path, and removing it is a one-line cleanup that any later import retarget would touch anyway. Promotes to a Fix if a new caller starts importing the scan from assemble-page (re-splitting the entry point the design deleted) or if an exported-surface check flags it.

## Verdict

`nits` — all four done-criteria are met and proven on the reviewed head; the only finding is the dead re-export above, which carries no consequence today.
