#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any


SKILL_ROOT = Path(__file__).resolve().parents[1]
FIXTURE_ROOT = SKILL_ROOT / "kit" / "fixtures" / "validation"
SOURCE_SUBROUTINE = SKILL_ROOT / "subroutines" / "validation" / "source-citation-check.md"
HUMANIZER_RULE_ROOT = SKILL_ROOT.parent / "_shared" / "libraries" / "humanizer-contract" / "rules"
PASS2_STABILITY = FIXTURE_ROOT / "anti-ai-smell" / "pass-2-stability.json"
PASS2_HALT_MESSAGE = "HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output"
REQUIRED_HALT_FIXTURES = {
    "01-clean-both-reports",
    "10-pass-2-elegant-variation",
    "11-pass-2-flat-rhythm",
    "12-pass-2-trailing-ing",
    "13-pass-2-low-severity-only",
}
REQUIRED_LINK_GRADE_FIXTURES = {
    "grade-clean",
    "grade-critical-corroborated",
    "grade-is-spam-uncorroborated",
    "grade-sponsored-not-overflagged",
    "grade-ungraded",
    "disavow-requires-two-signals",
}


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(read_text(path))


def source_block(text: str, marker: str) -> str:
    tail = text.split(marker, 1)[1]
    return tail.split("```text", 1)[1].split("```", 1)[0]


def source_lines(marker: str) -> list[str]:
    return [line.strip() for line in source_block(read_text(SOURCE_SUBROUTINE), marker).splitlines() if line.strip()]


def parse_frontmatter(text: str) -> dict[str, str]:
    block = text.split("---", 2)[1]
    values: dict[str, str] = {}
    for line in block.splitlines():
        if ":" in line and not line.startswith("  "):
            key, value = line.split(":", 1)
            values[key.strip()] = value.strip()
    return values


def detection_section(text: str) -> str:
    return text.split("## Detection list", 1)[1].split("## Threshold derivation", 1)[0]


def terms_from_detection_list(rule_path: Path) -> list[str]:
    section = detection_section(read_text(rule_path))
    terms: list[str] = []
    for block in re.findall(r"```text\n(.*?)```", section, flags=re.S):
        for term in re.split(r",", block.replace("\n", " ")):
            value = term.strip().lower()
            if value:
                terms.append(value)
    inline_section = re.sub(r"```text\n.*?```", "", section, flags=re.S)
    terms.extend(term.lower() for term in re.findall(r"`([^`]+)`", inline_section))
    expanded: list[str] = []
    for term in terms:
        if "/" in term and not term.startswith("http"):
            expanded.extend(part.strip() for part in term.split("/") if part.strip())
        else:
            expanded.append(term)
    unique: list[str] = []
    for term in expanded:
        if len(term) < 3 or term in {"blader", "humanizer"}:
            continue
        if term not in unique:
            unique.append(term)
    return unique


def load_humanizer_rules() -> dict[str, dict[str, Any]]:
    rules: dict[str, dict[str, Any]] = {}
    for rule_path in HUMANIZER_RULE_ROOT.glob("*.md"):
        metadata = parse_frontmatter(read_text(rule_path))
        if metadata.get("binds_to_pass") != "1":
            continue
        rule_id = metadata["rule_id"]
        terms = terms_from_detection_list(rule_path)
        if not terms:
            raise AssertionError(f"{rule_path}: pass-1 rule has no loaded detection terms")
        rules[rule_id] = {"severity": metadata["severity"], "terms": terms}
    required = {"chatbot-artifacts", "knowledge-cutoff", "em-dash", "banned-words", "promotional-tone", "vague-attribution"}
    missing = required - set(rules)
    if missing:
        raise AssertionError(f"missing required live humanizer rules: {sorted(missing)}")
    return rules


HUMANIZER_RULES = load_humanizer_rules()
FOLKLORE_STRINGS = source_lines("Reject these folklore strings anywhere in either report:")
PERCENTAGE_KEYWORDS = source_lines("Reject unsupported target or benchmark ranges matching a percentage interval within 12 words of any of:")
PLACEHOLDERS = source_lines("Still hard-reject these strings if they leak into a report:")
PERCENTAGE_RANGE = re.compile(r"\b\d{1,3}\s*[-\u2013]\s*\d{1,3}\s*%")
if not FOLKLORE_STRINGS or not PERCENTAGE_KEYWORDS or not PLACEHOLDERS:
    raise AssertionError("source-citation-check hard-reject lists did not load from the subroutine")


def load_index_keys(index_path: Path) -> set[str]:
    if not index_path.exists():
        return set()
    keys: set[str] = set()
    for line in read_text(index_path).splitlines():
        if not line.startswith("|") or line.startswith("|---"):
            continue
        cells = [cell.strip(" `") for cell in line.strip("|").split("|")]
        if cells and cells[0] != "citation_key":
            keys.add(cells[0])
    return keys


