(() => {
  'use strict';
  const workspace=document.getElementById('workspace');
  if(!workspace)return;
  const root=document.getElementById('lab-panel'), host=workspace.querySelector('.lab-frame');
  const sheet=root.parentElement, titleEl=document.getElementById('lab-view-title');
  const lang=document.documentElement.lang, t=(ru,en)=>lang==='ru'?ru:en;
  const store=window.CustosLabStore.create(lang), monitorStore={...store,read:store.monitorRead,activeRun(){
    const run=store.activeRun();
    return run && store.read().machines.find(m=>m.id===run.machineId)?.online ? run : null;
  }};
  const titles={client:t('Клиент Windows','Windows client'),monitor:'Monitor'};
  const home={client:'tasks',monitor:'overview'};
  const managed=new Set(['connect','templates','updates','users','audit','groups','notices','wall','edit','new']);
  const products=Array.from(workspace.querySelectorAll('[data-lab-app]'));
  const productURL=Object.fromEntries(products.map(a=>[a.dataset.labApp,new URL(a.href)]));
  const locale=document.querySelector('header .locale');
  const dialog=document.getElementById('lab-reset-dialog'), reset=document.getElementById('lab-reset');
  const trainer=document.getElementById('lab-tutorial');
  const catalog=JSON.parse(document.getElementById('lab-catalog').textContent);
  const frame=window.CustosMonitorFrame;
  let generation=store.read().generation, cleanup, frameCleanup, app, view, renderedURL, navHandler;
  const coursePanel=document.createElement('section');
  coursePanel.className='lab-monitor-course';
  coursePanel.hidden=true;
  coursePanel.setAttribute('aria-labelledby','lab-course-title');
  workspace.querySelector('.lab-desktop').before(coursePanel);
  let course=null;
  const announce=message=>{document.getElementById('lab-announcement').textContent=message;};
  const icon=name=>/^[a-z-]+$/.test(name)? document.getElementById('lab-icon-'+name)?.innerHTML || '' : '';
  function title(text) {
    titleEl.textContent=text;
    document.title=text+' · '+titles[app]+' · CUSTOS';
  }
  function route() {
    const [hashApp,...parts]=location.hash.slice(1).split('/');
    const query=new URLSearchParams(location.search).get('app');
    const page=Object.keys(home).find(key=>productURL[key].pathname===location.pathname);
    const target=[hashApp,query,page,workspace.dataset.defaultApp].find(key=>Object.hasOwn(home,key))||'client';
    return [target,hashApp===target && parts[0]?parts.join('/'):home[target]];
  }
  function go(target,next=home[target]) {
    if(!Object.hasOwn(home,target))return;
    const url=new URL(location.href), isProduct=Object.values(productURL).some(p=>p.pathname===url.pathname);
    if(isProduct && url.protocol!=='file:') {
      url.pathname=productURL[target].pathname;
      url.searchParams.delete('app');
    }
    url.hash='#'+target+'/'+next;
    if(url.href!==location.href){
      if(url.protocol==='file:'){location.hash=url.hash;return;}
      history.pushState(null,'',url);
      render();
    }
  }
  function render(force=false) {
    if(!force && renderedURL===location.href)return;
    const first=!renderedURL;
    renderedURL=location.href;
    if(typeof cleanup==='function')cleanup();
    if(typeof frameCleanup==='function')frameCleanup();
    frameCleanup=null; cleanup=null; navHandler=null;
    [app,view]=route();
    const startEnrollment=course?.newEnrollment && app==='monitor' && view==='connect';
    if(startEnrollment){
      // Disconnect between mounts so the previous machine page never renders
      // against a registration that has just been removed.
      course.newEnrollment=false;
      store.disconnectWorkstation();
    }
    const [page]=view.split('/');
    root.replaceChildren();
    root.dataset.app=app; root.dataset.view=page;
    for(const a of products){
      if(a.dataset.labApp===app)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    }
    document.querySelectorAll('[data-site-product]').forEach(a=>{
      if(a.dataset.siteProduct===app)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    if(locale){
      const other=new URL(location.href);
      other.pathname=other.pathname.replace(/\/(en|ru)\/(?=(?:client|monitor|demo)(?:\/|$))/,'/'+(lang==='ru'?'en':'ru')+'/');
      other.hash='#'+app+'/'+view;
      locale.href=other.href;
    }
    const ctx={root,lang,t,catalog,store:app==='client'?store:monitorStore,icon,course:courseApi,
      msg:frame.msg,monitorIcon:frame.icon,go,open:go,title,announce,
      setNav(items,active,handler){navHandler=handler;}};
    if(app==='client') {
      host.className='lab-frame client-frame';
      sheet.className='client-surface';
      host.replaceChildren(sheet);
      cleanup=window.CustosClientLab.mount(ctx,view);
    } else {
      frameCleanup=frame.mount(ctx,view,host,sheet);
      if(page!=='search'){
        const module=managed.has(page)?window.CustosLabManagement:window.CustosMonitorLab;
        cleanup=module.mount(ctx,view);
      }
    }
    document.getElementById('lab-save-hint').textContent=store.persistent() && location.protocol!=='file:'
      ?t('Сохраняется в этом браузере','Saved in this browser')
      :t('Изменения доступны в этом окне','Changes stay in this window');
    const startedLesson=activateLesson();
    drawCourse();
    if(startEnrollment){
      const heading=coursePanel.querySelector('h2');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }else if(!first && !dialog.open && !startedLesson) {
      const firstHeading=root.querySelector('h1,h2');
      if(firstHeading){firstHeading.tabIndex=-1;firstHeading.focus({preventScroll:true});}
    }
  }
  // Product links keep their real addresses. Staying in this page lets a running
  // practice backup finish even as the visitor switches to Monitor.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    const a=event.target.closest('a');
    if(!a)return;
    const target=a.dataset.labApp || a.dataset.siteProduct;
    if(target){event.preventDefault();go(target);return;}
    if(!host.contains(a) || !a.getAttribute('href')?.startsWith('#monitor/'))return;
    const next=a.hash.slice('#monitor/'.length);
    event.preventDefault();
    if(a.dataset.nav && navHandler && !managed.has(next))navHandler(next);
    else go('monitor',next);
  });
  let requestedLesson;
  function startLesson(target,next,full=false,resume=false){
    requestedLesson=[target,next,full,resume];
    go(target,next);
    activateLesson();
  }
  function activateLesson(){
    if(!requestedLesson || app!==requestedLesson[0] || view!==requestedLesson[1])return false;
    const [,,full,resume]=requestedLesson;
    requestedLesson=null;
    root.dispatchEvent(new CustomEvent('custos-tutorial',{detail:{start:true,course:full,resume}}));
    return true;
  }
  const enrolled=()=>Boolean(monitorStore.read().machines.find(m=>m.id==='workstation' && m.connected));
  function savedWindowsPackage(){
    const latest=catalog.find(p=>p.id==='windows-x64');
    return latest && store.read().savedPackages?.find(p=>p.id===latest.id && p.version===latest.version);
  }
  function courseRoute(target,next){
    if(target===app && next===view)render(true);else go(target,next);
  }
  function beginCourse(mode='full'){
    window.CustosMonitorLab.closeTutorial?.();
    const phase=mode==='updates'?'updates':'connect';
    course={mode,phase,confirmed:false,visitedPlanner:false,newEnrollment:mode==='full'};
    courseRoute('monitor',phase);
  }
  function enterUpdates(){
    course.phase='updates';
    courseRoute('monitor','updates');
  }
  function enterPlanner(){
    const full=course.mode==='full', resume=course.visitedPlanner;
    if(full){
      course.phase='planner';
      course.visitedPlanner=true;
    }else course=null;
    drawCourse();
    startLesson('monitor','optimization/calendar',full,resume);
  }
  function endCourse(){
    course=null;
    drawCourse();
  }
  const courseApi={
    active:()=>course?.mode==='full',
    phase:()=>course?.phase || null,
    connected(){
      if(course?.phase!=='connect' || !enrolled())return;
      course.confirmed=true;
      drawCourse();
    },
    packageSaved(id){
      if(course?.phase!=='updates' || id!=='windows-x64' || !savedWindowsPackage())return;
      drawCourse();
      coursePanel.querySelector('[data-course="optimize"], [data-course="close"]')?.focus();
    },
    backToUpdates(){if(course?.phase==='planner')enterUpdates();},
    enrollForPlanner(){beginCourse('planner-enrollment');},
    finish:endCourse
  };
  function drawCourse(){
    const visible=course && course.phase!=='planner';
    coursePanel.hidden=!visible;
    coursePanel.replaceChildren();
    delete workspace.dataset.coursePage;
    if(!visible)return;
    const connect=course.phase==='connect', registered=enrolled();
    const onMachine=app==='monitor' && view==='machines/workstation';
    const onClient=app==='client' && view==='settings/connection';
    const onConnect=app==='monitor' && view==='connect';
    const onUpdates=app==='monitor' && view==='updates';
    const saved=connect?null:savedWindowsPackage();
    course.savedPackageVersion=saved?.version;
    const actions=[];
    let heading,description;
    if(connect){
      heading=t('Подключите OFFICE-PC','Connect OFFICE-PC');
      if(onMachine && registered){
        heading=t('OFFICE-PC появился в Monitor','OFFICE-PC is registered in Monitor');
        description=t('В карточке видны задания и запуски, которые передал клиент.','The machine page shows the tasks and runs reported by the client.');
        if(course.mode==='planner-enrollment')actions.push(['optimize',t('Вернуться к подбору времени','Return to schedule planning')]);
        if(course.mode==='full')actions.push(['updates',t('Далее · Пакеты обновлений','Next · Update packages')]);
      }else if(onClient){
        if(course.confirmed && registered){
          heading=t('Клиент подключён','Client connected');
          description=t('Откройте карточку OFFICE-PC в Monitor, чтобы увидеть первый отчёт клиента.','Open OFFICE-PC in Monitor to see the first client report.');
          actions.push(['machine',t('Открыть OFFICE-PC в Monitor','Open OFFICE-PC in Monitor')]);
        }else{
          description=t('Строка передана в настройки клиента. Нажмите «Подключить», затем откройте карточку OFFICE-PC в Monitor.','The connection string is in client settings. Select Connect, then open the OFFICE-PC machine page in Monitor.');
        }
      }else if(onConnect){
        description=course.mode==='full' && !registered
          ?t('В начале обучения OFFICE-PC работает автономно. Передайте строку в настройки клиента и нажмите «Подключить». После этого машина появится в Monitor.','OFFICE-PC starts this walkthrough in standalone mode. Send the string to client settings and select Connect. The machine will then appear in Monitor.')
          :t('В разделе «Подключение» находится строка для клиента. Передайте её в настройки OFFICE-PC и подтвердите подключение на машине.','The Connect page holds the client connection string. Send it to OFFICE-PC settings, then confirm the connection on the machine.');
        workspace.dataset.coursePage='connect';
        actions.push(['client',t('Передать строку в клиент','Send connection string to the client')]);
        if(registered)actions.push(['machine',t('Посмотреть подключённый OFFICE-PC','View enrolled OFFICE-PC')]);
      }else{
        description=t('Откройте «Подключение» в Monitor, чтобы передать строку в клиент.','Open Connect in Monitor to send its connection string to the client.');
        actions.push(['connect',t('Открыть подключение','Open Connect')]);
        if(registered)actions.push(['machine',t('Открыть OFFICE-PC','Open OFFICE-PC')]);
      }
    }else{
      heading=t('Загрузите пакет для Windows','Download the Windows update package');
      if(!onUpdates){
        description=t('Пакеты для клиентов хранятся в разделе «Обновления» Monitor.','Monitor keeps client packages on the Updates page.');
        actions.push(['updates',t('Открыть обновления','Open Updates')]);
      }else if(saved){
        heading=t('Пакет Windows на сервере','Windows package saved on the server');
        description=t('Версия '+saved.version+' указана в строке Windows в столбце «На сервере».','Version '+saved.version+' is listed in the Windows row under On the server.');
        if(course.mode==='full')actions.push(['optimize',t('Далее · Оптимизация','Next · Optimization')]);
      }else{
        workspace.dataset.coursePage='updates';
        description=t('В таблице «Пакеты обновлений» найдите Windows и нажмите «Скачать на сервер». Версия появится в столбце «На сервере».','In Update packages, find Windows and select Download to server. The version will appear in the server column.');
        actions.push(['packages',t('Перейти к строке Windows','Find the Windows row')]);
      }
      if(course.mode==='full')actions.push(['back',t('Назад к подключению','Back to connection')]);
    }
    const info=document.createElement('div');
    const label=document.createElement('small');
    label.textContent=course.mode==='full'?t('Обучение Monitor · ','Monitor tutorial · ')+(connect?'1 / 3':'2 / 3'):t('Обучение Monitor','Monitor tutorial');
    const title=document.createElement('h2');
    title.id='lab-course-title';title.textContent=heading;
    const body=document.createElement('p');body.textContent=description;
    info.append(label,title,body);
    const controls=document.createElement('div');controls.className='lab-course-actions';
    const completedSingle=(course.mode==='connect' && onMachine && registered) || (course.mode==='updates' && onUpdates && saved);
    const closeLabel=completedSingle?t('Завершить обучение','Finish tutorial'):t('Закрыть обучение','Close tutorial');
    for(const [name,text] of [...actions,['close',closeLabel]]){
      const b=document.createElement('button');b.type='button';b.dataset.course=name;
      b.className='lab-button'+(name===actions[0]?.[0] || completedSingle?' is-primary':'');
      b.textContent=text;controls.append(b);
    }
    coursePanel.append(info,controls);
  }
  coursePanel.addEventListener('click',event=>{
    const b=event.target.closest('button[data-course]');if(!b || !course)return;
    switch(b.dataset.course){
      case 'client':root.querySelector('[data-mg="open-client-connection"]')?.click();break;
      case 'machine':if(enrolled())courseRoute('monitor','machines/workstation');break;
      case 'connect':courseRoute('monitor','connect');break;
      case 'updates':enterUpdates();break;
      case 'packages':{
        const download=root.querySelector('[data-form="save-package"][data-id="windows-x64"] button[type="submit"]');
        download?.scrollIntoView?.({block:'center'});download?.focus({preventScroll:true});break;
      }
      case 'back':course.phase='connect';courseRoute('monitor',enrolled()?'machines/workstation':'connect');break;
      case 'optimize':if(enrolled() && (course.mode==='planner-enrollment' || savedWindowsPackage()))enterPlanner();break;
      case 'close':endCourse();trainer.focus();break;
    }
  });
  workspace.addEventListener('custos-lesson', e=>{
    const {app:target,view:next}=e.detail;
    if(!Object.hasOwn(home,target))return;
    if(target==='monitor' && ['connect','updates'].includes(next)){beginCourse(next);return;}
    endCourse();
    window.CustosMonitorLab.closeTutorial?.();
    startLesson(target,next);
  });
  trainer.addEventListener('click',()=>{
    if(app==='monitor'){beginCourse();return;}
    endCourse();
    window.CustosMonitorLab.closeTutorial?.();
    startLesson('client','tasks');
  });

  reset.addEventListener('click',()=>dialog.showModal());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dialog.close('cancel');
  });
  dialog.addEventListener('close',()=>{
    if(dialog.returnValue==='reset'){
      dialog.returnValue='';store.reset();
      announce(t('Исходные демоданные восстановлены','Sample data restored'));
    }
    reset.focus();
  });
  store.subscribe(()=>{
    const next=store.read().generation;
    if(next===generation){
      if(course?.phase==='updates' && course.savedPackageVersion!==savedWindowsPackage()?.version)drawCourse();
      return;
    }
    generation=next;
    endCourse();requestedLesson=null;
    window.CustosClientLab.reset();
    window.CustosMonitorLab.reset();
    if(view!==home[app])go(app,home[app]);else render(true);
  });
  window.addEventListener('hashchange',()=>render());
  window.addEventListener('popstate',()=>render());
  render();
})();
