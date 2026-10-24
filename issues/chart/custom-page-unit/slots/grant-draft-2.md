# Draft grant 2, chart custom-page-unit (approved 2026-10-20)

Why: B's leaf review (slots/leaf-review-B.md L3, confirmed by A 2026-10-20) found that recapturing `website/happy/` changes the input of three committed recordings downstream of it. The replay tests compare those recordings with the happy output, so they must be re-recorded at the implementation head. The grant approved 2026-10-20 covers happy runs only.

## Grant (paid model launches, in addition to the approved happy-case grant)

- approved: operator, 2026-10-20, answer "approved, everything, go." in door pane wA:pMT, after the plain-language summary of this grant (A session 18eba04c-339f-4ced-8bb0-cb6d0e99db9c)

- principal: the leaf's implementer seat on this host
- account: operator's local Claude Code login (credential held by the `claude` CLI config in the home directory, never copied)
- targets: Claude model sessions launched by `claude -p` inside these captures, at each skill's recorded pin
- operations, each including its scratch consumer setup, cleanup and absence check:
  - `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website` (review plus its verify session; last recorded $1.63, about 4.5 min)
  - `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record` (one verify session; last recorded $0.59, about 1.1 min)
  - `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case refine+repair` (last recorded $1.44, about 5 min)
- effects: billing only; no public, DNS, retention or destructive effect; recordings land under `.claude/hooks/tests/fixtures/client-voice-spine/review/website/`, `verify/website/`, `website/refine/` and `website/repair/`
- bounds: at most 2 runs of each command for this leaf; one full pass of all three is about $3.66 at the last recorded costs; the planner may find a recording unaffected and skip its command
- stop_line: any other capture case or lane, a model or pin change, or more runs needs new approval
- lifetime: until the leaf merges or is abandoned
