# Review B: remove-legacy-route (check.review)

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f`
Reviewed head: `dee5dd96460d7693d347af63799f17e3fc279d11`
Worktree clean at review; no `AREA.md` in the diff (rule not applicable);
no `issues/` paths (design exclusion holds).

## Verification evidence (independently rerun)

- Blocking checks: `hooks:parity` 17/17, `contracts:verify` ok.
- Criterion-3 search rerun with `-E`: repo-wide hits exactly the report's
  six files (keep-set ×4, `V2_ABSENT_TOKENS`, v2-resume); bare-word hits
  exactly the two shutdown fixtures + batch-admission + v2-resume;
  `blueprints/satellite-network.md` zero hits; `render.js` holds only
  the two vendored js-yaml lines. Classification agreed.
- Keep-set zero-diff rerun: all seven files + shutdown fixtures
  unchanged vs base.
- Dead-symbol sweep: all deleted exports/helpers/files have zero
  references except same-name locals in other scopes
  (`designSystemSlug` in image-model + audit fixture options;
  `validation/preflight` in other skills) and the frozen bundle copy.
- `buildPayload` 3-arg call sites: all seven updated, no external
  callers of the other re-signed audit functions;
  `anonymizer_summary_hash` zero hits repo-wide.
- Live `enter-blueprint.ts`: `satellite-network` and a gibberish name
  both exit 1 with the same `BLUEPRINT_UNAVAILABLE` shape.
- Reran: v2-resume 3/3, republish 8/8, batch-admission 11/11,
  purchase-approval 17/17. Shutdown artifact exists with
  `SHUTDOWN_PROOF PASS`.
- Checksums: recomputed all 13 touched entries + the deletion; fresh.
- Resume SKILL clean of force-reset/`--from-phase`; `package.json`
  clean; no stray paths in the 167-file diff.
- Pre-existing failures accepted as documented (vocabulary-enums,
  renderer-expectations, 5 un-run content files): all reproduce
  identically at base and sit outside the blocking checks.

## Findings

- F1 (Nit): `runbook.md:82` names the removed mode ("no force-reset
  mode"). It asserts absence rather than describing the route, so no
  criterion fails, but operator Q1 asks that the old way not be
  mentioned at all. Suggested reword: "Resume cannot act on them (no
  halted site); republish, ... refuse a 0.3.0 ledger."

## R1 judgment (no finding)

The report's review note R1 is accurate (shutdown-core verifies
against the deploy receipt; nothing in the shutdown path calls the
keep-set reads) and correctly resolved: criterion 4's checkable
content is the unchanged fixture run plus the explicit expected
keep-list, both of which hold, and the design's Standing design
defines C4 verification as the fixture run. Deleting further would
contradict the brief's explicit list. Uncertainty alone is not a Fix;
no action.

D13 dormant wiring likewise stands per the locked plan: no execution
path reaches the dormant gate-phase string or fixture step labels,
and the testable criterion-5 claims (unknown blueprint, no
force-reset, 0.3.0 refusals via direct entry) all hold with live
proof above.

## Verdict

`nits` — one wording nit, nothing blocking.
