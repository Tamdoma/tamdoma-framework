# rejects inflation needs a heavy promise

## Case

rejects-swap-landed (2026-12-06) solo-timed all 231 tests holding an
`expect(<call>).rejects` site in the 27 candidate files left in scope after the
trim merges (227 sites counted at plan time; 222 found at implement on
925860536b). The design expected a fleet of 5 s-plus tests on the model of the
26.2 s chain-capture proof. Not one test reached 2.1 s solo: median 101 ms,
p90 524 ms, max 2032 ms, measured with `bun test ./<file> -t '^<exact title>$'`
and the file's own script flags. Zero matchers were swapped.

## Evidence

Leaf report: `issues/open/framework-speed-wins/rejects-swap-landed/implementation/report.md`
with the full 231-row table (`implementation/discovery-table.md`), every row
citing its kept `akrogon run-check` log. The three slowest rows (2032, 1266,
1185 ms) are Cloudflare API fixture tests in pages `deploy-core.test.ts`; the
workers `deploy-core.test.ts` fleet (62 tests, 73 sites) tops out at 940 ms.

## Learning

The 2026-11-21 inflation mechanism is multiplicative on the awaited work
inside the promise: a `.rejects` wrapping a promise that resolves in
milliseconds costs milliseconds of spin. The trim leaves had already cut the
browser- and server-heavy calls out of these files, so the matcher form was
inert everywhere it remained. Before rewriting `.rejects` call sites in any
suite, measure the wrapped promise's cost first — a rewrite of a matcher whose
promise is already fast buys nothing and touches a locked test file for zero
return.

Secondary measurement facts from the same leaf: Bun's `test.each` prints `%s`
in titles literally (two `[false, true]` cases both print `(network=%s)`,
un-isolable by `-t`), while `%j` does substitute — and collapses to the same
string (`{}` and `{ "change": {} }` both print `: {}`), so `-t` on such a
title runs several cases as one.
