# Issue: repair-loop-closure

- [gate-rerun-supersede](gate-rerun-supersede/brief.md): a failed repair record closes on the clean rerun of the gate that issued it, and a recheck keeps its stamp
- [page-unit-from-page-map](page-unit-from-page-map/brief.md): render-gate findings resolve their batch unit through the page map, not a slug guess
- [shared-cause-repair-rule](shared-cause-repair-rule/brief.md): repair workers report an outside cause instead of working around it
- [upstream-findings-to-operator](upstream-findings-to-operator/brief.md): upstream review findings reach the operator with a runnable lane, also on a passing gate
- [repair-gate-exits](repair-gate-exits/brief.md): the Repair Lane names one exit per cause, and the gate refusal points to it
