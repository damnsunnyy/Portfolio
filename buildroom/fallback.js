(() => {
  const showFallback = (message) => {
    const fallback = document.querySelector('#fallback');
    const loading = document.querySelector('#loading');
    const status = document.querySelector('#loading-status');
    if (fallback) {
      fallback.hidden = false;
      const note = fallback.querySelector('p');
      if (note && message) note.textContent = `${message} You can still open every project, résumé, and contact link below.`;
    }
    if (status) status.textContent = 'The interactive room could not start.';
    if (loading) loading.classList.add('done');
  };
  addEventListener('error', (event) => {
    if (event.target?.tagName === 'SCRIPT' && event.target.type === 'module') showFallback('The 3D library could not load.');
  }, true);
  addEventListener('unhandledrejection', (event) => {
    if (String(event.reason || '').includes('module')) showFallback('The 3D library could not load.');
  });
})();
