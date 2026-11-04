# Brief W3.U1 — fixture weave re-record (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u4`
(run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D7 + done-criterion 5's first half: re-record the eight named
fixture weave units through the real `record-fixture-weave.ts` under the
operator grant. All four about `display_title` values changed when
`about_title` landed (W1/W2 already on the lane), so each of the four
fixture sites gets one batch session plus its `chrome` unit.

## 2. Numbered acceptance criteria

1. The pre-flight mechanical diff names exactly the eight expected
   units: `site-1/awards-and-recognition`, `site-2/licensed-bonded-and-insured`,
   `site-3/our-story`, `site-4/licenses-certifications-and-insurance`,
   plus `site-N/chrome` on each (nav label for the about `url_path` is
   sourced from `display_title` in the committed `chrome.json` —
   verify each site's `nav_labels` entry equals its old titleized
   about title today).
2. The recorder exits 0 with `--grant` + `--units` covering exactly
   those eight; its own byte guard proves nothing else moved.
3. Each touched site's `04-content/recording-meta.json` names the grant,
   the run-time model pin, sessions and cost.
4. One commit holds every recorder-written byte under
   `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/`
   — nothing hand-edited.

## 3. Read-first list

- `.claude/workflow/scripts/record-fixture-weave.ts` — header comment
  (:1-26), `GRANT` const (:103), `UNIT_PATTERN` (:167), usage gate
  (:170-190).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-*/04-content/`
  — `chrome.json` `nav_labels` (about `url_path` → titleized title
  today), `briefs/<about>.json` `title` field.
- `.claude/skills/arch-define-entity/data/editorial-identities.json` —
  the new `about_title` values the regenerated personas carry (context
  only; do not edit).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: W1+W2 committed on the lane HEAD your
worktree sits on — the recorder builds its scratch consumer from this
worktree's committed HEAD, so everything it replays already produces
`about_title`.

Paths this unit owns (write-back only via the recorder):

- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-*/04-content/**`

Interface: `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "<GRANT>" --units <list>`.

Shared resource: the operator grant, amended 2026-11-04 (readiness
grants[2]): at most 2 recorder invocations, each counting once it
reaches a paid session; per invocation ≤4 batch sessions (one per
site), ≤1 mechanical repair session per site and ≤3 copy-cycle
sessions (≤11 sessions total per invocation). This is invocation 1 of
2 after the amendment — an earlier invocation already consumed
the old grant's sessions and failed on `checkOutsideBaseline`, which
the recorder now gates AFTER named repairs (commit `2eaaa1594`).
Nothing else spends sessions during your run.

## 5. Do-not, reasons and exceptions

- Do NOT hand-edit any file under `sites/*/04-content/` — the leaf's
  contract is re-record, never hand-patch. Exception: none.
- Do NOT name units outside the eight — if your pre-flight diff finds
  another changed unit (a nav label, brief title or chrome input that
  is not an about `display_title`), STOP and return a mismatch with the
  diff, per plan R1. The grant also forbids repairing unnamed units:
  `cross_site_*` findings co-attributed to keep-set units are resolved
  by the named unit's own repair inside the recorder — never widen the
  units list to silence them. Exception: none.
- Do NOT invoke the recorder more than once per this brief — you own
  invocation 1 of the amended grant's bound of 2. A failed run is
  reported with its error and output verbatim; a second invocation is
  A's decision, not yours.
- Do NOT kill anything by process pattern — `akrogon stop-run <run-id>`
  only, using the id the `run` line prints.
- The recorder must be invoked through `akrogon run-check --name
  fixture-weave-rerecord -- bun .claude/workflow/scripts/record-fixture-weave.ts ...`
  so output is kept. Exception: none.
- Return a mismatch instead of widening scope; the exception is a
  revised brief from A.

Restated: recorder writes, never hands; exactly eight units or stop;
grant bounds honored; run-check wrapping; mismatches returned.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Pre-flight diff (criterion 1): for each `site-1..4`, read
   `04-content/chrome.json` `nav_labels` and confirm the entry for the
   about `url_path` equals the old titleized about title; read
   `briefs/<about-slug>.json` `title`. The only model-facing inputs the
   leaf changed are about `display_title` values; the diff set is
   exactly the eight units. If anything else changed, STOP (mismatch).
3. Launch: `akrogon run-check --name fixture-weave-rerecord -- bun
   .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave
   re-record under the 2026-11-03 operator grants" --units
   site-1/awards-and-recognition,site-1/chrome,site-2/licensed-bonded-and-insured,site-2/chrome,site-3/our-story,site-3/chrome,site-4/licenses-certifications-and-insurance,site-4/chrome`
   — set the tool timeout above its expected run time (hours-class;
   7200s). Wait on exit; a wait returning early means keep waiting,
   never read a quiet log as done.
4. On exit 0: `git status` under `sites/` shows only the allowed write
   set; each touched `recording-meta.json` names grant/model/sessions/
   cost (criterion 3).
5. Commit every recorder-written byte, one commit.

Advisory size: one long-running command + a commit; the command itself
is hours-class by grant accounting (~140 s per batch session ×4, plus
copy-cycle sessions and deterministic stages).

## 7. Commands

- The recorder invocation above (through `akrogon run-check`).
- `git status --short .claude/workspaces/seo/satellite-network/test/fixture-network/sites/`

Cite the printed `check fixture-weave-rerecord: <exit> <path>` line.
Do NOT run `akrogon verify`, the spine, or any test suite — A owns those.

## 8. Done-when, evidence and report

- `check fixture-weave-rerecord: 0` cited; meta contents summarized
  (model pin, session ids, cost).
- The pre-flight diff result listed verbatim (which nav labels/titles
  changed).
- One commit on the worktree HEAD containing only `sites/` recorder
  output; commit id returned.
- Commit message: `feat(about-identity-title): re-record fixture weave
  for about titles` + body naming grant, pin, sessions, cost.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
