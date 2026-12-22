# Implementation report: clone-release

Base (`AKROGON_BASE`, refreshed from `origin/main` before coding and again after commit; no move): `2701270b7121bd5033dc35211afbd90ec72086fe`
Committed head: `87d04f350bfab39bd1adf4d7cdf765ad3533e54d` (`docs(clone-release): install new projects from the release branch`)
Refresh: fetch exited 0 both times; `origin/main` stayed at the base above, so the branch did not move and no rebase was needed.

## Changed files

- `.claude/docs/getting-started.md`: Install block now clones `--single-branch --branch release`, removes `origin`, renames the local branch to `main`, then installs. Paragraph now says `release` is the published framework, `main` is the development tree that never goes into a project, the first `/admin-factory-update` adds `tamdomasource` and records the installed release, and `origin` is free for the project's own repository. Line above the first slash commands now reads "Record the installed release, then initialize the framework:".
- `.claude/docs/troubleshooting.md`: "No blueprints available" step 2 and "How do I update the framework?" now name `/admin-factory-update`; the `git pull origin main` and `bun install` lines are gone (the updater reinstalls itself when the lockfile changed).

No code changes, no test added (design: a test pinning these words would only copy the page). Grep of `.claude/docs/` for `git pull|git clone` hits only the changed install block and an unrelated blepsis clone line, confirming the plan's affected-docs scope.

## Criterion proofs

### Criterion 1: recorded run, green on head `87d04f350b`

Command (fresh empty scratch `/var/tmp/akr-1000/6855/41794d0b/clone-release-green.uiPLLZ`, created before the run started):

```text
akrogon run-check --name criteria-green -- bash /home/ivan/Work/infra/tamdoma/framework/issues/chart/first-update-scripts/slots/install-run.sh /home/ivan/.akrogon/worktrees/framework/clone-release /home/ivan/Work/infra/tamdoma/framework /var/tmp/akr-1000/6855/41794d0b/clone-release-green.uiPLLZ
```

Result, kept at `check criteria-green: 0 .../implementation/check-criteria-green-1797432900324-745523.log`:

```text
install exit 0
update 1 exit 0: Updated to 9a3f76d160959157f7adbc173382ea152ca5c2fe (1 files).
update 2 exit 0: Already at 9a3f76d160959157f7adbc173382ea152ca5c2fe, nothing to do.
## main
tamdomasource  .../clone-release-green.uiPLLZ/framework.git (fetch)
tamdomasource  no_push://tamdomasource (push)
scripts the release does not have: 0
tracked files the release does not have: 1 .claude (the installed-release marker the first update writes)
```

Wall time: under one minute (install/update logs timestamped 15:54–15:55). Against the red run in `plan.md` on the base head (153 extra scripts, `origin` still present, branch `main...origin/main`): all four decisive lines differ as the criterion requires.

### Criteria 2 and 3: reading of the changed pages on head `87d04f350b`

- Getting-started install section states all four required points (quoted in Changed files above); nothing on the page still describes a framework `origin` or a remote needing repair ("Repair remotes" line removed).
- Troubleshooting: `grep "git pull" .claude/docs/troubleshooting.md` returns no matches; both named entries name `/admin-factory-update`.

## Checks

`akrogon verify` on committed head `87d04f350b`: green.

```text
verify setup: 0 .../implementation/check-setup-1797432903734-746793.log
verify cheap: 0 .../implementation/check-cheap-1797432912713-746793.log
verify leaf 87d04f350bfab39bd1adf4d7cdf765ad3533e54d: green
```

## Known limitations

None for the three criteria. The recorded run exercised the install block against a local bare copy of both branches (URL rewrite in the script), so no GitHub fetch or push occurred; the block text is otherwise run exactly as written.
