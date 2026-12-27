#!/usr/bin/env python3
"""cmdguard v0.1 — warn before dangerous (often AI-suggested) shell commands.
Usage: cmdguard.py "rm -rf /"   |   echo "kubectl delete ns prod" | cmdguard.py
Exit: 0 safe · 1 warning (medium/high) · 2 critical. Never executes anything.
"""
import json, re, sys
from pathlib import Path

RULES = json.loads((Path(__file__).parent / "rules.json").read_text())

def check(cmd: str):
    return [r for r in RULES if re.search(r["pattern"], cmd)]

def main() -> int:
    cmd = " ".join(sys.argv[1:]) or sys.stdin.read().strip()
    if not cmd:
        print("usage: cmdguard.py '<command>'"); return 0
    hits = check(cmd)
    if not hits:
        print(f"✅ SAFE: {cmd}"); return 0
    for r in hits:
        print(f"⚠️  [{r['sev'].upper()}] {r['id']} ({r['cat']}): {r['why']}")
        print(f"    safer: {r['safer']}")
    return 2 if any(r["sev"] == "critical" for r in hits) else 1

if __name__ == "__main__":
    sys.exit(main())
