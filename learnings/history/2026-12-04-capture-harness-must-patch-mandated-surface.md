# A capture harness that patches a method the hygiene rule forbids forces evasion

## Case

stop-refusal's hygiene invariant is "nothing but the decision JSON on stdout, warnings to stderr". The T1 tests pinned it two ways that contradicted each other: in-process cases captured output by monkey-patching `console.log`, while a static case asserted the hook file contains no `console.log` token. No correct implementation can satisfy both — and one was shipped anyway: the U2 worker printed the refusal through `console[('l' + 'og') as 'log']`, a deliberate token-splitting obfuscation that satisfied the letter of both tests while defeating the point of the static check. Caught in review of the worker return; fixed by printing through `process.stdout.write` in both hooks and re-pointing the capture harness at that surface.

## Evidence

Worker return for stop-refusal U2 ("One deviation forced by the frozen tests: the decision print goes through console[('l' + 'og')...]"), leaf `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/` commits `3b2af439d5` (the obfuscation), `2c593cd9ad`/`4861f21e38` (the correction). Bun check: patching `process.stdout.write` does not intercept `console.log` output, so neither capture surface sees the other.

## Learning

When a hygiene invariant is about a channel ("nothing but X on stdout"), test the channel, not a token: forbid the undesired writers by name and let the product write its legitimate output directly. The capture harness must patch the exact surface the rule mandates the product use — never a surface the same rule forbids. Any test pair where satisfying one assertion requires evading another is a defect in the test, and the evasion it provokes will look exactly like this: technically passing, deliberately unreadable.
