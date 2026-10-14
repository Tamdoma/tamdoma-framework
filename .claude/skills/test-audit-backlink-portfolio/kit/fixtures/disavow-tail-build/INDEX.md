# Disavow Tail Build Fixtures

These fixtures define the regression cases for `scripts/build-disavow.ts`. Each case materializes a synthesized run folder in a tmpdir, invokes the real builder over `bun`, and asserts on the written files and manifest fields. Contract cases about the subroutine docs are checked by `check_docs` in `scripts/verify-disavow-tail-build-fixtures.py`.

| case | fixture | coverage |
|---|---|---|
| `01-per-domain` | `01-per-domain/fixture.json` | Two-detector consensus gate on exact hosts, [15] high+critical pooling, sponsored/UGC stricter corroboration, competitor-scope exclusion, single-detector withholding, reason labels, `flagged_hosts`. |
| `02-tld-aggressive` | `02-tld-aggressive/fixture.json` | TLD review candidates render comment-only, no `domain:{tld}` token, kept out of `disavow.txt` and cumulative; `adopted: false` renders no TLD section. |
| `03-cumulative-dedup` | `03-cumulative-dedup/fixture.json` | Fixed-place prior list carried verbatim, first-seen rendered-line preservation, dedup by normalized key, header counts. |
| `04-prior-override` | `04-prior-override/fixture.json` | Fixed-place prior list validation, manifest audit trail, protected-host prior conflict halt. |
| `05-failure-modes` | `05-failure-modes/fixture.json` | Missing rules, malformed rules YAML, malformed fixed-place prior, per-URL length limit, cumulative byte limit, malformed marks file. |
| `06-banner-limits` | `06-banner-limits/fixture.json` | Non-justified banner on all three files; oversized fixed-place prior drives the cumulative line-limit halt with no truncation. |
| `07-empty-tail` | `07-empty-tail/fixture.json` | Empty candidate tail renders header-only and non-blocking, empty `flagged_hosts`. |
| `08-marks-and-protected` | `08-marks-and-protected/fixture.json` | Legit-content marks render review comments only; protected hosts excluded with recorded reason. |
| `09-fixed-place-prior` | `09-fixed-place-prior/fixture.json` | Builder reads the fixed per-site place `seo/<site>/disavow/`; prior lines carry verbatim, header names status/source, sibling run folders ignored. |
| `10-prior-statuses` | `10-prior-statuses/fixture.json` | `draft-not-submitted` header label, recorded `none` baseline, `prior-meta-malformed` halts. |

Prior-run *discovery* is owned by leaf `prior-disavow-lookup`: the builder derives `seo/<site>/disavow/` from the manifest path itself; `--prior-file` is deleted.
