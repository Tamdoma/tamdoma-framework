# Review A: offer-join-deploy (check.review)

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Reviewed head: `62e214d468e5518fb52a7710ec79e7c375843562`
Worktree clean. Blind review; peer review not read or awaited. `debate: no`, so no positions/rebuttals exist.

## What was checked

- Read plan.md (with implementation notes), design.md (with Operator inputs for criterion 13), implementation/report.md, check-issue ponytail.md.
- Diff inventory: 257 files, no AREA.md (AREA rule vacuous), no `issues/` paths, no analytics/EmDash/offer-end files. All 31 plan checklist items and all 14 plan docs-affected items present in the diff.
- Read fully: `hub-check.ts`, `unchanged-output.ts`, `reserve-offer.ts`, join branches + create go-live recording in `deploy-core.ts`, contracts/cf-rest/github-rest/halt-codes hunks, all four schema hunks, both SKILL.md hunks, `offer-reservation.md`, `formspark.md`/`forms-config.md`/`forms-declaration.md` hunks, full blueprint diff.
- Exclusions verified by grep: `DeployAction` still 4 members; no trigger/build-status/build-variable/wrangler/DNS/attach/redirect calls in `runJoinPrep`/`runJoinBringUp`/`runJoinGoLive`; no `process.env`/`readSecret` in new libraries or reservation; `key_env` only ever written as a name, never read.
- Tests: 0 `as unknown` in `deploy-core.test.ts`; hub (pass + 6 part failures incl. cross-worker domain), mode (create/join/halt + receipt), offer_slug (absent→create, extension prep/bring_up→join), join prep/bring_up/go-live (byte-identical, branch-head, intake-missing, forbidden calls, head-moved, timeout, no-mutation, 500), replay-parser, create go-live sha tests all present; 10 gate compare fixtures with the exact required pass/fail pattern + url-equality + build-at-commit; all four build-astro fixture dirs with claimed cases.
- AC13 artifact: `implementation/ac13-evidence/` contains all 10 files; contents match the report (candidate `f3378bf`, prep_at 06:14:31Z, hub 5/5 pass, gate 7 routes 0 diffs, bring_up deployment `957e155c`, go-live 10x200, completed_at 06:34:56Z, live_commit advanced, 3 DONE markers). No secrets inside.
- Own reruns at reviewed head: `hooks:parity` 17/17, `contracts:verify` ok, `hooks:typecheck` clean, `deploy-core.test.ts` 196/0 (1m17s), all four build-astro fixture runners green. `hooks:verify`/`hooks:selftest` re-runs skipped: report shows them green at this same head and nothing changed since.

## Findings

### F1 (Fix): blueprint misstates where the provider key comes from

