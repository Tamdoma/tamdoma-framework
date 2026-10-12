# Review A: source-fields

Base: `9a3e8312dfec4de563114474e708dbed98859c2c`
Reviewed head: `0f168bcc40c1e09f95826b3ca004e6dd74b928e2`
Verdict: **nits**

## Scope checked

Whole diff `9a3e8312d..HEAD` (11 files): library rule + snippet, two subroutine
docs, mpa-navigation fixture (component + two page mounts + spec), botpoison
fixture (html + spec), offer-forms run-fixtures. Judged against plan.md
D1-D7 + Implementation notes, brief done-criteria 1-8, design exclusions,
implementation/report.md, and live contracts.

## Evidence

- All eight criterion proofs green on reviewed head (report §Criterion proof;
  mpa run: 10 specs + 14 gates; formspark fixture: 3 specs; offer-forms: all
  PASS).
- `checks`: parity 0, contracts 0, test_changed 0, selftest 0 (3667 pass),
  cheap 0 on this head. No rerun needed — evidence exists and is current.
- Deliberate break verified by A: dropping `utm_source` input turns the five
  source-fields e2e cases red (script throws on missing input — nothing fills).
- AREA.md: only `.claude/skills/AREA.md` (36 lines) is affected by the diff.
  Its paths verified from repo root: `.claude/skills/_template/SKILL.md`,
  `_shared/subroutines/README.md`, `_shared/libraries/repo-paths/index.ts`,
  `secret-env/`, `fixture-install/index.mjs`, `_shared/scripts/inject-context.ts`,
  `_shared/scripts/batch-lane.ts`, `_shared/subroutines/validation/fixtures/formspark/`
  — all exist. No new AREA.md required by the diff; README.md subroutine rows
  still accurate.
- Doc pages describing changed behavior: INDEX.md (new rule is self-describing),
  formspark.md Step 3 and form-integration.md Step 3 read — claims match the
  emitted semantics; `docs/reference-index.md` indexes areas not library rules;
  no stale claim found.
- Test-Change trailers on branch cover every `src/test-files.ts`-matched path
  changed: `97faa85e5` (three test files, planning) + `0f168bcc4` (four
  fixture paths, citations name real reasons, no expectation changed).
- Planned-test integrity: all plan.md-named tests exist unmodified since
  `97faa85e5`; no skip/filter added.
- Design exclusions held: no provisioning/`integrations/formspark` change, no
  live-client-site edit, no privacy copy or field mapping (copy-rules leaf),
  no CSP change, no `_`-prefixed field, `_append` untouched, no new dependency
  or machinery.

## Findings

### Nit N1 — `sessionStorage['landing_url']` collision crashes the fill script
Reproduction/concern: the key `landing_url` is generic; if any other script on
a consumer site wrote a non-URL value under it, `new URL(landing)` throws
outside the `try`, the script dies, and all fields keep static values.
Deferred: no real site in scope carries such a colliding script; the stored
value is only ever written by this script today. Promotion evidence: a real
shipped page whose scripts share the key (analytics/tag-manager code path on
a generated site), or a namespacing decision at the library level.

### Nit N2 — Multiple forms on one page re-run the fill script
`index.astro` and `about.astro` mount `<FormsparkForm/>` beside `ContactForm`;
each mount emits its own `<script is:inline>`, so a page with two mounted
Formspark components declares `fillSourceFields` twice and runs it twice.
Idempotent today (identical values written twice). Deferred: no duplicate
POST or wrong value observed; promotion evidence: a page emitting divergent
snippet versions, or a spec asserting exactly-once.

### Nit N3 — Snippet script placement is comment-only
The snippet instructs emitters to place the script "after the inputs exist"
(comment in `source-fields.html`); the offer-forms model splices it inside
`<form>`, fixtures place it after `</form>`. Both work (immediate execution
after inputs). A future emitter placing it in `<head>` would fill nothing.
Deferred: all real emitters today emit post-inputs; promotion evidence: an
emitter shipping the script pre-inputs, or making the placement mechanical
(e.g., `DOMContentLoaded` wrapper) would remove the class entirely.

## Operator actions

None.

## Checks rerun

None — no code change since A's green runs, evidence complete, no specific
concern. All comparison-record machinery unused (no red observed).
