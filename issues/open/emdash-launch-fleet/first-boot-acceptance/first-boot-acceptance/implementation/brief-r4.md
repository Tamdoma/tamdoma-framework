# Brief r4: round-3 review repairs

## Ownership
Owns `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` and `.claude/skills/dev-build-emdash/scripts/content-update.ts`. Shares no test file (tests are locked). Single unit; the two changes are non-overlapping within these files.

## Criterion 1: publication-state preservation in undos (review F9)

In `run-acceptance.ts`, the block-edit undo currently always republishes after its corrective PUT. When acceptance's own publish failed (e.g. the revision conflict the concurrent edit causes), live content never changed, so the undo publish does nothing but promote whatever draft now exists — including a concurrent editor's unpublished save. The regression test `acceptance undo does not make a concurrent unpublished editor save live` fails on current head: `Editor concurrent save` appears on the live page after the undo.

Repair: track whether acceptance's own block-edit publish succeeded (`publishSucceeded` already exists — re-read the boundary before assuming; verify). The undo publishes only when acceptance's publish actually succeeded (live state genuinely carries acceptance's write). When it did not, the undo PUTs the reverted draft and stops, leaving publication state untouched. Apply the same publication-state reasoning to the add-block undo and image-write undo: each publishes only when acceptance's corresponding publish actually succeeded. They already key off fresh revision state — use the same publish-success flag pattern. Do not attempt field-level merge semantics beyond the existing refusal guards: the rejected-publish case is the required repair, the entangled case (acceptance published AND foreign draft content exists) stays governed by the existing refusal behavior — the other-field guard refuses before any write.

## Criterion 2: redact before clipping, everywhere (review F8)

Error bodies are redacted after slicing in several places, so a token straddling the cutoff leaks its prefix. Repair every site in both owned files so the full body is redacted first and only then truncated:

- `run-acceptance.ts` `fetchJson` throw (line ~57): `redact(text).slice(0, 400)`.
- `run-acceptance.ts` `mark` failure throw (line ~87): same reordering. The `steps.push` line already redacts-then-slices; keep it consistent.
- `run-acceptance.ts` the three undo-delete throws (~232, ~292) and the two happy-path delete throws (~243, ~399): same reordering.
- `content-update.ts` `authedJson`: the `EMDASH_REQUEST_FAILED` error message and `body` field (lines ~327–336) and the two `EMDASH_ENVELOPE_DRIFT` bodies/messages (~348, ~359): redact the full `text` first, then truncate. The non-JSON and non-object messages currently don't include the body in the redacted message — keep message content unchanged; only the `body` field and the one message that embeds the body change ordering.

The CLI regression test `acceptance CLI redacts the full error body before clipping so no token fragment leaks` fails on current head: the 8-character token prefix `zzprobe9` appears in stderr because the media DELETE error body is sliced before redaction. After repair the full body is redacted first and neither token nor prefix appears.

## Red target

- `acceptance undo does not make a concurrent unpublished editor save live`
- `acceptance CLI redacts the full error body before clipping so no token fragment leaks`

## Green gate

`bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance` — must show 14 pass / 0 fail. Then run the full file `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` and report pass/fail counts and any sibling failures honestly. Also run `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` (must stay 7/0) and check `git diff --check`.

Caution: `content-update.ts` is shared. Verify no other consumer's tests regress — search for tests referencing content-update and run them if present (`.claude/skills/dev-build-emdash/test/content-update.test.ts` if it exists; it does — run it, `bun test --isolate`).

## Boundaries

- Tests are locked. The red/green targets above are the contract. Mismatch = report with evidence.
- Do not weaken the existing refusal guards or the checked-delete behavior from round 2.
- Do not change publish semantics beyond the success-flag gating. The `publishSucceeded` reset inside the undo (round 1 shape) may already exist — read before writing.
- `content-update.ts` `authedJson` messages: preserve the message text shape exactly apart from the redact/clip ordering — other tests assert on message formats.
