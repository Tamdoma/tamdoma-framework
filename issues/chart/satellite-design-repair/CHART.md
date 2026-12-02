# Chart: satellite-design-repair

## Destination

The documented step-recording command runs as written from the handoff path alone (#950), and a launched satellite site gets one scoped design repair per update cycle without a full redesign, with design-prep and the rendered-review merge deciding by one shared check (#951).

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md) (copy; original in chart emdash-suite-truth)
- [record-step-input](forks/record-step-input.md): 1a, `--handoff <path>` alone (A's pick)
- [repair-allowance-walk](forks/repair-allowance-walk.md): 1a, one repair per site per walk behind one shared check (A's pick)

## Open forks

## Fog

## Off route

- Advancing the package `cycle` on republish (#951 suspected cause): `cycle + 1` means redesign in `design-prep.ts` and is hashed by `sitePackageHash`; replaced by the per-walk stamp (forks/repair-allowance-walk.md).
- A separate operator repair route: rejected in forks/repair-allowance-walk.md (1c).

## Pending steps

none

## Mode record

- mode 2026-12-01T07:43:22Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/efb4b7f1-4537-4122-8c81-51b02bcdfe2c.jsonl: on full autopilot; handed #941 #942 #943 #944 #945 #946 #947 #949 #950 #951 #952 (charts emdash-suite-truth, small-contract-fixes, satellite-design-repair); consultants B t4mt (Fable, supplied), C t4mv (AGY, supplied)
- mode 2026-12-01T09:31:18Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a3b677bd-74cf-4965-b97e-58e614058aec.jsonl: handover 2026-12-01T09:31:18Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/door-reset.log: handed satellite-design-repair; consultants B t4mt (Fable, supplied), C t4mv (AGY, supplied); signposts issues/chart/emdash-suite-truth/forks/signposts.md; instructions operator door message 2026-12-01 t1xr, scope this door session and every handed chart: "Use the currently active consultants Fable and AGY in this tab. Full autopilot mode, even the signposts. Think about the problems from a systems perspective. Always lean towards removing redundancies while you are consulting with consultants. I do not want to stack code on top of code on top of code just to solve problems. Make all of the solutions elegant, clear, and functional. Function over form. Reducing complexity in the codebase is the key. Think about it as a systems thinker. Think about all the reinforcing and balancing loops as well as all of the stock and flow analysis. See the targets, too. For every chart when you release it, use Akrogon next and notify the watcher agent in w-framework" (watcher: hc t1xw)
- mode 2026-12-01T09:32:40Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/85728cfd-4ac2-4ba0-a048-f1e5cc7dc0ea.jsonl: continue full autopilot (handover 2026-12-01T09:31:18Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-01`
- consultant: B t4mt claude claude-fable-5-2 medium (supplied), C t4mv agy gemini-4-neon-high high (supplied)
- signposts: A — original in issues/chart/emdash-suite-truth/forks/signposts.md
- route: lifecycle
- consultant: B t4mt and C t4mv kept through the map, rebuttal and final-shape check of this chart; supplied, never restarted.
- split proposal (A answers, 2026-12-01): two standalone issues, one per report, same destination, no order; disjoint code (record-design-step and its callers vs design-prep, the homepage-design library, verify-rendered-review and check-site-design); they share only SKILL.md in different steps. Consultants: B and C proposed the same split.
- handoff review (A answers, 2026-12-01): tree issues/open/design-step-record/record-step-from-handoff (#950) and issues/open/design-repair-per-walk/repair-allowance-per-walk (#951), two standalone issues, no order; repo framework; grants none (signpost 7a, local tests only); seats: no `slots:` block (no model-sensitive work); route lifecycle (autopilot). Live-run line: none. Key parts: step-record P1 P2 P3; allowance P4 P5 P6; nothing cut. Usage: `chart satellite-design-repair - operator wait 13.6 min, operator turns 1; A=50886, B=27898, C=unmeasured output`, outcome partial. Decision: hand off.
- recorded only: destination seed check 2026-12-01T09:44:31Z (`akrogon pull`, 26 open): no seed beyond #950 #951 matches this chart.
- leaf writing: drafts reviewed by B and C (slots/leaves-review-B.md, -C.md); every point adopted, corrections tagged in the leaf files and appended as dated corrections under both forks' Taken; no held disagreement.
- handed off: record-step-from-handoff (#950), repair-allowance-per-walk (#951); `akrogon status` shows both at plan.synthesis; per the operator's instruction, `akrogon next` printed seats t4n6 and t4n7, and watcher t1xw was sent the release notice (`started: true`).
- usage: USAGE.md

Handed off 2026-12-01
