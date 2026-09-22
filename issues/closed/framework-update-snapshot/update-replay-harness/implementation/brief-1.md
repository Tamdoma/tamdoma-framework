# Brief-1: replay harness scaffold, scratch, release serve

## 1. Goal

Build the first half of `.claude/skills/admin-factory-update/test/replay-consumer.ts` (plan D1-D7, I2, I4, I6) plus the `package.json` key. Outcome: `bun run replay:factory-update -- <consumer> <pre>` completes setup phases and prints a setup summary. Later briefs extend the same file; do not build baseline, timing, refusals, adoption, or the report.

Binding facts: worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-replay-harness`; plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/update-replay-harness/plan.md`; canonical URL `https://github.com/Tamdoma/tamdoma-framework.git`; acceptance consumer `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`, pre-commit `22c894bc9`.

## 2. Numbered acceptance criteria

1. CLI parses `<consumer-path> <pre-commit> [--release <ref>]` with `--release` defaulting to framework HEAD; wrong arity or unknown flags exit 1 with a usage line.
2. Integrity reads `git -C <consumer> rev-parse HEAD` and `git -C <consumer> status --porcelain -z` run under `GIT_OPTIONAL_LOCKS=0` before setup and again at end of this brief's main; both pairs print in the summary. The consumer path string is passed to no command other than the clone and these two reads.
3. Secret-name refusal runs `git ls-tree -r --name-only <pre-commit>` in scratch after the `--no-checkout` clone, before checkout. A tracked basename matching `.env`, `.env.*` except `.env.example`, `*.pem`, `*.key` exits 1 naming the path and removes scratch. Contents are never read. A repo containing only `.env.example` proceeds.
4. Scratch setup uses `mkdtemp` under `os.tmpdir()`, `git clone --shared --no-checkout`, `checkout --detach <pre-commit>`, then adds a synthetic untracked file, a synthetic ignored file, and a sentinel `.env` (untracked). A tar snapshot of scratch is taken after setup; `restoreScratch` round-trips (main restores once and prints `setup-ok`).
5. Release build resolves `--release` in the framework checkout (read-only `rev-parse`), applies the `release-branch.yml` transform (read-tree, strip `issues/`, commit-tree, message `release: main <sha> without issues/`) into a disposable bare repo/temp clone with `GIT_INDEX_FILE` in temp; the framework checkout stays clean (`git status --porcelain` empty before and after).
6. Scratch serves the release through the SSH-wrapper pattern: remote `tamdomasource` at SSH canonical plus `core.sshCommand` wrapper running `git-upload-pack` on the release repo (chmod 0755) plus `insteadOf`; `git -C <scratch> fetch tamdomasource` succeeds and the release SHA resolves in scratch.
7. `package.json` key `replay:factory-update` runs the script, so criterion 1-6 evidence uses `bun run replay:factory-update -- ...`.

## 3. Read-first list

- Plan D1-D7, I2, I4, I6 (path above).
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` wrapper block: the pattern to copy (SSH remote, wrapper script, chmod, insteadOf).
- `.claude/skills/admin-factory-update/test/release-publisher.ts` and `.github/workflows/release-branch.yml`: the transform to mirror.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`: reuse helpers, smallest diff.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- New `.claude/skills/admin-factory-update/test/replay-consumer.ts`: `parseArgs`, `readIntegrity(consumer)`, `refuseSecrets(scratch, pre)`, `setupScratch(consumer, pre)`, `snapshotScratch/restoreScratch` via `tar -cf/-xf`, `buildRelease(frameworkRef)`, `serveRelease(scratch, releaseRepo)`, `main` running them in order and printing a setup summary. Spawns use `node:child_process` `spawnSync`/`execFileSync`, `stdio ["ignore","pipe","pipe"]`, 120 s timeout. Dependency-free: node builtins only.
- Edit `package.json`: add `"replay:factory-update": "bun .claude/skills/admin-factory-update/test/replay-consumer.ts"`. Do not touch `skills:typecheck` (brief-3 owns it).

## 5. Do-not, reasons and exceptions

- Do not pass the consumer path to any command besides the clone and the two integrity reads; reason: AC4 source integrity is void otherwise; exception: none.
- Do not write the framework checkout during release build; reason: the release must come from a pinned ref without mutating the repo; exception: none (use `GIT_INDEX_FILE` in temp).
- Do not read any `.env` contents or commit scratch/synthetic repos; reason: plan V5 forbids secret contents and consumer data in the diff; exception: none (all temp under `os.tmpdir()`).
- Do not build baseline, timing, refusals, adoption, or report stages; reason: later briefs own them; exception: none.
- Do not change plan scope or an interface; return a mismatch with evidence to the plan author instead; exception: a revised brief from B authorizing that change.
- Restated: consumer three-command limit, read-only framework checkout, no secret contents, own scope only, mismatch over scope change unless B revises the brief.

## 6. Ordered steps

1. Read the section-3 files (all criteria).
2. Add the `package.json` key and script scaffold with arg parsing (criteria 1, 7); show red (unknown key/usage) then green.
3. Add integrity reads plus consumer-path grep evidence (criterion 2).
4. Add clone plus secret refusal (criterion 3); prove with a tiny synthetic repo in `/tmp` containing a tracked `id.pem` (exit 1 naming it) and one containing only `.env.example` (proceeds).
5. Add scratch setup plus tar round-trip (criterion 4); prove with the real consumer at `22c894bc9`.
6. Add release build plus SSH-wrapper serve (criteria 5, 6); prove framework `git status` clean and fetch resolving the release SHA.
7. Run the section-7 command.

Advisory size: 2 files, under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree. Changed-test command only:

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Real harness invocations for evidence use `bun run replay:factory-update -- <consumer> <pre>` and the synthetic repos above.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results. Report the setup-summary output of the real-consumer run, the refusal red/green outputs, the framework clean-status check, and the changed-test result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
