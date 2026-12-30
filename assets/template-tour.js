// A local walkthrough only. State lives in this page, with no filesystem, storage or network access.
(() => {
  const tour = document.getElementById('template-tour');
  if (!tour) return;

  const get = name => tour.querySelector('#tour-' + name);
  const choices = [...tour.querySelectorAll('input[name="tour-example"]')];
  const requested = new URLSearchParams(location.search).get('example');
  const initial = choices.find(input => input.value === requested);
  // Keep the written walkthrough if a bookmarked example was withdrawn.
  if (['orders', 'documents'].includes(requested) && !initial) return;
  const steps = [...tour.querySelectorAll('[data-tour-step]')];
  const destinations = ['local', 'sftp'];
  const restored = new Set();
  const place = get('place');
  const pause = get('pause');
  const condition = get('condition');
  const error = get('error');
  const status = get('status');
  const result = get('result');
  let step = 1;

  function clearError() {
    error.hidden = true;
    for (const control of [pause, condition]) {
      control?.removeAttribute('aria-invalid');
      control?.removeAttribute('aria-describedby');
    }
  }

  function explain(reason, control) {
    for (const text of error.querySelectorAll('[data-error]')) {
      text.hidden = text.dataset.error !== reason;
    }
    error.hidden = false;
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute('aria-describedby', error.id);
    control.focus();
  }

  function showExample() {
    const sample = choices.find(input => input.checked).value;
    for (const item of tour.querySelectorAll('[data-example]')) {
      item.hidden = item.dataset.example !== sample;
    }
    for (const item of tour.querySelectorAll('[data-north]')) {
      item.textContent = item.dataset[place.value];
    }
  }

  function updateTargets() {
    const done = restored.size === destinations.length;
    condition.disabled = done;
    for (const key of destinations) {
      get(key).disabled = restored.has(key);
      get('target-' + key).classList.toggle('tt-complete', restored.has(key));
    }
    result.hidden = !done;
  }

  function navigate(number, focus = true) {
    step = number;
    tour.dataset.step = String(step);
    clearError();
    restored.clear();
    status.textContent = '';
    condition.selectedIndex = 0;
    if (pause) pause.checked = false;
    updateTargets();
    showExample();
    tour.querySelectorAll('.tt-progress li').forEach((item, index) => {
      if (index + 1 === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.classList.toggle('tt-past', index + 1 < step);
    });
    for (const item of steps) item.hidden = Number(item.dataset.tourStep) !== step;
    for (const item of tour.querySelectorAll('[data-next]')) item.hidden = Number(item.dataset.next) !== step;
    for (const item of tour.querySelectorAll('[data-from]')) item.hidden = Number(item.dataset.from) > step;
    for (const item of tour.querySelectorAll('[data-until]')) item.hidden = Number(item.dataset.until) < step;
    get('back').hidden = step === 1;
    get('next').hidden = step === steps.length;
    if (focus) steps[step - 1].querySelector('h2').focus();
  }

  function reset(focus) {
    (initial || choices[0]).checked = true;
    place.selectedIndex = 0;
    navigate(1, focus);
  }

  function recover(key) {
    if (step !== steps.length || restored.has(key)) return;
    clearError();
    if (condition.value !== 'ready') {
      explain(condition.value, condition);
      return;
    }
    restored.add(key);
    updateTargets();
    if (!result.hidden) {
      status.textContent = '';
      result.querySelector('h2').focus();
    } else {
      status.textContent = get(key + '-feedback').content.textContent;
      get(destinations.find(name => !restored.has(name))).focus();
    }
  }

  for (const choice of choices) choice.addEventListener('change', showExample);
  place.addEventListener('change', showExample);
  pause?.addEventListener('change', clearError);
  condition.addEventListener('change', clearError);
  for (const key of destinations) get(key).addEventListener('click', () => recover(key));
  for (const key of ['reset', 'again']) get(key).addEventListener('click', () => reset(true));
  get('back').addEventListener('click', () => {
    if (step > 1) navigate(step - 1);
  });
  get('next').addEventListener('click', () => {
    if (step === 3 && get('orders')?.checked && !pause.checked) {
      explain('pause', pause);
      return;
    }
    if (step < steps.length) navigate(step + 1);
  });

  // Leave the numbered, static instructions in place unless initialization succeeded.
  reset(false);
  tour.hidden = false;
  document.getElementById('tour-static').hidden = true;
})();
