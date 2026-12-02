# A predictable tmpdir path written by `writeFileSync` follows a pre-planted symlink

## Case

update-replay-harness's I7 fix moved the `--overwrite` commit body from `git commit -m` (E2BIG at ~393KB) to `git commit -F <tempfile>`, staging the body at `tmpdir()/factory-update-body-<pid>.txt`. Review B flagged the predictable path: `writeFileSync` follows a symlink pre-created at that name, so a same-host process could redirect the write. Same-size correct option is `mkdtempSync` plus join, the repo's own `publishRelease`/`setupPair` precedent.

## Evidence

`.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`path.join(tmpdir(), "factory-update-body-" + process.pid + ".txt")` + `writeFileSync`); review-B Nit-1 in `issues/open/framework-update-snapshot/update-replay-harness/review-B.md`. Local single-user tool, so recorded as a nit, not a fix.

## Learning

Any tempfile under `os.tmpdir()` built from a fixed name plus pid is guessable and symlink-followed by `writeFileSync`. Use `mkdtempSync` (or `fs.mkstemp`) for every scratch file a process writes in shared temp space; the predictable-name shortcut is only safe inside a directory the process itself created with `mkdtemp`.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/992
