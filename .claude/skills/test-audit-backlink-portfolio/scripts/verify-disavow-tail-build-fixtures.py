#!/usr/bin/env python3
"""Disavow builder fixture verification (leaf disavow-evidence-scope).

Each case under kit/fixtures/disavow-tail-build/ describes a synthesized run
folder (links, Ahrefs grades, marks, justification, protected domains, an
optional prior file, an optional rules mutation). This verifier materializes
the run in a tmpdir, executes the real builder
`scripts/build-disavow.ts --manifest <path>` via bun, and applies the case's
expected assertions to the written files and manifest fields.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
ROOT = SKILL_ROOT / "kit" / "fixtures" / "disavow-tail-build"
BUILDER = SKILL_ROOT / "scripts" / "build-disavow.ts"
RULES = SKILL_ROOT / "kit" / "disavow-rules" / "rules-adopted.yaml"
SITE = "fixture-target.test"
RUN_ID = "2026-10-20T00-00-00Z"
TOKENS = {
    "domain_tokens": [SITE, f"www.{SITE}"],
    "brand_tokens": ["Fixture Target"],
    "location_tokens": ["Metropolis"],
    "service_tokens": ["furnace repair", "hvac service"],
    "competitor_domain_tokens": [],
    "body_scrape_sentinels": ["fixture sentinel phrase"],
    "cluster_taxonomy": {},
}

BACKLINK_HEADER = (
    "url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,"
    "first_seen_link,last_visited,is_dofollow"
)


class CaseFailure(Exception):
    pass


def fail(message: str) -> None:
    raise CaseFailure(message)


def upload_lines(text: str) -> list[str]:
    return [line for line in text.splitlines() if line.strip() and not line.startswith("#")]


def materialize(case_dir: Path, spec: dict) -> tuple[Path, Path]:
    run_root = case_dir / "seo" / SITE / "backlink-pulls" / RUN_ID
    (run_root / "raw").mkdir(parents=True)
    (run_root / "analysis").mkdir(parents=True)

    manifest = {
        "run_id": RUN_ID,
        "site_slug": SITE,
        "target_url": f"https://{SITE}/",
        "pulled_at": "2026-10-20T00:00:00Z",
        "input_source": "user-csv",
        "toxicity_window_days": spec.get("toxicity_window_days", 90),
        "disavow_justification": spec.get(
            "justification",
            {"status": "justified", "evidence": "manual-action", "notes": "", "recorded_at": "2026-10-20T00:00:00Z"},
        ),
        "target_site_tokens": TOKENS,
    }
    if "protected_domains" in spec:
        manifest["protected_domains"] = spec["protected_domains"]
    (run_root / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    (run_root / "raw" / "anchors.csv").write_text(
        "anchor,links_to_target,refdomains,refpages\n", encoding="utf-8"
    )
    links = spec.get("links", [])
    refdomains = spec.get("referring_domains") or [link["host"] for link in links]
    (run_root / "raw" / "referring-domains.csv").write_text(
        "domain,domain_rating,links_to_target,first_seen,last_seen\n"
        + "".join(f"{d},30,1,2026-10-01T00:00:00Z,2026-10-10T00:00:00Z\n" for d in refdomains),
        encoding="utf-8",
    )
    rows = []
    for link in links:
        rows.append(
            ",".join(
                [
                    f"https://{link['host']}/post",
                    link.get("target", f"https://{SITE}/"),
                    link["anchor"],
                    link.get("link_type", "text"),
                    "30",
                    "5",
                    link.get("first_seen", "2026-10-01T00:00:00Z"),
                    "2026-10-10T00:00:00Z",
                    "true",
                ]
            )
        )
    (run_root / "raw" / "backlinks.csv").write_text(
        BACKLINK_HEADER + "\n" + "\n".join(rows) + "\n", encoding="utf-8"
    )

    findings = []
    for i, grade in enumerate(spec.get("grades", [])):
        findings.append(
            {
                "detector_id": "ahrefs-spam-signals",
                "link_id": f"link-{i}",
                "grade": grade["grade"],
                "scope": grade.get("scope", "target"),
                "rule_hits": [
                    {
                        "rule_id": f"{grade['grade']}-fixture-rule",
                        "citation_chain": ["ahrefs-is-spam-field"],
                        "matched_signals": {"is_spam": grade.get("is_spam", True)},
                    }
                ],
                "link_summary": {
                    "source_url": f"https://{grade['host']}/post",
                    "target_url": f"https://{SITE}/",
                    "anchor_text": "",
                    "link_type": grade.get("link_type", "dofollow"),
                },
            }
        )
    (run_root / "analysis" / "link-grades.json").write_text(
        json.dumps({"findings": findings, "summaries": []}, indent=2) + "\n", encoding="utf-8"
    )
    if "source_topicality" in spec:
        (run_root / "analysis" / "source-topicality-findings.json").write_text(
            json.dumps(spec["source_topicality"]) + "\n", encoding="utf-8"
        )
    if "marks" in spec:
        (run_root / "analysis" / "disavow-legit-marks.json").write_text(
            json.dumps(spec["marks"]) + "\n", encoding="utf-8"
        )

    # Fixed per-site place seo/<site>/disavow/ (sibling of backlink-pulls/).
    # `prior_place` seeds it: meta dict -> prior.yaml, meta_raw -> verbatim yaml,
    # lines list -> prior.txt, lines null -> no prior.txt. `decoy_run` plants a
    # sibling run folder with its own disavow.txt the builder must ignore.
    place = case_dir / "seo" / SITE / "disavow"
    if "prior_place" in spec:
        prior_place = spec["prior_place"]
        place.mkdir(parents=True)
        if "meta_raw" in prior_place:
            (place / "prior.yaml").write_text(prior_place["meta_raw"], encoding="utf-8")
        elif "meta" in prior_place:
            meta = prior_place["meta"]
            (place / "prior.yaml").write_text(
                f"status: {meta['status']}\nsource: {json.dumps(meta['source'])}\ndate: {meta['date']}\n",
                encoding="utf-8",
            )
        if prior_place.get("lines") is not None:
            (place / "prior.txt").write_text("\n".join(prior_place["lines"]) + "\n", encoding="utf-8")
    if "decoy_run" in spec:
        decoy = case_dir / "seo" / SITE / "backlink-pulls" / "2027-01-01T00-00-00Z"
        decoy.mkdir(parents=True)
        (decoy / "disavow.txt").write_text("\n".join(spec["decoy_run"]) + "\n", encoding="utf-8")

    args = ["bun", str(BUILDER), "--manifest", str(run_root / "manifest.json")]
    prior_path = case_dir / "prior-disavow.txt"
    prior_written = False
    if "prior" in spec:
        prior_path.write_text("\n".join(spec["prior"]) + "\n", encoding="utf-8")
        prior_written = True
    if spec.get("prior_url_chars"):
        prior_path.write_text("https://" + "a" * spec["prior_url_chars"] + ".test/x\n", encoding="utf-8")
        prior_written = True
    if spec.get("prior_comment_lines"):
        prior_path.write_text("#\n" * spec["prior_comment_lines"], encoding="utf-8")
        prior_written = True
    if spec.get("prior_padded_lines"):
        prior_path.write_text(("# " + "x" * 210 + "\n") * spec["prior_padded_lines"], encoding="utf-8")
        prior_written = True
    if prior_written:
        args += ["--prior-file", str(prior_path)]
    rules_path = RULES
    if "rules_content" in spec:
        rules_path = case_dir / "rules.yaml"
        rules_path.write_text(spec["rules_content"], encoding="utf-8")
    elif "rules_mutation" in spec:
        rules_text = RULES.read_text(encoding="utf-8")
        for find, replace in spec["rules_mutation"].items():
            rules_text = rules_text.replace(find, replace)
        rules_path = case_dir / "rules-mutated.yaml"
        rules_path.write_text(rules_text, encoding="utf-8")
    if spec.get("rules_missing"):
        rules_path = case_dir / "absent-rules.yaml"
    if rules_path != RULES:
        args += ["--rules-path", str(rules_path)]
    return run_root, args


def check_expected(case_id: str, expected: dict, proc: subprocess.CompletedProcess[str], tmp: str) -> None:
    run_root = Path(tmp) / "seo" / SITE / "backlink-pulls" / RUN_ID
    stderr = proc.stderr + proc.stdout
    if "halt" in expected:
        if proc.returncode == 0:
            fail("expected a halt but the builder exited 0")
        if expected["halt"] not in stderr:
            fail(f"expected halt {expected['halt']!r}, got: {stderr.strip()[:200]}")
        return
    if proc.returncode != 0:
        fail(f"builder exited {proc.returncode}: {stderr.strip()[:300]}")

    outputs = {
        "disavow_txt": run_root / "disavow.txt",
        "disavow_tld_aggressive": run_root / "disavow-tld-aggressive.txt",
        "disavow_cumulative": run_root / "disavow-cumulative.txt",
    }
    texts = {}
    for key, path in outputs.items():
        if expected.get("files_header_only") and not path.exists():
            fail(f"missing output {path.name}")
        texts[key] = path.read_text(encoding="utf-8") if path.exists() else ""

    for key, needles in expected.get("contains", {}).items():
        for needle in needles:
            if needle not in texts.get(key, ""):
                fail(f"{key} missing {needle!r}")
    for key, needles in expected.get("excludes", {}).items():
        for needle in needles:
            if needle in texts.get(key, ""):
                fail(f"{key} unexpectedly contains {needle!r}")
    for key in expected.get("comments_only", []):
        lines = upload_lines(texts.get(key, ""))
        if lines:
            fail(f"{key} holds uploadable lines: {lines[:3]}")
    for occurrence in expected.get("occurrences", []):
        count = texts.get(occurrence["file"], "").count(occurrence["needle"])
        if count != occurrence["count"]:
            fail(f"{occurrence['file']} holds {count}x {occurrence['needle']!r}, expected {occurrence['count']}")
    if expected.get("files_header_only"):
        for key, text in texts.items():
            if upload_lines(text):
                fail(f"{key} expected header-only, found upload lines")

    manifest = json.loads((run_root / "manifest.json").read_text(encoding="utf-8"))
    for dotted, value in expected.get("manifest_equals", {}).items():
        node = manifest
        for part in dotted.split("."):
            node = node[part]
        if node != value:
            fail(f"manifest {dotted} == {node!r}, expected {value!r}")
    for dotted, items in expected.get("manifest_contains", {}).items():
        node = manifest
        for part in dotted.split("."):
            node = node[part]
        for item in items:
            if item not in json.dumps(node):
                fail(f"manifest {dotted} missing {item!r}")
    for dotted, value in expected.get("manifest_not_equals", {}).items():
        node = manifest
        for part in dotted.split("."):
            node = node[part]
        if node == value:
            fail(f"manifest {dotted} == {value!r}, expected a different value")
    if "flagged_hosts" in expected:
        summary = manifest.get("toxicity_summary", {})
        hosts = summary.get("flagged_hosts")
        if hosts != sorted(expected["flagged_hosts"]):
            fail(f"flagged_hosts == {hosts}, expected {sorted(expected['flagged_hosts'])}")


def check_docs() -> None:
    tail_path = SKILL_ROOT / "subroutines" / "analysis" / "disavow-tail-build.md"
    tiering_path = SKILL_ROOT / "subroutines" / "analysis" / "toxicity-tiering.md"
    # Mirrored partial trees (fixture-runner aggregation tests) carry no
    # subroutine docs; the contract check applies to a complete skill tree.
    if not tail_path.exists() or not tiering_path.exists():
        return
    tail = tail_path.read_text(encoding="utf-8")
    tiering = tiering_path.read_text(encoding="utf-8")
    for name, body in (("disavow-tail-build.md", tail), ("toxicity-tiering.md", tiering)):
        if "build-disavow.ts" not in body:
            fail(f"{name} does not invoke the deterministic builder")
    if "disavow-legit-marks.json" not in tail:
        fail("disavow-tail-build.md missing the legit-marks file contract")
    if "source-topicality-findings.json" not in tail:
        fail("disavow-tail-build.md missing the persisted source-topicality input")
    for deleted in ("Collapse observations by root domain", "prior-run-ambiguous", "two-level suffix"):
        if deleted in tail:
            fail(f"disavow-tail-build.md still carries deleted procedure text: {deleted!r}")
        if deleted in tiering:
            fail(f"toxicity-tiering.md still carries deleted procedure text: {deleted!r}")
    # prior-disavow-lookup: the fixed place, the single-question contract and
    # the review copy are pinned by doc tokens; --prior-file is deleted so the
    # builder's only prior source is the derived per-site place.
    if "resolve-prior-disavow.ts" not in tail or "record-prior-list.ts" not in tail:
        fail("disavow-tail-build.md missing the fixed-place resolve/record contract")
    if "--prior-file" in tail:
        fail("disavow-tail-build.md still names --prior-file")
    review_path = SKILL_ROOT / "subroutines" / "phases" / "whole-skill-review.md"
    if review_path.exists():
        review = review_path.read_text(encoding="utf-8")
        if "record-prior-upload.ts" not in review or "uploaded" not in review:
            fail("whole-skill-review.md missing the upload-confirmation record contract")
    builder_text = BUILDER.read_text(encoding="utf-8")
    if "--prior-file" in builder_text:
        fail("build-disavow.ts still accepts --prior-file")
    # Discovery guard: no directory listing may reach for backlink-pulls run
    # folders (readdirSync on the spam-signals kit dir is legitimate).
    for line in builder_text.splitlines():
        if "readdir" in line and "backlink-pulls" in line:
            fail(f"build-disavow.ts still scans run folders: {line.strip()!r}")


def main() -> int:
    if not (ROOT / "INDEX.md").exists():
        print("FAIL fixture-set: missing disavow fixture index", file=sys.stderr)
        return 1
    failures = 0
    index = (ROOT / "INDEX.md").read_text(encoding="utf-8")
    case_ids = re.findall(r"`(\d\d-[a-z0-9-]+)`", index)
    try:
        check_docs()
    except CaseFailure as error:
        failures += 1
        print(f"FAIL docs: {error}", file=sys.stderr)
    for case_id in case_ids:
        fixture_path = ROOT / case_id / "fixture.json"
        try:
            if not fixture_path.exists():
                fail(f"missing fixture: {fixture_path}")
            spec = json.loads(fixture_path.read_text(encoding="utf-8"))
            if spec.get("case_id") != case_id:
                fail(f"case_id mismatch: {fixture_path}")
            subcases = spec.get("subcases") or [{"run": spec, "expected": spec.get("expected", {})}]
            for i, sub in enumerate(subcases):
                run_spec = {**spec, **sub.get("run", {})}
                with tempfile.TemporaryDirectory(prefix=f"disavow-{case_id}-{i}-") as tmp:
                    run_root, args = materialize(Path(tmp), run_spec)
                    proc = subprocess.run(args, capture_output=True, text=True, cwd=tmp)
                    check_expected(case_id, sub.get("expected", {}), proc, tmp)
        except CaseFailure as error:
            failures += 1
            print(f"FAIL {case_id}: {error}", file=sys.stderr)
    if failures:
        print(f"disavow-tail-build fixture verification failed: {failures} case(s)", file=sys.stderr)
        return 1
    print("disavow-tail-build fixtures verified")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