def resolver_keys(case_dir: Path) -> set[str]:
    keys: set[str] = set()
    for index_path in [
        SKILL_ROOT / "kit" / "patent-reference" / "INDEX.md",
        SKILL_ROOT / "kit" / "data-studies" / "INDEX.md",
        SKILL_ROOT / "kit" / "disavow-rules" / "INDEX.md",
    ]:
        keys.update(load_index_keys(index_path))
    for index_path in case_dir.glob("mock-kits/*/INDEX.md"):
        keys.update(load_index_keys(index_path))
    return keys


def citation_key_matches(report: str) -> list[tuple[str, int, str]]:
    matches: list[tuple[str, int, str]] = []
    for line_number, line in enumerate(report.splitlines(), 1):
        for key in re.findall(r"\[([A-Za-z][A-Za-z0-9-]+)\]", line):
            if not re.fullmatch(r"\d+", key):
                matches.append((key, line_number, f"[{key}]"))
    return matches


def literal_matches(report: str, literals: list[str]) -> list[tuple[int, str]]:
    matches: list[tuple[int, str]] = []
    for line_number, line in enumerate(report.splitlines(), 1):
        for literal in literals:
            match = re.search(re.escape(literal), line, flags=re.I)
            if match:
                matches.append((line_number, line[match.start() : match.end()]))
    return matches


def add_failure(failures: list[dict[str, Any]], target_report: str, line: int, case: str, matched_text: str) -> None:
    failures.append({"target_report": target_report, "line": line, "case": case, "matched_text": matched_text})


def source_failures(case_dir: Path) -> list[dict[str, Any]]:
    failures: list[dict[str, Any]] = []
    text_by_report = {
        "report-team.md": read_text(case_dir / "report-team.md"),
        "report-client.md": read_text(case_dir / "report-client.md"),
    }
    known_keys = resolver_keys(case_dir)
    source_scores = {
        str(item.get("spam_score_raw"))
        for item in read_json(case_dir / "input.json").get("link_grade_findings", [])
        if item.get("spam_score_raw") is not None
    }

    for target_report, report in text_by_report.items():
        for line, matched_text in literal_matches(report, FOLKLORE_STRINGS):
            add_failure(failures, target_report, line, "FOLKLORE_PERCENTAGE", matched_text)
        for line_number, line in enumerate(report.splitlines(), 1):
            if any(folklore in line for folklore in FOLKLORE_STRINGS):
                continue
            for match in PERCENTAGE_RANGE.finditer(line):
                window = line[max(0, match.start() - 120) : match.end() + 120].lower()
                if any(keyword.lower() in window for keyword in PERCENTAGE_KEYWORDS):
                    add_failure(failures, target_report, line_number, "UNSUPPORTED_PERCENTAGE_TARGET", match.group(0))
        for line, matched_text in literal_matches(report, PLACEHOLDERS):
            add_failure(failures, target_report, line, "PLACEHOLDER_LEAK", matched_text)
        for line, matched_text in literal_matches(report, HUMANIZER_RULES["vague-attribution"]["terms"]):
            add_failure(failures, target_report, line, "UNSUPPORTED_CLAIM", matched_text)
        for key, line, matched_text in citation_key_matches(report):
            if key not in known_keys:
                add_failure(failures, target_report, line, "MISSING_KEY", matched_text)
        rendered_scores = re.finditer(r"\|\s*(?P<url>https?://[^|]+)\|\s*(?P<score>\d{1,3})\s*\|\s*(?:no source finding|link_grade_findings|sourced)\s*\|", report)
        for match in rendered_scores:
            if match.group("score") not in source_scores:
                line = report[: match.start()].count("\n") + 1
                add_failure(failures, target_report, line, "VENDOR_SIGNAL_UNSUPPORTED", match.group("score"))
    return failures


