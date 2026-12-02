# Map brief, slot C: ownerless-reports

You are slot C, a blind consultant for the chart-issues door (A at hc t1xr). Map independently: do not read any other slot's map or A's notes under this chart's `slots/` folder (`map-*.md`, `triage-facts-A.md`).

## Task

Write the opening territory map for 20 reports with no owner, all on Tamdoma/tamdoma-framework: #677 #682 #723 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858 #893 #896 #953 #954 #955 #956.

For each report, reproduce against the live surface (framework repo at /home/ivan/Work/infra/tamdoma/framework, `origin/main` at de118ad040; note the main checkout holds uncommitted changes, so read committed state with `git show origin/main:<path>` where it matters) and give:

1. State on main: still present, partly fixed (what landed, what is left), fixed, duplicate, or not a defect. Cite file:line or commit.
2. Destination: which repo owns the remaining fix (framework, akrogon at /home/ivan/Work/infra/akrogon, a consumer repo, or none).
3. Proposed handling: close now (with the one-paragraph reason that would be the GitHub close comment), a leaf (one line: what it changes and its observable done-criterion), or wait (on which need or decision).
4. Material forks a practitioner would ask, and pitfalls over the work's lifetime: what each option could break or invite later.

Then propose the split: which reports group into which chart (one chart per destination; independent reports may run side by side; only a real dependency orders work).

## Inputs

- Intake, verbatim reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/INTAKE.md
- Locks (seed decisions, taken, never re-asked; chart around them): /home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/forks/decision-*.md
- Session signposts and needs sheet (A's picks under Full autopilot, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/forks/signposts.md
- Earlier charts named in the reports live under /home/ivan/Work/infra/tamdoma/framework/issues/chart/ and issues/closed/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other sections under the same rule.

Read-only: change no file except your return file.

## Report step

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/slots/map-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ownerless-reports/slots/map-C.md"
