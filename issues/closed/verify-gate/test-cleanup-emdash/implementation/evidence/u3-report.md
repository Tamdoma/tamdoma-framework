## Report — fleet-install sub-brief 3

**Commit:** `86e5532a63d1f66f3552024d5ced741da986de18` (detached HEAD)

### Verdict table

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| plan-watch.test.ts | planWatch 6 tests (queued sends, once-per-stale, re-arm, fresh clears, per-kind×inbox, 1560min boundary) | keep | Staleness thresholds and once-per-period suppression guard the runner-down alert guarantee; boundary test pins 26h contract | `bun test ./.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts` green |
| plan-watch.test.ts | worker 9 tests (fetch 404, buildSend from-envelope, sent/failed never queued, retry despite prior failure, failed send keeps queued, no-messageId counts failure, stale→alert+watch-state, resend suppression, failed runner send retries) | keep | Email delivery, no-resend and no-loss guarantees on the send_email/R2 contracts; 404 keeps the worker unexposed | same file green |
| register.test.ts | criterion 1–2 (setup precedes fleet access, no write/spawn/file on halt, FLEET_FILE_MISSING unset+empty) | keep | Data: no partial fleet file; correct halt code/ordering is the operator contract | `bun test …/register.test.ts` green |
| register.test.ts | criterion 3: create schema-valid entry; append keeps sites; concurrent both survive; lock absent on halt/success; spawn outside lock; invalid file untouched | keep | Data: fleet-file integrity, lock cleanup, no lost-update | same file green |
| register.test.ts | "registering the same site twice…" byte-identical assertion | **replace** | Idempotence guarantee is semantic (no dup entry, no second write); byte equality is exact-output with no named contract | new parsed-entries + writes=1 check; break1 red→green |
| register.test.ts | criterion 4 (spawn cmd/cwd, last-line parse, failed record throws code+message, unparsable line throws exit+stderr) | keep | Required behavior: backup runs in client repo; failures propagate with context | same file green |
| register.test.ts | phase slice + go-live-last; `toHaveLength(9)` | keep / **merge** | Pipeline order+membership is the extension.yaml contract; length pin redundant with 5-window slice + last | slice test fails on phase reorder (break4 red→green) |
| register.test.ts | routes and checkpoints | keep | Wrong route/skill breaks the pipeline contract | same file green |
| schedule-install.test.ts | checkLinger 3 tests; renderTimer/renderService/health units; FLEET_UNITS membership+wiring | keep | Linger-off halts with operator step; unit files bind the real script paths and calendars | `bun test …/schedule-install.test.ts` green |
| schedule-install.test.ts | "installer writes every entry of the list" | **merge** | Identical expectation (write calls incl. paths) asserted by sequence test; also derived expected from `FLEET_UNITS` | sequence test fails when a unit write is skipped (break2 red→green) |
| schedule-install.test.ts | sequence order, halt-before-write, Result/ExecMainStatus failures, list-timers next-run, next-runs return | keep | Install order and verification are the guarantee | same file green |
| schedule-install.test.ts | "sequence never executes enable-linger" | keep | Security: operator-only command never executed by the installer | break3: survives, catches exec |
| schedule-install.test.ts | "script source never builds enable-linger command" (source grep) | **delete** | Guards text, not behavior; runtime checks (sequence + never-executes) prove the guarantee | break3: both runtime checks red on seeded `loginctl enable-linger` exec, green after revert |
| setup.test.ts | rule parsing 5 tests | keep | Parse correctness gates idempotent rule detection | `bun test …/setup.test.ts` green |
| setup.test.ts | bucket creation 3, lock rule 3, expiry 2, failure paths 2, lock proof 4, record hygiene 1 | keep | Data/money: retention lock existence is proven by delete-refusal-then-readback, not by exit code | same file green |
| watch-install.test.ts | renderWatchConfig literal, deploy+config+cleanup, readbacks, binding/subdomain/cron failures, GraphQL poll, 60min budget, failed deploy cleanup | keep | Watch worker must exist with exact bindings/cron and proven first invocation | `bun test …/watch-install.test.ts` green |

### Mapping table

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| byte-identical file compare (register idempotence) | parsed `sites` equals single entry + `writes` equals `[fleetPath]` | same commit, green before removal | yes |
| `toHaveLength(9)` phase count | existing slice-of-5 + last-name assertions | pre-existing, proven red on phase reorder | yes |
| "installer writes every entry" | "runs the full sequence in order" (write calls in calls array) | pre-existing, proven red on skipped write | yes |
| source-grep enable-linger test | "sequence never executes it" + "full sequence" runtime checks | pre-existing, proven red on seeded exec | yes |

### Seeded breaks (red→green)

- **B1** `fleet.ts`: drop `addSite` dedupe → `registering the same site twice writes nothing…` FAIL (17/18). Revert → 18 pass. Files: `.temp/break1-addSite-dedupe.red`, `.temp/break1.green`
- **B2** `run-schedule-install.ts`: hoist health-service write out of the loop → `runs the full sequence in order` FAIL. Revert → 16 pass. `.temp/break2-skip-write.red`, `.temp/break2.green`
- **B3** `run-schedule-install.ts`: insert `exec(["loginctl","enable-linger",user])` → both `runs the full sequence` and `the sequence never executes it` FAIL (14/16). Revert → 16 pass. `.temp/break3-enable-linger.red`, `.temp/break3.green`
- **B4** `extension.yaml`: swap register/restore-drill phases → `inserts register then restore-drill…` FAIL. Revert → 18 pass. `.temp/break4-phase-order.red`, `.temp/break4.green`

### Runner audit (step 3)

No first-failure masking under my surface: `run-{register,schedule-install,setup,watch-install}.ts` are single-operation scripts that halt/propagate by design; `runWatch` records per-alert failures and continues. `bun test` names every failing file.

### Section 8 fill

Changed files and reasons:
- `.claude/skills/admin-emdash-fleet/test/register.test.ts` — replace byte-identical check with parsed+write-count proof; drop redundant length pin
- `.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` — merge duplicate writes test; delete source-grep test; drop now-unused `readFile` import
- `helpers/fake-runner.ts` — **no edits**; no verdict required a signature change
- Evidence files under `.temp/` (gitignored, not committed)

Tests run:
- `bun test` per owned file: all pass (register 18, schedule-install 16, plan-watch 15, setup 20, watch-install 10)
- `bun test ./.claude/skills/admin-emdash-fleet/test`: 253 pass, 0 fail, 16 files
- `AKROGON_BASE=23fe38631… bun run hooks:parity`: 17 pass
- `bun run contracts:verify`: `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutine frontmatter, unrelated)

Known limitations: none.

Unverified criteria: none.