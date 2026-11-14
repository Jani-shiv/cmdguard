# 🤝 Contributing to CmdGuard

<div align="center">

Thank you for helping! This project is a shared list of **"be careful with this command"** knowledge, and the more people who add to it, the safer it gets. You do **not** need to be an expert programmer: most contributions are a few lines of JSON.

[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg?style=for-the-badge)](CODE_OF_CONDUCT.md)
[![MIT License](https://img.shields.io/badge/License-MIT-FF6B35?style=for-the-badge)](LICENSE)
[![First Timers Friendly](https://img.shields.io/badge/First%20Timers-Friendly-10B981?style=for-the-badge)](https://github.com/Jani-shiv/cmdguard/issues?q=label%3A%22good%20first%20issue%22)

</div>

---

## 🎯 Ways to Help

| I want to... | What to do | Labels |
|--------------|------------|--------|
| 🐛 Report a wrong warning | Use the **Report it** link on the banner, or open a *False positive* issue | `false-positive` |
| 💡 Suggest a missing dangerous command | Open a *New rule* issue | `new-rule` |
| ✏️ Add the rule myself | Follow **[Add a rule](#add-a-rule)** below | `new-rule` |
| 🌐 Support another AI website | Add its address to `content_scripts.matches` in `manifest.json` | `enhancement` |
| ✍️ Improve wording | Edit `explain` or `safer` text in a rule, or fix docs | `documentation` |
| 🐞 Report a bug | Open a *Bug report* issue | `bug` |

---

## 🛠 Set Up

You need **Node.js 18+** (only for running tests and rebuilding the bundle).

```bash
# 1. Fork & clone
git clone https://github.com/Jani-shiv/cmdguard.git
cd cmdguard

# 2. Build rules & run tests
npm run build
npm test

# ✅ No dependencies to install!
```

---

## ➕ Add a Rule

### 1. Pick the Right Category

| Category | File | Examples |
|----------|------|----------|
| Linux | `rules/linux.json` | `rm -rf /`, `dd`, `chmod 777` |
| Git | `rules/git.json` | `push --force`, `reset --hard` |
| Docker | `rules/docker.json` | `--privileged`, `docker.sock` |
| Kubernetes | `rules/kubernetes.json` | `delete --all`, `cluster-admin` |
| Database | `rules/database.json` | `DROP`, `TRUNCATE`, `DELETE` |
| Cloud | `rules/cloud.json` | `terraform destroy`, `aws s3 rm` |
| Network | `rules/network.json` | Reverse shells, `eval $(curl)` |
| Secrets | `rules/secrets.json` | Passwords in commands, private keys |
| Windows | `rules/windows.json` | `Remove-Item`, `format`, `irm \| iex` |
| Ansible | `rules/ansible.json` | `shell:`, `become: yes`, `raw:` |
| PowerShell | `rules/windows.json` | `ri -r`, `iex`, `Start-Process -Verb RunAs` |
| PostgreSQL | `rules/database.json` | `dropdb`, `CASCADE`, `VACUUM FULL` |
| Helm | `rules/helm.json` | `uninstall --all`, `upgrade --force` |
| macOS | `rules/macos.json` | `rm -rf /`, `diskutil`, `csrutil` |

> **New category?** Create `rules/<name>.json` with a JSON array.

### 2. Write Your Rule

```json
{
  "id": "git-force-push",
  "title": "Force push",
  "severity": "medium",
  "category": "git",
  "pattern": "\\bgit\\s+push\\b[^\\n]*\\s(?:--force|-f)(?=\\s|$)",
  "explain": "Overwrites the remote branch and can erase other people's commits.",
  "safer": "Use `git push --force-with-lease`, which refuses if someone else pushed.",
  "examples": {
    "match": ["git push --force origin main", "git push -f"],
    "safe": ["git push --force-with-lease", "git push origin main"]
  }
}
```

### Field Reference

| Field | Required | Description |
|-------|----------|-------------|
| `id` | ✅ | Unique, lowercase-with-dashes, starts with category (e.g., `git-force-push`) |
| `title` | ✅ | What the command does, max 70 chars |
| `severity` | ✅ | `critical` \| `high` \| `medium` \| `low` |
| `category` | ✅ | Must match filename (e.g., `git`) |
| `pattern` | ✅ | JS regex as JSON string (escape backslashes) |
| `flags` | ❌ | `i` (ignore case), `m` (multiline), `s` (dot matches newline) |
| `scope` | ❌ | `line` (default) or `block` |
| `explain` | ✅ | What happens & why it hurts, max 220 chars |
| `safer` | ❌ | Safer alternative command |
| `examples.match` | ✅ | ≥2 commands that MUST trigger |
| `examples.safe` | ✅ | ≥2 similar commands that MUST NOT trigger |

### 3. Write Good Examples

```json
"examples": {
  "match": [
    "git push --force origin main",   // Typical usage
    "git push -f"                     // Short form
  ],
  "safe": [
    "git push --force-with-lease",    // Safer alternative
    "git push origin main"            // Normal push
  ]
}
```

> **Tip:** Put realistic near-misses in `safe`. They protect the rule from over-matching later.

### 4. Run Checks

```bash
npm run build    # Regenerates src/rules.bundle.js
npm test         # Must pass (419 tests)
```

### 5. Submit PR

- Commit **both** your rule file AND `src/rules.bundle.js`
- One topic per PR
- Fill the PR checklist

---

## ✅ Rules for Rules

| Principle | Guideline |
|-----------|-----------|
| **Precision over coverage** | A warning people ignore is worse than no warning. Make patterns specific; lower severity if needed. |
| **Plain language** | 1-2 sentences a beginner understands: what happens & why it hurts. Max 220 chars. |
| **Offer safer alternative** | Use `safer` field when a better way exists. |
| **Honest severity** | See [Severity Guide](docs/RULES.md#severity-guide). |
| **Fast patterns** | Avoid `(a+)+` or `(.*)*`. ReDoS guard rejects slow patterns (>100ms). |
| **Fake secrets only** | Never real keys/tokens/passwords in rules, tests, or issues. |
| **Cite sources** | Link tool docs in PR for unusual rules. |

---

## 💻 Code Changes (Stricter Rules)

Changes to `src/` run on pages with private conversations:

| Rule | Enforcement |
|------|-------------|
| **No network** | No `fetch`, analytics, remote scripts, fonts |
| **No new permissions** | `manifest.json` changes need discussion first |
| **No `innerHTML`** | Only `textContent` for page text |
| **No runtime deps** | Zero dependencies, easy to audit |
| **Tests required** | Add/update tests in `tests/` for any behavior change |

---

## 📝 Commit & PR Style

| Aspect | Convention |
|--------|------------|
| **Commit message** | Present tense, short: `Add rule for kubectl drain --force` |
| **Scope** | One topic per PR |
| **Checklist** | Fill the PR template (short) |

---

## ❓ Questions?

Open a [Discussion](https://github.com/Jani-shiv/cmdguard/discussions) or [Issue](https://github.com/Jani-shiv/cmdguard/issues/new/choose). Beginners welcome — no question is too small!

---

## 🏷 Issue Labels

| Label | Purpose |
|-------|---------|
| `good first issue` | Beginner-friendly |
| `help wanted` | Community help needed |
| `new-rule` | New rule request |
| `false-positive` | Incorrect warning |
| `bug` | Something broken |
| `enhancement` | Feature request |
| `documentation` | Docs improvement |

---

<div align="center">

**Built with ❤️ by contributors like you**

[⭐ Star us on GitHub](https://github.com/Jani-shiv/cmdguard) · [🐛 Report Bug](https://github.com/Jani-shiv/cmdguard/issues/new?template=bug_report.yml) · [💡 Request Feature](https://github.com/Jani-shiv/cmdguard/issues/new?template=feature_request.yml)

</div>