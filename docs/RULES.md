# Rule format

Every rule is one JSON object inside a file in `rules/`. The file name is the category: `rules/git.json` holds rules with `"category": "git"`.

After any change run `npm run build` and `npm test`.

## Fields

| Field | Required | Description |
|---|---|---|
| `id` | yes | Unique. Lowercase words joined by dashes, starting with the category: `git-force-push` |
| `title` | yes | What the command does, in a few words (max 70 characters) |
| `severity` | yes | `critical`, `high`, `medium` or `low` |
| `category` | yes | Must equal the file name without `.json` |
| `pattern` | yes | A JavaScript regular expression, written as a JSON string (backslashes doubled) |
| `flags` | no | Any of `i` (ignore case), `m` (multiline), `s` (dot matches newline). `g` and `y` are not allowed |
| `scope` | no | `line` (default) or `block`. See below |
| `explain` | yes | One or two plain sentences: what happens and why it hurts (max 220 characters) |
| `safer` | no | A safer way to reach the same goal |
| `examples.match` | yes | At least 2 commands that must trigger this rule |
| `examples.safe` | yes | At least 2 similar commands that must not trigger it |

## How text is prepared

Before matching, CmdGuard cleans up the code block:

- Lines ending in `\` are joined with the next line, so a multi-line command is one line.
- A leading `$ ` or PowerShell prompt is removed.
- Empty lines are skipped.
- Lines starting with `#`, `--` followed by a space, or `//` are treated as comments and skipped.

Your examples go through the same cleaning, so write them the way they appear in answers.

## `line` and `block` scope

- `line` (default): the pattern is tested against each cleaned line separately. Use this for almost everything.
- `block`: the pattern is tested once against all lines joined with `\n`. Use this only when meaning spans lines, such as SQL where `WHERE` can be on the next line. With `block` scope, add the `m` flag if you use `^` or `$` for line edges.

## Severity guide

| Level | Use when | Examples |
|---|---|---|
| `critical` | One command can destroy a whole system or disk, or give someone remote control | `rm -rf /`, `dd of=/dev/sda`, reverse shell |
| `high` | Can destroy important data or seriously weaken security | `DROP DATABASE`, `terraform destroy`, `curl \| bash`, `docker --privileged` |
| `medium` | Risky without care and often legitimate | `git reset --hard`, `git push --force`, `chmod 777` |
| `low` | Bad practice rather than direct danger | `curl -k`, `sudo pip install` |

Default setting shows medium and above, so `low` rules are quiet unless a user asks for everything.

## Writing a good pattern

Patterns are plain JavaScript regular expressions. Some habits that keep rules accurate:

- Start with `\b` before the command name so `form` does not match `format`.
- Use `\s+` between words, never a single space, because spacing varies.
- Use `[^\n]*` to say "anything else on this line". Avoid `.*` unless you set the `s` flag on purpose.
- Use a lookahead such as `(?=\s|$)` to say "the argument ends here". This is how `rm -rf /tmp/x` avoids matching `rm -rf /`.
- Use a negative lookahead to skip the safe variant, for example `--force(?=\s|$)` does not match `--force-with-lease`.
- Never nest repeating groups like `(a+)+` or `(.*)*`. Slow patterns fail the ReDoS test.
- For secrets, ignore placeholders so docs do not trigger warnings, as the `secrets` rules do: variables (`$TOKEN`), angle brackets (`<your-key>`) and words like `your` or `example`.

### JSON escaping

Inside JSON every backslash must be doubled. The regular expression `\bgit\s+push` is written as:

```json
"pattern": "\\bgit\\s+push"
```

A Windows path `C:\` in a pattern becomes `C:\\\\` (regex needs `\\`, and JSON doubles each one). If escaping gets confusing, build the pattern in a JavaScript console first, then use `JSON.stringify(pattern)` to get the correct string.

## Examples are the contract

Every example is checked on every test run:

- Each string in `examples.match` must trigger **this rule and produce exactly one finding** when tested against this rule alone.
- Each string in `examples.safe` must not trigger it.

Put realistic near-misses in `safe`. They are what protect the rule from over-matching later. Examples can contain `\n` for multi-line input.

## Checklist

- [ ] `id`, `title`, `severity`, `category`, `pattern`, `explain` are filled in
- [ ] At least 2 match and 2 safe examples, with realistic near-misses
- [ ] No real secrets anywhere
- [ ] `npm run build` and `npm test` pass
- [ ] `src/rules.bundle.js` is committed with the change
