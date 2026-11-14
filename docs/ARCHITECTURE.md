# CmdGuard Architecture

## System Overview

```mermaid
graph TB
    subgraph Browser["🌐 Browser (Chrome/Edge/Firefox)"]
        subgraph Extension["🧩 CmdGuard Extension (MV3)"]
            Popup["📋 Popup UI\n(popup.html/js/css)"]
            Content["📄 Content Script\n(content.js/css)"]
            Engine["⚙️ Rule Engine\n(engine.js)"]
            Rules["📜 Rules Bundle\n(rules.bundle.js)"]
            Storage["💾 chrome.storage.sync"]
        end

        subgraph Page["🤖 AI Chat Page"]
            DOM["📄 Page DOM\n<pre> code blocks"]
            CopyBtn["📋 Copy Buttons"]
        end
    end

    User["👤 User"] --> Popup
    User --> Page
    Popup -.->|settings| Storage
    Content -->|scan| DOM
    Content -->|compile| Rules
    Content -->|match| Engine
    Engine -->|findings| Content
    Content -->|inject| DOM
    Content -.->|intercept| CopyBtn
    CopyBtn -.->|modal| User
```

## Component Details

### 1. Popup UI (`src/popup.html`, `src/popup.js`, `src/popup.css`)
- **Purpose**: User settings interface
- **Features**:
  - Master enable/disable toggle
  - Severity threshold selector (critical/high/medium/low)
  - Copy interception toggle
  - GitHub repository link
- **Storage**: Reads/writes to `chrome.storage.sync`

### 2. Content Script (`src/content.js`, `src/content.css`)
- **Injection**: Runs on 7 AI chat domains at `document_idle`
- **Responsibilities**:
  - Scan `<pre>` code blocks via `MutationObserver`
  - Normalize text (join continuations, strip prompts, remove comments)
  - Apply rule engine to detect dangerous commands
  - Inject warning banners via `textContent` (never `innerHTML`)
  - Intercept copy buttons with confirmation modal
- **Isolation**: Runs in isolated world, cannot access page JS variables

### 3. Rule Engine (`src/engine.js`)
- **Pure Functions**: No DOM, no network, no side effects
- **Exports**: `compileRules`, `scan`, `toLogicalLines`, `highestSeverity`, `SEVERITY_ORDER`
- **Works in**: Browser (content script) and Node.js (tests)
- **Features**:
  - Line/block scope matching
  - Severity filtering
  - Deduplication per rule per block
  - Sorting by severity (critical first)

### 4. Rules Bundle (`src/rules.bundle.js`)
- **Source**: 131 rules across 11 categories in `rules/*.json`
- **Build**: `scripts/build-rules.js` compiles JSON → `self.CMDGUARD_RULES`
- **Format**: Array of compiled rule objects with `_re` (RegExp)
- **CI Check**: `npm run build && git diff --exit-code src/rules.bundle.js`

### 5. Rules (`rules/*.json`)
- **Categories**: 11 files (linux, git, docker, kubernetes, database, cloud, network, secrets, windows, ansible, macos, powershell, postgres, helm)
- **Schema**: id, title, severity, category, pattern, flags, scope, explain, safer, examples.match[], examples.safe[]
- **Validation**: Tests verify schema, examples match/don't match, ReDoS guard (<100ms)

### 6. Storage (`chrome.storage.sync`)
- **Keys**: `enabled`, `minSeverity`, `interceptCopy`
- **Sync**: Real-time via `onChanged` listener triggers re-scan
- **Quota**: ~30 bytes (well under 100KB limit)

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Page as AI Chat Page
    participant Content as Content Script
    participant Engine as Rule Engine
    participant Storage as chrome.storage.sync

    Note over Page: AI streams answer with code block
    Page->>Content: DOM mutation (new <pre>)
    Content->>Content: Debounced scan (300ms)
    Content->>Content: toLogicalLines(text)
    Content->>Engine: scan(text, rules, {minSeverity})
    Engine->>Content: findings[]
    Content->>Page: Inject banner DOM
    Content->>Page: Attach copy interceptor

    User->>Popup: Change settings
    Popup->>Storage: Set {enabled, minSeverity, interceptCopy}
    Storage->>Content: onChanged listener
    Content->>Content: Re-scan all blocks
