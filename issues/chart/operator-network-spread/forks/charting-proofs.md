# Charting proofs: about-reason-own-words

Free observations run 2026-11-20 by door seat A (t1xr) on this host, no credential, framework 3e5b444c8, bun 1.4.4, Claude Code 2.1.329. No paid session was launched.

## P1 recorder accepts the leaf's exact arguments

- command: `bun -e "import {parseArgs} from './.claude/workflow/scripts/record-fixture-weave.ts'; console.log(JSON.stringify(parseArgs(['--grant','fixture-weave re-record under the 2026-11-11 operator grant','--units','site-1/home,site-1/awards-and-recognition,site-2/home,site-2/licensed-bonded-and-insured,site-3/home,site-3/our-story,site-4/home,site-4/licenses-certifications-and-insurance','--max-sessions','16'])))"`
- result: exit 0; eight units parsed, each resolved to a recorded `04-content/pages/<slug>.md`; maxSessions 16 (cap 24 = 22 batch + 2 copy judgment, record-fixture-weave.ts:125-127)
- cleanup: none needed, parse only
- limits: launches no session; does not prove this host's permission classifier allows the paid `claude -p` launch, the writer's wording, or verify acceptance of the new run

## P2 existing recorder tests on main

- command: `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`
- result: 29 pass, 0 fail, 369 expect() calls
- cleanup: none needed
- limits: exercises the recorder on stubbed sessions; acceptance of the new recording stays the leaf's criterion 2

## P3 refresh route exists

- read: fixture-network/README.md:66 describes the 07-build re-render at the recorded renderer pin and frozen time and `record-expectations.ts --record <v>`; `.claude/skills/dev-render-satellite/test/record-expectations.ts` exists
- limits: a read, not a run; the refreshed outputs passing `checks` stays criterion 3