`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, Form Requirements: "the provider key's env name is declared in `forms.yaml` as `key_env` and the key itself comes from the offer's intake artifact".

Wrong claim about changed behavior in a changed doc. The intake artifact holds the public form ID; the secret key is never read from anywhere (`key_env` is a declared name only). The sentence implies secret key material flows from the plaintext intake file, contradicting brief criterion 6 ("No code reads an env value"), the design exclusion ("No env value read ... `key_env` stays a declared name"), and D10. A walk following it could place secret material in the intake file and break form wiring.

Repair: rewrite to say the form ID comes from the intake artifact and `key_env` is a declared name nothing reads. One sentence.

### N1 (Nit): `go_live.completed_at` ownership metadata is imprecise

`contracts.ts` lists owner `bring_up`, writers `[bring_up, go_live]`, but only go-live writes `completed_at`. Runtime-inert (only path/presence are consumed) and plan-prescribed, so Nit, not Fix. Consider owner `go_live`, writers `[go_live]` for future readers.

### N2 (Nit): hub-check liveness does one attempt per URL

`hub-check.ts` fetches each route once with a 10s timeout, while join bring_up/go-live route checks retry 5x15s. A transient blip fails the whole action with `HUB_CHECK_FAILED` (diagnosable, prep is safely rerunnable). Consider shared retry parity. Low priority.

## Verdict

`fix` — one wrong contract claim in a changed doc (F1). Everything else verified: behavior matches plan decisions D1-D14 and acceptance criteria AC1-AC14, exclusions hold, tests prove the criteria without mocking units under test, and the real join is the strongest evidence a leaf can carry.

## Fresh review at ec7d2a3f4 (2026-09-30)

New review cycle with both seats prompted; fix_rounds reset; no verdicts recorded. Prior A review above stands for the base diff. This section judges the current head. Peer's current-cycle review not read or awaited (only file-listing metadata seen for orientation); prior-cycle B re-checks used solely as repair input during check.fix rounds, not as review input here.

### Scope inspected

- Operator commit `ec7d2a3f4` (the only code no seat has reviewed) in full: gate scanner/span diff, deploy-core evidence strictness diff, schema diff, test updates, fixtures 23/24 byte-identical payloads (23 fails only via preserved export content, 24 passes only via URL-arg substitution).
- Adversarial probes of the new `SCRIPT_MODULE_RE`/`SCRIPT_CALL_RE` plus `loaderUrlLiteral` semantics: 18/18 correct (export initializers, bare/side-effect/from imports, dynamic import exclusion, `important`/`reimport`/`newURL`/`dataSrc` non-matches, XHR two-arg vs `window.open` one-arg).
- Repair rounds 1-3 as landed (each verified at cherry-pick time as implementer; re-confirmed via the green suites below, not re-read line by line).
- Original A-F1 fix confirmed in place at blueprint lines 822 and 1334; live hub re-fetched, all 10 routes 200, no submission sent.
- No AREA.md anywhere in the leaf diff (rechecked); no `issues/` or `learnings/` paths on the branch; no new skills/subroutines (no index drift); commit chain clean, worktree clean.

### Own evidence at reviewed head ec7d2a3f4

- `deploy-core.test.ts` 218/0 (2m38s); gate fixtures 24/24; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` green; `hooks:verify` green (incl. selftest); `skills:scan` compliant=90; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17.

### Findings carried forward

- N1 (Nit, still open): `go_live.completed_at` ownership metadata (owner `bring_up`) though only go-live writes it. Runtime-inert, plan-prescribed. Cosmetic.
- N2 (Nit, still open): hub-check liveness is single-attempt while join route checks retry 5x15s. Failures are diagnosable and prep is idempotent. Low priority.
- No Fixes. The operator repair is correct, minimal, and proven: strict emission evidence closes the unknown-404 hole, module-specifier matching distinguishes content from specifiers, XHR URLs normalize.

### Verdict

`nits` — leaf is correct and fully proven; the two carried nits are non-blocking polish.

## Fresh review at 9075ee8df (2026-09-30)

New review cycle with both seats prompted; fix_rounds reset; no verdicts recorded. Prior A sections stand for their heads. This section judges the current head. Peer's current-cycle review not read or awaited.

### Scope inspected

- Operator commit `9075ee8df` (the only code no seat has reviewed) in full: `scriptRefSpans` now collects static strings across loader-argument subtrees (conditional branches included); fixture 29 mirrors the responsive matchMedia fetch rename.
- Re-verified the AST span reader end to end: import/export specifiers, loader calls (incl. member, optional-chain, and dynamic-import callees), `.src` subtree collection, comment/loc/extra exclusion, unparseable-input fail-safe. Over-selection is needle-gated (harmless); under-selection fails safe. No spelling heuristics remain.
- Confirmed the delta since the last A verdict touches only the gate lib plus fixtures 25-29 (no AREA.md anywhere in the leaf, no `issues/`/`learnings/` paths on the branch, no index drift, no new skills/subroutines).
- Applied the operator's realism rule (crafted cases without plausible real input are Nits): no new findings to classify under it.

### Own evidence at reviewed head 9075ee8df

- `deploy-core.test.ts` 223/0 (3m03s); gate fixtures 29/29; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` green; `hooks:verify` green (incl. selftest and parity 17/17); `skills:scan` compliant=90; `hooks:typecheck` clean; `contracts:verify` ok.
- Live hub re-fetched, all 10 routes 200, no submission sent. Original A-F1 fix confirmed still in place.

### Findings carried forward

- N1 (Nit, still open): `go_live.completed_at` ownership metadata names `bring_up`. Runtime-inert, plan-prescribed. Cosmetic.
- N2 (Nit, still open): hub-check liveness is single-attempt while join route checks retry. Diagnosable, prep idempotent. Low priority.
- No Fixes.

### Verdict

`nits` — leaf is correct and fully proven; the two carried nits are non-blocking polish.