def disavow_contract_failures(case_dir: Path) -> list[dict[str, Any]]:
    data = read_json(case_dir / "input.json")
    outputs = data.get("disavow_outputs", {})
    summary = data.get("disavow_summary", {})
    if not outputs and not summary:
        return []

    failures: list[dict[str, Any]] = []
    rendered_candidates = {
        candidate["entry"]: candidate
        for candidate in summary.get("rendered_candidates", [])
    }
    candidate_pool = summary.get("rendered_candidates", []) + summary.get("single_detector_candidates", [])
    withheld_entries = {
        candidate["entry"]
        for candidate in summary.get("single_detector_candidates", [])
    }
    rendered_lines = [
        line
        for line in outputs.get("disavow_txt", [])
        if line and not line.startswith("#")
    ]

    for line_number, line in enumerate(rendered_lines, 1):
        if line in withheld_entries:
            add_failure(failures, "disavow.txt", line_number, "DISAVOW_WITHHELD_RENDERED", line)
        candidate = rendered_candidates.get(line)
        if candidate is None:
            add_failure(failures, "disavow.txt", line_number, "DISAVOW_MISSING_PROVENANCE", line)
            continue
        detector_ids = set(candidate.get("detector_ids", []))
        if len(detector_ids) < 2:
            add_failure(failures, "disavow.txt", line_number, "DISAVOW_SINGLE_DETECTOR", line)
        provenance = candidate.get("provenance", [])
        provenance_detectors = {item.get("detector_id") for item in provenance}
        if not detector_ids.issubset(provenance_detectors):
            add_failure(failures, "disavow.txt", line_number, "DISAVOW_MISSING_PROVENANCE", line)

    for candidate in candidate_pool:
        provenance = candidate.get("provenance", [])
        if any(item.get("source_scope") == "competitor" for item in provenance):
            add_failure(failures, "disavow.txt", 1, "DISAVOW_COMPETITOR_SCOPE", candidate["entry"])

    return failures


def pass2_proof() -> dict[str, Any]:
    if not PASS2_STABILITY.exists():
        raise AssertionError(f"missing pass-2 stability artifact: {PASS2_STABILITY}")
    data = read_json(PASS2_STABILITY)
    runtime = data.get("runtime")
    if runtime == "structured fixture oracle for validation corpus":
        raise AssertionError("pass-2 artifact uses a hand-authored fixture oracle runtime")
    mode = data.get("mode")
    if mode == "halt":
        halt = data.get("halt", {})
        if runtime != "pass-2-structured-output-unavailable":
            raise AssertionError("HALT-mode pass-2 proof must identify the unavailable structured-output runtime")
        if halt.get("message") != PASS2_HALT_MESSAGE:
            raise AssertionError("HALT-mode pass-2 proof must carry the subroutine HALT message")
        fixtures = data.get("fixtures")
        if not isinstance(fixtures, list) or not fixtures:
            raise AssertionError("HALT-mode pass-2 proof must list covered fixtures")
        missing = REQUIRED_HALT_FIXTURES.difference(fixtures)
        if missing:
            raise AssertionError(f"HALT-mode pass-2 proof is missing required fixtures: {sorted(missing)}")
        return data
    if mode == "runtime-capture":
        runs = data.get("runs")
        if not isinstance(runs, list) or len(runs) != 3:
            raise AssertionError("pass-2 runtime proof must contain exactly 3 runs")
        first = json.dumps(runs[0]["fixtures"], sort_keys=True)
        for run in runs[1:]:
            if json.dumps(run["fixtures"], sort_keys=True) != first:
                raise AssertionError("pass-2 stability runs are not identical")
        return data
    raise AssertionError("pass-2 proof must use mode halt or runtime-capture")


def density_match(report_text: str, terms: list[str], threshold: int) -> tuple[int, str] | None:
    for line_number, line in enumerate(report_text.splitlines(), 1):
        lower = line.lower()
        count = sum(lower.count(term) for term in terms)
        if count > threshold:
            term = next(term for term in terms if term in lower)
            match = re.search(re.escape(term), line, flags=re.I)
            return line_number, line[match.start() : match.end()] if match else term
    return None


def anti_failures(case_dir: Path) -> list[dict[str, Any]]:
    failures: list[dict[str, Any]] = []
    reports = {
        "report-team.md": read_text(case_dir / "report-team.md"),
        "report-client.md": read_text(case_dir / "report-client.md"),
    }
    hard_fail_terms = HUMANIZER_RULES["chatbot-artifacts"]["terms"] + HUMANIZER_RULES["knowledge-cutoff"]["terms"]
    for target_report, report in reports.items():
        for line, matched_text in literal_matches(report, hard_fail_terms):
            add_failure(failures, target_report, line, "HARD_FAIL_MATCH", matched_text)
        for line_number, line in enumerate(report.splitlines(), 1):
            if line.count("--") > 2 or line.count("\u2014") > 2:
                add_failure(failures, target_report, line_number, "DENSITY_CAP_EXCEEDED", "--" if "--" in line else "\u2014")
        banned_match = density_match(report, HUMANIZER_RULES["banned-words"]["terms"], 3)
        if banned_match:
            add_failure(failures, target_report, banned_match[0], "DENSITY_CAP_EXCEEDED", banned_match[1])
        promo_match = density_match(report, HUMANIZER_RULES["promotional-tone"]["terms"], 2)
        if promo_match:
            add_failure(failures, target_report, promo_match[0], "DENSITY_CAP_EXCEEDED", promo_match[1])
    return failures


