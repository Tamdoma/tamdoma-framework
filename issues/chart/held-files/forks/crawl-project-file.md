# Crawl project file

## Question

This round decides how the Screaming Frog project file (`crawl.seospider`, 155 to 165 MB on a 2,500-page site) stops landing in the client's `seo/` folder. It comes first because the file blocks the push, and since #680 it can also be committed by a clean crawl step.

### 1 · Where does the pull get rid of the project file?

The pull asks the crawl server (a Windows VPS running Screaming Frog) to save its project, then copies the whole output folder into `seo/<site>/crawls/<run>/raw/`. No step reads the project file. Both the fresh pull and the reuse pull (`--skip-crawl`) copy straight into the `seo/` tree (`integrations/seo-spider/shared.ts:835-842`, `:874-881`).

Research: better-than-training · Screaming Frog CLI user guide, screamingfrog.co.uk/seo-spider/user-guide/general, read 2026-11-18 · `--save-crawl` is documented only as "Save the completed crawl", and the guide does not say exports run without it · so changing the crawl command needs a live crawl to prove, and reading the framework `.env` for the VPS was denied at charting. better-than-training · inspected code at 38d6fe113 · readers use CSV exports and the manifest only (`spider-findings-ingest.md`, fixture `INDEX.md:14`) · the file can go without losing evidence.

- **1a (recommended)** The pull downloads into a scratch folder under the ignored `.temp/`, deletes project files (`*.seospider`, `*.dbseospider`) there, then moves the rest into `raw/`, on both pull paths, before the manifest is written. The crawl command stays as it is. Wins because it is fully provable now with the existing fake download, and the file never exists under `seo/`, even if a pull is cut off. Cost: the 160 MB still crosses the network each pull.
- **1b** Stop asking the server to save the project (`--save-crawl` removed) and also strip on download. Removes the file on the server too. Cost: needs a live crawl under an operator grant before handoff, so the chart waits.
- **1c** Leave the download, add `*.seospider` to `.gitignore`. Cost: an ignored file that is already held stays held forever (held-file-list binding), and the bytes stay on disk.

```text
1a                          1b
VPS crawl/ (+project)       VPS crawl/ (no project)
  | scp                       | scp
.temp/<run>/ drop project   .temp/<run>/ drop project
  | move                      | move
seo/.../raw/ (exports only) seo/.../raw/ (exports only)
```

How to choose: 1a is the safe pick today; pick 1b only if the operator wants the server copy gone and grants a live crawl.

Pitfalls avoided: an interrupted pull leaving the file in `seo/` is removed by staging in `.temp/` (gitignored and on the step-commit blocklist, `step-baseline.ts:23`); the reuse path re-importing an old server project is removed by stripping on both paths; the false `unrecognized-export` ingest row is removed by stripping before the manifest and dropping the `.seospider` branch of `classifyFileEntry`; a leftover scratch folder is removed by the pull deleting its `.temp/` folder on success and failure. Each is a done-criterion of the leaf.

### 2 · What happens to project files already sitting in client folders?

Doctor Lanna has three such files from runs on 2026-11-17 and 2026-11-18. The framework never writes client project files (signpost 5a).

- **2a (recommended)** No migration. The seo-spider README names the recovery: move an untracked `raw/crawl.seospider` out of the repo; the held list shows it once as missing, then drops it. A file already committed in an unpushed commit needs a history fix the operator decides on.
- **2b** `framework:update` deletes them. Cost: the framework writes client files, which 5a rules out.

Pitfalls avoided: deleting the only copy is avoided by "move", not delete; a committed blob is named as the operator's history decision, never automatic.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: a practitioner could say 1a still wastes 160 MB of transfer and server disk per crawl. True; that is the price of not running a live crawl today, and it is recorded under Off route for the operator. B and C first preferred dropping the flag and both withdrew after the `.env` denial; C wanted a managed `.gitignore` line, which B, D and E reject because the file can no longer reach `seo/` and E found no writer for a consumer `.gitignore` block.

### Carries

