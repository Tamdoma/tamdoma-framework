# Design: git-failure-names-cause

## Binding decisions, verbatim

### Taken: git-failure-reason.md

A's pick under full autopilot, not operator words: 1a for both functions (B,C), 2a (B,C).

Reason: one expression per function at the layer every caller uses fixes all callers. The Transition sentence costs one line and is read by whoever supports a stuck install from the release's copy. Rejected 1b: touches every caller for the same information. Rejected 2b: B and C show a reader for the sentence. A's doubt (a stuck install reads its own old SKILL.md) is recorded; it does not change the pick. No bootstrap launcher: `runReleaseRunner` already runs the incoming updater. The test harness `gitTry` stays out (B R11). Stuck installs are not repaired (4a).

Binding avoidance mechanisms:
- The proof reads stderr alone and checks stdout is empty (#933).
- The proof uses a PATH without git, not a 64 MiB tree.

### Signposts (session, A's picks under full autopilot), verbatim excerpt of issues/chart/local-landing-services/forks/signposts.md `## Taken`

- 1a: the operator's words this session ("lean towards reducing complexity and reducing the lines of code instead of adding on top of them") restate the carried values.
- 4a: carried value; the operator handed framework reports.
- 5a: carried value; Cloudflare and Google states are not ours to change in a proof.
- 7a: function over form, and the standing 3b answer removes the cost reason that parked #682 earlier.
- 8a: the decision #936 says "charting adds nothing of its own", so its text is the spec; client files are evidence only (carried 2026-11-24 N1).

Hard limits (A's, as proposed): no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.

The chart's other forks (motion-frontmatter.md, label-body-pair.md, workspace-target-line.md, factory-update-streams.md, maps-one-tab.md) do not bind this leaf.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Bug fix shown red on the base with a real invocation (no mocked git): a PATH without git takes the same code path as ENOBUFS cheaply. The proof reads stderr alone and checks stdout is empty (#933). The SKILL.md sentence is documentation with no test.

## Leaf architecture

Owned surfaces: `run-factory-update.ts` (`gitTry`, `gitStdoutToFile`, one fallback expression in each), `SKILL.md` `## Transition`, one consumer fixture under `admin-factory-update/test/`.

State changed: the `stderr`/`err` text of failed git calls is non-empty when the spawn itself failed. Consumers: every `gitTry` caller and the three `gitStdoutToFile` callers in `readShippedTuples` print it after their prefix and cut it to 2000 characters; callers that branch on `ok`/`status` (for example `config --get`, `diff --cached --quiet`) do not read the text.

Proof boundary: criterion 1 reaches `gitTry` through `ensureRemote`'s `remote add` call, since a failed `config --get` reads as "remote absent" (B); `gitStdoutToFile` gets the same fallback at its own failure site, so the reviewing seat reads that line. Observed at charting (fork proof p2): bun 1.4.5 `execFileSync("git")` without git on PATH throws `code: ENOENT`, `stderr: null`, message `Executable not found in $PATH: "git"`.

Exclusions: a `gitStdoutToFile` call that exits non-zero with no stderr and no spawn error keeps an empty reason (no report shows it, B); no bootstrap launcher; the test harness `git` helper; stuck installs are not repaired (signposts 4a); `readTree` stays on `gitTry`.
