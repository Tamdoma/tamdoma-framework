# 2026-09-23: CLI dir-arg existsSync passes a file

## Case

`check-font-delivery.ts --dir <path>` guards with `existsSync(dir)` only. A path that exists but is a file passes the guard, then `readdirSync(dir)` throws an uncaught `ENOTDIR` stack instead of a usage error.

## Evidence

client-font-delivery review-A nit N1, head `621b9c025e6c5d5ff0b9276fd60a40ad0cf12cef`: the guard at the `--dir` branch checks `existsSync` and `checkDir` calls `readdirSync(dir, { withFileTypes: true })` unguarded.

## Learning

A CLI gate that takes a directory argument must check `statSync(p).isDirectory()`, not `existsSync`. `existsSync` answers "does it exist", not "is it the kind the next call needs". Applies to every `_shared/scripts` CLI that walks or reads a `--dir`.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/962
