#!/usr/bin/env python3
"""Every rule must catch its own example; safe commands must pass clean."""
import json
from pathlib import Path
from cmdguard import check

RULES = json.loads((Path(__file__).parent / "rules.json").read_text())
SAFE = ["ls -la", "kubectl get pods -n prod", "git status", "terraform plan",
        "docker ps", "git push --force-with-lease origin main", "chmod 755 app.sh",
        "SELECT * FROM users WHERE id=1;", "aws s3 ls s3://bucket", "helm list"]

def main():
    assert len(RULES) == 50, f"expected 50 rules, got {len(RULES)}"
    ids = [r["id"] for r in RULES]
    assert len(set(ids)) == 50, "duplicate rule ids"
    missed = [r["id"] for r in RULES if r["id"] not in {h["id"] for h in check(r["example"])}]
    assert not missed, f"rules missing own example: {missed}"
    false_pos = {c: [h["id"] for h in check(c)] for c in SAFE if check(c)}
    assert not false_pos, f"false positives: {false_pos}"
    from collections import Counter
    print("PASS: 50/50 rules catch their example; 10/10 safe commands clean")
    print("by severity:", dict(Counter(r["sev"] for r in RULES)))
    print("by category:", dict(Counter(r["cat"] for r in RULES)))

if __name__ == "__main__":
    main()
