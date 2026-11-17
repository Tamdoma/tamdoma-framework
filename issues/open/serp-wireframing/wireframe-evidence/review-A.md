# Review A: wireframe-evidence (check.review)

- Base: ca2bd08a5d (AKROGON_BASE, equal to origin/main at review)
- Reviewed head: 11a141f1db
- Verdict: nits

## Verification evidence

No code changed since the implement-end runs, so nothing was rerun. All of these ran on 11a141f1db:

- `akrogon run-check --name we-proof -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'we-c|stage table'`: 11 pass, 0 fail. Log `implementation/check-we-proof-1794900385625-3712744.log`.
- `akrogon run-check --name spine-full -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`: 92 pass, 0 fail. Log `implementation/check-spine-full-1794900395714-3713394.log`.
- `akrogon verify`: `verify leaf 11a141f1db77b5646006bf88af1947560c833b3c: green`.
- Deliberate breaks B1-B15 (report.md): each condition the plan lists turned its test red.

## What was checked

1. The criteria against tests. Criteria 1-8 and 6a each map to a `[we-cN]` test that observes the result at the CLI boundary:
   - [we-c4] covers the three thresholds at their boundary, an alias of a record offering, a never_page service with no record (offered), a service with no record (not_offered) and a topic with no service.
   - [we-c3a] covers no main content, a vendor-failed page and a missing response.
   - No test mocks the unit under test. Every test spawns the real scripts.
2. The design literal interfaces against the code:
   - The digest keys and the index `{id, read, position, mark}` match. The index lives inside parse-list.yaml (plan D4).
   - The topic map and the counts keys match, and so do the six defaults keys.
   - Page ids are `fingerprintTask({url})`. [we-c3] confirms they equal the integration's saved file names: replay reused 65, spent 0.
   - The digest has no position or mark key.
3. K11: the caps are per side, and a cap below the floor is refused. The thin source cites every Buffalo read's recorded usable page-1 count. I checked those counts against `evidence/buffalo/reads.yaml`.
4. K12': `offeredMatcher` builds its set from the record offerings (name, service and seeds, which carry the `facts/services.yaml` aliases) plus the never_page entries and their aliases. A topic with no service is never not_offered.
5. Exclusions: there is no model topic mapping, no brief, no gate and no blueprint phase. The topic maps are hand-written fixture inputs, as D9 and the design spine allow.
6. Grant audit:
   - `issues/timings.jsonl` holds 3 recording runs (rec-buffalo, rec-national, rec-ecommerce), each with a start and an end. They match the 3 `check-rec-*` logs and the report's count lines.
   - Total: 95 requests, $0.0129 of $0.60 / 600. No overrun and no paid activity the artifacts do not explain.
   - The two `/usr/bin/time` attempts were never run-checks and made no request.
7. Docs:
   - No AREA.md is in the diff, and no AREA.md names arch-create-wireframe or ia-spine. That was a repo-wide search.
   - The README stage 5 commands match the CLIs' flags and the integration call the recordings used.
   - `stages.json` row 5 and the test header bullet match the stage. The arch-create-wireframe SKILL.md does not describe the scripts folder yet, and wiring the skill belongs to wireframe-skill-revamp (design Exclusions). No documented behavior changed.

## Fixes

None.

## Nits

- N1: usable needs a `main_topic` heading with words, so a page whose content the vendor files only under `secondary_topic` is not usable.
  - Evidence from the recordings:
    - kettl.co: sencha #13, 51 secondary topics
    - orchardparkpestcontrol.com: cockroach #20 and wasp #16, 4 secondary topics each
  - Deferred because:
    - It matches the brief's "a page whose parse holds no main content ... is usable: false".
    - It changes no outcome today. All three pages are on page 2. Cockroach page 2 is 7 either way. Wasp page 2 would be 3 instead of 2 and stays under the floor of 5. Sencha page 2 is already 5.
  - Report L1 records it.
  - Promote to a Fix when a recorded read changes thin, inconclusive or punished because a secondary-only page was left out.
- N2: the per-side cap is applied before usability is known.
  - If the kept pages are unusable, a read can be inconclusive while marked competitors past the cap went unparsed.
  - Deferred because:
    - The plan (D6) and the brief both cap the marked competitors, not the usable ones.
    - Buffalo omits one rank (mouse #20) and the synthetic reads omit none, so no outcome changes.
  - Promote when a recording shows an omitted rank whose read is inconclusive or thin.

## Operator actions

None.
