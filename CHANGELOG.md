# Changelog

All notable changes are listed here. Format based on Keep a Changelog; versions follow Semantic Versioning.

## [Unreleased]

### Added
- Hindi (Hinglish) and Gujarati (Roman) translations for all 26 critical rules.
  Pick the warning language in the popup; defaults to your browser language,
  falls back to English for untranslated rules.

## [0.2.0] - 2026-11-14

### Added
- **Ansible rules** (17 rules): shell/command module usage, become escalation, raw module, lineinfile on critical files, SSH key deployment, pip as root, apt upgrade all, git force push, docker privileged, k8s delete all, k8s apply remote, terraform destroy, firewall disable, SELinux disable, reboot immediate, debug secrets, no_log missing
- **PowerShell rules** (7 rules): recursive delete on system paths, iex DownloadString, Start-Process RunAs, registry modify critical, service stop critical, AMSI bypass, encoded command
- Registry pattern fix for `HKLM:\SOFTWARE\Policies\Microsoft\Windows Defender` path
- Encoded command pattern updated to accept truncated examples (min length 20)

### Changed
- Rule count increased from 71 to 95 (24 new rules)
- Category count increased from 9 to 11 (added ansible, powershell)
- README updated with new categories and rule count
- Fixed registry pattern regex syntax error (unterminated group)
- Fixed encoded command pattern to accept truncated base64 examples (min length reduced from 50 to 20)
- Fixed AMSI bypass pattern to match reflection-based bypass attempts
- Fixed registry pattern to match `SOFTWARE\Policies\Microsoft\Windows Defender` path

## [0.1.0] - 2026-11-14

### Added
- First release: Manifest V3 extension for ChatGPT, Claude, Gemini, Perplexity, Copilot and DeepSeek
- 71 rules across linux, git, docker, kubernetes, database, cloud, network, secrets and windows
- Toolbar popup to switch warnings on or off and to choose the minimum severity
- Automated tests: rule schema, per-rule examples, ReDoS timing guard, bundle freshness
