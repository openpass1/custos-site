/* Each thumbnail links to its viewer as a fragment when scripting is unavailable. */
(() => {
  for (const thumbnail of document.querySelectorAll('.screenshot[aria-controls]')) {
    const viewer = document.getElementById(thumbnail.getAttribute('aria-controls'));
    if (!viewer || typeof viewer.showModal !== 'function') continue;

    const frame = viewer.querySelector('.viewer-frame');
    const close = viewer.querySelector('.viewer-close');
    const zoom = viewer.querySelector('.viewer-zoom');
    let pressedBackdrop = false;

    function setZoom(enabled) {
      viewer.toggleAttribute('data-zoomed', enabled);
      zoom.setAttribute('aria-pressed', String(enabled));
      frame.scrollTop = 0;
      frame.scrollLeft = 0;
    }

    function onBackdrop(event) {
      if (event.target !== viewer) return false;
      const rect = viewer.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX >= rect.right ||
             event.clientY < rect.top || event.clientY >= rect.bottom;
    }

    thumbnail.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pressedBackdrop = false;
      setZoom(false);
      zoom.hidden = false;
      viewer.showModal();
      document.documentElement.classList.add('gallery-open');
      close.focus({preventScroll: true});
    });

    zoom.addEventListener('click', () => setZoom(!viewer.hasAttribute('data-zoomed')));
    close.addEventListener('click', event => {
      if (!viewer.open) return;
      event.preventDefault();
      viewer.close();
    });
    viewer.addEventListener('pointerdown', event => { pressedBackdrop = onBackdrop(event); });
    viewer.addEventListener('click', event => {
      if (pressedBackdrop && onBackdrop(event)) viewer.close();
      pressedBackdrop = false;
    });
    viewer.addEventListener('close', () => {
      document.documentElement.classList.remove('gallery-open');
      setZoom(false);
      zoom.hidden = true;
      thumbnail.focus({preventScroll: true});
    });
  }
})();
