# Review B: media-manifest-relocation

Verdict: `nits`

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Reviewed head: `5a6fe1b0c9948bf840da3aae19f23c510dc570f6`
Review date: 2026-10-01

Read the brief, design, plan, implementation report, hook/workflow area guides, and check-issue ponytail guidance before reviewing the complete diff. This is an initial blind review. Debate is disabled, so positions/rebuttal artifacts are not expected. No peer review was read. Code worktree was clean before and after verification.

## Findings

No blocking findings.

N1 — `.claude/hooks/tests/media-manifest-relocation.test.ts:24-28` catches every file-read error and continues. Concern: an unreadable file containing the stale manifest reference would be omitted from the scan, allowing a green result without checking it. Deferred because no unreadable tracked file or skipped stale reference was found in this checkout, and the live scan passed. Evidence that would promote this to a Fix: a real checkout/build file under the scan's required scope that cannot be read and contains the stale reference, or a normal check run that skips such a file. Prefer letting the read error fail the check rather than silently ignoring it.

## Contract and documentation review

F1 — The producer declaration and generated registry identify `dev-build-astro`; canonical and output paths retain `[workspace]`. The resolver interpolates the named workspace and records `canonical_path`. Omitting optional `format: json` from the producer declaration differs from D1, but the report explains the existing 500-line skill gate and no runtime contract requires that field. Dropping the old null fallback field follows the existing generator.

F2 — The live Write gate still requires a nonempty agent identity plus a matching window for deliverable writes. `buildDeclaredOutputAuthority` derives recursive authority only from `outputs.deliverable_dir`, strips trailing slashes, and does not grant authority from `produces`. The new matrix proves worker admission, main-session denial, sibling denial, and old-path nonmembership. Existing caller/window tests cover the shared gate and dispatch opening/closing. No hook authorization rule changed.

F3 — Read the changed schema, shared resolver, media integration instructions and input verification reference, plus unchanged `handoff-schema.md`, `invoke-contract.md`, `validation.md`, content-extraction finalize and whole-skill-default media sections, and the local-business blueprint development phases. Documented behavior now places the generated manifest in workspace deliverables while retaining source photos in shared business data. The integration instructions explicitly require a handoff window covering the media directory. The inspected blueprint does not prescribe a conflicting output directory. The plan's dispatch precondition remains a limitation, not proof that producer frontmatter grants authority. No AREA.md changed, so no changed-area path listing is required.

## Verification

- C1: new and existing declared-output-window cases exercise the live validators and window implementation. Old-path producer declarations are checked against the live skill registry and dependency YAML.
- C2: the live dependency registry supplies the workspace pattern, and the handoff resolver test resolves the `acme` manifest path. Registry contents confirm `producer_skill: dev-build-astro`.
- C3: the new test scans `.claude/` and passes with the stale fragment assembled from separate strings. N1 records its read-error concern.

Reviewer reruns, all exit 0:

- `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/media-manifest-relocation.test.ts`: 119 pass, 0 fail.
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok`; warnings concern unchanged `test-audit-backlink-portfolio` output declarations.

Accepted report evidence for the unchanged reviewed head: final `bun run hooks:selftest` passed 1999 tests across 128 files after the skill-size repair. No remaining concern warrants another full-suite rerun. No material verification gap, broken live contract, or new reusable lesson was found.

## Merge rebase

Rebase target: `1e3356b7d4d932f69527b3fabf924fc71432aee9` (`origin/main`).
Prior reviewed head: `5a6fe1b0c9948bf840da3aae19f23c510dc570f6`.
Resolved head: `c1ff96beb933c625766bd783bcfff5ae653bef62`.
Refreshed `AKROGON_BASE`: `1e3356b7d4d932f69527b3fabf924fc71432aee9`.

The sole conflict was `skill-dependencies.yaml`'s `last_updated`: remote September 30 versus leaf October 1. Kept October 1; all unrelated remote registry entries were preserved automatically. No index conflict or pointer change occurred.

`git range-diff e9b0104bd61490c3cbe5abf4145e93412c3bdc58..5a6fe1b0c9948bf840da3aae19f23c510dc570f6 1e3356b7d4d932f69527b3fabf924fc71432aee9..c1ff96beb933c625766bd783bcfff5ae653bef62` shows the first commit differs only in the removed update-date line (September 29 becomes September 30). Commits 2–4 are equal. N1 remains deferred and supplies no additional reusable lesson beyond the review's existing error-propagation guidance.

All configured post-rebase checks passed on the resolved head:

- `parity`: `bun run hooks:parity`, 17 pass, 0 fail, exit 0.
- `contracts`: `bun run contracts:verify`, contracts ok, exit 0.
- `test`: `bun run hooks:parity && bun run contracts:verify`, 17 pass, contracts ok, exit 0.
- `test_changed`: required-base assertion followed by parity and contracts, with refreshed `AKROGON_BASE`; 17 pass, contracts ok, exit 0.
- `selftest`: `bun run hooks:selftest`, 2004 pass, 0 fail across 129 files, 87.19 seconds, exit 0.

No configured merge checks or advisory commands. Contracts retain the pre-existing backlink-portfolio warnings. `git diff --check origin/main..HEAD` passed and worktree is clean. Completion-owner context was gathered from the business-data-writes issue and all four leaf briefs before the merged transition.

Confirmed fast-forward push: `git push origin HEAD:main`, exit 0, remote advanced from `1e3356b7d` to `c1ff96beb`.
