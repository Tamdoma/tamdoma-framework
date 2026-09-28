# Brief-2: changelog-links quickref order (W1)

## 1. Goal

Flip Canonical Domain Order to explicit first in quickref (plan D7).
Prerequisites landed: none. This unit owns `cast-draft-changelog/kit/quickref.md` only.
Parallel with the scripts+fixtures unit; no consumed output.

## 2. Numbered acceptance criteria

- A1: `kit/quickref.md` Canonical Domain Order reads 1. Explicit `canonical_domain`, 2. deploy `canonical_host`, 3. SITE. Trivial one-liner doc change; no test needed beyond grep.
- A2: No residual old order text remains (explicit is not position 3 anywhere in the file).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u2/.claude/skills/cast-draft-changelog/kit/quickref.md`
- Plan D7: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/changelog-links/plan.md`
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

File: exactly `.claude/skills/cast-draft-changelog/kit/quickref.md`, section `## Canonical Domain Order`
(lines ~69-75). Replace the 3-item list with explicit first; keep the trailing
`Non-site work may omit links...` sentence unchanged.

Chunks landing first: none. Paths owned: the one quickref path. Shared resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit SKILL.md, schemas, scripts, or fixtures: owned by the parallel unit or locked as unchanged. Exception: revised brief from B.
- Do not reword beyond the order flip: minimal diff keeps review clean. Exception: none.
- Restated: one file only (unit ownership), order flip only (minimal diff).

## 6. Ordered steps

1. Read the quickref section (A1). Reorder the three lines to explicit, deploy, SITE.
2. Grep the file for `canonical_domain` and `Canonical Domain Order` to prove A1-A2.
3. Run section 7 commands.

Advisory size: 1 file, under 4 turns.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/changelog-links-u2`:

```bash
bun install
export AKROGON_BASE=b94965df40b69d60648745705049d3f0596c37da
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when A1-A2 hold with pasted grep output. Commit only the quickref file on the detached worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
