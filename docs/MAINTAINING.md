# Maintainer guide

Notes for whoever runs the repository.

## 1. First-time GitHub setup

### Replace the placeholder

Several files contain `YOUR-GITHUB-USERNAME`. Replace it once with your real GitHub user or organisation name.

```bash
# Linux
grep -rl "YOUR-GITHUB-USERNAME" --exclude-dir=.git . | xargs sed -i 's/YOUR-GITHUB-USERNAME/your-real-name/g'

# macOS
grep -rl "YOUR-GITHUB-USERNAME" --exclude-dir=.git . | xargs sed -i '' 's/YOUR-GITHUB-USERNAME/your-real-name/g'
```

Also check the copyright name in `LICENSE`.

### Create the repository and push

1. On github.com choose **New repository**. Name it `cmdguard`, make it **Public**, and do **not** add a README, license or .gitignore (they already exist here).
2. In the project folder:

```bash
git init -b main
git add .
git commit -m "Initial release: CmdGuard 0.1.0"
git remote add origin https://github.com/your-real-name/cmdguard.git
git push -u origin main
```

With the GitHub CLI the same thing is `gh repo create cmdguard --public --source=. --push`.

### Repository settings worth switching on

- **About box:** description "Warns you before you run dangerous commands from AI answers. Local, open source." and topics `chrome-extension`, `security`, `devops`, `chatgpt`, `claude`, `shell`, `kubernetes`, `docker`.
- **Settings > General > Features:** enable **Issues** and **Discussions**.
- **Settings > Code security:** enable **Private vulnerability reporting** (the SECURITY.md relies on it).
- **Settings > Branches:** protect `main`. Require a pull request and require the **CI** check to pass before merging.
- **Labels:** create `new-rule`, `false-positive`, `bug`, `good first issue`, `help wanted`.
- Open 3 to 5 small issues labelled `good first issue`, for example "Add rules for `helm uninstall`" or "Add rules for `ansible` shell tasks". They show newcomers where to start.

## 2. Reviewing pull requests

For **rule** pull requests:

- CI is green (schema, examples, speed, bundle freshness).
- The warning is accurate and not noisy. Ask: would a careful engineer be annoyed to see it on a normal day? If yes, narrow the pattern or lower the severity.
- Examples contain realistic near-misses and no real secrets.
- `src/rules.bundle.js` changed together with the rule file.

For **code** pull requests, reject or question anything that adds:

- network requests, analytics, remote scripts or fonts
- `innerHTML`, `eval`, `new Function` or `document.write`
- new manifest permissions or wider site access
- runtime dependencies

Page text is untrusted. It must only ever be inserted with `textContent`.

## 3. Releasing a new version

1. Update the version in **both** `manifest.json` and `package.json`.
2. Add an entry to `CHANGELOG.md`.
3. Run `npm run build && npm test`.
4. Commit and tag:

```bash
git commit -am "Release v0.2.0"
git tag v0.2.0
git push && git push --tags
```

5. Build the extension zip. It only needs the files the browser loads, not tests or docs:

```bash
zip -r cmdguard-v0.2.0.zip manifest.json src icons
```

6. On GitHub open **Releases > Draft a new release**, choose the tag, paste the changelog entry and attach the zip.

## 4. Publishing on the Chrome Web Store (optional)

1. Register a Chrome Web Store developer account (there is a small one-time registration fee).
2. Upload the zip from step 3.5.
3. Fill in the listing: short description, longer description (reuse the top of the README), at least one screenshot (1280x800 works well) and the category (for example *Developer Tools*).
4. **Privacy tab:** link to `PRIVACY.md` on GitHub as the privacy policy. State that no user data is collected. Justify the `storage` permission ("remembers two user settings") and the site access ("reads code blocks on supported AI chat sites to show warnings locally").
5. Submit for review. Reviews can take from a few days to a few weeks.

Tip: keep `manifest.json` site list minimal. Each added site is another thing reviewers and users must trust.

## 5. When a supported website changes its layout

Symptom: banners stop appearing on one site. Cause: the site no longer uses `<pre>` for code, or hides code in a shadow DOM. Fix in `src/content.js` (`scanAll`) by adding a selector for that site, add a note in the README, and describe the change in the changelog. Keep the change small and tested with a simple DOM fixture where possible.
