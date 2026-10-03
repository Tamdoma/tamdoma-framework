# Brief 11: resume run4 — recipe correction after the canonical mismatch

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7` (detached at `4afe7e83d`, deps installed, `.env` symlinked — already prepared, do not re-create). The leaf worktree must stay clean: no commits, no code edits.

## 1. Goal

Finish run4's U7 final-tree live proof (leaf criteria 10 and 12) from where sa-2 stopped. The earlier worker stopped mid-publish after a `PREVIEW_MISMATCH`: conversion pinned every route canonical to `dist-static/.build-origin.json`, which correctly holds the workers.dev origin (the static site was built with `SITE=<workers.dev>`), while the approved dist was built with `SITE=<hub hostname>`. The mismatch is a recipe inconsistency, not a code defect: the approved dist must be built with `SITE=<workers.dev origin>` so preview-compare compares like with like. No framework code changes.

Operator-confirmed facts:
- `11ba751a7` ("Add autumn-promo offer routes and entry id") is the legitimate join-prep commit; autumn-promo routes correctly carry `siteUrl` = workers.dev, same as spring-sale.
- `bc8e41c1f` ("pin autumn-promo route canonical to hub host") is a stray hand commit the previous worker made against its brief; it must be dropped.
- Before ~11:07 UTC `dist-static/.build-origin.json` held the workers.dev origin; the previous worker rewrote it to the hub host. Restore it.
- The live hub is running and all run4 resources are still in place — do not re-provision.

## 2. Acceptance criteria

- AC1 Test repo `Tamdoma/emdash-offer-join-u7` main is at `11ba751a7` with `bc8e41c1f` gone (drop it, e.g. reset main to `11ba751a7` — the operator authorizes this because the commit was an unauthorized hand patch; do not force-push any other hand change).
- AC2 `dist-static/.build-origin.json` records the workers.dev origin (recover the value from run4 `static-build.log`/`launch.json` or git history — do not invent it).
- AC3 The approved dist is rebuilt via the `mkapproved.sh` recipe with `SITE=<workers.dev origin>` (the value in `.build-origin.json`), NOT the hub hostname.
- AC4 The earlier `GITHUB_PUSH_FAILED` divergence is resolved so publish pushes the real publish commit cleanly — no hand patches on the remote.
- AC5 add-offer `publish` passes: `preview-compare.json`, `publish.json`, `served-checks.json` written; served checks pass on the domain for the offer and every running offer including `/spring-sale/v/alt`. Record route time-to-show after publish.
- AC6 `end-offer --target gone --confirm-ads-stopped` passes: `end-offer-receipt.json`, `ended-checks.json`; all checks pass including `legal_route_answers_200` on `/privacy` and `/autumn-promo/disclaimer`.
- AC7 Cleanup deletes every created resource; inventory listing plus per-resource read-backs prove baseline match; no leftovers.
- AC8 Evidence under `implementation/hub-run/run4/` in the registered checkout; secret scan 0 hits; `RUN4.md` records the step table, exit codes, wall times, AC verdicts, anomalies — including this recipe correction (what the approved-dist SITE should have been and why).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/brief-10.md` and `implementation/brief-9.md` — the run this resumes; sections 5/6 constraints apply unchanged.
- Run4 evidence so far: `implementation/hub-run/run4/` (38 step logs + `run4/scripts/` adapted copies) — find where the publish step failed and continue from there; earlier steps are proven and must not be rerun.
- The scratch project state in your worktree `.temp/` (or wherever run4 built it): inspect `dist-static/.build-origin.json`, `inputs/deploy.yaml` `workers_dev_url`, and `launch.json` before rebuilding anything.
- Run3 logs `implementation/hub-run/run3/static-build-domain.log` and `approved-static-build.log` show the recipe shape (but note run3's domain build used the hub host because its conversion pinned the domain origin — this run's conversion pinned workers.dev, so approved dist must use workers.dev).

## 4. Change list

No production code changes. Allowed writes: scratch scripts, handoff JSONs, logs, JSON evidence under `implementation/hub-run/run4/` in the registered checkout (absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/run4/`), the scratch project and `.temp/` in the worker worktree, the approved-dist rebuild, the test repo reset to `11ba751a7`, and the publish's own commits to the test repo.

## 5. Do-not, reasons and exceptions

- Never open, print, append or write `.env` or `.env.*`: consume values only via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`; print names or redacted placeholders only.
- No framework code changes and no commits in the worktree. The only authorized repo mutations: (a) reset `Tamdoma/emdash-offer-join-u7` main to `11ba751a7` to drop the stray `bc8e41c1f`, (b) the publish flow's own normal commits.
- Do not hand-edit the test repo's content or push edits to it: only add-offer publish may write to it after the reset.
- Do not re-run already-proven run4 steps (provision, conversion, join bring-up, add-offer check/schema/routes) unless a step's artifact is missing: their evidence is in run4 logs.
- Do not re-provision the hub: it is live. If it is down, stop and report.
- Do not touch `implementation/hub-run/run3/`.
- If `add-offer publish` refuses because the local receipt sees divergence, fix the divergence by syncing the test repo (clone/fetch the reset state) — never by editing receipt files.

## 6. Required checks and proof of work

Same as brief-10 section 6: wrap every step with `run4/scripts/step.sh` or `env-run.ts`; keep raw logs; RUN4.md mandatory.

## 7. Interfaces and ownership

- You own: `implementation/hub-run/run4/`, worktree `.temp/`, scratch project, test-repo reset + publish commits, Cloudflare resource cleanup.
- Secrets only via `bun --env-file`. Leaf worktree HEAD stays `4afe7e83d` and clean.

## 8. Report contract

Reply with `sa3`, outcome, and a compact report: AC1–AC8 verdicts, step table for the steps you ran, evidence paths (preview-compare, served checks, ended checks, inventory pair, RUN4.md), anomalies, baseline-restored confirmation, worktree-clean confirmation. No commits.
