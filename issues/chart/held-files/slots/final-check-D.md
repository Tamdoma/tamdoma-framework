# Final-shape check D: held-files

Verdict: accept with corrections. Checked at HEAD 513133c1e, 2026-11-18. No lock in signposts `## Taken` and no held-file-list binding is contradicted beyond the recorded readers-wording amendment.

## Checks asked for

- Rename from `.temp/` into `seo/`: works. Both roots resolve under `repoRoot()` (`integrations/seo-spider/shared.ts:373-377`, `:416`, `:947`). `stat -c %d . .temp seo` gives device 64 for all three here. `.temp/` is a plain ignored folder (`.gitignore:5`). If an operator mounts `.temp/` elsewhere, `fsp.rename` throws EXDEV, which is a loud stop, not a silent pass.
- Other readers of `raw/*.seospider`: none. Grep over `*.ts`, `*.md`, `*.json` outside `issues/` finds only `classifyFileEntry` (`shared.ts:267`), the flag (`shared.ts:594`) and fixture manifests.
- Other readers of the staging folder name: one, see C1. The other `.staging-` hits belong to the backlink audit (`promote-deliverable.ts:32`) and are unrelated.

## Corrections

- C1 (crawl-project-file 1a): the fake download derives the run id from the staging folder's basename with a `.staging-` prefix (`integrations/tests/seo-spider.test.ts:161`). The fresh path passes the run folder, whose basename is the run id. The leaf must keep the run id as the scratch folder's basename (for example `.temp/seo-spider/<run-id>`), or change the fake with it. Otherwise the reuse-path tests write provenance for the wrong run id.
- C2 (1a, "delete on success and failure"): today the reuse path removes staging only on a provenance mismatch (`shared.ts:897`) and at the end of a successful pull (`shared.ts:1040`). Any other throw leaves it. The fresh path also downloads `provenance.json` into the run folder (`shared.ts:843-848`), so it must stage that file too. The leaf's done-criterion should name one cleanup that covers both paths and every throw. The provenance comparison must still run before the old `raw/` is removed (`shared.ts:890-905`).
- C3 (1a, classifier): `shared.ts:267` is one branch for `.crawl`, `.seospider` and `.srp`. Say which the leaf removes. Only `.seospider` is stripped, so `.crawl` and `.srp` keep `type: report`. Add `.dbseospider` to the strip only, since it never reaches the classifier.
- C4 (held-print-shape 1a, growth): the grouped form is not strictly bounded by steps times reasons. Three reasons carry free error text: `freeze failed: <error>` (`step-baseline.ts:110`, from `step-commit.ts:263,271`) and `<reason>; enumeration failed: <error>` (`step-commit.ts:502`). A step's roots are one per work item (`step-baseline.ts:64-84`), so a batch step whose git error names the path gives one group per root. Record this as a named limit, or group on the reason text before the first colon or semicolon. I would record it, since it needs a git failure across many roots.
- C5 (1a wording): "deepest shared folder" is empty when a group spans two top-level folders. Say what prints then, for example the count with no folder.
- C6 (1a wording): a multi-path group drops the `(missing)` mark that single lines carry (`step-commit.ts:690`). Pruning is unchanged because the summary comes from `readLiveHeldFiles()`. Say this in the leaf so no test expects the mark on a grouped line.