def normalized_expected_records(expected: dict[str, Any]) -> set[tuple[str, int | None, str, str]]:
    return {
        (failure["target_report"], failure["line"], failure["case"], failure["matched_text"])
        for failure in expected.get("failures", [])
    }


def normalized_actual_records(actual: list[dict[str, Any]]) -> set[tuple[str, int | None, str, str]]:
    return {
        (failure["target_report"], failure["line"], failure["case"], failure["matched_text"])
        for failure in actual
    }


def verify_case(case_dir: Path, proof: dict[str, Any]) -> list[str]:
    expected = read_json(case_dir / "expected.json")
    validator = expected["validator"]
    expected_verdict = expected["verdict"]
    actual = source_failures(case_dir) if validator == "validation/source-citation-check" else anti_failures(case_dir)
    if validator == "validation/source-citation-check":
        actual.extend(disavow_contract_failures(case_dir))
    actual_verdict = "fail" if actual else "pass"

    errors: list[str] = []
    fixture_index = read_text(case_dir / "INDEX.md")
    if f"Expected: {expected_verdict}" not in fixture_index:
        errors.append(f"{case_dir}: fixture INDEX.md does not match expected verdict {expected_verdict}")
    root_index = read_text(FIXTURE_ROOT / "INDEX.md")
    root_row = f"| {case_dir.parent.name} | {case_dir.name} | {expected_verdict} |"
    if root_row not in root_index:
        errors.append(f"{case_dir}: root validation INDEX.md does not match expected verdict {expected_verdict}")
    if expected_verdict == "blocked":
        if case_dir.name not in set(proof.get("fixtures", [])):
            errors.append(f"{case_dir}: expected HALT fixture is missing from pass-2 proof")
        if expected.get("halt", {}).get("message") != PASS2_HALT_MESSAGE:
            errors.append(f"{case_dir}: blocked fixture must carry the pass-2 HALT message")
        return errors
    if actual_verdict != expected_verdict:
        errors.append(f"{case_dir}: expected verdict {expected_verdict}, got {actual_verdict} with {actual}")
    expected_records = normalized_expected_records(expected)
    actual_records = normalized_actual_records(actual)
    if expected_records != actual_records:
        errors.append(f"{case_dir}: expected failure records {sorted(expected_records)}, got {sorted(actual_records)}")
    return errors


def verify_required_cross_cutting_fixtures() -> list[str]:
    errors: list[str] = []
    root_index = read_text(FIXTURE_ROOT / "INDEX.md")
    existing = {
        case_dir.name
        for case_dir in (FIXTURE_ROOT / "cross-cutting").iterdir()
        if case_dir.is_dir()
    }
    missing = REQUIRED_LINK_GRADE_FIXTURES - existing
    if missing:
        errors.append(f"missing required [15]/[11] cross-cutting fixtures: {sorted(missing)}")
    for case in REQUIRED_LINK_GRADE_FIXTURES:
        if f"| cross-cutting | {case} | pass |" not in root_index:
            errors.append(f"validation INDEX.md missing required cross-cutting row: {case}")

    disavow_case = FIXTURE_ROOT / "cross-cutting" / "disavow-requires-two-signals" / "input.json"
    if disavow_case.exists():
        data = read_json(disavow_case)
        summary = data.get("disavow_summary", {})
        rendered = summary.get("rendered_candidates", [])
        if not rendered:
            errors.append("disavow-requires-two-signals fixture lacks rendered candidates")
        for candidate in rendered:
            if len(set(candidate.get("detector_ids", []))) < 2:
                errors.append("disavow-requires-two-signals fixture does not prove multi-detector provenance")
        withheld = summary.get("single_detector_candidates", [])
        withheld_entries = {candidate["entry"] for candidate in withheld}
        rendered_lines = set(data.get("disavow_outputs", {}).get("disavow_txt", []))
        if not withheld_entries:
            errors.append("disavow-requires-two-signals fixture lacks single-detector candidates")
        if withheld_entries.intersection(rendered_lines):
            errors.append("disavow-requires-two-signals fixture renders a withheld single-detector candidate")
    competitor_case = FIXTURE_ROOT / "cross-cutting" / "disavow-competitor-scope-rejected" / "input.json"
    if not competitor_case.exists():
        errors.append("missing disavow-competitor-scope-rejected fixture")
    return errors


def main() -> int:
    proof = pass2_proof()
    errors: list[str] = []
    errors.extend(verify_required_cross_cutting_fixtures())
    for group in ["source-citation-check", "anti-ai-smell", "cross-cutting"]:
        for case_dir in sorted((FIXTURE_ROOT / group).iterdir()):
            if case_dir.is_dir():
                errors.extend(verify_case(case_dir, proof))
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print("validation fixture verification passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
