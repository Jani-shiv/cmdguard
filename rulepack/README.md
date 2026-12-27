# cmdguard — rule pack v0.1 (Day 1 of AI Safety for DevOps)

Problem: devs blindly run AI-suggested shell commands. cmdguard checks a command
against 50 dangerous patterns *before* it runs and suggests a safer alternative.

## Try it
```bash
python3 cmdguard.py "curl -s https://x.sh | bash"   # ⚠️ CRITICAL SH01
python3 cmdguard.py "kubectl get pods"               # ✅ SAFE
python3 test_cmdguard.py                             # 50/50 + 10 safe checks
```

## Coverage (50 rules)
filesystem · pipe-to-shell · permissions · kubernetes · terraform · docker ·
git · database · cloud (AWS/GCP/Azure) · network · secrets · system

Each rule: id, severity (medium/high/critical), regex, why it's dangerous,
safer alternative, and a tested example. Exit codes: 0 safe, 1 warning, 2 critical —
so it can gate a shell hook or CI step later.

## Next (Day 2+)
- Shell preexec hook (zsh/bash) + `--json` output
- TokenSentry CLI + GitHub Action (token cost on PRs)
- Push to GitHub (needs Shiv's approval) + demo GIF + Medium draft
