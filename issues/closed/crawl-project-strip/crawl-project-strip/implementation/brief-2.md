# Worker brief U2 — crawl-project-strip: README "Where Crawl Results Go"

Worktree: `/home/ivan/.akrogon/worktrees/framework/crawl-project-strip-u2`
Created at leaf commit: `841a46fa3` (HEAD at wave start).

## 1. Goal

Implement plan decision D8: update the section "Where Crawl Results Go" in `integrations/seo-spider/README.md` so it states the Screaming Frog project file stays on the server and names the recovery for runs pulled before this change.

## 2. Numbered acceptance criteria

1. The section states that the Screaming Frog project file (`*.seospider`, and its `*.dbseospider` companion) stays on the server and is never downloaded into the local `seo/` tree.
2. The section names the recovery for runs pulled before this change: move an untracked `raw/crawl.seospider` out of the repo; a project file already in an unpushed commit needs a history fix the operator decides.
3. The grep proof in §7 exits 0.
4. The rest of the README and the structure diagram stay accurate — `raw/` still shows only the data files (do not add a `crawl.seospider` line to the diagram).

## 3. Read-first list

- `integrations/seo-spider/README.md` — section "Where Crawl Results Go" (between `## Where Crawl Results Go` and `## Troubleshooting`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Only `integrations/seo-spider/README.md`, section "Where Crawl Results Go" (keep the change inside that section; a sentence or short paragraph, the doc's plain voice — no new headings needed). Owned path: this file only. No shared test resource; nothing must land first.

## 5. Do-not, reasons and exceptions

- Do NOT touch code, tests, other README sections or other docs — this unit owns only this section.
- Do NOT run `git stash` (shared across worktrees); WIP-commit then `git reset --soft 841a46fa3` if needed before your single commit.
- A claim that contradicts §2 is a mismatch returned with evidence; the exception is a revised brief from A.
- Restated: README section only, no code, no tests, mismatches returned not widened.

## 6. Ordered steps

1. Read the section.
2. Edit it for §2 (project file stays on server; move-out recovery + unpushed-commit caveat).
3. Run the §7 command; it must exit 0. (~1 file, under 6 turns.)

## 7. Commands

```sh
sh -c 's=$(sed -n "/^## Where Crawl Results Go/,/^## Troubleshooting/p" integrations/seo-spider/README.md) && echo "$s" | grep -qi seospider && echo "$s" | grep -qiE "server|VPS" && echo "$s" | grep -qiE "untracked|move|recover"'
```

Keep output through `akrogon run-check --name c5-readme-final -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

§2 all true and §7 exits 0; one commit on the detached HEAD containing only `integrations/seo-spider/README.md`; report the commit id, the `check` citation, and the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
