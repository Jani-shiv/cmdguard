/*
 * CmdGuard engine: pure functions, no DOM, no network.
 * Works in the browser (as a content script) and in Node (for tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CmdGuardEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SEVERITY_ORDER = { low: 1, medium: 2, high: 3, critical: 4 };
  const SEVERITIES = Object.keys(SEVERITY_ORDER);
  const MAX_SNIPPET = 140;

  /**
   * Turn a code block into "logical lines":
   *  - joins lines that end with a backslash (shell line continuation)
   *  - strips common prompts ("$ ", "PS C:\> ")
   *  - drops empty lines and full-line comments (#, --, //)
   */
  function toLogicalLines(text) {
    if (typeof text !== 'string') return [];
    const joined = text.replace(/\r\n?/g, '\n').replace(/[ \t]*\\\n[ \t]*/g, ' ');
    const lines = [];
    for (let line of joined.split('\n')) {
      line = line.trim();
      if (!line) continue;
      line = line.replace(/^\$\s+/, '').replace(/^PS [^>\n]*>\s*/, '');
      if (!line) continue;
      if (/^#/.test(line) || /^--(\s|$)/.test(line) || /^\/\//.test(line)) continue;
      lines.push(line);
    }
    return lines;
  }

  /** Compile raw rule objects (from rules/*.json) into runnable rules. */
  function compileRules(rawRules) {
    const out = [];
    for (const rule of rawRules || []) {
      try {
        out.push(Object.assign({}, rule, {
          _re: new RegExp(rule.pattern, rule.flags || ''),
          scope: rule.scope === 'block' ? 'block' : 'line',
        }));
      } catch (err) {
        if (typeof console !== 'undefined') {
          console.warn('[CmdGuard] Skipping rule with invalid pattern:', rule && rule.id, err.message);
        }
      }
    }
    return out;
  }

  function snippet(s) {
    s = String(s).replace(/\s+/g, ' ').trim();
    return s.length > MAX_SNIPPET ? s.slice(0, MAX_SNIPPET - 1) + '…' : s;
  }

  /**
   * Scan text and return findings, highest severity first.
   * @param {string} text            code block text
   * @param {object[]} compiledRules result of compileRules()
   * @param {{minSeverity?: string, lang?: string}} [opts]
   *        lang: 'en' (default), 'hi' or 'gu' — uses rule.i18n[lang]
   *        title/explain when present, falls back to English.
   */
  function scan(text, compiledRules, opts) {
    const min = SEVERITY_ORDER[(opts && opts.minSeverity) || 'low'] || 1;
    const lines = toLogicalLines(text);
    if (!lines.length) return [];
    const block = lines.join('\n');
    const found = new Map();

    for (const rule of compiledRules) {
      if ((SEVERITY_ORDER[rule.severity] || 0) < min) continue;
      let hit = null;
      if (rule.scope === 'block') {
        const m = rule._re.exec(block);
        if (m) hit = m[0];
      } else {
        for (const line of lines) {
          const m = rule._re.exec(line);
          if (m) { hit = line; break; }
        }
      }
      if (hit !== null && !found.has(rule.id)) {
        const loc = (opts && opts.lang && rule.i18n && rule.i18n[opts.lang]) || {};
        found.set(rule.id, {
          id: rule.id,
          title: loc.title || rule.title,
          severity: rule.severity,
          category: rule.category,
          explain: loc.explain || rule.explain,
          safer: rule.safer || null,
          snippet: snippet(hit),
        });
      }
    }

    return Array.from(found.values()).sort(
      (a, b) => SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] || a.id.localeCompare(b.id)
    );
  }

  function highestSeverity(findings) {
    let best = null;
    for (const f of findings) {
      if (!best || SEVERITY_ORDER[f.severity] > SEVERITY_ORDER[best]) best = f.severity;
    }
    return best;
  }

  return { SEVERITY_ORDER, SEVERITIES, toLogicalLines, compileRules, scan, highestSeverity };
});
