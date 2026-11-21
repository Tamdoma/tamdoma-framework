# Brief: upstream-findings-to-operator

## What

Change `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Step 4 so a `write-batch` or `design-compose-batch` finding becomes an operator disposition naming the lane that fixes it (#779 D2, D3 with A's corrections Q3), and `.claude/workflow/scripts/advance-phase.ts` so a passing repairs gate prints its operator dispositions (A's correction Q4, forks/lock-corrections.md).

Observable outcome: render-verify sends upstream findings to the operator with a runnable lane, and the operator sees them even when the gate passes.

## Why

On Buffalo Exterminators the finished-site review put `write-batch` entries in `repairs[]`; the phase guard refuses those producers, so the gate could never close. Dispositions print today only inside the repair flow, so an upstream-only finding on a passing gate ships with nothing printed. The lock's selected-page rewrite never writes a composition map.

## Done-criteria

1. Step 4 states: a `write-batch` or `design-compose-batch` finding resolves its unit as before, then gets `producer: operator`, with evidence naming the original producer, the resolved `unit_id` and `path`, the phase that admits that producer, and the lane: `write-batch` → Selected-page rewrite; `design-compose-batch` → `design-create-compositions` route `apply-change`, then `composition-maps-finalize` and `composition-maps-impeccable-audit`, then Selected-page rewrite steps 3 to 5 with the extraction row ids resolved from the affected units' member data paths, rebuild and gate rerun; an unbound route's disposition cites the file that renders it (a finalize-generated status page or a project override); the operator may instead sanction the finding (#779 D3) (A,B). Proof: the reviewing seat reads the diff against the lock and corrections.
2. When the gate rule passes, `advance-phase.ts --gate-handoff` prints one line per `operator_dispositions` entry of the bound envelope, naming its `unit_id`, judgment and the bound receipt path, and the close result is the same as without the print (an otherwise clear phase advances; a triage refusal or `cohort-waiting` stays) (A,B); a passing envelope with no dispositions prints none. The case fails with the print removed. Proof: own hook test.
3. #779 `Done when:` "render-verify never emits a `repairs[]` entry whose producer the phase cannot dispatch": a findings file whose upstream finding carries `producer: operator` with kind `rendered_review` at `development-render-verify` emits `repairs: []` with one operator disposition (`gate-repairs.ts emit`, unchanged). That the reviewer sets the producer is the gate agent's choice; its recorded-run proof is owned by the browser-gate-cost re-record leaf (forks/rerecord-placement.md) and stays unproven here. Proof: own hook test at the emit boundary.
