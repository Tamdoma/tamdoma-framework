# Brief 10: U7 final-tree rerun at `4afe7e83d` (criteria 10 and 12, F1 re-check)

Worktree: recreate `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7` detached at `4afe7e83d` (the run3 worktree was removed; same path, new head). Install deps and symlink `.env` to the framework env file exactly as brief-9 did.

## 1. Goal

Run the leaf's full U7 real-hub proof once, end to end, at `4afe7e83d` — the final reviewed head — and keep the evidence. Review-B's re-check resolved F2–F4 and left one open item: run3 proved criteria 10/12 but ran on a detached tree (`eac327d6d` plus uncommitted repairs), so no final-tree deployed proof exists. This run4 supplies it. Run3 at `eac327d6d` already proved the flow green end to end; treat its scripts and logs as the working recipe and rerun the same steps.

## 2. Acceptance criteria

- AC1 The worktree is detached at `4afe7e83d` and stays clean. Record `git rev-parse HEAD` in run4 evidence.
- AC2 The hub is provisioned and launched on the real Cloudflare account and hub hostname from the unmodified project fixture (`about.astro` kept). First boot passes; no `FIRST_BOOT_COLLECTION_DRIFT`.
- AC3 add-offer `check`, `schema`, `routes` pass against the live hub for `autumn-promo`, with `--deploy-evidence-dir` pointing at the join prep's log dir.
- AC4 The join bring-up handoff carries `join_stage: "draft"`. Bring-up passes; `workers-bring-up.json` records `join_stage` and shows `/autumn-promo`, `/autumn-promo/v/early`, `/autumn-promo/v/late` at 404 while `/spring-sale`, `/spring-sale/v/alt` and the setup route return 200.
- AC5 add-offer `publish` writes `preview-compare.json`, `publish.json`, `served-checks.json`; served checks pass on the domain for the offer and every running offer including `/spring-sale/v/alt`. Record route time-to-show after publish.
- AC6 `end-offer --target gone --confirm-ads-stopped` writes `end-offer-receipt.json` and `ended-checks.json`; all checks pass including `legal_route_answers_200` on `/privacy` and `/autumn-promo/disclaimer` (this exercises the `finalAnswerOf` redirect-follow code committed in `4afe7e83d`); `/spring-sale` and `/spring-sale/v/alt` match the baseline capture.
- AC7 Cleanup deletes every created resource; inventory listing plus per-resource read-backs prove the account matches the pre-run baseline; no leftovers.
- AC8 All evidence sits under `implementation/hub-run/run4/` in the registered checkout; a secret scan of run4 finds 0 hits; a `RUN4.md` records the step table, exit codes, wall times, AC verdicts and anomalies.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Brief 9 (this run's identical predecessor): `implementation/brief-9.md` — its step list and do-nots apply unchanged except evidence lands in `run4/` and the head is `4afe7e83d`.
- Run3's working scripts and every step log: `implementation/hub-run/run3/scripts/` and `implementation/hub-run/run3/*.log` — copy the scripts into `run4/scripts/`; their worktree paths (`emdash-offer-join-u7`) already resolve in your worktree.
- Run3's retained receipts for the expected output shape: `implementation/hub-run/run3/join-spec-evidence/spec/workspaces/emdash-offer-join-u7/deliverables/emdash/autumn-promo/` and `implementation/hub-run/run3/evidence/`.
- `test/helpers/offer-hub.ts` for the project recipe if a step's recipe is unclear.

## 4. Change list

No production code changes. Allowed writes: scratch scripts, handoff JSONs, logs and JSON evidence under `implementation/hub-run/run4/` in the REGISTERED checkout (absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/run4/`), plus the scratch project and `.temp/` dirs inside the worker worktree.

Follow brief-9 section 7's step order (provision repo → static build/deploy → launch → first boot → baseline capture → conversion → join preps/push → join bring-up → add-offer check/schema/routes → approved dist + publish + time-to-show → end-offer gone → cleanup → inventory verify → secret scan → RUN4.md). Reuse run3's scripts verbatim unless a step references `run3` output paths; retarget those to `run4`.

## 5. Do-not, reasons and exceptions

- Never open, print, append or write `.env` or `.env.*`: it holds live credentials. Consume values only inside run processes via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`; print names or redacted placeholders only.
- Do not apply `scratch-fixture.diff` or delete `about.astro`: AC2 must prove the upstream fix on the unmodified fixture.
- Do not modify any file under `issues/` inside the worktree, and do not commit: the worktree must stay clean.
- Do not patch leaf or deploy code if something fails: stop, keep logs, report the failure with its halt code and step.
- Do not widen cleanup: delete only resources this run creates (prefix `emdash-offer-join-u7`). If leftover u7 resources exist at start, delete them first and record it.
- Do not reuse or force-push an existing GitHub repo that is not this run's: `Tamdoma/emdash-offer-join-u7` should not exist; if it does, delete it via API first and record it.
- Do not overwrite anything under `implementation/hub-run/run3/`: that evidence must stay intact for the review.

## 6. Required checks and proof of work

No suite runs needed — the leaf suites already pass on this head. Proof is the live run itself: every step wrapped by `scripts/step.sh` (or `env-run.ts`) so each log records command, start, exit code and wall seconds. AC8's RUN4.md is mandatory.

## 7. Interfaces and ownership

- You own: `implementation/hub-run/run4/` in the registered checkout, `.temp/` in your worktree, and the Cloudflare/GitHub resources you create (deleted before return).
- Do not touch: production code, `implementation/hub-run/run3/`, any file outside run4 and `.temp`.
- Secrets come only from `bun --env-file`.

## 8. Report contract

Reply on completion with `sa2`, outcome, and a compact report: AC1–AC8 verdicts, the step table (exit code, wall), paths to key evidence (bring-up JSON, served checks, ended checks, inventory pair, RUN4.md), anomalies, and confirmation the account is back to baseline and the worktree is clean. No commit — the leaf worktree is committed separately.
