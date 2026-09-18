# Review A: ajax-mode-retirement

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Reviewed head: `edfe9af0d` — `ajax-mode-retirement: remove ajax mode from Formspark wiring surface`
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected or present.
No AREA.md files in the reviewed diff; no area-path existence check required.

## Findings

### Fix

None.

### Nit

- **N1** — `implementation/report.md` Commands section ends with a garbled
  line: "the schema's rule-5 text consumed by `form-integration` Step 4
  parsing zero hits." Two fragments merged; cosmetic only, all evidence lines
  are present and correct. Not material to correctness or verification.

## Verification evidence

- Checklist 1-7 all present in diff: `formspark.md` 1.0.0→2.0.0 with `mode`
  row, AJAX Step 3 branch, `mode:` template line, `HALT: INVALID_MODE`,
  `mode: ajax` example, "(in AJAX mode)" all removed; `forms-config.md`
  1.0.0→2.0.0 with `mode` row/example removed and rule 5
  `UNKNOWN_FIELD: <name>` added; `form-integration.md` 2.0.0→2.1.0 with
  `no-raw-formdata` rescoped to hand-written JS and sanctioned-patterns
  bullet deleted; `INDEX.md` recategorized `ajax-json-headers`/`ajax-json-body`
  to `delivery-evidence` with probe-transport wording, `botpoison` AJAX
  branch and `examples/ajax.html` source link removed; three `ajax-*.html`
  fixtures and six spec cases deleted, two static cases intact;
  `README.md:30` now "(static POST)".
- `grep -rn "mode: ajax" .claude/skills/` — zero hits.
- `grep -rn "ajax" formspark.md forms-config.md` — zero hits.
- `grep -n "ajax" form-integration.md` — hits only at :99-100, Step 5 probe
  transport citations of `ajax-json-headers`/`ajax-json-body`. Per plan.
- `grep -n "ajax" INDEX.md` — hits only in the two rule IDs/bodies, the
  `botpoison` doc-source column, and `status-header` evidence text. Per V6.
- `INVALID_MODE` at head: 8 hits, all pre-existing at base in
  `arch-create-analytics-config` and `write-network-link-plan`
  (`INVALID_MODE_INVOCATION`); the Formspark `INVALID_MODE` is gone. The
  literal repo-wide criterion is unsatisfiable without renaming unrelated
  halt names — out of scope; intent met. Report discloses this accurately.
- Step 3/4/5 "both modes" phrasing in `form-integration.md` refers to
  browser/fallback validator modes, not the deleted form `mode` — not a
  defect.
- Fixture `node_modules`/`test-results` confirmed ignored via fixture
  `.gitignore` (`git check-ignore -v`); worktree clean, nothing committed.
- Spec file tail verified clean — two static tests, no truncation damage.
- Blocking checks (`hooks:parity`, `contracts:verify`, `hooks:selftest`) and
  Playwright 2/2 green per report with trace paths recorded; evidence
  present, no code-change concern requiring rerun.
- Callers (`dev-build-astro` page-assembly, finalize) carry no `mode`/`ajax`
  references to the subroutine.

## Verdict

`nits` — one cosmetic report line; implementation meets every decision and
done criterion.

## Merge evidence (slot A)

- Rebase: not needed — `origin/main` (`bb020aacf`) is already the base and an
  ancestor of reviewed head `edfe9af0d`; fast-forward push.
- `AKROGON_BASE` refreshed post-check: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warns in
  `test-audit-backlink-portfolio` malformed `outputs_written`, unrelated).
- `bun run hooks:selftest` — 1498 pass, 0 fail.
- `test`/`test_changed` are parity+contracts composites — covered green above.
