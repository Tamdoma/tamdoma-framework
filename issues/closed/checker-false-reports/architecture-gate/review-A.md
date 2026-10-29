# Review A: architecture-gate

Base `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`; reviewed head `6955c0379` (commits `22b3ad874` test + `6955c0379` product). Blind initial review; peer's review not read.

## Verification evidence

- `akrogon verify` on the implementation head (pre-amend `e534aec89`, same tree as `6955c0379`): `verify leaf e534aec89be9b10f3f9e2bc743486ecf6a66b809: green` (implementation/report.md).
- `akrogon run-check --name arch-gate-selftest-impl4 -- bun run test:sb-arch-markdown-fields` → exit 0, `[PASS] markdown field fixtures verified`, `check arch-gate-selftest-impl4: 0 …/check-arch-gate-selftest-impl4-1793224185140-3186239.log`.
- `akrogon run-check --name arch-gate-review-check8-gt` → exit 0, output `{"ok":true,"count":0}`, `check arch-gate-review-check8-gt: 0 …/check-arch-gate-review-check8-gt-1793224365368-3285787.log` — the defect evidence under F1.
- `akrogon run-check --name arch-gate-review-unquoted-key` → exit 0, output `{"ok":false,"reason":"missing contentAreaClasses"}`, `check arch-gate-review-unquoted-key: 0 …/check-arch-gate-review-unquoted-key-1793224368427-3286122.log` — F2 evidence.

## Findings

### Fix F1 — check 8 regex still truncates at `>` inside attributes; `<p set:html={md(...)}>` slips through with a `[&>…]` class

`checkNestedParagraphSetHtml` matches `/<p\b[^>]*set:html\s*=\s*\{md\(/`. The `[^>]*` stops at the first `>` anywhere, so `set:html` after a `>`-containing class value is never seen. Concrete case: a component `<p class="[&>p]:mt-2" set:html={md(body)} />` — the leaf's own `contentAreaClasses` pattern uses `[&>…]` child selectors — reports `ok:true` (`check arch-gate-review-check8-gt` log above). Criterion 1 names the result "`<p set:html={md(x)} />` still fails it"; this input is that result and it passes — a criterion-named scenario, same `>`-truncation defect class check 12 was just fixed for inside the same file. The fix can reuse `findEnclosingTagStart`/`findTagEnd` (match `set:html={md(`, then verify the enclosing tag is `<p` read whole) or narrow the pattern — implementer's choice, new tests stay locked to the planned suite so the shipped fixtures may need no change.

### Fix F2 — `class:list` object entry `{prose: true}` (unquoted identifier key) is rejected

`collectClassValue` certifies object keys only when quoted (`["']...["']`), but Astro's `class:list` object form accepts unquoted identifier keys. Concrete case: `<div class:list={[{ prose: true }]} set:html={md(body)} />` under the no-map legacy path reports `missing contentAreaClasses` (`check arch-gate-review-unquoted-key` log above). Criterion 6 names "an object entry with value `true` passes"; `{prose: true}` is an object entry whose value is the literal `true` and its single-token `prose` key would satisfy the `\bprose\b` fallback. Multi-token map strings still require quoted keys (no realistic map `proseClasses` is a bare identifier), so the reach is single-token keys under the legacy/`prose` fallback — still a criterion-named outcome. Fix: accept unquoted `[a-zA-Z_$][\w$]*` keys in the same true-value test.

### Fix F3 — `prohibitions.md` Prohibition 7 validation grep rejects the now-legal inline form

`libraries/prohibitions.md:173` ships a validation command `grep -rn "<p.*set:html={md" src/components/` asserting "any output = VIOLATION". `set:html={md` matches `set:html={mdInline(` as a substring, so a component written correctly under the repaired rule 4 (`<p set:html={mdInline(x)} />`, exactly what criterion 1 makes pass check 8) is still reported a violation by this documented check. Realistic source: an author running the documented validation on a component using the prescribed inline form — consequence: the doc's own gate contradicts the repaired checker and the same hard rules the leaf just rewrote. Fix: anchor the grep to `md(` (e.g. `<p.*set:html={md(`) with the stated reason preserved.

### Nit N1 — `findEnclosingTagStart` quote tracking runs at every depth

Backward scan toggles quote state inside `{...}` too; a literal `'` inside a braced expression earlier in the file (e.g. `{'it\'s'}` … no, unescaped quotes can't appear inside same-quoted literals — only across mismatched quote types inside braces) can miscount `inS`/`inD` at depth 0 and mislocate a later tag start. No realistic .astro source found that produces this, and the consequence is a misplaced tag boundary, not a wrong verdict on tested forms; promote to Fix with a real component that mis-scans.

### Nit N2 — `class={expr}` with non-identifier expressions

`class={getClasses()}` or `class={a || b}` contributes nothing; base `includes()` would have certified a literal inside such expressions. The reporter's real forms (identifier, template, literal, object) are covered, and the conditional-expression exclusion is the locked correction's intent; a real component depending on call-derived class strings in `class=` would promote this.

## Scope notes

- No AREA.md files in the diff; the `.claude/skills/AREA.md` path listing was not required. Docs touched: `content-rendering-helpers.md` rule 1 (D2 wording landed as planned); `prohibitions.md` F3 is the one stale claim found among the check-8 consumers (`SKILL.md` 491, `astro-syntax-quickref.md` 355-362, `kit/quickref.md` 27-28, `contracts.md` all agree with the new behavior).
- `Test-Change` trailer count: 24 across `22b3ad874` + `6955c0379`; the product commit's trailer correctly describes the banner-only edit.
- No `learnings/LESSONS.md` line removed or applied in this diff.
- Checks: `akrogon verify` green on the reviewed tree; all done-criterion proofs run through `test:sb-arch-markdown-fields` as planned, green on `6955c0379` (`check arch-gate-selftest-impl4: 0`).

## Verdict

`fix` — three criterion-named defects (F1 check-8 `>` miss, F2 unquoted object key, F3 stale validation grep).
