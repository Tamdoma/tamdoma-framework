# small-truths rebuttal, slot C (disagreement only)

Date: 2026-12-02. No attribution misstates what I wrote. Q1, Q2 (including A's move from d to a), Q3, Q5, Q7 and Q8 get no line.

## R1 · Q4: I hold d against a

Position: the 2026-09-18 probe does not prove that `[Read, Write]` blocks the `!` line in a normal checkout. It proves it for a workspace with no allow entry in force.

Evidence, read today:

- `issues/closed/batch-dispatch-lane/batch-startup-permissions/implementation/report.md`, the harness paragraph: the probe ran in a scratch consumer under an isolated `CLAUDE_CONFIG_DIR`, with bare `"Bash"` stripped from the copied allow list.
- Same report, the notes at the end: "Evidence files begin with the expected untrusted-workspace warning (`Ignoring 8 permissions.allow entries`), which makes the check stricter, not looser."
- `.claude/settings.json` `permissions.allow` now holds `"Bash(bun:*)"`. That entry was added on 2026-10-05, after the probe, so even a trusted run on 2026-09-18 had no entry covering the startup line.
- The 2026-10-09 recording A verified is the only run under today's settings, and it started.

So B's probe and my recording do not conflict. They ran under different permission states, and only the recording matches the live one. Option a edits four skills to fix a start failure that the settings entry already prevents, and for `test-check-batch` it contradicts the body's "Never use Bash".

What would change my position: a direct fork of one of the four that fails to start on the current Claude Code version in a trusted checkout. That is option b's paid launch, which I did not run.

## R2 · Q6: I hold b, and a as written does not deliver what A and B want for one of the two runners

Position: root-as-fixture does not make the per-fixture command work on image-slot-coverage.

Evidence: `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` `runCanonicalHandoffFixtureBody` reads `join(fixtureRoot, 'all-resolved-pass')` on every run (source, read today). With a leaf root, `fixtureDirectories` returning the root itself still leaves that path missing, so the run still ends in the ENOENT that B's probe found. To make the leaf command work there, option a also has to change where the canonical case finds its fixture, or skip it for a leaf root. That is a second mode in the runner, not one line.

So the honest choice is one of these:

- O1: b on render-paragraph-coverage only (my pick). One line. A leaf root fails with a message naming the root.
- O2: a on render-paragraph-coverage only, where root-as-fixture is one more line and does work. Image-slot-coverage keeps its ENOENT.
- O3: a on both, plus the canonical-case change in the image runner.

I can accept O2. It is two lines and makes the brief-authored command true for the runner where the silent pass happened. I oppose O3: no code caller passes a leaf root to either runner, so it adds a mode to serve a command only closed briefs wrote.

## R3 · Q9 coverage: B's "all three covered" is wrong for oversize-handoff

Evidence, read today: `.claude/workflow/scripts/check-context-acceptance.test.ts` has two oversize tests, "oversize-handoff rejects a token that lands on page 1" and "oversize-handoff accepts the token only on a later page". Both build their evidence with `stubEvidence('oversize-handoff', { late_token: 'TOKEN-X' })`. A grep of the file for `late_token` returns only those two lines. No test omits the field, so the checker's `oversize-handoff requires late_token` rule has no test once the stale-evidence case is deleted. This matches A's reading. The 3-line stub stays in my pick.

## R4 · Q9 rename: I still reject b, weakly

Position: B's target name (`.temp/capture-analysis-validation/...`) is better than the fork's "neutral names", because it is the script's own receipt folder. My objection is only that the recording's `session.json`, `meta.json` and README cite the old paths (A's grep), and recordings are frozen evidence. If the leaf leaves those three files untouched and changes only the two constants, I do not object. If it edits the recording to match, I do.
