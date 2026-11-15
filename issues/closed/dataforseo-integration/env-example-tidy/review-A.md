# Review A: env-example-tidy

check.review, slot A. Base `41db52824ac07215c3cc8eaee97cb88af9bfc85f`,
reviewed head `2efa39d6965b699b29edac8ebcfef7cf983e2f22`.
Diff: `.env.example` only (+95/-76). No test files, no AREA.md, no doc surface.

## Evidence

- `akrogon verify` on `2efa39d696`: green (receipt in implement pass).
- `envtidy-structure-new2` (run-check): exit 0, `structure ok` — 13 sections in
  locked order, 4-line top note, EMDASH_TOKEN comment, DataForSEO verbatim,
  removal list absent, <100 cols, single blanks.
- `envtidy-keys-eq`: exit 0, key lists equal (28 keys).
- `envtidy-validator-new`: exit 0.
- `envtidy-literals-new`: 7 MISSING all removal-list items (config paths,
  `photo-generate.ts`, secret-env heading path); 3 ADDED intentional
  (guide pointer x2, `platform.openai.com`).
- Ledger read against both files: every base fact mapped; no kept fact lost.

## Docs

No `AREA.md` in the diff; no documented behavior changed (no code reads
`.env.example` comments — replay-consumer.ts:290-292).

## Test-Change trailers

None required: no commit in `41db52824a..HEAD` touches a `src/test-files.ts`-matched path.

## Count audit

No covered operations; no paid launches; grants[] empty.

## Findings

### Fix

F1 — Multi-line comments wrap mid-sentence instead of at the permitted break
points. Design 2a locks "break after the colon or between sentences, never
inside a path." Seven comment blocks break mid-phrase:

- L27-28 sender domain: "Cloudflare Email | Sending"
- L63-64 Lens partner: "ensure-* | provisioning commands"
- L72-73 Portal partner: "create-info-request | and list-modules"
- L79-80 Formspark token: "forms:read, | forms:write"
- L87-88 Botpoison: "secret key | is pasted"
- L108-110 PageSpeed: "Chrome UX | Report API", "collect" for | lab and field"
- L129-130 OpenAI: "network photo | gate"

Source: operator-approved design 2a comment-shape drawing and rule (the leaf's
entire contract is this file's format). Consequence today: the file deviates
from the locked comment shape; a reviewer reading 2a literally flags it, and
the tidy re-introduces the inconsistency it exists to remove. Hits done-criterion
1's "one comment shape" via design 2a's locked break rule. Repair is a rewrap:
break after the colon or at sentence boundaries; reword where a single sentence
exceeds 100 cols before the colon (OpenAI first sentence).

### Nits

None.

## Verdict

`fix` — F1.
