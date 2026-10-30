# Brief: closed-phase-history

## What

Residue of a named walk phase outside the current slot blocks no Skill dispatch, close or report: pending findings, checker problems, effort mismatches, and accepted problems whose bound artifacts, build or manifest later changed. Residue of a phase in the current slot keeps today's freshness and rerun rules. Residue attributed to `direct-mode`, `unknown`, an empty phase, or a name the walk does not hold also keeps those rules.

## Why

#492: three checker complaints accepted in `development-page-assembly-finalize` stayed bound to the old dist. When `development-render-verify`'s own repair lane rebuilt the site, the acceptances turned void, and `verification-gate-failure` refused every dispatch with "Re-run its skill", which is illegal once that phase is closed. #493: `batch-lane.ts sync` rewrote the manifest and voided acceptances bound to its hash the same way. The 2026-10-21 chart (#339) kept the every-phase binding check because this case "has not been observed". These reports observe it.

## Done-criteria

1. (#492 shape) With checker problems of walk phase A accepted at A's entry and bound to a published build, the walk advanced past A's slot and the build rebuilt, a Skill dispatch of an unrelated skill in the current phase is admitted (red-first: the base blocks naming "Checker complaint … is unresolved for phase A").
2. The same holds when the binding that changed is the manifest sha (#493's sync), and `record-residue-acceptance.ts --print-report` no longer lists those problems.
3. An unaccepted pending finding and an effort mismatch from a walk phase outside the current slot admit a later dispatch; the same items attributed to `direct-mode` or `unknown` still block until their matching rerun, as today.
4. A problem of a phase in the current slot, including an already-completed cohort member, whose bound build changed still blocks an unrelated dispatch, and a rerun of its own skill in that phase is still admitted.
5. (B) When hook state still holds A's earlier problem and acceptance, entering A at a new entry voids that acceptance and the retained problem blocks again.
6. (B) With the walk completed by a real final advance (phase tuple `completed` at index equal to the phase count), walk-phase residue blocks nothing; with phase resolution unresolved, an accepted problem whose binding changed blocks, as today.
