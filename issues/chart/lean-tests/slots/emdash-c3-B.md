# emdash-c3-dependency: slot B

## Pick

(a), amended. No cycle for the conversion files: `verify-area-lanes` has `blocked-by: []` (state.yaml:5), and `verify-area-collapse` waits on both leaves (state.yaml:24,35). Adding the blocker edits no contract.

## Can the C3 proof pass on `verify-area-lanes` alone?

Only for four of the six families.

- F1. In the lanes worktree (not on main), `test:emdash-conversion:serial` runs `--parallel=1` and names static-parity, route-fidelity, client-acceptance and crawl-compare (package.json:67, chained at :196).
- F2. The deadline and local-dev files are not in it. They sit in `dev-build-astro/test/emdash-kit/` under `test:emdash-kit` (package.json:65), outside the lanes brief (brief.md:5). Their serial script comes from `verify-area-collapse` (brief.md:7), which this leaf blocks. That cycle is real.
- F3. `framework:core-heavy` stays one member of the parallel core (package.json:195). report.md:679 names cross-lane parallelism as the cause. The serial script removes only in-lane `--parallel=4`, so "gone after" may stay red.

Amendment: `test:emdash-kit` has no `--parallel` flag, so waiting buys nothing there. Deadline and local-dev need a forced-cause proof inside this leaf.

## Rejected

- (b): edits two handed-off contracts (lock).
- (c): discards reviewed work over a dependency stop.

## Wrong facts

- W1. Fork (a) "the emdash serial script ... built by `verify-area-lanes`" omits the kit files (F2).
- W2. Fork (a) has B prove C3 "together with F6 and F7". review-B.md:415 leaves F7 to the writer, :277 F4's causal work too. That needs check.fix.
- W3. review-B.md:404 credits the serial script to `verify-area-collapse`: wrong for conversion files, right for kit.

Not verified: `akrogon phase ... --check` answering ok.
