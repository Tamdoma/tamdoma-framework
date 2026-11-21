# Unit brief 3: `page-assembly-finalize.md` Step 6 + `form_entries` output description

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-declared-by-script-u3` (create at leaf HEAD bd14c83137; A fills at wave start)

## 1. Goal

Plan decision D3 + lock #769 D3: in `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, port Buffalo `f772a0b07`'s Step 6 hunk only, and fix the `outputs.form_entries` description that still claims the log is consumed by `finalize/forms-declaration`.

## 2. Acceptance criteria

1. Step 6 ("Collect Form Declarations") matches Buffalo's Step 6 prose: collection stays additive per-offer with the `# offer_slug:` tag, but the sentence about `finalize/forms-declaration` merging blocks keyed by (`action`, `source`) is replaced by "Emit one entry per distinct `form_key`: a template page renders its form on many routes, and the routes are not listed here."; the yaml block stays `{provider, form_id, form_key}` only (no routes); the "only collects" paragraph gains ", and builds it per route from `form-keys.yaml` with `scripts/declare-forms.ts`, never from this block."
2. The `outputs.form_entries` description (frontmatter line ~71) no longer claims the log goes to `finalize/forms-declaration`; it names `scripts/generate-status-pages.mjs --forms` (Step 8 tmp JSON) and the pre-build CSP policy compile as the consumer of the `forms.yaml` that forms-declaration writes.
3. No other part of the file changes — the StatusPanel hunks in Buffalo's diff belong to leaf `status-panel-from-design`, and the `--schema-facts` text in Buffalo is newer on main; a verbatim file copy would revert both.
4. The empty-block rule ("When no batch returned entries, emit an empty `form_entries:` block.") and the validation checklist stay unchanged.

Buffalo Step 6 reference text (port this):

```text
Collection is additive across runs — an offer run emits its own entries and
never rewrites or drops entries another offer's run collected.
Emit one entry per distinct `form_key`: a template page renders its form on
many routes, and the routes are not listed here. Emit them in the execution log as a fenced yaml block:

```yaml
# offer_slug: [slug]    # present only on offer-bound runs
form_entries:
  - provider: formspark
    form_id: "[id]"
    form_key: "[key]"
```

When no batch returned entries, emit an empty `form_entries:` block.

This finalize pass only collects; `finalize/forms-declaration` is the single
writer of `forms.yaml`, and builds it per route from `form-keys.yaml` with
`scripts/declare-forms.ts`, never from this block. Never write `forms.yaml` here.
```

## 3. Read-first

- Buffalo diff (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- Current file: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (Step 6 ~line 124–155, output description ~line 71)
- Consumer: `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (`--forms` flag); `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:138` (pre-build CSP compile reads `forms.yaml`)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- One file: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 6 paragraph swap + output description line only.
- Owned path: that one file (other leaves edit it too; your diff is surgical). Shared test resource: none. Prerequisite units: none. Creation commit: leaf HEAD (worktree `forms-declared-by-script-u3`).

## 5. Do-not, reasons and exceptions

- Do not copy Buffalo's whole file: it reverts the `--schema-facts` Step 8 additions (newer on main) and carries StatusPanel hunks owned by another leaf. Port Step 6 only. Exception: revised brief.
- Do not touch the StatusPanel output description (`outputs_written` StatusPanel line) — owned by `status-panel-from-design`.
- Do not touch `form_entries` in `offers.yaml` contexts (`offer-reservation.md`) — different field.
- Do not modify tests. Do not `git stash` (shared); WIP commit then `git reset --soft <creation commit>` before one unit commit. Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- This file is prose: no test asserts it (criterion 4 is read by the reviewing seat). Precision of the ported sentences is the deliverable.

## 6. Ordered steps

1. `cd` the worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (needed only if you run the suite).
2. Edit Step 6 per criterion 1 (the port text above, adapted to the file's line wrapping where Buffalo wrapped differently — content must match, line breaks may follow the file's style).
3. Edit the `outputs.form_entries` description per criterion 2.
4. `git diff` self-check: confirm only Step 6 lines and the one frontmatter line changed, then commit.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- None required — prose change with no asserting test. You may run `akrogon run-check --name u3-forms-suite -- npm run -s test:sb-forms-declaration` to confirm nothing broke (it stays red on the missing script until the sibling unit lands; that red is not yours).

## 8. Done-when, evidence and report

- Step 6 emits one item per distinct `form_key` with no routes; the output description names the real consumers; diff confined to those lines; one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check lines or "none run, prose only">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
