# 2026-09-14: bun spyOn intercepts fs calls cross-module

## Case

`browser-policy-scan` (muse-audit-fixes): `default-browser-policy.test.ts` needed to prove each scan root is walked once and to snapshot the ordered scanned-file list without exporting internals.

## Evidence

Direct assignment `fs.readdirSync = ...` throws `TypeError: Attempted to assign to readonly property` under Bun 1.4 ESM (`import * as fs from 'fs'`). `spyOn(fs, 'readdirSync')` from `bun:test` succeeds and intercepts calls made inside the module under test — verified: a spy installed in the test file counted `readdirSync` calls issued by `default-browser-policy.ts`, and `spyOn(fs, 'readFileSync')` captured the ordered read list. Restore with `spy.mockRestore()` in `finally`.

## Learning

For fs-call assertions in Bun tests, use `spyOn(fs, '<method>')` from `bun:test` — it patches the shared namespace binding so the module under test sees the spy; plain assignment to the ESM namespace is read-only and throws.
