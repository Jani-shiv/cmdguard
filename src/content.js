/*
 * CmdGuard content script.
 * Finds code blocks (<pre>) on AI chat pages, scans them locally with the
 * rules in rules.bundle.js, and shows a warning banner above risky blocks.
 * Also intercepts copy buttons on risky code blocks.
 *
 * Privacy: nothing leaves your browser. There are no network requests.
 * Safety: all page text is inserted with textContent, never innerHTML.
 */
(function () {
  'use strict';

  const REPO_URL = 'https://github.com/Jani-shiv/cmdguard';
  const MAX_BLOCK_CHARS = 20000;
  const DEBOUNCE_MS = 300;
  const DEFAULTS = { enabled: true, minSeverity: 'medium', interceptCopy: true, lang: (navigator.language || 'en').slice(0, 2) };

  const engine = self.CmdGuardEngine;
  if (!engine || !Array.isArray(self.CMDGUARD_RULES)) return;

  const rules = engine.compileRules(self.CMDGUARD_RULES);
  let settings = Object.assign({}, DEFAULTS);
  const blockState = new WeakMap(); // <pre> -> { text, min, banner, copyBtn, findings }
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

  function buildCopyModal(findings) {
    const top = engine.highestSeverity(findings);
    const modal = el('div', 'cmdguard-copy-modal cmdguard-sev-' + top);
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const overlay = el('div', 'cmdguard-modal-overlay');
    modal.appendChild(overlay);

    const box = el('div', 'cmdguard-modal-box');
    box.appendChild(el('div', 'cmdguard-modal-header',
      el('span', 'cmdguard-modal-badge', LABELS[top] || 'Warning'),
      el('span', 'cmdguard-modal-title', 'Copy risky command?')
    ));

    const list = el('ul', 'cmdguard-modal-list');
    for (const f of findings) {
      const item = el('li', 'cmdguard-modal-item cmdguard-sev-' + f.severity);
      item.appendChild(el('strong', 'cmdguard-modal-title', f.title));
      item.appendChild(el('span', 'cmdguard-modal-explain', ' ' + f.explain));
      item.appendChild(el('code', 'cmdguard-modal-snippet', f.snippet));
      if (f.safer) {
        const safer = el('div', 'cmdguard-modal-safer');
        safer.appendChild(el('strong', null, 'Safer: '));
        safer.appendChild(document.createTextNode(f.safer));
        item.appendChild(safer);
      }
      list.appendChild(item);
    }
    box.appendChild(list);

    const btns = el('div', 'cmdguard-modal-buttons');
    const cancelBtn = el('button', 'cmdguard-btn cmdguard-btn-cancel', 'Cancel copy');
    cancelBtn.addEventListener('click', () => modal.remove());
    const copyBtn = el('button', 'cmdguard-btn cmdguard-btn-copy', 'Copy anyway');
    copyBtn.addEventListener('click', () => {
      modal.remove();
      const state = blockState.get(copyBtn.dataset.pre);
      if (state && state.copyBtn) {
        state.copyBtn.click();
      }
    });
    btns.appendChild(cancelBtn);
    btns.appendChild(copyBtn);
    box.appendChild(btns);
    modal.appendChild(box);

    overlay.addEventListener('click', () => modal.remove());
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', esc);
      }
    });

    return modal;
  }

  function removeBanner(pre) {
    const state = blockState.get(pre);
    if (state && state.banner && state.banner.parentNode) {
      state.banner.parentNode.removeChild(state.banner);
    }
    pre.classList.remove('cmdguard-flagged');
    blockState.delete(pre);
  }

  function attachCopyInterceptor(pre, findings) {
    if (!settings.interceptCopy) return;
    if (!findings.length) return;

    const copyBtn = findCopyButton(pre);
    if (!copyBtn) return;

    const state = blockState.get(pre) || {};
    state.copyBtn = copyBtn;
    state.findings = findings;
    blockState.set(pre, state);

    copyBtn.addEventListener('click', function handleCopyClick(e) {
      const existingModal = document.querySelector('.cmdguard-copy-modal');
      if (existingModal) return;
      e.preventDefault();
      e.stopPropagation();
      const modal = buildCopyModal(findings);
      copyBtn.dataset.pre = pre;
      document.body.appendChild(modal);
    }, { capture: true });
  }

  function findCopyButton(pre) {
    const container = pre.parentElement;
    if (!container) return null;

    const selectors = [
      'button[aria-label*="copy" i]',
      'button[title*="copy" i]',
      'button:has(svg[data-icon*="copy" i])',
      '[data-testid*="copy" i]',
      '.copy-button',
      '.copy-btn',
      'button.copy',
      '[role="button"][aria-label*="copy" i]'
    ];

    for (const selector of selectors) {
      try {
        const btn = container.querySelector(selector);
        if (btn) return btn;
      } catch (e) { /* invalid selector, skip */ }
    }

    const buttons = container.querySelectorAll('button, [role="button"]');
    for (const btn of buttons) {
      const text = (btn.textContent || btn.getAttribute('aria-label') || btn.getAttribute('title') || '').toLowerCase();
      if (text.includes('copy')) return btn;
    }

    return null;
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
    if (prev && prev.text === text && prev.min === settings.minSeverity && prev.lang === settings.lang && bannerAlive) return;

    const findings = engine.scan(text, rules, { minSeverity: settings.minSeverity, lang: settings.lang });
    if (prev && prev.banner && prev.banner.parentNode) prev.banner.parentNode.removeChild(prev.banner);

    if (!findings.length || !pre.parentNode) {
      pre.classList.remove('cmdguard-flagged');
      blockState.set(pre, { text, min: settings.minSeverity, lang: settings.lang, banner: null });
      return;
    }

    const banner = buildBanner(findings);
    pre.parentNode.insertBefore(banner, pre);
    pre.classList.add('cmdguard-flagged');
    blockState.set(pre, { text, min: settings.minSeverity, lang: settings.lang, banner, findings });

    attachCopyInterceptor(pre, findings);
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