```

## Build Pipeline

```mermaid
graph LR
    Rules["rules/*.json\n(11 files)"] --> Build["scripts/build-rules.js"]
    Build --> Bundle["src/rules.bundle.js"]
    Bundle --> Chrome["Chrome Extension"]
    Bundle --> Firefox["scripts/build-firefox.js"]
    Firefox --> Zip["dist/cmdguard-firefox-vX.Y.Z.zip"]
    
    Tests["tests/*.test.js"] --> CI["GitHub Actions CI"]
    CI -->|Pass| Release["GitHub Release"]
```

## File Structure

```
cmdguard/
├── manifest.json              # Chrome MV3
├── manifest.firefox.json      # Firefox MV3
├── package.json
├── HOW_IT_WORKS.md           # Detailed technical docs
├── CHANGELOG.md
├── CONTRIBUTING.md
├── RULES.md
├── PRIVACY.md
├── SECURITY.md
├── src/
│   ├── engine.js             # Rule engine (pure)
│   ├── content.js            # Content script
│   ├── content.css           # Banner styles
│   ├── popup.html            # Popup UI
│   ├── popup.js              # Popup logic
│   ├── popup.css             # Popup styles
│   └── rules.bundle.js       # Auto-generated
├── rules/
│   ├── ansible.json          # 17 rules
│   ├── database.json         # 17 rules (7 base + 10 PG)
│   ├── docker.json           # 6 rules
│   ├── git.json              # 6 rules
│   ├── helm.json             # 10 rules
│   ├── kubernetes.json       # 6 rules
│   ├── linux.json            # 19 rules
│   ├── macos.json            # 13 rules
│   ├── network.json          # 5 rules
│   ├── secrets.json          # 4 rules
│   ├── windows.json          # 20 rules (6 base + 7 PS + 7?)
│   ├── postgres.json         # 10 rules (in database.json)
│   └── powershell.json       # 7 rules (in windows.json)
├── scripts/
│   ├── build-rules.js
│   └── build-firefox.js
├── tests/
│   ├── engine.test.js
│   └── rules.test.js
├── dist/firefox/             # Firefox build output
└── docs/
    ├── ARCHITECTURE.md       # This file
    ├── HOW_IT_WORKS.md       # Deep dive
    ├── RULES.md              # Rule writing guide
    └── MAINTAINING.md        # Maintainer guide
```

## Security Boundaries

```mermaid
graph TB
    subgraph Trusted["✅ Trusted (Extension)"]
        Engine
        Rules
        Content
        Popup
    end

    subgraph Untrusted["❌ Untrusted (Page)"]
        DOM
        PageJS["Page JavaScript"]
        Network["Network"]
    end

    Content -.->|read| DOM
    Content -.->|write| DOM
    Content -.->|never| PageJS
    Content -.->|never| Network
    Popup -.->|storage| Storage
```

## Security Guarantees

| Threat | Mitigation |
|--------|------------|
| XSS via banner | `textContent` only, no `innerHTML` |
| Rule injection | Rules bundled at build time, not fetched |
| Data exfiltration | No network permissions |
| Settings tampering | `chrome.storage.sync` (user-controlled) |
| Copy hijacking | Original button click preserved, modal confirms |

## Performance Profile

| Metric | Value |
|--------|-------|
| Rule compilation | ~2ms (131 rules) |
| Single block scan | <1ms |
| Full page (50 blocks) | ~15ms |
| Memory | ~200KB |
| Debounce | 300ms |

---

*Generated for CmdGuard v0.3.0 | [View on GitHub](https://github.com/Jani-shiv/cmdguard)*