# Review A: section-root-owns-band

Base `7751577f726ac46fe2b097b9138ef5ebd240ae02` (`origin/main`), reviewed head `5c96aa68ed62de2367e186f9e3eb86a77769db92` (test commit `50e9511828` + product commit `5c96aa68ed`; 9 files, +227/-1).

## Evidence

- `check c1-band-refusal: 0` on head `5c96aa68ed` (`implementation/check-c1-band-refusal-1795479960167-902797.log`) — negative refused naming `comp-section-local-area`, positive passes.
- `check c2-scope: 0` on head `5c96aa68ed` (`implementation/check-c2-scope-1795479960811-908224.log`) — scope fixture clean, committed-libraries scan clean.
- `akrogon verify` green receipt on `5c96aa68ed` (`check-cheap-1795480019545-946390.log`).
- Planning red evidence in `plan.md` (missing-module red + two discarded deliberate breaks) matches the report.

## Trace against criteria and plan

- C1/C2 commands run as `plan.md` names; inputs unchanged since green; report maps each criterion to its proof.
- Check semantics verified against `comp-section-scan.js` directly: ancestor test `A.start > W.start && A.start < R.start && A.end > R.start` is airtight for closed elements — `R.start` inside `(A.start, A.end)` makes A an ancestor; closed siblings end before `R.start`; unclosed/self-closing elements end at their open tag. Scope = `comp-section-` prefix AND `class~="comp-wrapper"`, matching the locked 2a correction (block/standalone unchecked, bare `section[data-section]` unchecked). `comp-label` sibling passes because it closes before the root.
- Doc claims checked live: contracts.md Wrapper Rules line matches the check; Step 9 gate block names a real script path with a real `--library` flag and a literal output prefix; halt format matches sibling gates (`HALT: <CODE>`). `fidelity-gate.md` and pre-page gate text untouched, as designed.
- No AREA.md in the diff; `src/test-files.ts` rule — new test file/fixtures, no existing test changed, no `Test-Change` trailer owed; the phase move accepted the commit set.
- `report.md` complete: changed files, commands with kept logs, criterion results, refresh record (planning base `af547cd` → `7751577f72`).

## Findings

Fixes: none.

Nits:

- **N1 — unclosed intervening element evades the ancestor test.** Reproduction: `<div id="comp-section-x" class="comp-wrapper"><div class="band"><section data-section="x">…</section></div>` — i.e., a band div never closed before EOF (or whose close is shadowed) keeps `end` at its open tag, so `A.end > R.start` fails and the violation is missed. Deferred: requires malformed library markup; the whole repo convention tolerates unclosed last elements and every consumer of `comp-section-scan.js` ranges shares the same blind spot (`descendantDataSections` has identical semantics). Promotes to Fix: a real generated or recorded library where a nested-root violation escapes because the intervening element lacked a close tag.
- **N2 — committed-libraries scan confined to `.claude/`.** `committedLibraries(repoRoot)` walks `.claude` only; all 9 committed `_component-library.html` files live there today, so nothing is missed now. Deferred: the criterion names "the committed fixture libraries" without a tree bound, and `.claude/` is where library fixtures live. Promotes: a `_component-library.html` committed outside `.claude/` that the scan would skip.
- **N3 — sibling band before the root is outside the rule.** `<div id="comp-section-x" class="comp-wrapper"><div class="band">…</div><section data-section="x">…` passes (closed sibling ends before `R.start`) while its band is still lost downstream, same failure family as #842. Deferred: the locked 2a correction states the ancestor rule verbatim ("no ancestor element inside `comp-wrapper`"), the criterion names only the ancestor case, and extending to siblings is a design decision, not a check defect. Promotes: a real library producing the sibling-band shape, or a design line covering it.

Verdict: **nits**

## Operator actions

None.
