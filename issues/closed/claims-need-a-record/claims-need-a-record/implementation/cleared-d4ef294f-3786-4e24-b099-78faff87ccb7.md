# Cleared: wf-rec-buffalo run d4ef294f-3786-4e24-b099-78faff87ccb7

The run started 2026-11-24 12:39 UTC under grant 0 (`capture-wireframes.ts --case buffalo`). The previous A session ended while it ran, so run-check printed no `check wf-rec-buffalo:` line. The background task reported `[killed]`.

Found:
- The capture pair. `-out.log` ends after `validate-handoff arch-create-wireframe: VALID` and a lease release at 12:48:41 UTC, during the first finalize. No `recorded` line and no absence-check line. `-err.log` is empty.
- No live process naming the evidence root or the run id (`ps -eo pid,args`).
- Evidence root `.../scratchpad/ev-wf-buffalo` held `buffalo/` and `wireframes-buffalo/` (1.6 GB), plus 1 `~/.claude.json` trust entry under the root.
- Worktree clean at `d4ad0b2429`. The fixture `wireframes/buffalo/` was untouched, because a killed run never reaches the copy step.

Cleaned:
- Removed `ev-wf-buffalo/buffalo`. Ran the driver's own `cleanup(evidenceRoot, evidenceRoot/wireframes-buffalo)` from `capture-shared.ts`. It removed the case dir, the empty root and the trust entries under the root.

Read after cleanup:
- `absence check: case dir absent=true evidence root absent=true trust entries under root=0`, exit 0.
- `jq -r '.projects | keys[]' ~/.claude.json` shows 0 keys under the root.
- `git status --short` is empty.

Spend: billing only, no outside write (grant effects). The run is incomplete evidence and proves nothing. Buffalo stage 6 is rerun as a fresh case. The cut-off was a session end, not a product red, so the paid-launch red rule does not apply.
