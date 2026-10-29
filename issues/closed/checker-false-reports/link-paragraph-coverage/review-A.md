# Review A: link-paragraph-coverage

2026-10-28, initial review, slot A. Base `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`, reviewed head `17ea871af` (fixtures `876189c6d` + fix `17ea871af`).

## Diff scope

`check-extracted-entries.js` +48/−2 (`synthesize` paragraph-link block, `embeddedPairs` owner fields, header doc line) and five new fixture dirs under `test/check-extracted-entries/`. Matches plan D1–D6 and design ownership; candidate-binding.js and binding-resolution untouched per exclusions.

## Judgment vs decisions and criteria

- D1 pair association: verified in code — `byRecord` keys on leaf-path record prefix (`links[0].*` → `links[0]`; `slides[0].links[0].*` vs `slides[1].links[0].*` distinct; no-dot leaf is its own record so `ctaText`/`ctaHref` cannot pair). Label and href required in two distinct items of the record, which defeats the `/alpha/` leaf substring-satisfying `alpha` (the failure mode of the first loose draft, caught by `crossed.json` before commit).
- D2 separator set: `LINK_PARA_SEP` permits whitespace + `·` `•` `|` `/` `,` `;` `-` `–` `—` only; `-` inside a character class sits between `;` and `–`, no range hazard.
- D3 ordering: block runs after direct, joint and the unchanged link pass; `caption` paragraphs excluded; link units keep `labelHit && hrefHit` semantics (crossed data still claims links, paragraph reports — per the bug report shape).
- Route handling: parsed hrefs pass `routeForWriterFile` (writer `.md` → route) and compare via `hrefEquals` (trailing-slash insensitive); owner key propagates to `binding.props` ref the same way the link pass does.
- Every done-criterion has a run in the new fixtures; red-before/green-after recorded in `implementation/report.md`; negative fixtures stayed green on base (checked the cited planning logs).
- Docs: no doc page documents finalize coverage behavior; only the script header comment changed, one line, accurate. `check-extracted-entries` mention in SKILL.md is a config line, unchanged behavior description needed — no documented behavior changed.
- Tests: new files only; fixture commit carries the `Test-Change:` trailer; no existing expectation touched. Deliberate-break evidence (loose-pairs, loose-separator temp edits) recorded in plan.md.

## Evidence

- `check link-paragraph-head: 1 .../implementation/check-link-paragraph-head-1793223862722-2905130.log` — criterion-1 red on rebased pre-fix head.
- `check link-paragraph-fixtures: 0 .../implementation/check-link-paragraph-fixtures-1793224019448-3057523.log` — five new cases green.
- `check test-check-extracted-entries: 0 .../implementation/check-test-check-extracted-entries-1793224026622-3061365.log` — all 25 cases pass.
- `akrogon verify` on `17ea871af` → `verify leaf 17ea871afcb1f0825d51839530d2b8c05d6c3d2e: green`.

## Findings

- Nit N1: pair label matching uses `sourceFitsValue`, so a record label that merely contains the writer label (e.g. `{label:'Alpha Corporation', href:'/alpha/'}`) certifies `[Alpha](/alpha/)`. Deferred: the same containment convention governs every match in this checker and the design mandates label/href fields sit together, not that the label equal the field; no fixture or production shape contradicts it today. Promotes to a Fix with a realistic data file where a substring label wrongly certifies a link paragraph and the paragraph's real label/href is absent.

## Verdict

nits
