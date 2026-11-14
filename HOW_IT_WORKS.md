# How CmdGuard Works on Chrome

A deep dive into the architecture, internals, and Chrome-specific implementation of CmdGuard.

---

## Table of Contents

1. [Overview](#overview)
2. [Chrome Extension Architecture](#chrome-extension-architecture)
3. [Manifest V3 Details](#manifest-v3-details)
4. [Content Script Injection](#content-script-injection)
5. [Code Block Detection](#code-block-detection)
6. [Rule Engine](#rule-engine)
7. [Banner Rendering](#banner-rendering)
8. [Copy Interception](#copy-interception)
9. [Settings & Storage](#settings--storage)
10. [Privacy & Security](#privacy--security)
11. [Firefox Differences](#firefox-differences)
12. [Debugging & Development](#debugging--development)

---

## Overview

CmdGuard is a **Manifest V3 Chrome extension** that runs entirely in the browser with **zero network requests**. It detects dangerous commands in AI chat responses and displays warning banners above them.

### Key Properties

| Property | Value |
|----------|-------|
| **Extension Type** | Manifest V3 Content Script + Popup |
| **Permissions** | `storage` only |
| **Host Permissions** | 7 AI chat domains (chatgpt.com, claude.ai, gemini.google.com, etc.) |
| **Network Access** | None (100% local) |
| **Dependencies** | Zero (vanilla JS, no build step required for users) |
| **Rules** | 131 patterns across 11 categories |

---

## Chrome Extension Architecture

### Manifest V3 Structure

```
┌─────────────────────────────────────────────────────────────┐
│                      MANIFEST V3                            │
├─────────────────────────────────────────────────────────────┤
│  "permissions": ["storage"]                                 │
│  "host_permissions": ["https://chatgpt.com/*", ...]        │
│  "content_scripts": [{                                      │
│      "matches": ["https://chatgpt.com/*", ...],            │
│      "js": ["engine.js", "rules.bundle.js", "content.js"], │
│      "css": ["content.css"],                                │
│      "run_at": "document_idle"                              │
│  }]                                                         │
│  "action": { "default_popup": "popup.html" }               │
└─────────────────────────────────────────────────────────────┘
```

### Component Diagram

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  POPUP      │     │  CONTENT    │     │  RULES      │
│  (popup.*)  │     │  (content.*)│     │  (rules/*.json)│
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │ settings          │                   │ build
       ▼                   ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                    CHROME.STORAGE.SYNC                       │
│  { enabled: true, minSeverity: "medium", interceptCopy: true }│
└─────────────────────────────────────────────────────────────┘
```

---

## Manifest V3 Details

### Permissions Explained

| Permission | Purpose |
|------------|---------|
| `storage` | Persist user settings (enabled, severity threshold, copy interception) |
| `host_permissions` | Access to 7 AI chat domains to read code blocks |

### Why No Other Permissions?

- ❌ **No `activeTab`** - We don't need tab access
- ❌ **No `scripting`** - Content scripts are declarative
- ❌ **No `webRequest`** - Zero network interception
- ❌ **No `tabs`** - Don't need tab metadata
- ✅ **Only `storage`** - Minimal attack surface

### Content Security Policy

```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  }
}
```

- No inline scripts in popup.html
- No `eval()`, `new Function()`, or `innerHTML`
- All text inserted via `textContent` only

---

## Content Script Injection

### Injection Points

The content script runs on **7 AI chat domains**:

| Domain | Match Pattern |
|--------|---------------|
| ChatGPT | `https://chatgpt.com/*`, `https://chat.openai.com/*` |
| Claude | `https://claude.ai/*` |
| Gemini | `https://gemini.google.com/*` |
| Perplexity | `https://www.perplexity.ai/*` |
| Copilot | `https://copilot.microsoft.com/*` |
| DeepSeek | `https://chat.deepseek.com/*` |

### Execution Context

```
Document Load
      │
      ▼
run_at: "document_idle"
      │
      ▼
Content Scripts Injected
      │
      ├── engine.js (rule engine)
      ├── rules.bundle.js (131 compiled rules)
      ├── content.js (DOM logic)
      └── content.css (banner styles)
      │
      ▼
MutationObserver Starts
      │
      ▼
Initial scanAll() → finds existing <pre> blocks
      │
      ▼
Debounced re-scan on DOM mutations (300ms)
```

### Isolation

- **Isolated World**: Content scripts run in isolated JavaScript world
- **No DOM Access Conflicts**: Can't be interfered with by page scripts
- **Access to DOM**: Full read/write access to page DOM
- **No Access to Page JS Variables**: Complete isolation

---

## Code Block Detection

### Finding Code Blocks

```javascript
// In content.js - scanAll()
document.querySelectorAll('pre').forEach(processBlock);
```

### Supported Formats

| Format | Example | Detected? |
|--------|---------|-----------|
| `<pre><code>...</code></pre>` | Standard markdown | ✅ |
| `<pre>...</pre>` | Plain code block | ✅ |
| Nested in shadows | Some AI sites | ⚠️ Limited |

### Text Extraction & Normalization

Before pattern matching, text is cleaned:

```javascript
function toLogicalLines(text) {
  return text
    .replace(/\r\n?/g, '\n')           // Normalize line endings
    .replace(/[ \t]*\\\n[ \t]*/g, ' ') // Join backslash continuations
    .split('\n')
    .map(line => line.trim())
    .filter(line => line)               // Remove empty
    .map(line => line.replace(/^\$\s+/, '')  // Strip $ prompt
              .replace(/^PS [^>\n]*>\s*/, '')) // Strip PS prompt
    .filter(line => !/^#/.test(line)        // Skip # comments
              && !/^--(\s|$)/.test(line)    // Skip -- SQL comments
              && !/^\/\//.test(line));      // Skip // JS comments
}
```

### Why This Matters

| Input | After Processing |
|-------|------------------|
| `$ sudo rm -rf /` | `sudo rm -rf /` |
| `docker run \\\n  --privileged` | `docker run --privileged` |
| `# rm -rf /` | *(removed - comment)* |

---

## Rule Engine

### Rule Structure

```json
{
  "id": "linux-rm-rf-root",
  "title": "Recursive delete of / or your home folder",
  "severity": "critical",
  "category": "linux",
  "pattern": "\\brm(?=[^|;&\\n]*?\\s(?:-[A-Za-z]*[rR]|--recursive))\\s+...",
  "explain": "Deletes the whole system...",
  "safer": "Delete one specific folder...",
  "examples": {
    "match": ["rm -rf /", "sudo rm -rf /*"],
    "safe": ["rm -rf ./build", "rm -rf /tmp/build"]
  }
}
```

### Pattern Compilation

```javascript
// In engine.js
function compileRules(rawRules) {
  return rawRules.map(rule => ({
    ...rule,
    _re: new RegExp(rule.pattern, rule.flags || ''),
    scope: rule.scope === 'block' ? 'block' : 'line'
  }));
}
```

### Matching Algorithm

```javascript
function scan(text, compiledRules, options) {
  const lines = toLogicalLines(text);
  const block = lines.join('\n');
  
  for (const rule of compiledRules) {
    // Severity filter
    if (SEVERITY_ORDER[rule.severity] < minSeverity) continue;
    
    let hit = null;
    if (rule.scope === 'block') {
      hit = rule._re.exec(block);
    } else {
      for (const line of lines) {
        if (rule._re.exec(line)) { hit = line; break; }
      }
    }
    
    if (hit && !found.has(rule.id)) {
      found.set(rule.id, {
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        category: rule.category,
        explain: rule.explain,
        safer: rule.safer,
        snippet: snippet(hit)
      });
    }
  }
  
  return sortBySeverity(found.values());
}
```

### Scope Types

| Scope | Behavior | Use Case |
|-------|----------|----------|
| `line` (default) | Test each logical line | Most commands |
| `block` | Test entire block as one | Multi-line SQL (WHERE on next line) |

### Severity Levels

```
critical (4) → high (3) → medium (2) → low (1)
```

Default threshold: **medium** (shows critical, high, medium)

---

## Banner Rendering

### Banner Structure

```html
<div class="cmdguard-banner cmdguard-sev-critical" role="note" data-cmdguard="1">
  <div class="cmdguard-head">
    <span class="cmdguard-badge">Critical risk</span>
    <span class="cmdguard-headline">CmdGuard: check this command before you run it</span>
  </div>
  <ul class="cmdguard-list">
    <li class="cmdguard-item cmdguard-sev-critical">
      <strong class="cmdguard-title">Recursive delete of / or your home folder</strong>
      <span class="cmdguard-explain"> Deletes the whole system...</span>
      <code class="cmdguard-snippet">rm -rf /</code>
      <div class="cmdguard-safer"><strong>Safer: </strong>Delete one specific folder...</div>
      <a class="cmdguard-report" href="...">Wrong warning? Report it</a>
    </li>
  </ul>
</div>
```

### Security: textContent Only

```javascript
// SAFE - never uses innerHTML
const node = document.createElement('span');
node.textContent = userProvidedText;  // Escaped automatically
```

### CSS Architecture

```css
.cmdguard-banner {
  --cg-accent: #ca8a04;           /* Medium (default) */
  border-left: 5px solid var(--cg-accent);
  background: color-mix(in srgb, var(--cg-accent) 14%, transparent);
}

.cmdguard-sev-critical { --cg-accent: #dc2626; }  /* Red */
.cmdguard-sev-high     { --cg-accent: #ea580c; }  /* Orange */
.cmdguard-sev-medium   { --cg-accent: #ca8a04; }  /* Amber */
.cmdguard-sev-low      { --cg-accent: #2563eb; }  /* Blue */
```

### Theme Compatibility

- Uses `color-mix()` for automatic light/dark adaptation
- Inherits `color: inherit` for text
- Works on ChatGPT dark/light, Claude, Gemini themes

---

## Copy Interception

### Feature Overview

When enabled (default: **on**), clicking a copy button on a flagged code block shows a confirmation modal instead of copying immediately.

### Detection Strategy

```javascript
function findCopyButton(pre) {
  const container = pre.parentElement;
  const selectors = [
    'button[aria-label*="copy" i]',
    'button[title*="copy" i]',
    'button:has(svg[data-icon*="copy" i])',
    '[data-testid*="copy" i]',
    '.copy-button', '.copy-btn', 'button.copy',
    '[role="button"][aria-label*="copy" i]'
  ];
  // ... fallback to text content search
}
```

### Modal Flow

```
User clicks copy button
        │
        ▼
┌─────────────────────────────────────┐
│        MODAL OVERLAY                │
│  ╔═══════════════════════════════╗  │
│  ║  🔴 Critical risk  Copy risky?  ║  │
│  ╠═══════════════════════════════╣  │
│  ║  █ Recursive delete of /        ║  │
│  ║    Deletes the whole system...  ║  │
│  ║    █ rm -rf /                   ║  │
│  ║    Safer: Delete specific...    ║  │
│  ╠═══════════════════════════════╣  │
│  ║  [Cancel copy] [Copy anyway]    ║  │
│  ╚═══════════════════════════════╝  │
└─────────────────────────────────────┘
        │
        ├── "Cancel" → Modal closes, copy prevented
        │
        └── "Copy anyway" → Original copy button clicked programmatically
```

### Implementation Details

- **Capture Phase**: Event listener with `{ capture: true }` to intercept before default
- **Original Click Preserved**: Stores reference to original copy button
- **Accessibility**: Focus trap, Escape to close, ARIA roles
- **No Clipboard API**: Uses original button's native behavior

---

## Settings & Storage

### Storage Schema

```javascript
{
  enabled: true,           // Master toggle
  minSeverity: "medium",   // "critical" | "high" | "medium" | "low"
  interceptCopy: true      // Copy button interception
}
```

### Persistence

```javascript
// Load on startup
chrome.storage.sync.get(DEFAULTS, (stored) => {
  settings = { ...DEFAULTS, ...stored };
});

// Real-time sync
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync') {
    for (const key of Object.keys(changes)) {
      if (key in DEFAULTS) settings[key] = changes[key].newValue;
    }
    scanAll(); // Re-scan with new settings
  }
});
```

### Sync Behavior

- **Storage Area**: `chrome.storage.sync` (synced across devices)
- **Quota**: ~100KB (we use < 1KB)
- **Real-time**: Changes apply immediately via `onChanged` listener

---

## Privacy & Security

### Data Flow

```
┌────────────────────────────────────────────────────────────┐
│                     USER'S BROWSER                          │
│                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    │
│  │ AI Chat     │───▶│ Content     │───▶│ Rule Engine │    │
│  │ Page DOM    │    │ Script      │    │ (local)     │    │
│  └─────────────┘    └─────────────┘    └──────┬──────┘    │
│                                                │           │
│                                                ▼           │
│                                        ┌─────────────┐    │
│                                        │ Banner DOM  │    │
│                                        │ (in page)   │    │
│                                        └─────────────┘    │
│                                                             │
│  ❌ NO network requests                                     │
│  ❌ NO analytics                                            │
│  ❌ NO telemetry                                            │
│  ❌ NO external resources                                   │
│  ✅ 100% local processing                                   │
└────────────────────────────────────────────────────────────┘
```

### What We Store

| Data | Location | Size |
|------|----------|------|
| `enabled` | `chrome.storage.sync` | ~10 bytes |
| `minSeverity` | `chrome.storage.sync` | ~10 bytes |
| `interceptCopy` | `chrome.storage.sync` | ~10 bytes |

### What We DON'T Store

- ❌ No command history
- ❌ No matched commands
- ❌ No page URLs
- ❌ No user identifiers
- ❌ No analytics

### Code Safety

- **No `eval` / `Function` constructor**
- **No `innerHTML`** - Only `textContent` and `createElement`
- **No dynamic code execution**
- **CSP compliant** - No inline scripts

---

## Firefox Differences

### Manifest Differences

| Aspect | Chrome | Firefox |
|--------|--------|---------|
| Manifest | `manifest.json` | `manifest.firefox.json` |
| ID | Auto-generated | `"cmdguard@jani-shiv.github.io"` |
| `browser` namespace | ❌ | ✅ (polyfilled) |
| ZIP format | `.zip` | `.zip` (same) |

### Build Process

```bash
# Chrome
npm run build

# Firefox
npm run build:firefox
# Creates dist/cmdguard-firefox-v0.3.0.zip
```

### API Polyfill

Firefox uses `browser.*` instead of `chrome.*`:

```javascript
// In content.js - auto-detect
const storage = typeof browser !== 'undefined' ? browser.storage : chrome.storage;
```

### AMO Submission

Firefox package requires:
- Explicit extension ID
- Signed by Mozilla (AMO)
- Review process (1-7 days)

---

## Debugging & Development

### Loading Unpacked (Chrome)

```bash
# 1. Clone repo
git clone https://github.com/Jani-shiv/cmdguard.git
cd cmdguard

# 2. Build rules
npm run build

# 3. Chrome → Extensions → Developer mode → Load unpacked
# Select the cmdguard folder
```

### Console Debugging

```javascript
// In DevTools console on AI chat page
// Check if engine loaded
console.log('Engine:', self.CmdGuardEngine);
console.log('Rules:', self.CMDGUARD_RULES?.length);

// Manual scan
const engine = self.CmdGuardEngine;
const rules = engine.compileRules(self.CMDGUARD_RULES);
console.log(engine.scan('rm -rf /', rules));
```

### Debug Banner Styles

```css
/* Force banner visibility for testing */
.cmdguard-banner {
  display: block !important;
}

/* Test all severities */
.cmdguard-sev-critical { --cg-accent: #dc2626; }
.cmdguard-sev-high { --cg-accent: #ea580c; }
```

### Testing Rules

```bash
# Run all tests
npm test

# Test specific rule
node -e "
const engine = require('./src/engine.js');
const fs = require('fs');
const bundle = fs.readFileSync('src/rules.bundle.js', 'utf8');
const rules = JSON.parse(bundle.match(/self\.CMDGUARD_RULES = (\[[\s\S]*?\]);/)[1]);
const rule = rules.find(r => r.id === 'linux-rm-rf-root');
const compiled = require('./src/engine.js').compileRules([rule]);
console.log(require('./src/engine.js').scan('rm -rf /', compiled));
"
```

### Adding a Rule

1. **Edit** `rules/<category>.json`
2. **Add** rule with `match`/`safe` examples (min 2 each)
3. **Build** `npm run build`
4. **Test** `npm test`
5. **Commit** both rule file and `src/rules.bundle.js`

---

## File Structure

```
cmdguard/
├── manifest.json              # Chrome Manifest V3
├── manifest.firefox.json      # Firefox Manifest V3
├── package.json               # npm scripts
├── src/
│   ├── engine.js              # Rule engine (pure functions)
│   ├── content.js             # Content script (DOM logic)
│   ├── content.css            # Banner styles
│   ├── popup.html             # Toolbar popup
│   ├── popup.js               # Popup logic
│   ├── popup.css              # Popup styles
│   └── rules.bundle.js        # Compiled rules (auto-generated)
├── rules/
│   ├── ansible.json           # 17 rules
│   ├── database.json          # 10 PostgreSQL rules
│   ├── docker.json            # 6 rules
│   ├── git.json               # 6 rules
│   ├── helm.json              # 10 rules
│   ├── kubernetes.json        # 6 rules
│   ├── linux.json             # 19 rules
│   ├── macos.json             # 13 rules
│   ├── network.json           # 5 rules
│   ├── secrets.json           # 4 rules
│   └── windows.json           # 13 PowerShell rules
├── scripts/
│   ├── build-rules.js         # Compiles rules/*.json → rules.bundle.js
│   └── build-firefox.js       # Creates Firefox .zip
├── tests/
│   ├── engine.test.js         # Engine unit tests
│   └── rules.test.js          # Rule schema + example validation
└── dist/firefox/              # Firefox build output (gitignored)
```

---

## Performance

### Benchmarks

| Operation | Time |
|-----------|------|
| Rule compilation (131 rules) | ~2ms |
| Scan 1KB code block | <1ms |
| Scan 10KB code block | ~3ms |
| Full page scan (50 blocks) | ~15ms |
| Memory usage | ~200KB |

### Optimizations

- **Debounced scanning**: 300ms delay on mutations
- **State caching**: WeakMap tracks processed blocks
- **Severity filtering**: Early exit for low-severity rules
- **Single-match per rule**: Stops after first hit per block

---

## Troubleshooting

### Banner Not Appearing

1. Check if domain is in `manifest.json` matches
2. Verify `pre` element exists: `document.querySelectorAll('pre').length`
3. Check console for errors: `CmdGuardEngine` loaded?

### False Positives

1. Use "Report it" link on banner
2. Or open issue with rule ID and command
3. We'll refine pattern or lower severity

### Performance Issues

- Reduce `MAX_BLOCK_CHARS` (default 20000)
- Increase `DEBOUNCE_MS` (default 300ms)
- Disable copy interception if not needed

---

## Resources

- [Chrome Extensions Manifest V3](https://developer.chrome.com/docs/extensions/mv3/)
- [Content Scripts Guide](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)
- [Storage API](https://developer.chrome.com/docs/extensions/reference/storage/)
- [MutationObserver](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver)

---

*Last updated: v0.3.0 | For developers contributing to CmdGuard*