# Review A: git-failure-names-cause

Seat: A, check.review, initial round (blind — no contact with the peer).
Base: `39324d9017` (origin/main). Reviewed head: `d442e5f54bd3107ec3be7fbbd3ade913e0f31cbc`.

## Verdict: nits

No Fix. One Nit.

## Verification evidence

- Diff read in full: `git diff origin/main...HEAD` — exactly the three planned surfaces: `run-factory-update.ts` (two expressions), `SKILL.md` (one sentence), `test/spawn-error-reason.fixtures.ts` (new).
- D1/D2 match plan verbatim: `stderr: errText === "" ? failure.message : errText` in `gitTry`; `err: errText === "" && res.error !== undefined ? res.error.message : errText` in `gitStdoutToFile` — the `res.error` guard keeps the design exclusion.
- Every `gitTry` `.stderr` consumer traced (grep over all 17 read sites): all interpolate the text into a failure message after their own prefix; none branches on its content. Control flow reads only `ok`/`status` (`diff --cached --quiet` status-1 check, `config --get` remote-absent read), untouched by the diff. The design's consumer claim holds.
- `gitStdoutToFile` spawn failure shape verified live on bun 1.4.5: `spawnSync` with no git on PATH yields `error` set, `status: null`, `stderr: undefined`, `message: "Executable not found in $PATH: \"git\""` — the fallback fires and the `err` text names the cause, matching the design's proof boundary reading.
- Criterion 1 green: `check spawn-error-proof: 0 implementation/check-spawn-error-proof-1795913976200-544919.log` on the reviewed head; exact stderr observed in a direct scratch invocation: `Failed to add tamdomasource: Executable not found in $PATH: "git"`, exit 1, stdout empty. Red-first evidence at planning (base red + unconditional-fallback violation red) recorded in plan.md and confirmed in the kept logs.
- Criterion 2: sentence present in the diff naming every element the criterion enumerates (`01ddfdd047`, `2026-09-26`, the scripts path, `git show` extraction, repo-root run). Premise verified against history: `runReleaseRunner` landed in `e8364ffcdd` (2026-10-09), strictly after `01ddfdd047` (2026-09-26), so an updater older than that commit has no handoff and cannot apply its own fix — the sentence's factual claim is true.
- Verify receipt: `verify-runs.jsonl` row for run `80de04b5-…` on sha `d442e5f54b…`, cheap exit 0, setup 0; log tail shows lint/typecheck/suite greens; the three `FAIL|failed` grep hits are passing test names, not failures.
- `Test-Change` trailer present on the test commit naming the new file, single line.
- No AREA.md in the diff; no lesson-line removal; no paid runs; no proof machinery added; the fixture joins the merge suite through the existing glob.

## Nits

- N1: the recovery guidance lives only in `admin-factory-update/SKILL.md` `## Transition`, while `.claude/docs/commands.md` § `/admin-factory-update` carries its own copy of the transition paragraph without the new sentence. An operator reading commands.md would not see the pre-01ddfdd047 recovery path. Deferred because criterion 2 scopes the sentence to SKILL.md exactly, the design names SKILL.md as the reader surface ("read by whoever supports a stuck install from the release's copy"), and no doc makes a contradicting claim — this is an omission of optional guidance, not a wrong statement. Promotes to a Fix if evidence shows operators actually use commands.md rather than the skill file when recovering a stuck install.

## Checked and clear

- Stream contract: the fallback cannot leak stdout into stderr failure lines for the spawn case (stdout undefined on ENOENT); concat sites (`Fetch failed:`, merge abort) only change when stderr was previously empty — strictly additive information.
- No secret interpolation: `execFileSync` messages embed command lines only, and updater git invocations carry no secrets; `ensureRemote` fails fast on non-canonical remote URLs.
- No model-choice proxy in the diff; the test asserts mechanical behavior only, with no pinned bun message text.
- Fixture isolation: per-case PATH scratch cleaned in `finally`; consumer pair shared across the two cases is safe because the spawn failure precedes any mutation (traced in runUpdateWithGenesis order).
- Plan's docs checklist accurate: no other doc names the updater failure-line shape (grepped `.claude/docs/`, AREA files); `getting-started.md` update section unaffected.
