# Brief 4: contracts.md follows the lock (U4, D1, D3–D6)

## 1. Goal
`kit/contracts.md` states the landed behavior in four sections (plan U4, decisions D1, D3, D4, D5, D6).

## 2. Numbered acceptance criteria
1. §Route Facts (line ~73):
   - The `office` line loses `# optional` and says it is set on every local page: the page's own office, else its landing's first office, else its parent's office.
   - `area` stays optional.
   - The prose sentence "or a geo office or area" no longer limits office to geo pages.
2. §Briefs (line ~206):
   - The page brief YAML gains `office: <office>          # local pages` after `stem`.
   - A new paragraph states how a page brief `SectionEntry.source` is derived from that page:
     - `consensus`, `rare` and `lock` take the first required topic's source on that page, else `{kind: default, ref: <section id>}`.
     - `client_fact` takes the sidecar ref, with a leading `locations/<segment>/` replaced by the page's own office.
     - `default` keeps the sidecar ref.
     - The stem brief keeps the sidecar's tier and ref.
   - It also states the halt: a `locations/` client_fact ref on a page with no office stops assembly `EVIDENCE_STALE`, naming the page and `plan-units.ts`, and writes nothing.
3. §Local Area (line ~198):
   - The sidecar writes `locations/<office>/geo-areas.md` literally.
   - The stem brief ref resolves once per distinct office of the stem's pages, and a stem with no office page fails `SOURCE_UNRESOLVED`.
   - Each page brief cites its own office's file.
   - Keep the `AREA_SECTION_MISSING` sentence.
4. §Source Tiers `default` row reads: "a pattern-library section id, or in a page brief the section's own id".
5. No other section changes. Wording is plain and states current behavior (no history).

## 3. Read-first list
- `.claude/skills/arch-create-wireframe/kit/contracts.md` §Route Facts, §Source Tiers, §Local Area, §Briefs (lines 73–258).
- /home/ivan/Work/infra/tamdoma/framework/issues/open/page-sources-follow-the-office/page-sources-follow-the-office/plan.md D1, D3–D6.
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces
- Owned paths: `.claude/skills/arch-create-wireframe/kit/contracts.md` only.
- Must land first: none. Shared test resource: none.
- Worktree created at commit: 710548d665095e08563f6264f76436f62610842d.

## 5. Do-not, reasons and exceptions
- Edit only contracts.md, and only the four sections. Reason: lock R4 excludes write-content and other docs. Exception: a revised brief from A.
- Edit no code or test.
- Never run any `git stash` subcommand: every worktree of this repo shares one stash. To set work aside, make a WIP commit, then before returning run `git reset --soft <creation commit>` and make the single unit commit.
- Never stop a process by pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Commit messages carry no co-author line.
Reasons: locked doc scope, and the shared stash can lift a sibling's edit. Exceptions: only a revised brief from A.

## 6. Ordered steps
1. Read section 3.
2. Edit the four sections (criteria 1–4).
3. Run section 7, then commit once as `docs(wireframe): contracts state per-page sources and every local page's office`.
Advisory size: 1 file, under 6 turns.

## 7. Commands
- `akrogon run-check --name u4-contracts-verify -- bun run contracts:verify`

## 8. Done-when, evidence and report
The command exits 0, there is one commit, and you return its ID with the diff summary.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with the `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
