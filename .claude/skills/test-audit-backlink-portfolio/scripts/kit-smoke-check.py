import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1] / "kit"

def fail(msg):
    print(msg)
    sys.exit(1)

def frontmatter(text, path):
    if not text.startswith("---\n"): fail(f"missing frontmatter: {path}")
    end = text.find("\n---\n", 4)
    if end < 0: fail(f"unclosed frontmatter: {path}")
    return yaml.safe_load(text[4:end]) or {}, text[end + 5:]

def section(body, name):
    m = re.search(rf"^## {re.escape(name)}\n(.*?)(?=^## |\Z)", body, re.S | re.M)
    return m.group(1).strip() if m else ""

def rows(index):
    for line in index.splitlines():
        if line.startswith("| ") and not line.startswith("|---") and "citation_key" not in line:
            yield [cell.strip() for cell in line.strip("|").split("|")]

def check_index(folder, key_col, file_col, citation_col):
    index = (ROOT / folder / "INDEX.md").read_text(encoding="utf-8")
    for row in rows(index):
        path = ROOT / folder / row[file_col]
        if not path.exists(): fail(f"missing indexed file: {path}")
        data, body = frontmatter(path.read_text(encoding="utf-8"), path)
        if data.get("citation_key") != row[key_col]: fail(f"citation_key mismatch: {path}")
        if data.get("citation_string") != section(body, "Citation string") or row[citation_col] != data.get("citation_string"):
            fail(f"citation_string mismatch: {path}")
        if not data.get("source_url"): fail(f"missing source_url: {path}")
        if not section(body, "Caveats"): fail(f"empty caveats: {path}")
        for hook in re.findall(r"^- \[(.*?)\] hook_id=([^\s]+)", body, re.M):
            if hook[0] not in {"grounded", "interpretive"}: fail(f"bad hook label: {path}")
            yield hook[1]

hooks = list(check_index("patent-reference", 0, 4, 3))
list(check_index("data-studies", 0, 5, 4))
if len(hooks) != len(set(hooks)): fail("duplicate hook_id")
root = (ROOT / "INDEX.md").read_text(encoding="utf-8")
root_rows = [row[0] for row in rows(root)]
root_citation_rows = [
    key for key in root_rows
    if key.startswith("us-") or (key.startswith("ahrefs-") and key != "ahrefs-signal-reference")
]
if "| citation_key " in root or root_citation_rows:
    fail("root index duplicates resolver rows")
print("kit smoke check passed")
