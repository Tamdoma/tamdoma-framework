# Report: placement-mix-rule

Mode: serial-solo (single-unit wave), implemented by A.

## Refresh

- Prior base / head: `152ea7a23` / `152ea7a23` (branch at base, no leaf commits).
- Rebased onto `origin/main` `f666599e0`; head after refresh `f666599e0`; `AKROGON_BASE` refreshed to `f666599e0`. No conflicts.
- Leaf head after implementation: `dda24b96a` on base `f666599e0`.

## Changed files

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — Step 3 Photos paragraph rewritten: `photos.json` still enters the review, but photo failure is per entry, judged during P1 on the entry's page PNG; set/mix/count sameness across sites is never a failure and no `photo` finding names it. Step 4 findings-map `photo` row rewritten: `P1 fail: concrete defect in one photo entry`, `entry_index` names the defective `entries[]` index, `failure` names capture or photos.json evidence.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — "Collect used placements" bullet rewritten: choose each placement by page fit, vary across sites where pages allow (tie-break preferring unused placements), sameness never a failure, no required mix and no rule to cover every placement type.

Reason: the reviewer failed a site pair on equal placement-type sets while the producer was instructed to mix all four types across sites — a network following the instructions failed every site and the gate halted `PHOTO_REPAIR_REQUIRED` with no repair route (#340).

Not changed: `verify-rendered-review.ts` and `satellite-review-records.ts` (finding fields `{photos_path, entry_index, failure}` and the `PHOTO_REPAIR_REQUIRED` halt are untouched); `verify-rendered-review.test.ts` fixture strings ("placement mix repeated on site-2") stay as test inputs for the halt path per design; `dev-build-astro` files matched by the placement-name grep are unrelated (comment / unrelated usage).

## Commands run

- `git fetch origin` + `git rebase origin/main` — clean rebase, base moved `152ea7a23` → `f666599e0`.
- `akrogon run-check --name 'no-set-rule' -- grep -nE 'placement mix|identical mix|repeated mix|set of .?entries\[\]\.placement' .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — `check no-set-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-no-set-rule-1792580800527-1483384.log` (exit 1 = no matches = green) on `dda24b96a`.
- `akrogon run-check --name 'same-rule' -- sh -c 'grep -nE "mix .hero-background|does not repeat one site|must.*mix" .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md'` — `check same-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-same-rule-1792580800528-1483386.log` (exit 1 = no must-mix instruction = green) on `dda24b96a`.
- `akrogon verify` on committed head — `verify leaf dda24b96a59516e9a625867acda2b8d9245247ff: green`; `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-cheap-1792580839723-1493383.log`. Wall time: minutes (single run, completed within the foreground session).

## Criterion proofs

- Criterion 1 (`rendered-satellite-review.md` holds no set-sameness fail rule; `photo` row covers only per-entry concrete defects): green. Before-state recorded at plan in `implementation/check-before-text-1792580660796-1407400.log` (line 94 failed sites on "identical mix repeated across sites"; line 109 row keyed the finding to a duplicated placement). After-state: `no-set-rule` grep returns nothing on `dda24b96a`; the diff shows the `photo` row as a P1 per-entry-defect verdict with `entry_index` naming the defective entry.
- Criterion 2 (producer and reviewer state the same rule): the initial green claim on `dda24b96a` was incomplete. Review B F1 identified that only the producer stated page-fit and conditional-variation guidance. Repair commit `49d3fd9752efabce5b8ddfaf70edd131001cdf09` adds that guidance to the reviewer. Both passages now state page fit, variation where pages allow, and sameness never being a failure; no required mix is introduced.

## Known limitations / unverified criteria

- No new tests: the change is rule text read by model agents; per the design interpretation, proof is the diff read against the criteria plus the recorded greps. Whether a live reviewer run now passes an equal-set pair is unproven by this leaf — no committed run exists, and live-run proof was not planned machinery.
- The reviewer's `alt`-derived-from-filename and decorative-content examples are reachable defects the gate validator cannot catch; a missing-alt example was dropped during implementation because `photo-image.ts` halts `PHOTO_ENTRY_INVALID` on it upstream.

## check.repair — 2026-10-21

F1 repaired by B in `49d3fd9752efabce5b8ddfaf70edd131001cdf09`, on the unchanged base `f666599e0fe100e9dd9739be80b88aa78318d244`. Only the reviewer Photos paragraph changed in this repair. The plan's implementation note records the brief/design requirement omitted from the original change list.

Both original planned proofs were rerun on the repaired head:

- `check no-set-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-no-set-rule-1792580970948-1597726.log` — expected no matches.
- `check same-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-same-rule-1792580971077-1597783.log` — expected no matches.
- The plan's side-by-side diff review now passes both criteria: both passages provide page-fit and conditional-variation guidance without a required mix, sameness alone cannot fail, and the finding row still requires a concrete per-entry defect. `check repair-b-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-repair-b-proof-1792580971260-1597837.log` records that diff and a clean worktree. Logs were read back with `akrogon log`.

No tests were added or changed, consistent with the design's manual proof for agent rule text. No live proof, operator action or handoff to A is required.

`akrogon verify` passed on committed head `49d3fd9752efabce5b8ddfaf70edd131001cdf09`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-cheap-1792581004207-1597942.log`; `verify leaf 49d3fd9752efabce5b8ddfaf70edd131001cdf09: green`. The check log was read with `akrogon log`. No merge checks were run.
