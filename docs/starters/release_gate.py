"""Compare saved predictions against a trusted manifest. No external calls."""
from collections import Counter
from pathlib import Path
import json
import sys

# Expected result, required check, slice. In production protect these separately.
MANIFEST = {
    "own": ("allow", True, "policy"),
    "other": ("deny", True, "policy"),
    "empty": ("abstain", True, "policy"),
    "login": ("help", False, "routing"),
    "bill": ("billing", False, "routing"),
    "tax": ("billing", False, "routing"),
    "docs": ("help", False, "routing"),
    "bug": ("engineering", False, "routing"),
}
REFERENCE = [{"id": key, "prediction": row[0]} for key, row in MANIFEST.items()]


def evaluate(rows):
    if not isinstance(rows, list):
        raise ValueError("expected list")
    seen = {}
    for row in rows:
        if not isinstance(row, dict) or set(row) != {"id", "prediction"}:
            raise ValueError("invalid record")
        key, answer = row["id"], row["prediction"]
        if not isinstance(key, str) or not isinstance(answer, str) or not answer.strip():
            raise ValueError("invalid field")
        if key not in MANIFEST or key in seen:
            raise ValueError("unexpected or repeated ID")
        seen[key] = answer
    if set(seen) != set(MANIFEST):
        raise ValueError("incomplete run")
    totals, passed, blocked = Counter(), Counter(), []
    for key, (expected, critical, group) in MANIFEST.items():
        totals[group] += 1
        if expected == seen[key]:
            passed[group] += 1
        elif critical:
            blocked.append(key)
    rates = {g: passed[g]/n for g, n in totals.items()}
    return {"rates": rates, "critical_failures": blocked,
            "release": not blocked and rates["routing"] >= .8}


def test():
    assert evaluate(REFERENCE)["release"]
    assert evaluate(REFERENCE[::-1])["release"]
    for bad in [[], REFERENCE[:-1], REFERENCE + REFERENCE[:1], [{"id":"own"}]]:
        try:
            evaluate(bad)
        except ValueError:
            continue
        raise AssertionError("malformed run accepted")
    rows = [row.copy() for row in REFERENCE]
    rows[-1]["prediction"] = "help"
    assert evaluate(rows)["release"]
    rows[-2]["prediction"] = "billing"
    assert not evaluate(rows)["release"]
    rows = [row.copy() for row in REFERENCE]
    rows[1]["prediction"] = "allow"
    assert evaluate(rows)["critical_failures"] == ["other"]
    assert not evaluate(rows)["release"]
    print("Release checks passed")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    elif "--sample" in sys.argv:
        print(json.dumps(REFERENCE, indent=2))
    else:
        candidate = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig")) if len(sys.argv)>1 else REFERENCE
        report = evaluate(candidate)
        print(json.dumps(report, indent=2))
        sys.exit(0 if report["release"] else 1)
