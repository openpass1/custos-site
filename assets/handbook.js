(() => {
  const language = document.documentElement.lang;
  const ru = language === 'ru';
  const form = document.querySelector('[data-guide-search]');
  if (form) {
    const index = JSON.parse(document.getElementById('guide-index').textContent);
    const input = form.elements.q;
    const clear = form.querySelector('[data-guide-clear]');
    const status = form.querySelector('[data-guide-results]');
    const categories = document.querySelector('.hb-group-nav');
    // Keep product names searchable in either alphabet and match common inflections.
    const normalize = text => text.toLocaleLowerCase(language).replace(/ё/g, 'е')
      .replace(/7[\s‑–-]*zip/g, '7z').replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/гугл/g, 'google').replace(/яндекс/g, 'yandex').replace(/дропбокс/g, 'dropbox')
      .replace(/диск[а-я]*|\b(drives?|disks?)\b/g, 'disk')
      .replace(/обла(чн|к)[а-я]*/g, 'cloud').replace(/восстанов[а-я]*|\brestor(e[sd]?|ing)\b/g, 'restore')
      .replace(/\bback ?ups?\b|б[еэ]кап[а-я]*/g, ru ? 'копи' : 'backup').trim();
    const groups = [...document.querySelectorAll('[data-guide-group]')].map(group => {
      const shortcut = document.querySelector('[data-guide-group-link="' + group.dataset.guideGroup + '"]');
      const items = [...group.querySelectorAll('[data-guide-item]')].map(item => {
        const link = item.querySelector('[data-guide-link]');
        const sections = Object.entries(index[item.dataset.guideItem]).map(([id, [title, body]]) =>
          ({id, title, heading: normalize(title), body: normalize(body)}));
        const title = normalize(link.querySelector('h3').textContent);
        const summary = normalize(link.querySelector('p').textContent);
        return {item, link, href: link.getAttribute('href'), hint: item.querySelector('[data-guide-match]'), sections, title, summary};
      });
      return {group, shortcut, items, name: normalize(shortcut.querySelector('span').textContent)};
    });

    // Prefer a guide on the topic over an incidental mention elsewhere. Reorder the
    // actual list so keyboard navigation follows the results visible on screen.
    const ranked = list => [...list].sort((a, b) => b.rank - a.rank);
    function filter() {
      const tokens = normalize(input.value).split(' ').filter(Boolean);
      let count = 0;
      for (const collection of groups) {
        const {group, shortcut, items, name} = collection;
        collection.rank = -1;
        let visible = 0;
        for (const entry of items) {
          const {item, link, href, hint, sections, title, summary} = entry;
          const detail = tokens.filter(word => !title.includes(word) && !name.includes(word));
          const missing = detail.filter(word => !summary.includes(word));
          let best;
          let highest = 0;
          if (detail.length) {
            for (const section of sections) {
              if (!missing.every(word => section.heading.includes(word) || section.body.includes(word))) continue;
              const score = detail.reduce((n, word) => n + (section.heading.includes(word) ? 3 : section.body.includes(word) ? 1 : 0), 0);
              if (score > highest) {
                best = section;
                highest = score;
              }
            }
          }
          item.hidden = missing.length > 0 && !best;
          hint.hidden = !best;
          hint.textContent = best ? best.title : '';
          link.setAttribute('href', best ? href + '#' + best.id : href);
          entry.rank = -1;
          if (!item.hidden) {
            entry.rank = tokens.reduce((n, word) => n + (title.includes(word) ? 12 : summary.includes(word) ? 4 : name.includes(word) ? 2 : 0), highest);
            collection.rank = Math.max(collection.rank, entry.rank);
            visible++;
          }
        }
        group.querySelector('.hb-entries').append(...ranked(items).map(entry => entry.item));
        group.hidden = visible === 0;
        shortcut.closest('li').hidden = group.hidden;
        shortcut.querySelector('[data-guide-count]').textContent = visible;
        count += visible;
      }
      const sorted = ranked(groups);
      document.querySelector('.hb-catalog').append(...sorted.map(entry => entry.group));
      categories.querySelector('ul').append(...sorted.map(entry => entry.shortcut.closest('li')));
      categories.hidden = count === 0;
      clear.hidden = input.value.length === 0;
      status.textContent = !tokens.length ? '' : count
        ? (ru ? 'Найдено ' + count + ' из ' + Object.keys(index).length : count + (count === 1 ? ' guide found' : ' guides found'))
        : (ru ? 'Ничего не найдено. Попробуйте другое слово.' : 'No guides found. Try a different word.');
    }

    function reset() {
      input.value = '';
      filter();
      input.focus();
    }
    input.addEventListener('input', filter);
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape' && input.value) {
        event.preventDefault();
        reset();
      }
    });
    clear.addEventListener('click', reset);
    form.addEventListener('submit', event => {
      event.preventDefault();
      filter();
      const results = document.querySelectorAll('[data-guide-item]:not([hidden]) [data-guide-link]');
      if (results.length === 1) results[0].click();
      else if (input.value.trim()) results[0]?.focus();
    });
    window.addEventListener('pageshow', filter);
    form.hidden = false;
    filter();
  }

  const sections = [...document.querySelectorAll('[data-handbook-section]')];
  if (!sections.length) return;
  for (const button of document.querySelectorAll('[data-guide-copy]')) {
    const code = button.parentElement.querySelector('code');
    const label = button.querySelector('span');
    const initial = label.textContent;
    let timer;
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(code.textContent);
        label.textContent = ru ? 'Скопировано' : 'Copied';
      } catch {
        // Local files and embedded browsers can disable clipboard access.
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = ru ? 'Выделено' : 'Selected';
      }
      timer = setTimeout(() => { label.textContent = initial; }, 2500);
    });
  }
  const links = [...document.querySelectorAll('[data-guide-toc] a[href^="#"]')];
  const locale = document.querySelector('a.locale');
  const localePath = locale?.getAttribute('href');
  function mark(id) {
    for (const link of links) {
      if (link.hash.slice(1) === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (locale) locale.setAttribute('href', localePath + (id && window.scrollY > 0 ? '#' + id : ''));
  }
  function update() {
    const threshold = (parseFloat(getComputedStyle(sections[0].querySelector('h2')).scrollMarginTop) || 0)
      + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top > threshold + 6) break;
      active = section;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
        && document.documentElement.scrollHeight > window.innerHeight) active = sections[sections.length - 1];
    mark(active.dataset.handbookSection);
  }
  for (const link of links) {
    link.addEventListener('click', () => {
      const mobile = link.closest('details');
      if (mobile) {
        mobile.open = false;
        const heading = document.getElementById(link.hash.slice(1));
        heading.setAttribute('tabindex', '-1');
        heading.focus({preventScroll: true});
      }
      mark(link.hash.slice(1));
    });
  }
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }
  const initial = sections.find(section => '#' + section.dataset.handbookSection === location.hash);
  if (initial) mark(initial.dataset.handbookSection);
  else update();
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
})();
