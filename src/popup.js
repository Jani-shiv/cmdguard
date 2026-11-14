(function () {
  'use strict';
  const REPO_URL = 'https://github.com/Jani-shiv/cmdguard';
  const DEFAULTS = { enabled: true, minSeverity: 'medium', interceptCopy: true };

  const enabled = document.getElementById('enabled');
  const minSeverity = document.getElementById('minSeverity');
  const interceptCopy = document.getElementById('interceptCopy');
  document.getElementById('repo').href = REPO_URL;

  chrome.storage.sync.get(DEFAULTS, (s) => {
    enabled.checked = !!s.enabled;
    minSeverity.value = s.minSeverity;
    interceptCopy.checked = !!s.interceptCopy;
    minSeverity.disabled = !s.enabled;
  });

  enabled.addEventListener('change', () => {
    minSeverity.disabled = !enabled.checked;
    chrome.storage.sync.set({ enabled: enabled.checked });
  });

  minSeverity.addEventListener('change', () => {
    chrome.storage.sync.set({ minSeverity: minSeverity.value });
  });

  interceptCopy.addEventListener('change', () => {
    chrome.storage.sync.set({ interceptCopy: interceptCopy.checked });
  });
})();
