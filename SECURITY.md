# Security policy

## Reporting a vulnerability

If you find a way that CmdGuard could leak data, run attacker-supplied code, or otherwise harm users, **do not open a public issue**. Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**.

Please include what you found, steps to reproduce it, and the browser version.

We aim to reply within a week and to publish a fix quickly for confirmed problems.

## What counts

- Any way a web page can inject HTML or script through a CmdGuard banner
- Any network request or data leak from the extension
- A rule pattern that can freeze a page (catastrophic backtracking)

## What does not count

- A dangerous command that CmdGuard does not warn about. That is a missing rule, so please open a normal *New rule* issue.
- A warning on a harmless command. Please open a *False positive* issue.

## Supported versions

Only the latest release receives fixes.
