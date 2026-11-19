# Review A: gate-input-scope

Base `699853b1e` (post-rebase `origin/main`), reviewed head `092906e46`.
Evidence: leaf `implementation/report.md`, kept logs under
`implementation/check-*.log`, `akrogon verify` receipt green on the head,
`bun test gate-input-scope.test.ts` 8/8, `gate-runs-outside-hooks` 23/23,
typecheck clean. Diff inspected file by file; every criterion traced to
its green run. AREA.md pointers checked: `scripts/run-verification-gates.ts`
exists; no other path claims changed.

## Verdict: fix

## Fixes

### F1 — missing-run notice now reads `run unrun: <cmd>` (wording regression in product output)

Source: `consumeVerificationGates` (skill-completion.ts ~:1046) sets the
unrun detail to `unrun: ${recordCtx.recoveryCommand}` for the missing/failed
arm; `unrunDetail` renders `'; run ' + unrun[0].detail`, so the notice prints
`… unrun: gate-a; run unrun: bun .claude/hooks/scripts/recheck-completion.ts …`
— the `unrun:` word doubles. Realistic source: any dispatch completing with
no recorded gate run — the most common blocked completion path (missing,
foreign-attempt and stale-failed runs all hit it; criterion 3 exercises it).
Consequence today: a doubled, confusing clause in operator-facing blocked
notices, where pre-diff output was `run <cmd>`. Criterion hit: brief item 3 /
criterion 2's notice contract — the change was scoped to adding the stale
report, not to altering the missing-run wording. Fix: missing/failed arm
keeps `detail: recordCtx.recoveryCommand` verbatim (the stale arm keeps
`unrun: <cmd>` for the evidence parser). One-word repair; no test change
needed — t4/t4b/t5 assert `unrun` at notice level, which still holds.

## Nits

### N1 — `(was directory)` label reads backwards for live directories

`gateInputDrift` reports a stored input path that is still a directory as
`<path> (was directory)`. It *is* a directory; the point is the stored
tree hash can no longer recompute. Operators mid-attempt upgrade see a
slightly confusing label. Deferred: the clause is accurate enough in
context (`stale: changed …`), no criterion reads the label, and clearer
wording (e.g. `is directory (tree hash removed)`) is a wording choice.
Promote if B or an operator reads it as a real confusion.

### N2 — config files rewritten by json.dumps, ~200 lines of formatting churn

`dev-build-astro/verification-gates.json` and the other seven configs were
regenerated with `json.dumps(indent=2)`, exploding inline arrays and adding
trailing commas — e.g. astro is +272/−152 though the semantic diff is
`artifacts` keys plus `generated_artifacts` removal. Consequence: review
and blame noise; the semantic change is verifiable (grep shows the right
key set) and nothing reads diffs mechanically, so no defect today.
Promote only if a gate consumer ever parses by position.

## Notes

- D9 (plan): every directory-arg gate got `artifacts`, including `[]` for
  network-wide gates — matches design E's one-right-answer rule and c6's
  scan; the concrete list in plan.md D7 is complete (47 → 0 violations).
- `offer-import-verify` artifacts name the verdict's five static reads and
  exclude the gate's own output `offer-import-verify.json` — consistent
  with the old `generated_artifacts` intent, now file-explicit.
- The artifact-directory check runs before `gateBindingMatches` filtering,
  matching the file-level failure class (parse/route errors), which the
  c5 consume test pins.
- `excludes` survives only as the stored-record field; no live reader.
- `advance-phase.ts:685` `gateInputsCurrent` call unchanged and correct
  under the new signature.
