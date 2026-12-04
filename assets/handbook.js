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
    const normalize = text => text.toLocaleLowerCase(language).replace(/ё/g, 'е')
      .replace(/7[\s‑–-]*zip/g, '7z').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const groups = [...document.querySelectorAll('[data-guide-group]')].map(group => {
      const shortcut = document.querySelector('[data-guide-group-link="' + group.dataset.guideGroup + '"]');
      const items = [...group.querySelectorAll('[data-guide-item]')].map(item => {
        const link = item.querySelector('[data-guide-link]');
        const sections = Object.entries(index[item.dataset.guideItem]).map(([id, [title, body]]) =>
          ({id, title, heading: normalize(title), body: normalize(body)}));
        const context = normalize([shortcut.textContent, link.querySelector('h3').textContent,
          link.querySelector('p').textContent].join(' '));
        return {item, link, href: link.getAttribute('href'), hint: item.querySelector('[data-guide-match]'), sections, context};
      });
      return {group, shortcut, items};
    });

    function filter() {
      const tokens = normalize(input.value).split(' ').filter(Boolean);
      let count = 0;
      for (const {group, shortcut, items} of groups) {
        let visible = 0;
        for (const {item, link, href, hint, sections, context} of items) {
          const missing = tokens.filter(word => !context.includes(word));
          let best;
          let highest = -1;
          if (missing.length) {
            for (const section of sections) {
              if (!missing.every(word => section.heading.includes(word) || section.body.includes(word))) continue;
              const score = tokens.filter(word => section.heading.includes(word)).length;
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
          if (!item.hidden) visible++;
        }
        group.hidden = visible === 0;
        shortcut.closest('li').hidden = group.hidden;
        count += visible;
      }
      categories.hidden = count === 0;
      clear.hidden = input.value.length === 0;
      status.textContent = !tokens.length ? '' : count
        ? (ru ? 'Найдено руководств: ' + count : count + (count === 1 ? ' guide found' : ' guides found'))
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
    });
    window.addEventListener('pageshow', filter);
    form.hidden = false;
    filter();
  }

  const sections = [...document.querySelectorAll('[data-handbook-section]')];
  if (!sections.length) return;
  const links = [...document.querySelectorAll('[data-guide-toc] a[href^="#"]')];
  const locale = document.querySelector('a.locale');
  const localePath = locale?.getAttribute('href');
  function mark(id) {
    for (const link of links) {
      if (link.hash.slice(1) === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (locale) locale.setAttribute('href', localePath + (id ? '#' + id : ''));
  }
  function update() {
    const threshold = parseFloat(getComputedStyle(sections[0].querySelector('h2')).scrollMarginTop) || 100;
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
