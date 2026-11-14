(function () {
  'use strict';
  // Replace YOUR-GITHUB-USERNAME with the real GitHub user or organisation.
  const REPO_URL = 'https://github.com/YOUR-GITHUB-USERNAME/cmdguard';
  const DEFAULTS = { enabled: true, minSeverity: 'medium' };

  const enabled = document.getElementById('enabled');
  const minSeverity = document.getElementById('minSeverity');
  document.getElementById('repo').href = REPO_URL;

  chrome.storage.sync.get(DEFAULTS, (s) => {
    enabled.checked = !!s.enabled;
    minSeverity.value = s.minSeverity;
    minSeverity.disabled = !s.enabled;
  });

  enabled.addEventListener('change', () => {
    minSeverity.disabled = !enabled.checked;
    chrome.storage.sync.set({ enabled: enabled.checked });
  });

  minSeverity.addEventListener('change', () => {
    chrome.storage.sync.set({ minSeverity: minSeverity.value });
  });
})();
