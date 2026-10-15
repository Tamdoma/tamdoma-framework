# Brief 4: real ingest recording → pack fixture (plan U4, recording rule)

## 1. Goal

Capture one real `claude -p` run of skill `test-audit-technical-seo` route `analysis` (spider-findings-ingest + triage) over the committed real crawl input, and commit its `findings.json` plus session evidence under `kit/fixtures/recordings/technical-pack-selection/`. The pack-selection test suite's every pack leg reads that file — your deliverable turns 15 reds green. Property proved: the technical writer emits `provenance.target_host`.

## 2. Numbered acceptance criteria

1. `scripts/capture.ts` under `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/` builds a consumer via `createReplayConsumer` (`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `root` = your worktree so HEAD's ingest doc is what runs), stages the crawl fixture, runs one `launchSkillSession` (`claude -p`, `--output-format json`, `skipPermissions: false` + `--allowedTools Skill`, parent model `claude-sonnet-5-5`, effort `medium` — same launch shape as `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts`), collects the produced `findings.json`, asserts its `provenance.target_host === "mdconsultingny.com"`, and writes `output/findings.json`, `session.json`, `handoff.json`, `meta.json`, `log.md` when produced, `captures/` when present. Evidence dir (consumer + trap.log) is removed or gitignored so only the recording lands in git.
2. Committed recording at `kit/fixtures/recordings/technical-pack-selection/output/findings.json` — the real writer output, never hand-edited. Its `provenance.target_host` is `mdconsultingny.com`.
3. `meta.json` records source (skill + route + crawl fixture path), revision_hint (git HEAD at capture), captured_at, claude_version, launch params; `README.md` in the recording dir documents layout + recapture command.
4. `bun run test:backlink-pack-selection` in your worktree goes fully green once the recording exists (all 16 tests) — this is the suite's only remaining red after U2.
5. Two commits: capture script first (so the run's `git status` is clean — `createReplayConsumer` refuses dirty trees), then the recorded output + meta files. No other files change.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` — the pattern to copy (prompting, session record, meta.json, consumer handling)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `scriptEnv`)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `buildArgv`, `SessionRecord`)
- `.claude/skills/test-audit-technical-seo/SKILL.md` (handoff shape: `argument-kind: handoff`, route `analysis` ~line 283, startup rules ~line 341)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (inputs: `manifest_path`, `site_slug`, `deliverable_dir`) — the landed version on your HEAD carries the `provenance.target_host` instruction the run must follow
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/` — real crawl input: `crawls/2026.08.11.04.53.58/manifest.json` + `raw/*.csv`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these):

- `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts` (new)
- `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/{output/findings.json, session.json, handoff.json, meta.json, README.md, log.md?, captures/?}` (produced)

Interfaces:

- Handoff JSON consumed by the skill: `{$schema: "handoff-v1", skill: "test-audit-technical-seo", mode: "direct", route: "analysis", objective, inputs: {manifest_path, site_slug: "mdconsultingny-com", deliverable_dir}, outputs: {log_path}, verified_inputs:[...], user_confirmation:{proceed:true}}` — check SKILL.md route table for exact field names; inputs must be resolvable inside the consumer (copy the crawl fixture under the consumer's `.temp/`, or reference an in-repo path the archive preserves).
- Session: `launchSkillSession({consumer: <consumer.root>, prompt, model, effort, skipPermissions:false, allowedTools:['Skill']})`; prompt shape per csp-spine: `Invoke the Skill tool with skill "test-audit-technical-seo" and args "<handoff path inside consumer>". Then stop.`
- Expected dispatch: one `test-audit-technical-seo` Skill dispatch.

Chunks that must land first: U1 ingest contract (landed on your HEAD — the consumer archives it). Shared test resource: produces the fixture `output/findings.json` that `test/pack-selection.test.ts` reads.

## 5. Do-not, reasons and exceptions

- Do not hand-write, hand-patch, or post-edit `findings.json` — the recording must be the verbatim writer output; assert-and-fail beats fixing it. If the real run omits `provenance.target_host`, that is a mismatch: return the failed run's log and the ingest doc line, do not patch the output. Exception: none.
- Do not touch the crawl fixture, ingest doc, scripts, tests, or package.json. Exception: none.
- Do not make real network/SSH/Ahrefs calls — `scope`/route `analysis` runs ingest+triage locally on the staged fixture; the seo-spider pull is never invoked. If the session tries an outside call, kill it and return. Exception: none.
- Do not run `bun test` in the consumer or commit the `consumer/` dir, `trap.log`, or `.temp/` scratch. Exception: none.
- Do not write or edit any test. Exception: none.

Reasons restated: the fixture is evidence of a real writer run, not a stand-in; contamination voids every pack-selection assertion downstream.

## 6. Ordered steps

Advisory size: 1 script + produced artifacts, under 25 turns; the `claude -p` session itself may take several minutes — let it run to exit.

1. Write `scripts/capture.ts` copying the csp-spine structure: consumer via `createReplayConsumer({root: <worktree>})` (its env strips launcher vars; apply `consumer.env` onto `process.env` before `launchSkillSession` per the lib doc), stage `mdconsultingny-com` crawl dir into the consumer (e.g. `<consumer>/.temp/pack-selection/crawl/`), write the handoff JSON, run the session, assert dispatch + `findings.json` `provenance.target_host === "mdconsultingny.com"`, write recording files, clean the evidence dir. (AC1)
2. Commit the script alone: `git add scripts/capture.ts && git commit` — required before step 3 (dirty tree refuses). (AC5)
3. Run `bun .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts` from the worktree; wait on its exit; inspect `output/findings.json` provenance. (AC2)
4. Write `meta.json`/`README.md` via the script itself (source, revision, date, command). (AC3)
5. Commit the recording artifacts: `git add kit/fixtures/recordings/technical-pack-selection/{output,session.json,handoff.json,meta.json,README.md,log.md,captures} && git commit`. (AC5)
6. Run `bun run test:backlink-pack-selection` — 16 pass / 0 fail expected. Then run section 7. (AC4)

## 7. Commands

```bash
cd <worktree> && bun run test:backlink-pack-selection
cd <worktree> && AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun .claude/workflow/scripts/run-test-changed.ts
```

(`bun install` under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first if node_modules is absent.)

## 8. Done-when, evidence and report

Recording committed, `provenance.target_host === "mdconsultingny.com"` asserted by the script, suite green; two commits on your worktree HEAD; return both commit ids plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
