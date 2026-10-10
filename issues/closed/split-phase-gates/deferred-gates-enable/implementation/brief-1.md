# Brief-1: enable the four gates (U1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/deferred-gates-enable-u1

## 1. Goal

Plan D1: the `architecture-compliance`, `sitemap-shape`, `consent-lifecycle`, and `schema-conformance` entries in `verification-gates.json` run on build-producing routes. Done by deleting their `"enabled": false` lines.

## 2. Numbered acceptance criteria

1. `git diff` on the owned file removes exactly the four `"enabled": false,` lines and changes nothing else.
2. The file still parses as JSON and the four entries each keep `blocking: true`, `routes: ["default", "build-verify", "page-assembly-finalize"]`, their script, and `--dist-root ${dist_root}` in args.
3. The section 7 command passes.

Trivial data edit; no new test (ponytail: smallest diff). Criterion proof belongs to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` (the four entries)
- `.claude/hooks/posttool/skill-completion.ts` near `gate.enabled !== false` (absent means run)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the 11 already-enabled gates carry no `enabled` key.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/verification-gates.json` only.
- Chunks that must land first: none. Shared test resource: none. Wave: 1.
- Hook semantics relied on: `enabled: false` skips before binding; absent or `true` runs.

## 5. Do-not, reasons and exceptions

- Do not touch any other file: the flip is the whole unit; verifier, hook, and doc surfaces belong to other leaves. Exception: none.
- Do not write `"enabled": true` instead of deleting: absent matches the 11 enabled gates and is the plan contract. Exception: a revised brief from A.
- Do not widen scope on surprises: return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing the change.
- Restated: one file, delete four lines, no additions; anything beyond that is a mismatch unless A revises this brief.

## 6. Ordered steps

1. In the owned file, delete the four `"enabled": false,` lines (criterion 1).
2. Run `node -e` to parse the file and assert the criterion 2 shape; paste output.
3. Run the section 7 command; paste output. Commit only the owned file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```sh
export AKROGON_BASE=0892ca8e2e395504a1bafdbf727d74a50714faa8
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the chunk is committed. Report the commit ID, the diff summary, and pasted command results. No Test-Change trailer (no existing test file touched).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
