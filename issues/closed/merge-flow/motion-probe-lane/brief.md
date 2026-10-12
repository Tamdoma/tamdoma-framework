# Brief: motion-probe-lane

## What
test:motion-probe leaves the sequential framework:verify:rest-a list (package.json:165) and runs as its own member of framework:verify:core (package.json:164). It is kept only if a measured full core run is shorter.

## Why
rest-a is a long sequential lane (327 s in the 2026-10-10 merge run, 235 s alone). motion-probe is its largest member (41-57 s). Once rejects-assert lowers test:cf-workers-deploy, rest-a sets the core wall. Consumes probe-waits (motion-probe.mjs waits on state before running beside other lanes) and rejects-assert (test:cf-workers-deploy no longer sets the wall, so the move can be measured).

## Done-criteria
1. When kept, the motion proof runs exactly once per core run, beside the sequential rest-a remainder rather than inside it. (B)
2. The move is kept only when the measured longest core lane gets shorter under the same revision, dependencies and release-history refs. Otherwise the leaf ends with the measurement recorded and scheduling unchanged. (B,C)
3. Motion proof outcomes are the same before and after.
