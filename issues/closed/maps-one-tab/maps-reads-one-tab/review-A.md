# Review A: maps-reads-one-tab

- Base: `39324d9017e5ce5a30095fbf1f84085257421823`
- Reviewed head: `cbce054920f4dc7b0dfdad637aba5a3401b80055` — one commit, one file, 3 insertions / 3 deletions in `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`.
- Verified blind of B; no peer contact, no peer review read.

## Done-criterion review — the locked proof is this read

The criterion's proof is the reviewing seat reading the step against charting proof p1; no wording test exists or is owed. Read result:

1. **"reads every provider of a batch in the launch window's tab found by `blepsis list_tabs`"** — the read-section intro resolves the batch tab once from `list_tabs` as the `about:blank` target the launch opened, and states every provider read navigates that one tab. Matches the brief and design D1.
2. **"one `blepsis navigate` per provider"** — the intro names the form `blepsis navigate <target> <url>`; both branches of "Open the listing" navigate the batch tab (surfaced Maps URL direct, scoped search URL otherwise). In-tab business selection is a page interaction, not a second `blepsis navigate`.
3. **"no `open_tab`"** — no `open_tab` invocation remains; the only occurrence of the string in the skill is the negation "no `open_tab` runs" in the intro, which matches the file's existing negative-instruction style (step 5's "No blepsis command runs before this step"). Function over form: the behavioral requirement holds.
4. **"one `blepsis stop` after the last read"** — "`blepsis stop <target>` runs once, after the last provider's read". On a read failure the browser-closing `quit` tears the daemons down with it, so no stopped-daemon leak.
5. **"name-and-city confirmation, the halts and `blepsis quit` for the launched browser unchanged"** — all three sentences verbatim in the diff: the confirmation and ambiguous-identity halt, the `PROVIDER_MAPS_READ_FAILED` halt with consent/captcha/timeout/layout repair, and the `quit` clause.

Against p1 (`issues/chart/framework-small-fixes/forks/maps-one-tab.md`): p1 observed the launch tab serving several `navigate` calls on one target id with no new page target, which is exactly the contract the step now relies on. The design's recorded exclusions (headed window behavior unobserved, no live Google run) are honestly carried in plan.md and report.md, not hidden.

## Plan conformance

- D1, D2, D3, D5 all implemented as planned; D4's no-other-surface claim re-verified: `grep open_tab` over `arch-discover-providers/` at the reviewed head hits only the negation in the intro; `list_tabs`/`navigate`/`stop` appear nowhere else in the skill.
- The lookup-failure halt variant (no provider/city/URL yet, since resolution precedes the first provider) carries the failed operation and the page state or blepsis error the halt sentence requires; the absent fields do not exist at that point, so the halt form is not weakened.

## Docs

No documented behavior changed outside the leaf artifact itself: `SKILL.md` (lines 104, 129) and `kit/quickref.md` describe the read generically with no tab mechanics, verified live by grep at the reviewed head; `connectors/browser-automation.md` is the canonical operation contract, unchanged and unclaimed. No `AREA.md` in the diff. No lessons touched.

## Tests

None owed: the brief forbids a wording test and the criterion's proof is this read. The plan correctly wrote none. Nothing in the diff skips, filters or disables any existing test or runner config (the diff touches one Markdown file only).

## Verification evidence

- `akrogon verify` on the committed head, green, receipt cited in report.md: `implementation/check-setup-1795913913993-523706.log` (exit 0), `implementation/check-cheap-1795913936056-523706.log` (exit 0). Read back: no nonzero fail counts; the `fail`/`error` grep hits are passing-test titles and zero-count summaries.
- Planning surface grep: `implementation/check-surface-grep-1795913833841-480634.log` (exit 0).
- Report accuracy spot-check: base, head, wall time and the three-edit description match the real diff; the limitation list (headed behavior unproven, no live end-to-end run, blank-tab tie-break unexercised) is honest and matches the design's exclusions.
- No paid activity, no env inputs, no retries or known-red judgments — consistent with the record.

## Verdict

`ready` — no Fixes, no Nits.
