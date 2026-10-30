# Sub-brief 1: serveStatic compression negotiation (unit U1)

## 1. Goal

Make `serveStatic` negotiate Brotli/gzip on compressible text responses per plan
decisions D1–D5 and D12, so the Lighthouse floor gate measures delivered size like
the deployed site.

## 2. Acceptance criteria

Done-criterion 1 (from the leaf brief): `serveStatic` returns Brotli-encoded bytes
that decode to the exact file for each of html, css, js, mjs, json, svg, xml, txt
and vtt files requested offering `br`; gzip for a request offering only `gzip`;
identity for a request offering neither; each compressible-eligible response
carries `vary: accept-encoding`; a png, an mp4, a range request on a text file,
and a text body under 50 bytes stay identity bytes; an HTML transform's output is
what gets compressed. The header comment states the negotiation.

The committed tests in `.claude/skills/_shared/libraries/static-http.test.ts`
prove the criterion. You write and edit no test; a test that stays red once your
code is correct is a mismatch, not your fix.

## 3. Read-first list

- `.claude/skills/_shared/libraries/static-http.mjs` — the file you edit; only file you own.
- `.claude/skills/_shared/libraries/static-http.test.ts` — the committed proof; read every new case (the three tests at the bottom and the `rawRequest` helper).
- `integrations/lens/mockup-types.ts` — the imported MIME table; `.xml` and `.txt` are absent, hence extension keying.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/static-http.mjs` only. No prerequisite units.
Shared test resource: none.

Changes:

- Add module constants `COMPRESSIBLE_EXTENSIONS` (a `Set` of `.html .css .js .mjs
  .json .svg .xml .txt .vtt`) and `COMPRESS_MIN_BYTES = 50`.
- Add an `accepts(header, name)` helper: tokenize `header` on `,`, trim, lowercase;
  a token equal to `name` or `*` with `q` absent or `> 0` counts as an offer;
  `q=0` refuses; a non-string header offers nothing.
- In the request handler's 200 path (after the range branch returns):
  compute `body` once — `transform(bytes.toString('utf8'))` when `ext === '.html'`
  and `transform !== null`, else `bytes`.
  When `ext` is in `COMPRESSIBLE_EXTENSIONS` and `Buffer.byteLength(body) >= 50`:
  set `vary: accept-encoding` on the headers (always, including the identity arm);
  read `req.headers['accept-encoding']`; `br` offered → `content-encoding: br`
  (Brotli quality 5 via `brotliCompressSync` with
  `{ params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 } }`), else `gzip` offered
  → `content-encoding: gzip`, else identity.
  Set `content-length` to the emitted byte length and `res.end` the encoded (or
  plain) body. Import `brotliCompressSync`, `gzipSync`, `constants as zlibConstants`
  from `node:zlib`.
- Update the file's header comment to state the negotiation (compressible
  extensions, 50-byte floor on the post-transform body, br then gzip then
  identity, `vary` on eligible responses, range and other types identity).

Do not touch the range branch, the 403/404 paths, `resolveStaticFile`, or the
MIME import; `.xml`/`.txt` keep `application/octet-stream`.

## 5. Do-not, reasons and exceptions

- Do not edit `static-http.test.ts` or any test: tests are committed proof owned by A; a red or wrong expectation is a mismatch return, never a worker fix.
- Do not compress inside the 206/416 range branch: range responses must stay identity slices; the tests assert `content-encoding` absent on a range request offering `br`.
- Do not compress based on MIME type: `.xml`/`.txt` must compress while keeping `octet-stream`; keying on MIME would fail them and silently spare other text types.
- Do not add options, config, or a minimum-size escape hatch: the brief locks always-on negotiation for compressible responses.
- Do not run `akrogon verify` or test files other than the one in section 7.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.

1. Edit `static-http.mjs` per section 4.
2. `bun install --frozen-lockfile --backend=copyfile` in your worktree if `node_modules` is absent.
3. Run the section-7 command through `akrogon run-check`; all 11 tests must pass.
4. Commit your change on the detached HEAD with a `feat(lighthouse-floor-delivery):`-style message; no `Test-Change` trailer (you changed no test-matched file).

## 7. Commands

```
akrogon run-check --name u1-static-http -- bun test --isolate ./.claude/skills/_shared/libraries/static-http.test.ts
```

## 8. Done-when, evidence and report

All 11 tests in `static-http.test.ts` pass; the header comment states the
negotiation; the diff touches only `static-http.mjs`. Report the commit ID and
cite the `check u1-static-http: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