Signposts 2a, 3a, 5a, 6a, 7a (forks/signposts.md). Held-file-list binding: an ignored path stays listed (issues/closed/hold-report/held-file-list/design.md). Hard limit: no live crawls or VPS calls without an operator grant row.

## Findings

- Reproduced at head (A,B,C,D,E): fake-runtime pulls write the project into `raw/` and the manifest (B, C). Since #680 (`e3d37254c`) a residue-blocked completion can also reach the freeze, so the file can be committed, or the 2 s `git add` limit (`step-commit.ts:544`, `step-baseline.ts:18`) can fail the step commit (C, D, E; host-dependent, B, E).
- Interrupted transfer: both paths stage inside `seo/` today, so a strip after download is too late (B, C, D rebuttals).
- `.dbseospider` is Screaming Frog's database-mode project extension (C rebuttal; model-knowledge, low confidence, kept because the same rule costs nothing).
- Flag test `integrations/tests/seo-spider-shared.test.ts:277` pins `--save-crawl` and stays valid under 1a (C).
- Gitignore: rejected (B, D, E); E found no consumer `.gitignore` managed-block writer under `.claude/` (C cites `admin-factory-update/scripts/root-files.ts:20`; unresolved, moot under 1a).
- Merged notes: slots/map-merged.md; rebuttals slots/rebuttal-{B,C,D,E}.md.

## Taken

A's picks under full autopilot, not operator words: `1a 2a`.

- 1a: decided by signpost 1a's harm-and-speed rule and the operator values of speed and simplicity: provable now with the fake runtime, no grant wait, and it removes the file on every local path. Binding pitfall removers: stage both downloads under `.temp/`, strip `*.seospider` and `*.dbseospider` there, move into `raw/`, write the manifest after; remove the `.seospider` branch of `classifyFileEntry`; delete the scratch folder on success and failure; `--save-crawl` and the remote script unchanged. Rejected 1b (live-crawl grant wait), 1c (does not drain held files, bytes stay). Standing dissent: C keeps a managed `.gitignore` line.
- 2a: decided by signpost 5a. README names the move-out recovery and the committed-blob case. Rejected 2b. No dissent.
- Proof: the existing fake runtime in `integrations/tests/seo-spider*.test.ts`, synthetic domain; no VPS call.
- Final-shape check, 2026-11-18 (slots/final-check-{B,C,D,E}.md): all accept with corrections, adopted as binding (peer findings refining the pick, no new mechanism):
  - K1 (C, E): the scratch folder is `path.join(repoRoot(), '.temp', 'seo-spider', ...)`, never cwd-relative or `os.tmpdir()`, so the move into `seo/` stays on one filesystem; a rename across devices fails loudly (D).
  - K2 (C, D, E): the reuse scratch keeps the basename `.staging-<runId>` (the fake at `integrations/tests/seo-spider.test.ts:161` derives the run id from it), and the fresh path stages under a folder named by its run id; the fresh path stages `provenance.json` too (D).
  - K3 (B, D): one cleanup removes the scratch folder on success and on every thrown error, on both paths; the provenance comparison still runs before the old `raw/` is touched, and a failed move leaves the prior `raw/` intact. A killed process can leave scratch under `.temp/`, which is ignored and blocklisted.
  - K4 (D, E): `classifyFileEntry` loses only the `.seospider` alternative; `.crawl` and `.srp` keep `type: report`. `.dbseospider` is in the strip only.
  - K5 (B): every non-project file the server returns is kept, not only CSVs (nested folders such as `page_source/` included).
- Leaf review, 2026-11-18 (slots/leaf-review-{B,C,D,E}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (D, B): K1's scratch root becomes `path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')`, the runner's existing per-integration scratch convention, with one parent private to each pull.
  - L2 (B, E): K1's "stays on one filesystem" is corrected; a separate mount is not ruled out, so a cross-device rename refuses loudly and the run's prior `raw/` survives a failed move.
  - L3 (B, C, E): the strip walks `crawl/` recursively and seeds both extensions in the proof; the failed-move case is its own case, since the fake runtime hooks only SSH and SCP.
