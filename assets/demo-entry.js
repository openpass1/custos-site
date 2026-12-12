/* Each guided exercise runs in a private in-memory store. A normal visit never
 * changes the user's enrollment or imports sample edits from a lesson. */
(() => {
  'use strict';
  const workspace = document.getElementById('workspace');
  if (!workspace) return;
  const picker = document.getElementById('lab-lessons');
  const trigger = document.getElementById('lab-tutorial');
  const choices = [...picker.querySelectorAll('a[data-lesson]')];
  const base = new URL(workspace.dataset.entry, location.href);
  const params = new URLSearchParams(location.search);
  const key = params.get('lesson') || workspace.dataset.defaultLesson;
  const choice = choices.find(link => link.dataset.lesson === key);
  const courses = {...window.CustosClientTraining, ...window.CustosMonitorTraining,
    ...window.CustosConnectTraining, ...window.CustosStorageTraining};
  const active = Boolean(choice && Object.hasOwn(courses, key));
  const historyKey = 'custos:completed:' + base.pathname.replace(/\/(en|ru)\/try\/.*/, '');
  const completed = () => {
    try {
      const list = JSON.parse(localStorage.getItem(historyKey));
      if (Array.isArray(list)) return new Set(list);
    } catch { /* Local storage is optional. */ }
    return new Set();
  };
  let ui, requestUpdate;
  function choose() {
    const seen = completed();
    for (const link of choices) link.classList.toggle('completed', seen.has(link.dataset.lesson));
    ui?.destroy();
    ui = null;
    if (!picker.open) picker.showModal();
  }
  trigger.addEventListener('click', choose);
  picker.addEventListener('close', () => requestUpdate?.());
  picker.addEventListener('click', event => {
    const link = event.target.closest('a[data-lesson]');
    if (active && link === choice && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      location.reload();
    }
    if (event.target !== picker) return;
    const rect = picker.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) picker.close();
  });

  function mount(ctx) {
    const {store,t,root} = ctx;
    if (!active) {
      if (params.get('learn') === '1') choose();
      return;
    }
    const steps = courses[key](ctx);
    const lesson = choice.querySelector('strong').textContent;
    const follow = {backup:'restore', restore:'storage', storage:'connect', connect:'missed',
      missed:'planner', planner:'space', space:'volume', volume:'updates'}[key];
    const next = choices.find(item => item.dataset.lesson === follow);
    const exit = () => {
      const to = new URL(base);
      if (ctx.app === 'monitor') to.searchParams.set('app','monitor');
      location.replace(to);
    };
    let index = 0, current, previous, timer, scheduled, recovering = false;
    const read = value => typeof value === 'function' ? value() : value;
    const callbacks = {
      exit, choose, restart:() => location.reload(),
      next:() => { if (next) location.replace(next.href); },
      recover:() => {
        const step = steps[index];
        if (!step) return;
        if (step.recover) step.recover();
        else location.reload();
        requestUpdate();
      }
    };
    const events = [];
    function sync() {
      scheduled = 0;
      clearTimeout(timer);
      if (picker.open) return;
      const happened = events.splice(0);
      // Re-rendering a dialog can detach the clicked element before this frame.
      // Let the step examine both the triggering event and the new UI state.
      let step = steps[index];
      const earlier = step?.rewind?.();
      if (earlier >= 1 && earlier <= index) {
        index = earlier - 1;
        step = steps[index];
      }
      while (step && (happened.some(e => e.step === step && step.done(e.event)) || step.done())) {
        index++;
        step = steps[index];
      }
      const target = step && (typeof step.target === 'string'
        ? document.querySelector(step.target) : read(step.target));
      const modal = document.querySelector('dialog:modal:not([data-coach-ui])');
      const available = !!(target?.isConnected && target.getClientRects().length &&
        (!modal || modal.contains(target) || target.closest('dialog:modal')));
      const anchor = available ? target : null;
      if (current !== anchor) {
        current?.removeAttribute('data-coach-target');
        current = anchor;
        current?.setAttribute('data-coach-target','');
      }
      const number = Math.min(index+1, steps.length);
      if (workspace.dataset.trainingStep !== String(number)) workspace.dataset.trainingStep = number;
      const done = !step;
      if (done && !workspace.hasAttribute('data-training-complete')) {
        workspace.setAttribute('data-training-complete', '');
        const saved = completed();
        saved.add(key);
        try { localStorage.setItem(historyKey,JSON.stringify([...saved])); } catch {}
      }
      const waiting = step && read(step.wait);
      const lost = !done && !waiting && !available;
      if (lost && !recovering) {
        // Allow freshly opened dialogs and charts a paint to mount their content.
        recovering = true;
        timer = setTimeout(requestUpdate, 165);
        return;
      }
      recovering = lost;
      const mode = done ? 'complete' : waiting ? 'wait' : lost ? 'recover' : 'step';
      // Recompute from the last input, even after a redraw or an inactive tab.
      const deadline = mode==='step' && read(step.countdown);
      const remaining = deadline ? Math.max(1,deadline-performance.now()) : 0;
      const countdown = remaining > 0 ? Math.ceil(remaining/1000) : 0;
      const options = {
        key: key + '/' + index + '/' + mode, mode, lesson, index:number, total:steps.length, countdown,
        title:done ? t('Урок пройден', 'Lesson complete') : read(step.title),
        text:done ? choice.dataset.result : read(step.text),
        hint:lost ? t('Похоже, сейчас открыт другой экран.', 'It looks like you are on a different screen.')
          : read(step?.hint) || '',
        nextLabel:done ? next?.querySelector('strong').textContent : null
      };
      const signature = JSON.stringify(options);
      if (!ui || previous?.signature !== signature || previous?.anchor !== anchor || previous?.modal !== modal) {
        previous = {signature,anchor,modal};
        ui ||= window.CustosCoachUI?.create(callbacks);
        ui?.show({...options,target:anchor});
      }
      if (waiting || lost) timer = setTimeout(requestUpdate, 450);
      else if (countdown) timer = setTimeout(requestUpdate, Math.ceil(remaining - (countdown-1)*1000));
    }
    requestUpdate = () => {
      if (!scheduled) scheduled = requestAnimationFrame(sync);
    };
    const internal = node => node?.closest?.('[data-coach-ui]');
    const listen = event => {
      const step = steps[index];
      if (!step || internal(event.target) || picker.open || picker.contains(event.target)) return;
      step.onEvent?.(event);
      events.push({step,event});
      requestUpdate();
    };
    for (const event of ['click','dblclick','input','compositionstart','compositionend','change','submit','keydown','close','toggle']) {
      document.addEventListener(event,listen,true);
    }
    const watcher = new MutationObserver(changes => {
      if (changes.some(change => !internal(change.target))) requestUpdate();
    });
    watcher.observe(workspace,{childList:true,subtree:true,attributes:true,
      attributeFilter:['open','hidden','disabled','aria-selected','aria-expanded','aria-pressed']});
    store.subscribe(requestUpdate);
    window.addEventListener('resize',requestUpdate);
    window.addEventListener('pageshow',requestUpdate);
    requestUpdate();
  }
  if (active) workspace.dataset.training = key;
  window.CustosTraining = {active, key, initial:active ? choice.dataset.start : '', mount};
})();
