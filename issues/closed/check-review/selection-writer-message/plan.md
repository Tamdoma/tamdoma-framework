# Plan: selection-writer-message

One-line change: the `message` string in the `agentId && /select-mockup\.ts/` branch of `.claude/hooks/pretool/pretool-bash-lease.ts` gains "Use the Read or Grep tool to read the file." The match, exit, code, ledger row and `diagnostic = message + ' command=' + command` stay.

Scope note (locked): this guard stops accidents, not a helper trying to get around it; an extensionless `bun .../select-mockup select` already passes today.

## Decisions

- **D1** New message: `'[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present). Use the Read or Grep tool to read the file.'` Names Read and Grep only; per the locked wording it does not say "keep its name out of Bash" and does not say "ask the main session". A trailing period before the tool sentence; `command=` never enters `message`, only `diagnostic`.
- **D2** Proof at the real boundary: the spawned hook (`bun .claude/hooks/pretool/pretool-bash-lease.ts` fed hook JSON) inside the existing `selection-fields.test.ts` bashHook case, plus the ledger row read back in `block-ledger.test.ts` C2. No new machinery; no model or outside call.
- **D3** Deny-list assertion filters stderr to the `[tamdoma][BLOCK][selection-writer]` line only. Whole-stderr is unusable: the tests run the hook in a temp non-git root, which prepends an unrelated `[tamdoma][ERROR][block-ledger-write-failed]` line. The diagnostic is not deny-list checked: it embeds the verbatim command, whose text the message does not control.
- **D4** Wave 1 holds one unit, so the run is serial-solo: implement-issue's rule has A implement it, no workers.
- **D5** No design `Open for the plan:` questions exist. No credentials: `env_names: []`, `akrogon status` shows no `Missing:` lines.

## Read-first paths

- `.claude/hooks/pretool/pretool-bash-lease.ts` — the sole product edit (the `message` const).
- `.claude/hooks/tests/selection-fields.test.ts` — `bashHook` helper, the `agent_id` refusal case, the no-`agent_id` pass case.
- `.claude/hooks/tests/block-ledger.test.ts` — `selectionWriterBlock` helper, C2 ledger case.
- `.claude/hooks/infrastructure/hook-logger.ts` — `exitBlock` writes the ledger record and prints `message` to stderr.
- `issues/config.yaml` — `checks.cheap: bun run framework:verify:cheap`, `merge_checks.verify: bun run framework:verify` (merge only, not a leaf proof).
- `docs/reference-index.md` → `.claude/hooks/AREA.md` — `bun test` runs from repo root; `bunfig.toml` preload sandboxes `.spec/`.

## Needed interfaces

- `hookData.agentId`, `hookData.toolInput.command`, `hookData.raw.tool_use_id` — unchanged.
- `exitBlock(record, message)` — ledger record `{source:'hook', rule:'bash-lease', code:'selection-writer', diagnostic: message + ' command=' + command}`; `message` to stderr; exit 2. Unchanged.

## Checklist

### Wave 1 (serial-solo, one unit)

- **U1** — message change
  - Owns: `.claude/hooks/pretool/pretool-bash-lease.ts` (one const).
  - Shared test resource: none. Depends on: nothing (test commit already landed).
  - Steps: edit the `message` string per D1; run the criterion proof commands below; keep `regex`, `hookData.agentId` test, `rule`, `code`, `attempt`, `diagnostic` shape, and the `exitAllow()` tail untouched.

### Files / criteria

| File | Change | Criterion |
|---|---|---|
| `.claude/hooks/tests/selection-fields.test.ts` | refusal case asserts `[tamdoma][BLOCK][selection-writer]`, `Read`, `Grep`, message-line deny-list; new helper-call-without-script case | 1, 2 (tests committed before product code) |
| `.claude/hooks/tests/block-ledger.test.ts` | C2 asserts diagnostic matches `\bRead\b` and `\bGrep\b` | 1 (tests committed before product code) |
| `.claude/hooks/pretool/pretool-bash-lease.ts` | `message` string per D1 | 1 |

Docs: no agent or human doc changes. The message text appears in no doc, and `apply-change.md` Post-Edit Obligations already state the writer is fork-refused.

## Verification

