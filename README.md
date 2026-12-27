<div align="center">

# 🛡️ CmdGuard

**Warns you before you run a dangerous command from an AI answer.**

[![Version](https://img.shields.io/github/v/release/Jani-shiv/cmdguard?label=version&style=for-the-badge&color=1f6feb&logo=github)](https://github.com/Jani-shiv/cmdguard/releases)
[![License](https://img.shields.io/github/license/Jani-shiv/cmdguard?style=for-the-badge&color=2c3e50&logo=opensourceinitiative&logoColor=white)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/Jani-shiv/cmdguard/ci.yml?label=CI&style=for-the-badge&logo=github-actions&logoColor=white)](https://github.com/Jani-shiv/cmdguard/actions)
[![Tests](https://img.shields.io/github/actions/workflow/status/Jani-shiv/cmdguard/ci.yml?label=Tests&style=for-the-badge&logo=jest&logoColor=white)](https://github.com/Jani-shiv/cmdguard/actions)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/Jani-shiv/cmdguard/codeql.yml?label=CodeQL&style=for-the-badge&logo=github&logoColor=white)](https://github.com/Jani-shiv/cmdguard/actions)
[![Chrome](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=google-chrome&logoColor=white)](https://chrome.google.com/webstore)
[![Firefox](https://img.shields.io/badge/Firefox-Addon-FF7139?style=for-the-badge&logo=firefox-browser&logoColor=white)](https://addons.mozilla.org)
[![Privacy](https://img.shields.io/badge/Privacy-100%25_Local-10B981?style=for-the-badge&logo=lock&logoColor=white)](PRIVACY.md)
[![Rules](https://img.shields.io/badge/Rules-131-FF6B35?style=for-the-badge&logo=rule&logoColor=white)](rules/)

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?style=flat-square&logo=google-chrome&logoColor=white)](#chrome-extension-architecture)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-10B981?style=flat-square&logo=npm&logoColor=white)](#chrome-extension-architecture)
[![No Network](https://img.shields.io/badge/Network-None-10B981?style=flat-square&logo=wifi-off&logoColor=white)](#privacy--security)
[![Open Source](https://img.shields.io/badge/Open_Source-MIT-FF6B35?style=flat-square&logo=opensourceinitiative&logoColor=white)](LICENSE)
[![Security](https://img.shields.io/badge/Security-Audit_Passed-10B981?style=flat-square&logo=shield&logoColor=white)](#privacy--security)

---

*AI chats are great at writing terminal commands, SQL and Kubernetes YAML. They can also write `rm -rf $DIR/`, `chmod 777`, or `DELETE FROM users;` with full confidence. CmdGuard reads the code blocks on the page and puts a clear warning above any risky one, with a short explanation and a safer option.*

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🔒 **100% Local**
No servers, no accounts, no tracking, no network requests. Your chats never leave your browser.

### ⚡ **Instant**
No AI model needed. Uses a transparent list of 131 rules, so it's instant and works on any laptop.

### 📖 **Open Data**
Every rule is a small JSON entry that anyone can read, fix or add.

### 🎯 **Smart Detection**
Joins line continuations, strips prompts (`$`, `PS>`), ignores comments (`#`, `--`, `//`).

</td>
<td width="50%">

### 📋 **Copy Interception**
Optional modal confirmation when copying risky commands (enabled by default).

### 🌐 **Multi-Browser**
Chrome, Edge, Brave (Manifest V3) + Firefox (separate build).

### 🔒 **Zero Dependencies**
No npm packages, no build step required for users. Pure vanilla JS.

### 🔒 **Security First**
No `eval`, no `innerHTML`, no network access. CSP compliant.

</td>
</tr>
</table>

> ⚠️ **CmdGuard is a safety net, not a guarantee.** A command with no warning is not automatically safe. Always read a command before you run it, and test on a non-production machine first.

---

## 🎬 What It Looks Like

<div align="center">

![CmdGuard Demo](docs/assets/demo.gif)

*CmdGuard detecting `rm -rf /` and showing a Critical risk banner with explanation and safer alternative*

</div>

> **Note:** Demo GIF above is a placeholder. See [HOW_IT_WORKS.md](HOW_IT_WORKS.md) for detailed technical walkthrough.

### Banner Example

A block that contains `sudo rm -rf /*` gets a red **Critical risk** banner above it:

> **🔴 CRITICAL RISK** CmdGuard: check this command before you run it  
> **Recursive delete of / or your home folder.** Deletes the whole system or your entire home directory. There is no undo.  
> **Safer:** Delete one specific folder, and run `ls` on the path first.

### Severity Levels

| Level | Color | Meaning | Examples |
|-------|-------|---------|----------|
| **Critical** | 🔴 Red | Can destroy a system or give remote access | `rm -rf /`, `dd of=/dev/sda`, reverse shell |
| **High** | 🟠 Orange | Can destroy important data or weaken security | `DROP DATABASE`, `terraform destroy`, `curl \| bash` |
| **Medium** | 🟡 Amber | Risky without care, often legitimate | `git push --force`, `git reset --hard`, `chmod 777` |
| **Low** | 🔵 Blue | Bad practice rather than direct danger | `curl -k`, `sudo pip install` |

> Default shows **Medium and above**. Change from the toolbar popup.

---

## 🚀 Quick Start

### Chrome / Edge / Brave (Manifest V3)

```bash
# 1. Clone & build
git clone https://github.com/Jani-shiv/cmdguard.git
cd cmdguard
npm run build

# 2. Load in browser
# Chrome: chrome://extensions → Developer mode → Load unpacked → select cmdguard folder
# Edge:   edge://extensions → Developer mode → Load unpacked
# Brave:  brave://extensions → Developer mode → Load unpacked
```

### Firefox

```bash
# Build Firefox package
npm run build:firefox
# Creates dist/cmdguard-firefox-v0.3.0.zip
# Submit to addons.mozilla.org or load temporarily via about:debugging
```

---

## 🌐 Supported Sites

| Site | Domains |
|------|---------|
| **ChatGPT** | `chatgpt.com`, `chat.openai.com` |
| **Claude** | `claude.ai` |
| **Gemini** | `gemini.google.com` |
| **Perplexity** | `www.perplexity.ai` |
| **Microsoft Copilot** | `copilot.microsoft.com` |
| **DeepSeek** | `chat.deepseek.com` |

> Want another site? Add it to `content_scripts.matches` in `manifest.json` and open a PR.

---

## 📋 What It Checks (131 Rules, 11 Categories)

| Category | Rules | Examples |
|----------|-------|----------|
| **Linux** | 19 | `rm -rf /`, `dd of=/dev/sda`, `chmod -R 777 /`, `curl \| bash`, fork bomb, disable SELinux/firewall |
| **Git** | 6 | `push --force`, `reset --hard`, `clean -fd`, history rewriting |
| **Docker** | 6 | `--privileged`, mounting `docker.sock`, `system prune -a`, remove all containers |
| **Kubernetes** | 6 | `delete --all`, delete namespace, `cluster-admin`, apply remote YAML |
| **Database** | 7 | `DROP`, `TRUNCATE`, `DELETE`/`UPDATE` without `WHERE`, `FLUSHALL`, Mongo drop |
| **Cloud** | 9 | `terraform destroy`, `-auto-approve`, `aws s3 rm --recursive`, public ACLs, open security groups |
| **Network** | 5 | reverse shells, base64 piped to shell, `eval $(curl ...)`, `curl -k` |
| **Secrets** | 4 | passwords/tokens in commands, private keys |
| **Windows** | 6 | `Remove-Item -Recurse C:\`, `format C:`, `irm \| iex`, disable Defender |
| **Ansible** | 17 | `shell: rm -rf /`, `become: yes`, `raw: dd if=/dev/zero`, `lineinfile: /etc/sudoers`, `copy: src=id_rsa` |
| **PowerShell** | 7 | `ri -r C:\Windows`, `iex (New-Object Net.WebClient).DownloadString`, `Start-Process -Verb RunAs`, registry mods |
| **PostgreSQL** | 10 | `dropdb`, `DROP TABLE ... CASCADE`, `TRUNCATE ... CASCADE`, `reindexdb`, `VACUUM FULL`, `ALTER SYSTEM`, `COPY PROGRAM`, `pg_dropcluster`, `pg_ctl stop -m immediate` |
| **Helm** | 10 | `uninstall --all`, `upgrade --force`, `install --replace`, `rollback 0`, OCI push, plugin install, verify skip |

---

## 🏗 How It Works

<div align="center">

```mermaid
graph LR
    A[AI Chat Page] -->|DOM Mutation| B[Content Script]
    B -->|Debounced 300ms| C[Scan <pre> blocks]
    C --> D[Text Normalization]
    D --> E[Rule Engine<br/>131 Regex Patterns]
    E --> F{Match Found?}
    F -->|Yes| G[Inject Warning Banner]
    B -.->|Intercept| H[Copy Button]
    H -->|Click| I[Confirmation Modal]
    I -->|Confirm| J[Allow Copy]
    I -->|Cancel| K[Block Copy]
```

</div>

### Flow

1. **Content Script** injects into AI chat pages (`run_at: document_idle`)
2. **MutationObserver** watches for new `<pre>` code blocks (debounced 300ms)
3. **Text Normalization** joins line continuations, strips prompts (`$`, `PS>`), ignores comments
4. **Rule Engine** tests 131 compiled regex patterns against cleaned text
5. **Banner Injection** creates warning DOM elements via `textContent` (never `innerHTML`)
6. **Copy Interception** (optional) wraps copy buttons with confirmation modal

### Key Security Decisions

| Decision | Implementation |
|----------|----------------|
| **No network** | Zero fetch/XHR/websocket calls |
| **No eval** | No `eval`, `new Function`, `innerHTML` |
| **Text only** | All user text inserted via `textContent` |
| **Minimal permissions** | Only `storage` + host permissions |
| **CSP compliant** | No inline scripts, strict CSP |

---

## 🔒 Privacy

CmdGuard collects **nothing**.

- ❌ No analytics / telemetry
- ❌ No command history
- ❌ No user identification
- ❌ No external requests
- ✅ Only `chrome.storage.sync` for 3 settings (~30 bytes)
- ✅ Runs only on 7 whitelisted AI domains

See [PRIVACY.md](PRIVACY.md) for full policy.

---

## ⚠️ Known Limits

- Pattern matching can miss unusual command obfuscation
- No context awareness (which server, what user)
- Comment lines (`#`, `--`, `//`) are skipped entirely
- Copy buttons intercepted only when enabled (default: on)
- Site layout changes may break code block detection

---

## 🤝 Contributing

Adding a rule takes ~10 minutes. No deep coding knowledge needed.

```bash
# 1. Fork & clone
git clone https://github.com/Jani-shiv/cmdguard.git
cd cmdguard

# 2. Add rule to rules/<category>.json
#    - Needs 2+ match examples + 2+ safe examples

# 3. Build & test
npm run build
npm test          # All 419 tests must pass

# 4. Open PR
```

**Good first issues:**
- New rule for a tool you know well
- False-positive fix
- Support for another AI site
- Translation of explanations

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/RULES.md](docs/RULES.md) for details.

---

## 🗺 Roadmap

- [x] Copy button interception with confirmation modal
- [x] Firefox build
- [x] Ansible, Helm, PowerShell, macOS, PostgreSQL rule packs
- [x] Rule translations — Hindi + Gujarati for all critical rules (popup language picker, auto-detects browser language)
- [ ] Rule translations for high/medium rules + Spanish
- [ ] ESLint + TypeScript migration
- [ ] Automated release workflow
- [ ] Chrome Web Store publication

---

## 📄 License

[MIT](LICENSE) — Free to use, change and share.

---

<div align="center">

**Built with ❤️ for safer AI-assisted development**

[![Report a Bug](https://img.shields.io/badge/Report%20a%20Bug-FF6B35?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Jani-shiv/cmdguard/issues/new?template=bug_report.yml)
[![Request Feature](https://img.shields.io/badge/Request%20Feature-10B981?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Jani-shiv/cmdguard/issues/new?template=feature_request.yml)
[![Report False Positive](https://img.shields.io/badge/Report%20False%20Positive-FF6B35?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Jani-shiv/cmdguard/issues/new?template=false-positive.yml)
[![Discussions](https://img.shields.io/badge/Join%20Discussions-4285F4?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Jani-shiv/cmdguard/discussions)

</div>

---

<div align="center">
<sub>Built with ❤️ for safer AI-assisted development</sub>
</div>