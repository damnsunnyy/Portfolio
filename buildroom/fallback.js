(() => {
  const showFallback = (message) => {
    const fallback = document.querySelector('#fallback');
    const loading = document.querySelector('#loading');
    const status = document.querySelector('#loading-status');
    if (fallback) {
      fallback.hidden = false;
      const note = fallback.querySelector('p');
      if (note && message) note.textContent = `3D startup error: ${message}. Your résumé, projects and contact links remain available below.`;
    }
    if (status) status.textContent = 'The interactive room could not start.';
    if (window.__studioFailed) window.__studioFailed(new Error(message || 'The interactive room could not start.'));
    else if (loading) loading.classList.add('done');
  };
  addEventListener('error', (event) => {
    if (event.target?.tagName === 'SCRIPT' && event.target.type === 'module') {
      showFallback(event.message || `Could not load module: ${event.target.src || 'unknown module'}`);
    }
  }, true);
  addEventListener('unhandledrejection', (event) => {
    showFallback(event.reason?.message || String(event.reason || 'Unknown module loading error'));
  });
})();