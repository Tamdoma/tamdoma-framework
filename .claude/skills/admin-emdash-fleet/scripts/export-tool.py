import argparse
import json
import re
import sqlite3
import sys
from pathlib import Path

LEADING_COMMENTS = re.compile(r"\s*(?:--[^\n]*(?:\n|$)|/\*.*?\*/)", re.S)

# Bucket order is the load order: PRAGMA, tables, rows, then indexes and triggers.
BUCKETS = [
    re.compile(r"PRAGMA\b", re.I),
    re.compile(r"CREATE\s+(?:VIRTUAL\s+)?TABLE\b", re.I),
    re.compile(r"INSERT\b", re.I),
    re.compile(r"CREATE\s+(?:UNIQUE\s+)?INDEX\b|CREATE\s+TRIGGER\b", re.I),
]


def fail(message):
    sys.exit(message)


def split_statements(text):
    """The one statement splitter: reorder, check, media-keys and sorted-equal all use it."""
    statements = []
    start = 0
    position = text.find(";")
    while position != -1:
        if sqlite3.complete_statement(text[start : position + 1]):
            statements.append(text[start : position + 1].strip())
            start = position + 1
        position = text.find(";", position + 1)
    if text[start:].strip():
        fail("incomplete statement at end of file: " + body(text[start:])[:40])
    return statements


def body(statement):
    while True:
        match = LEADING_COMMENTS.match(statement)
        if match is None:
            return statement.lstrip()
        statement = statement[match.end() :]


def bucket(statement):
    for index, pattern in enumerate(BUCKETS):
        if pattern.match(body(statement)):
            return index
    fail("statement fits no bucket: " + body(statement)[:40])


def read_statements(path):
    return split_statements(Path(path).read_text(encoding="utf-8"))


def load(path, enforce_foreign_keys):
    connection = sqlite3.connect(":memory:", isolation_level=None)
    if enforce_foreign_keys:
        connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("BEGIN")
    for statement in read_statements(path):
        try:
            connection.execute(statement)
        except sqlite3.Error as error:
            fail("load failed: " + str(error) + " at: " + body(statement)[:40])
    return connection


def media_keys(args):
    rows = load(args.sql, False).execute("SELECT storage_key, content_hash FROM media ORDER BY id").fetchall()
    print(json.dumps([{"storage_key": key, "content_hash": digest} for key, digest in rows]))


def reorder(args):
    statements = read_statements(args.raw)
    ordered = sorted(statements, key=bucket)
    Path(args.out).write_text("\n".join(ordered) + "\n", encoding="utf-8")


def check(args):
    connection = load(args.sql, True)
    try:
        connection.execute("COMMIT")
    except sqlite3.Error as error:
        fail("commit failed: " + str(error))
    violations = connection.execute("PRAGMA foreign_key_check").fetchall()
    if violations:
        fail("foreign_key_check found " + str(len(violations)) + " violations, tables: " + ", ".join(sorted({row[0] for row in violations})))
    integrity = connection.execute("PRAGMA integrity_check").fetchall()
    if integrity != [("ok",)]:
        fail("integrity_check failed: " + str(integrity))


CREATE_FLAG = re.compile(r"^(\s*CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX|TRIGGER|VIRTUAL\s+TABLE))\s+IF\s+NOT\s+EXISTS\s+", re.I)


def canonical(statement):
    """sqlite_master's own form: no IF NOT EXISTS flag and no whitespace before the semicolon."""
    text = body(statement)
    if text.endswith(";"):
        text = text[:-1].rstrip() + ";"
    return CREATE_FLAG.sub(r"\1 ", text)


def sorted_equal(args):
    a = sorted(canonical(statement) for statement in read_statements(args.a))
    b = sorted(canonical(statement) for statement in read_statements(args.b))
    print("a=" + str(len(a)) + " b=" + str(len(b)))
    if a != b:
        fail("statement lists differ, differing positions: " + str(sum(x != y for x, y in zip(a, b)) + abs(len(a) - len(b))))


def main():
    parser = argparse.ArgumentParser(description="D1 export helper")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("media-keys").add_argument("sql")
    reorder_parser = commands.add_parser("reorder")
    reorder_parser.add_argument("raw")
    reorder_parser.add_argument("out")
    commands.add_parser("check").add_argument("sql")
    equal_parser = commands.add_parser("sorted-equal")
    equal_parser.add_argument("a")
    equal_parser.add_argument("b")
    args = parser.parse_args()
    {"media-keys": media_keys, "reorder": reorder, "check": check, "sorted-equal": sorted_equal}[args.command](args)


if __name__ == "__main__":
    main()
