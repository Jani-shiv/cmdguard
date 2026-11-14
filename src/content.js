/*
 * CmdGuard content script.
 * Finds code blocks (<pre>) on AI chat pages, scans them locally with the
 * rules in rules.bundle.js, and shows a warning banner above risky blocks.
 *
 * Privacy: nothing leaves your browser. There are no network requests.
 * Safety: all page text is inserted with textContent, never innerHTML.
 */
(function () {
  'use strict';

  // Replace YOUR-GITHUB-USERNAME with the real GitHub user or organisation.
  const REPO_URL = 'https://github.com/YOUR-GITHUB-USERNAME/cmdguard';
  const MAX_BLOCK_CHARS = 20000;
  const DEBOUNCE_MS = 300;
  const DEFAULTS = { enabled: true, minSeverity: 'medium' };

  const engine = self.CmdGuardEngine;
  if (!engine || !Array.isArray(self.CMDGUARD_RULES)) return;

  const rules = engine.compileRules(self.CMDGUARD_RULES);
  let settings = Object.assign({}, DEFAULTS);
  const blockState = new WeakMap(); // <pre> -> { text, min, banner }
  let timer = null;

  const LABELS = { critical: 'Critical risk', high: 'High risk', medium: 'Medium risk', low: 'Low risk' };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function reportUrl(finding) {
    const title = encodeURIComponent('False positive: ' + finding.id);
    return REPO_URL + '/issues/new?template=false-positive.yml&title=' + title;
  }

  function buildBanner(findings) {
    const top = engine.highestSeverity(findings);
    const banner = el('div', 'cmdguard-banner cmdguard-sev-' + top);
    banner.setAttribute('role', 'note');
    banner.setAttribute('data-cmdguard', '1');

    const head = el('div', 'cmdguard-head');
    head.appendChild(el('span', 'cmdguard-badge', LABELS[top] || 'Warning'));
    head.appendChild(el('span', 'cmdguard-headline',
      'CmdGuard: check this command before you run it'));
    banner.appendChild(head);

    const list = el('ul', 'cmdguard-list');
    for (const f of findings) {
      const item = el('li', 'cmdguard-item cmdguard-sev-' + f.severity);
      item.appendChild(el('strong', 'cmdguard-title', f.title));
      item.appendChild(el('span', 'cmdguard-explain', ' ' + f.explain));
      item.appendChild(el('code', 'cmdguard-snippet', f.snippet));
      if (f.safer) {
        const safer = el('div', 'cmdguard-safer');
        safer.appendChild(el('strong', null, 'Safer: '));
        safer.appendChild(document.createTextNode(f.safer));
        item.appendChild(safer);
      }
      const link = el('a', 'cmdguard-report', 'Wrong warning? Report it');
      link.href = reportUrl(f);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.appendChild(link);
      list.appendChild(item);
    }
    banner.appendChild(list);
    return banner;
  }

  function removeBanner(pre) {
    const state = blockState.get(pre);
    if (state && state.banner && state.banner.parentNode) {
      state.banner.parentNode.removeChild(state.banner);
    }
    pre.classList.remove('cmdguard-flagged');
    blockState.delete(pre);
  }

  function processBlock(pre) {
    if (!settings.enabled) {
      if (blockState.has(pre)) removeBanner(pre);
      return;
    }
    const text = pre.innerText || pre.textContent || '';
    if (!text.trim() || text.length > MAX_BLOCK_CHARS) {
      if (blockState.has(pre)) removeBanner(pre);
      return;
    }

    const prev = blockState.get(pre);
    const bannerAlive = !prev || !prev.banner || prev.banner.isConnected;
    if (prev && prev.text === text && prev.min === settings.minSeverity && bannerAlive) return;

    const findings = engine.scan(text, rules, { minSeverity: settings.minSeverity });
    if (prev && prev.banner && prev.banner.parentNode) prev.banner.parentNode.removeChild(prev.banner);

    if (!findings.length || !pre.parentNode) {
      pre.classList.remove('cmdguard-flagged');
      blockState.set(pre, { text, min: settings.minSeverity, banner: null });
      return;
    }

    const banner = buildBanner(findings);
    pre.parentNode.insertBefore(banner, pre);
    pre.classList.add('cmdguard-flagged');
    blockState.set(pre, { text, min: settings.minSeverity, banner });
  }

  function scanAll() {
    document.querySelectorAll('pre').forEach(processBlock);
  }

  function scheduleScan() {
    clearTimeout(timer);
    timer = setTimeout(scanAll, DEBOUNCE_MS);
  }

  function startObserving() {
    const observer = new MutationObserver(scheduleScan);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    scanAll();
  }

  function loadSettings(done) {
    try {
      chrome.storage.sync.get(DEFAULTS, (stored) => {
        if (!chrome.runtime.lastError && stored) settings = Object.assign({}, DEFAULTS, stored);
        done();
      });
    } catch (e) {
      done();
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const key of Object.keys(changes)) {
        if (key in DEFAULTS) settings[key] = changes[key].newValue;
      }
      scanAll();
    });
  } catch (e) { /* storage not available: use defaults */ }

  loadSettings(() => {
    if (document.body) startObserving();
    else document.addEventListener('DOMContentLoaded', startObserving, { once: true });
  });
})();