### Criterion 1 — refusal keeps code `selection-writer` and the `[tamdoma][BLOCK][selection-writer]` prefix; message names Read and Grep and names no way to copy, rename, move or run the script

- Test: `selection-fields.test.ts` 'pretool: select-mockup.ts bash call is blocked when agent_id is present' (asserts non-zero exit, prefix, `\bRead\b`, `\bGrep\b`, deny-list on the block line) plus `block-ledger.test.ts` C2 (diagnostic carries the message, matching `\bRead\b`/`\bGrep\b`).
- Command: `bun test --timeout=30000 ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/block-ledger.test.ts` (exists as the charted proof command; same test set and cases).
- Observation: real boundary is the spawned hook process fed hook JSON on stdin; before = old message, after = exit 2 with the new message and ledger row carrying it. Product failure caught: a refusal that still gives the helper no way forward, or one that adds a forbidden verb. Size: seconds. Rerun trigger: any edit to the hook file or either test file.
- Red at planning (check `criterion1-message-red`, exit 1): `expect(out).toMatch(/\bRead\b/)` failed — received `"[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present)\n"`; block-ledger C2 failed the same on `diagnostic`. 20 pass / 2 fail.
- Condition trace beside the criterion:
  - *Message names Read and Grep* — D1 controls this literal; case = the `\bRead\b`/`\bGrep\b` assertions, red above against the current message.
  - *Message names no way to copy/rename/move/run* — D1 could violate this with a wrong literal; case = the message-line deny-list, shown red under deliberate break `... Use the Read or Grep tool to run it.` (check `denylist-deliberate-break`, exit 1): `not.toMatch` failed on `run it.` — only the deny-list assertion failed, Read/Grep assertions passed. Break discarded.
  - *Code `selection-writer` and prefix kept* — existing assertions `toContain('selection-writer')` / `toContain('[tamdoma][BLOCK][selection-writer]')` and ledger `code === 'selection-writer'` stay green before and after; D1 keeps the prefix verbatim in the new literal and the branch shape, so the edit cannot reach the code field.
  - *Ledger row fields kept* — C2's `rule`/`code`/`diagnostic` assertions; `exitBlock` and the record literal are untouched by D1.

### Criterion 2 — same command without `agent_id` passes; a helper Bash call not naming the script passes

- Test: `selection-fields.test.ts` 'pretool: the same command without agent_id passes the fork check' (existing) and new case 'pretool: a helper bash call that does not name select-mockup.ts passes'.
- Command: `bun test --timeout=30000 ./.claude/hooks/tests/selection-fields.test.ts` — same file as the criterion-1 command; the two-file command above covers it.
- Observation: spawned hook on stdin payload with/without `agent_id`; before = exit 0 both, after = exit 0 both. Failure caught: the guard leaking onto non-script or non-forked calls. Size: seconds. Rerun trigger: any edit to the hook or the test file.
- Status at planning: green today (in `criterion1-message-red` run the existing no-`agent_id` case passed and the new case passed, `ls <dir>` with `agent_id` → exit 0); D1 edits only a string literal inside the block branch, so neither condition's exit path is reachable from the change — traced reason, no breakable condition.
- Guard shown live by deliberate break (proves the new case is not vacuous): `if (hookData.agentId)` replacing `if (hookData.agentId && /select-mockup\.ts/.test(command))` → check `agentid-deliberate-break`, exit 1: new case `expect(r.status).toBe(0)` received 2. Break discarded; the no-`agent_id` case stayed green under it, matching the locked condition shape.

## Env / blockers

None. `env_names` empty; `akrogon status selection-writer-message` shows no `Missing:` lines.

## Kept command output

- `check criterion1-message-red: 1` — `/home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/selection-writer-message/implementation/check-criterion1-message-red-1794602183351-3317888.log` (first attempt `check-criterion1-message-red-1794602174656-3316687.log` failed on missing worktree `node_modules`; fixed by `bun install --frozen-lockfile --backend=copyfile` per `issues/config.yaml` setup, then rerun).
- `check denylist-deliberate-break: 1` — `implementation/check-denylist-deliberate-break-1794602201661-3322244.log`
- `check agentid-deliberate-break: 1` — `implementation/check-agentid-deliberate-break-1794602207193-3323066.log`
