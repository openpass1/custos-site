(() => {
  const workspace = document.getElementById('workspace');
  const picker = document.getElementById('lab-lessons');
  if (!workspace || !picker) return;
  const trigger = picker.querySelector('summary');

  function closePicker(returnFocus) {
    picker.open = false;
    if (returnFocus) trigger.focus({preventScroll: true});
  }

  picker.addEventListener('keydown', event => {
    if (picker.open && event.key === 'Escape') {
      event.preventDefault();
      closePicker(true);
    }
  });
  picker.addEventListener('click', event => {
    const option = event.target.closest('button[data-lesson-view]');
    if (!option) return;
    closePicker(true);
    workspace.dispatchEvent(new CustomEvent('custos-lesson', {
      detail: {app: option.dataset.lessonApp, view: option.dataset.lessonView}
    }));
  });
  function dismissOutside(event) {
    if (picker.open && !picker.contains(event.target)) closePicker(false);
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
})();
