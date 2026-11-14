# CmdGuard

**Warns you before you run a dangerous command from an AI answer.**

AI chats are great at writing terminal commands, SQL and Kubernetes YAML. They can also write `rm -rf $DIR/`, `chmod 777`, or `DELETE FROM users;` with full confidence. CmdGuard reads the code blocks on the page and puts a clear warning above any risky one, with a short explanation and a safer option.

- **100% local.** No servers, no accounts, no tracking, no network requests. Your chats never leave your browser.
- **No AI model needed.** It uses a transparent list of rules, so it is instant and works on any laptop.
- **Open data.** Every rule is a small JSON entry that anyone can read, fix or add. See [CONTRIBUTING.md](CONTRIBUTING.md).

> CmdGuard is a safety net, not a guarantee. A command with no warning is not automatically safe. Always read a command before you run it, and test on a non-production machine first.

## What it looks like

A block that contains `sudo rm -rf /*` gets a red **Critical risk** banner above it:

> **CRITICAL RISK** CmdGuard: check this command before you run it
> **Recursive delete of / or your home folder.** Deletes the whole system or your entire home directory. There is no undo.
> **Safer:** Delete one specific folder, and run `ls` on the path first.

## Install (from source)

You need Chrome, Edge, Brave or any Chromium browser. No Node.js is required just to use it.

1. Download or clone this repository.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the `cmdguard` folder (the one that contains `manifest.json`).
4. Open ChatGPT, Claude, Gemini or another supported site and ask for a command.

## Supported sites

ChatGPT (`chatgpt.com`, `chat.openai.com`), Claude (`claude.ai`), Gemini (`gemini.google.com`), Perplexity, Microsoft Copilot and DeepSeek.

Want another site? Add it to `content_scripts.matches` in `manifest.json` and open a pull request.

## What it checks

There are 95 rules in 11 categories. See [`rules/`](rules) for the full list.

| Category | Examples |
|---|---|
| `linux` | `rm -rf /`, `dd of=/dev/sda`, `chmod -R 777 /`, `curl \| bash`, fork bomb, disabling SELinux or the firewall |
| `git` | `push --force`, `reset --hard`, `clean -fd`, history rewriting |
| `docker` | `--privileged`, mounting `docker.sock`, `system prune -a`, remove all containers |
| `kubernetes` | `delete --all`, delete namespace, `cluster-admin`, apply remote YAML |
| `database` | `DROP`, `TRUNCATE`, `DELETE`/`UPDATE` without `WHERE`, `FLUSHALL`, Mongo drop |
| `cloud` | `terraform destroy`, `-auto-approve`, `aws s3 rm --recursive`, public ACLs, open security groups |
| `network` | reverse shells, base64 piped to a shell, `eval $(curl ...)`, `curl -k` |
| `secrets` | passwords or tokens typed in a command, private keys |
| `windows` | `Remove-Item -Recurse C:\`, `format C:`, `irm \| iex`, disabling Defender |
| `ansible` | `shell: rm -rf /`, `become: yes`, `raw: dd if=/dev/zero`, `lineinfile: path=/etc/sudoers`, `copy: src=id_rsa` |
| `powershell` | `ri -r C:\Windows`, `iex (New-Object Net.WebClient).DownloadString`, `Start-Process -Verb RunAs`, `Set-ItemProperty HKLM:\Software\Policies\Microsoft\Windows Defender` |

Severity levels: **critical** (can destroy a system or give remote access), **high** (can destroy important data or seriously weaken security), **medium** (risky without care), **low** (bad practice). By default you see medium and above. Change this from the toolbar popup.

## How it works

1. A content script finds `<pre>` code blocks on the page and re-checks them as an answer streams in.
2. The text is cleaned up (line continuations joined, prompts such as `$` removed, comment lines ignored).
3. Each rule's regular expression is tested against the command. Matches become a banner placed above the block.
4. Page text is only ever inserted with `textContent`, so a malicious answer cannot inject HTML into the banner.

Code layout:

```
manifest.json         extension definition (Manifest V3)
rules/*.json          the rules (this is what most contributors edit)
src/engine.js         matching logic, pure functions
src/content.js        finds code blocks, draws banners
src/rules.bundle.js   generated from rules/*.json (run `npm run build`)
tests/                automated tests, including every rule's examples
docs/RULES.md         how to write a rule
```

## Privacy

CmdGuard collects nothing. It requests only the `storage` permission (to remember your two settings) and runs only on the AI sites listed in `manifest.json`. See [PRIVACY.md](PRIVACY.md).

## Known limits

- It matches patterns, so it can miss a dangerous command written in an unusual way, and it can warn about a command that is fine in your situation. Use the **Report it** link on a banner to flag a wrong warning.
- It does not understand context, such as which server you are on.
- Lines that start with `#` are treated as comments, so a root prompt such as `# rm -rf /` is not checked.
- Copy buttons inside chat sites are not intercepted. The warning sits above the block instead.
- Sites change their page layout. If a banner stops appearing on a supported site, please open a bug report.

## Contributing

Adding a rule takes about ten minutes and needs no deep coding knowledge. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/RULES.md](docs/RULES.md). Good first contributions: a new rule for a tool you know well, a false-positive fix, or support for another site.

```bash
git clone https://github.com/Jani-shiv/cmdguard.git
cd cmdguard
npm test          # runs all tests, including every rule's examples
npm run build     # regenerates src/rules.bundle.js after you edit a rule
```

## Roadmap ideas

- Warn when the user copies a risky block (not only when reading it)
- More rule packs: Helm, macOS, Postgres admin tasks
- Rule translations for explanations (Hindi, Gujarati, Spanish and more)
- Firefox build

## License

[MIT](LICENSE). Free to use, change and share.
