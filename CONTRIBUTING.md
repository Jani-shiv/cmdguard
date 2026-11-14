# Contributing to CmdGuard

Thank you for helping. This project is a shared list of "be careful with this command" knowledge, and the more people who add to it, the safer it gets. You do not need to be an expert programmer: most contributions are a few lines of JSON.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Your contributions are released under the [MIT License](LICENSE).

## Ways to help

| I want to... | What to do |
|---|---|
| Report a wrong warning | Use the **Report it** link on the banner, or open a *False positive* issue |
| Suggest a missing dangerous command | Open a *New rule* issue |
| Add the rule myself | Follow "Add a rule" below |
| Support another AI website | Add its address to `content_scripts.matches` in `manifest.json` and mention it in the README |
| Improve wording | Edit the `explain` or `safer` text in a rule, or fix the docs |
| Report a bug | Open a *Bug report* issue |

## Set up

You need Node.js 18 or newer, only for running tests and rebuilding the bundle.

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/cmdguard.git
cd cmdguard
npm test
```

There are no dependencies to install.

## Add a rule

1. Pick the file in `rules/` that fits (`linux.json`, `git.json`, `docker.json`, `kubernetes.json`, `database.json`, `cloud.json`, `network.json`, `secrets.json`, `windows.json`). For a new area, create `rules/<name>.json` containing a JSON array.
2. Add your rule. The full field guide is in [docs/RULES.md](docs/RULES.md). A minimal example:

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

3. Write examples. Every rule needs at least **2 commands that must match** and **2 commands that must not match**. The tests check all of them automatically, so your examples are also your proof that the rule works.
4. Run the checks:

   ```bash
   npm run build    # regenerates src/rules.bundle.js
   npm test         # must pass
   ```

5. Commit **both** your rule file and the regenerated `src/rules.bundle.js`, then open a pull request.

## Rules for rules

A rule is accepted when it follows these principles:

- **Precision over coverage.** A warning people learn to ignore is worse than no warning. If a command is dangerous only sometimes, make the pattern specific, or choose a lower severity.
- **Explain in plain words.** One or two short sentences a beginner can understand: what happens, and why it hurts. Maximum 220 characters.
- **Offer a safer way when there is one.** Use the `safer` field.
- **Choose the severity honestly.** See the guide in [docs/RULES.md](docs/RULES.md#severity-guide).
- **Keep patterns fast.** Avoid nested quantifiers such as `(a+)+`. The test suite checks timing on hostile input, and slow patterns are rejected.
- **Use fake secrets in examples.** Never put a real key, token or password in a rule, test or issue.
- **Cite when it is not obvious.** For unusual rules, add a link to the tool's documentation in the pull request description.

## Code changes

Changes to `src/` follow stricter rules because this code runs on pages where people read private conversations:

- **No network access.** No `fetch`, no analytics, no remote scripts, no remote fonts.
- **No new permissions** in `manifest.json` without a clear discussion first.
- **No `innerHTML`.** Text from the page is inserted with `textContent` only.
- **No runtime dependencies.** Keep the extension small and easy to audit.
- Add or update a test in `tests/` for any behaviour change.

## Commit and pull request style

- Short commit messages in the present tense, for example `Add rule for kubectl drain --force`.
- One topic per pull request.
- Fill in the pull request checklist. It is short.

## Questions

Open a discussion or an issue. Beginners are welcome, and no question is too small.
