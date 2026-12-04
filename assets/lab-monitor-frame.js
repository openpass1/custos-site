/* CUSTOS Monitor 1.5.2, server/templates/layout.php and search/_list.php.
   The browser-local fleet supplies the data normally returned by the Monitor. */
(() => {
  'use strict';
  const pages = [
    ['overview','dashboard'], ['machines','agents'], ['problems','problems'], ['runs','runs'],
    ['optimization','analytics'], ['connect','install'], ['templates','templates'], ['updates','updates'],
    ['users','users'], ['audit','audit'], ['settings','settings']
  ];
  const filled = new Set(['dashboard','agents','problems','install','templates','users','audit','settings']);
  const colors = ['neutral','graphite','blue','warm','sepia'];
  const themes = ['auto','light','dark'];
  const esc = text => String(text ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function icon(name, cls = '') {
    if (!/^[\w-]+$/.test(name)) return '';
    return '<svg class="icon '+esc(cls)+'" aria-hidden="true" focusable="false"><use href="#i-'+name+'"></use></svg>';
  }
  function msg(key, fields = {}) {
    return (window.CustosMonitorLocale[key] ?? key).replace(/\{(\w+)\}/g,
      (match, name) => Object.hasOwn(fields,name) ? String(fields[name]) : match);
  }
  function mount(ctx, route, host, sheet) {
    const {root, store, lang, t, go} = ctx;
    const [page, ...rest] = route.split('/');
    const active = ({task:'machines',tasks:'machines',edit:'machines',new:'machines',groups:'machines',wall:'overview'})[page] || page;
    const events = new AbortController();
    const options = {signal:events.signal};
    const top = document.createElement('header');
    top.className='top';
    const rail = document.createElement('nav');
    rail.className='rail';
    rail.setAttribute('aria-label',msg('nav.menu'));
    const bottom = document.createElement('nav');
    bottom.className='bottom-nav';
    bottom.setAttribute('aria-label',msg('nav.menu'));
    const frame = document.createElement('div');
    frame.className='frame';
    const footer = document.createElement('footer');
    footer.innerHTML='CUSTOS Monitor 1.5.2 <span class="footer-donate"><a href="https://github.com/openpass1/custos/blob/server-v1.5.2/DONATE.md" target="_blank" rel="noopener">'+esc(msg('footer.donate'))+'</a></span>';
    host.className='lab-frame cm-app with-rail';
    sheet.className='sheet content';
    host.replaceChildren(rail,frame,bottom);
    frame.append(top,sheet,footer);
    const brand = cls => '<a class="brand '+cls+'" href="#monitor/overview"><span class="brand-mark"><img alt="" width="24" height="24" src="'+esc(document.querySelector('#workspace').dataset.assets+'monitor/favicon.svg')+'"></span><span class="brand-name"></span></a>';
    function navLink([id,key], cls) {
      const current=id===active;
      const count=key==='agents'||key==='problems' ? '<span class="count '+(key==='problems'?'count-bad':'')+'" data-cm-count="'+key+'" hidden></span>' : '';
      return '<a href="#monitor/'+id+'" data-nav="'+key+'" class="'+cls+(current?' active':'')+'"'+(current?' aria-current="page"':'')+'><span class="nav-icon">'+
        (filled.has(key)?icon('nav-'+key+'-fill','icon-fill'):'')+icon(key==='analytics'?'chart':'nav-'+key,'icon-line')+count+
        '</span><span class="nav-label">'+esc(msg('nav.'+key))+'</span></a>';
    }
    function iconButton(key, label, name, cls='') {
      return '<button type="button" class="icon-button '+cls+'" data-cm="'+key+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+icon(name)+'</button>';
    }
    rail.innerHTML=brand('')+pages.map((item,i)=>(i===5?'<div class="nav-head">'+esc(msg('nav.more'))+'</div>':'')+navLink(item,'nav-item')).join('');
    bottom.innerHTML=pages.slice(0,4).map(item=>navLink(item,'bar-item')).join('')+'<details class="dropdown bar-more'+(pages.slice(4).some(([id])=>id===active)?' active':'')+'"><summary class="bar-item"><span class="nav-icon">'+icon('menu')+'</span><span class="nav-label">'+esc(msg('common.more'))+'</span></summary><div class="dropdown-menu">'+pages.slice(4).map(item=>navLink(item,'menu-item')).join('')+'</div></details>';
    const title = esc(msg('nav.search'));
    top.innerHTML=brand('top-brand')+'<form class="search" role="search"><label class="search-field">'+icon('search')+'<span class="visually-hidden">'+title+'</span><input type="search" role="combobox" name="q" maxlength="100" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-controls="cm-search-results" aria-expanded="false" placeholder="'+title+'"><kbd class="search-key" title="'+esc(msg('search.key'))+'">/</kbd></label><div class="search-results" id="cm-search-results" role="listbox" hidden></div></form>'+
      '<div class="top-tools">'+iconButton('search',msg('nav.search'),'search','search-open')+
      '<div class="theme-switch">'+iconButton('dark',msg('theme.to_dark'),'moon','to-dark')+iconButton('light',msg('theme.to_light'),'sun','to-light')+'</div>'+
      '<a class="icon-button bell'+(page==='notices'?' active':'')+'" href="#monitor/notices" title="'+esc(msg('nav.notices'))+'">'+icon(page==='notices'?'bell-fill':'bell')+'<span class="visually-hidden">'+esc(msg('nav.notices'))+'</span><span class="count" data-cm-count="bell" hidden></span></a>'+
      '<details class="dropdown user-menu"><summary title="'+esc(msg('profile.menu'))+'"><span class="avatar">A</span><span class="user-name">admin</span>'+icon('drop')+'</summary><div class="dropdown-menu"></div></details></div>';
    const input=top.querySelector('input'), results=top.querySelector('.search-results');
    const profile=top.querySelector('.user-menu'), menu=profile.querySelector('.dropdown-menu');
    const label=key=>'<div class="menu-label">'+esc(msg(key))+'</div>';
    const menuButton=(group,choice,on,picture)=>'<button type="button" class="menu-item" data-pref="'+group+'" data-value="'+choice+'" aria-pressed="'+on+'">'+picture+esc(msg('profile.'+group+'.'+choice))+(on?'<span class="menu-check">'+icon('check')+'</span>':'')+'</button>';
    function refresh() {
      const state=store.read(), prefs=state.settings;
      const theme=themes.includes(prefs.monitorTheme)?prefs.monitorTheme:'auto';
      if(theme==='auto') delete host.dataset.theme; else host.dataset.theme=theme;
      const color=colors.includes(prefs.monitorColor)?prefs.monitorColor:'neutral';
      host.dataset.color=color;
      if(page==='wall')host.dataset.theme='dark';
      const name=prefs.serverName || prefs.server_name || 'CUSTOS';
      for(const node of host.querySelectorAll('.brand-name')) node.textContent=name;
      const counts={
        agents:state.machines.filter(m=>m.status==='pending').length,
        problems:state.issues.filter(i=>!i.closed && !(state.seenProblems||[]).includes(i.id)).length,
        bell:state.issues.filter(i=>!(state.readNotices||[]).includes(i.id)).length
      };
      for(const node of host.querySelectorAll('[data-cm-count]')) {
        const value=counts[node.dataset.cmCount]; node.textContent=String(value); node.hidden=!value;
      }
      const signature=[theme,color,document.querySelector('.locale').href].join('|');
      if(menu.dataset.signature===signature) return;
      menu.dataset.signature=signature;
      menu.innerHTML=label('profile.theme')+themes.map((x,i)=>menuButton('theme',x,x===theme,icon(['monitor','sun','moon'][i]))).join('')+
        label('profile.color')+colors.map(x=>menuButton('color',x,x===color,'<span class="swatch swatch-'+x+'"></span>')).join('')+
        label('profile.language')+['ru','en'].map(code=>{
          const chosen=code===lang;
          const href=chosen?location.href:document.querySelector('.locale').href;
          return '<a class="menu-item" href="'+esc(href)+'" lang="'+code+'"'+(chosen?' aria-current="true"':'')+'><span class="menu-code">'+code.toUpperCase()+'</span>'+(code==='ru'?'Русский':'English')+(chosen?'<span class="menu-check">'+icon('check')+'</span>':'')+'</a>';
        }).join('')+'<div class="menu-sep"></div>'+
        ['profile.password.save','nav.logout'].map((key,i)=>'<button type="button" class="menu-item" disabled title="'+esc(t('Учебный профиль открыт без пароля.','The practice profile opens without a password.'))+'">'+icon(i?'logout':'key')+esc(msg(key))+'</button>').join('');
    }
    let selection=-1;
    const fullSearch=q=>'search/'+encodeURIComponent(q);
    function searchList(query, suggest) {
      const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const hasWords=str=>words.every(w=>str.toLocaleLowerCase().includes(w));
      const state=store.read(), machineName=id=>state.machines.find(m=>m.id===id)?.name || '';
      const machines=state.machines.filter(m=>hasWords([m.name,m.os,m.groupName,m.hostname,m.ip].filter(Boolean).join(' '))).map(m=>({
        title:store.label(m.name), detail:m.os, url:'machines/'+encodeURIComponent(m.id), symbol:'desktop'
      }));
      const tasks=state.tasks.filter(q=>hasWords(store.label(q.name)+' '+machineName(q.machineId)) && words.some(w=>store.label(q.name).toLocaleLowerCase().includes(w))).map(q=>({
        title:store.label(q.name),detail:machineName(q.machineId),url:'task/'+encodeURIComponent(q.id),symbol:'task'
      }));
      let index=0;
      const html=[['search.machines',machines],['search.tasks',tasks]].map(([key,rows])=>!rows.length?'':'<div class="sr-head">'+esc(msg(key))+'</div>'+rows.slice(0,suggest?5:rows.length).map(row=>
        '<a class="sr-item" '+(suggest?'role="option" id="cm-sr-'+index+++'"':'')+' href="#monitor/'+row.url+'"><span class="lead">'+icon(row.symbol)+'</span><span class="sr-text"><span class="sr-title">'+esc(row.title)+'</span><span class="sr-sub">'+esc(row.detail)+'</span></span></a>').join('')).join('');
      return html?html+(suggest?'<a class="sr-all" href="#monitor/'+esc(fullSearch(query))+'">'+icon('search')+esc(msg('search.all'))+'</a>':''):'<div class="sr-empty">'+esc(msg('search.none'))+'</div>';
    }
    function closeSearch() {
      results.hidden=true; host.classList.remove('searching'); input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant'); selection=-1;
    }
    function suggest() {
      const query=input.value.trim();
      selection=-1;input.removeAttribute('aria-activedescendant');
      if(!query){results.hidden=true;input.setAttribute('aria-expanded','false');return;}
      results.innerHTML=searchList(query,true); results.hidden=false; input.setAttribute('aria-expanded','true');
    }
    function pageSearch() {
      let q='';
      try {q=decodeURIComponent(rest.join('/')).slice(0,100);} catch {}
      input.value=q;
      const heading=q?msg('search.title.q',{q}):msg('search.title');
      ctx.title(heading);
      root.innerHTML='<h1>'+esc(heading)+'</h1>'+(q?'<section class="panel search-list">'+searchList(q,false)+'</section>':'')+'<p class="hint">'+esc(msg('search.hint'))+'</p>';
    }
    top.querySelector('form').addEventListener('submit',e=>{
      e.preventDefault();
      const chosen=results.querySelector('[aria-selected="true"]');
      go('monitor',chosen?chosen.hash.slice('#monitor/'.length):fullSearch(input.value.trim()));
      closeSearch();
    },options);
    input.addEventListener('input',suggest,options);
    input.addEventListener('focus',suggest,options);
    input.addEventListener('keydown',e=>{
      if(e.key==='Escape'){ e.preventDefault();closeSearch();input.blur();return;}
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      if(results.hidden)suggest();
      const links=Array.from(results.querySelectorAll('[role=option]'));
      if(!links.length)return;
      e.preventDefault(); selection=e.key==='ArrowDown'?(selection+1)%links.length:(selection<=0?links.length-1:selection-1);
      links.forEach((link,i)=>link.setAttribute('aria-selected',String(i===selection)));
      input.setAttribute('aria-activedescendant',links[selection].id);
    },options);
    document.addEventListener('click',e=>{
      if(!e.target.closest('.cm-app .search, .cm-app .search-open')) closeSearch();
      if(!profile.contains(e.target)) profile.open=false;
      const more=bottom.querySelector('details');
      if(!more.contains(e.target)) more.open=false;
    },options);
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){profile.open=false;bottom.querySelector('details').open=false;}
      if(e.key!=='/' || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]') ||
          e.target.closest('input, textarea, select, [contenteditable=true]'))return;
      e.preventDefault();host.classList.add('searching');input.focus();
    },options);
    top.addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn.dataset.cm==='search'){host.classList.add('searching');input.focus();return;}
      const field=btn.dataset.pref==='color'?'monitorColor':'monitorTheme';
      const value=btn.dataset.value || btn.dataset.cm;
      if(!(field==='monitorColor'?colors:themes).includes(value))return;
      profile.open=false;
      store.update(s=>{s.settings[field]=value;});
    },options);
    const update=()=>{refresh();if(page==='search')pageSearch();};
    update();
    const unsub=store.subscribe(update);
    if(page==='wall'){
      host.classList.add('cm-wall');
      host.dataset.theme='dark';
    }
    const clearFields=window.CustosMonitorFields.mount(host);
    return ()=>{events.abort();unsub();clearFields();delete host.dataset.theme;delete host.dataset.color;};
  }
  window.CustosMonitorFrame={mount,msg,icon};
})();
