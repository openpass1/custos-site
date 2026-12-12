(() => {
  const workspace = document.getElementById('workspace');
  if (!workspace) return;
  const picker = document.getElementById('lab-lessons');
  const trigger = document.getElementById('lab-tutorial');
  trigger.addEventListener('click', () => picker.showModal());
  picker.addEventListener('click', event => {
    if (event.target === picker) {
      const area = picker.getBoundingClientRect();
      if (event.clientX < area.left || event.clientX > area.right ||
          event.clientY < area.top || event.clientY > area.bottom) picker.close();
    }
    const option = event.target.closest('button[data-lesson-view]');
    if (!option) return;
    picker.close();
    workspace.dispatchEvent(new CustomEvent('custos-lesson', {
      detail: {app: option.dataset.lessonApp, view: option.dataset.lessonView}
    }));
  });
})();
