#!/usr/bin/env python3
"""One-shot fixture writer: copy of Robert's current technical pack with the
host replaced. Committed output is findings.json in this directory; rerun for
inspection only. Source file is read-only and lives outside the repo."""

import json
import sys
from pathlib import Path

SOURCE = Path(
    "/home/ivan/Work/mutual/United Comfort Group/Robert B Payne"
    "/.spec/shared/deliverables/seo/technical-seo-audit/robertbpayne-com/findings.json"
)
OUT = Path(__file__).resolve().parent / "findings.json"

# Domain first, then the slug form; longer keys first so the substring order
# never leaves a half-renamed token.
REPLACEMENTS = (
    ("robertbpayne.com", "fixture-heating.test"),
    ("robertbpayne-com", "fixture-heating-test"),
    ("robertbpayne", "fixture-heating"),
)


def main() -> int:
    if not SOURCE.exists():
        print(f"FAIL: source pack missing: {SOURCE}", file=sys.stderr)
        return 1
    text = SOURCE.read_text(encoding="utf-8")
    scrubbed = text
    for old, new in REPLACEMENTS:
        scrubbed = scrubbed.replace(old, new)
    data = json.loads(scrubbed)
    if "robertbpayne" in scrubbed:
        print("FAIL: residual robertbpayne token survives scrub", file=sys.stderr)
        return 1
    if "page_inventory" in data:
        print("FAIL: source gained a page_inventory; the no-inventory fixture must be rebuilt", file=sys.stderr)
        return 1
    if not isinstance(data.get("findings"), list) or len(data["findings"]) == 0:
        print("FAIL: source findings list missing or empty", file=sys.stderr)
        return 1
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {OUT} ({len(data['findings'])} findings, host fixture-heating.test)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
