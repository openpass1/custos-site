/* Monitor 1.5.2 management views. Only the sample fleet in lab-store is modified. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const seedTemplate = {id:'office-template',name:'Office archive',source:'documents',destination:'\\\\NAS-01\\Backup',type:'full',time:'21:00',format:'7z',verify:true};
  const seedUser = {id:'admin',login:'admin',disabled:false};
  const templates = s => s.templates ?? [seedTemplate];
  const users = s => s.users ?? [seedUser];
  const machinePlatform = m => m.platform || (m.os.startsWith('Windows')?'windows-x64':m.os==='macOS'?'macos-universal':'linux-headless');
  const url = (section,id) => '#monitor/'+section+(id?'/'+encodeURIComponent(id):'');
  const href = (dest,html,cls='') => `<a href="${esc(dest)}"${cls?` class="${cls}"`:''}>${html}</a>`;
  const heading = label => `<h1>${esc(label)}</h1>`;
  const hint = text => `<p class="hint">${esc(text)}</p>`;
  const empty = text => `<p class="empty">${esc(text)}</p>`;
  const panel = (body,cls='') => `<section class="panel ${cls}">${body}</section>`;
  const opt = (value,label,selected=false) => `<option value="${esc(value)}"${selected?' selected':''}>${esc(label)}</option>`;
  const table = (heads,rows,cls='') => `<div class="table-wrap"><table class="${cls}"><thead><tr>${heads.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const td = content => `<td>${content}</td>`;
  const row = cells => `<tr>${cells.map(td).join('')}</tr>`;
  const action = (act,label,id='',cls='secondary',icon='') => `<button type="button" data-mg="${act}" data-id="${esc(id)}" class="${cls}">${icon}${esc(label)}</button>`;
  const form = (act,body,cls='stack',id='') => `<form data-form="${act}" data-id="${esc(id)}" class="${cls}" autocomplete="off">${body}</form>`;
  const submit = (label,cls='',icon='') => `<button type="submit" class="${cls}">${icon}${esc(label)}</button>`;
  const field = (label,input) => `<label>${esc(label)}${input}</label>`;
  const check = (name,value,label,selected=false,disabled=false) => `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}"${selected?' checked':''}${disabled?' disabled':''}> ${esc(label)}</label>`;
  const radio = (name,value,label,selected=false) => `<label class="choice"><input type="radio" name="${name}" value="${value}"${selected?' checked':''}> <span>${esc(label)}</span></label>`;
  const note = value => `<div class="note">${esc(value)}</div>`;
  const titleBar = (label,tools) => `<div class="page-head">${heading(label)}<div class="page-tools">${tools}</div></div>`;
  const crumb = (route,label) => `<p class="crumbs">${href(route,esc(label))}</p>`;
  const paths = {documents:'Documents',projects:'Projects',finance:'Finance'};
  const samplePath = (m,source) => Object.hasOwn(paths,source)?(m.os.startsWith('Windows')?'C:\\Office\\':m.os==='macOS'?'/Users/demo/':'/home/demo/')+paths[source]:source;
  const modeName = {connect:'install.title',templates:'templates.title',updates:'updates.title',groups:'groups.title',users:'users.title',audit:'audit.title',notices:'notices.title',wall:'wall.title',new:'task_form.title.new',edit:'task_form.title.edit'};
  const formKeys = (f,name) => [...f.elements].filter(el=>el.name===name);
  function log(s,action,detail) {
    (s.auditLog ??=[]).unshift({user:'admin',time:new Date().toISOString(),action,detail});
    s.auditLog=s.auditLog.slice(0,200);
  }
  function mount(ctx,route) {
    const {root,store,t,msg,monitorIcon:icon,lang}=ctx;
    const [page,part,sub]=route.split('/');
    const machineEditor=page==='edit'||page==='new';
    const pageTitle=machineEditor?msg('agents.title'):msg(modeName[page]);
    const host=document.createElement('div'); host.className='mg-app'; root.replaceChildren(host);
    host.innerHTML='<div class="mg-training" hidden></div><div class="mg-page"></div><p class="mg-feedback" aria-live="polite" hidden></p><dialog class="modal mg-modal" aria-labelledby="mg-dialog-title"><h2 id="mg-dialog-title"></h2><div class="mg-dialog-body"></div><div class="dialog-buttons"></div></dialog>';
    const body=host.querySelector('.mg-page'), feedback=host.querySelector('.mg-feedback'), modal=host.querySelector('dialog'), training=host.querySelector('.mg-training');
    const catalog=(ctx.catalog || []).filter(p=>!p.id.startsWith('monitor-'));
    const sortedIds=['windows-x64','windows-legacy','macos-universal','linux-headless','linux-desktop'];
    const pkgs=sortedIds.map(id=>catalog.find(p=>p.id===id)).filter(Boolean);
    pkgs.push({id:'7zip',version:'26.06',label:'7-Zip'});
    const pkgName=p=>({'windows-x64':msg('catalog.windows'),'windows-legacy':msg('catalog.legacy'),'macos-universal':'macOS','linux-headless':msg('catalog.linux'),'linux-desktop':'Linux Desktop','7zip':'7-Zip'})[p.id];
    const packageById=id=>pkgs.find(p=>p.id===id);
    const saved=(s,p)=>s.savedPackages?.find(v=>v.id===p?.id && v.version===p.version);
    const current=(s,p)=>Boolean(saved(s,p)) && s.packageCurrent?.[p.id]!==false;
    const labelName=p=>p.id===seedTemplate.id&&p.name===seedTemplate.name?t('Архив документов','Office archive'):p.name;
    const seedDate=s=>s.runs[s.runs.length-1]?.startedAt;
    const date=v=>v && Number.isFinite(Date.parse(v))?new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short'}).format(new Date(v)):'—';
    const freshInfo=t('Действие выполнено на учебных данных.','Completed using sample data.');
    const noMedia=t('Загрузка файлов и установка программ доступны в установленном Monitor.','File uploads and software installation are available in an installed Monitor.');
    const noSecret=t('В стенде используется учебный пароль.','The workspace uses a sample password.');
    let ask=null, modalTrigger=null, auditFilter={}, tutorial=false, preserving=false, disposed=false, baseTask='';
    const err = text=>{feedback.textContent=text; feedback.hidden=false;ctx.announce(text);};
    function dialog(title,content,callback,okLabel=msg('common.confirm')) {
      modalTrigger=document.activeElement; ask=callback;
      modal.querySelector('h2').textContent=title;
      modal.querySelector('.mg-dialog-body').innerHTML=content;
      modal.querySelector('.dialog-buttons').innerHTML=action('cancel',callback?msg('common.cancel'):msg('common.close'),'','quiet')+(callback?action('confirm',okLabel,'','primary'):'');
      if(!modal.open) modal.showModal(); modal.querySelector('[data-mg=cancel]').focus();
    }
    function sampleUser(s) {return users(s).map(u=>({...u,created:u.created||seedDate(s),last:u.id==='admin'?s.runs[0]?.startedAt:u.last}));}
    function copyRow(id,value) {return `<span class="copy-row"><input id="mg-${id}" class="mono" value="${esc(value)}" type="text" readonly size="72" aria-label="${esc(id==='connection'?msg('settings.connection'):id)}">${action('copy',msg('common.copy'),id,'secondary',icon('copy'))}</span>`;}
    const activeTab = (name,dest,i,active)=>`<a href="${url(dest)}"${active?' class="active" aria-current="page"':''}>${icon(i)}${esc(msg(name))}</a>`;
    const makeKey=variant=>({windows:'windows-x64',legacy:'windows-legacy',macos:'macos-universal'})[variant]||'linux-desktop';
    const ext=variant=>({windows:'EXE',legacy:'EXE',macos:'PKG'})[variant]||variant.split('-')[0].toUpperCase();
    function connect(s) {
      const headless=part==='linux';
      let out=heading(pageTitle)+`<nav class="tabs connect-tabs" aria-label="${esc(pageTitle)}">${activeTab('connect.tab.desktop','connect','desktop',!headless)}${activeTab('connect.tab.linux','connect/linux','server',headless)}</nav>`;
      if(headless){
        const pkg=packageById('linux-headless');
        const example='https://monitor.example.invalid/install/linux/DEMO';
        const help=[msg('install.linux.step.root'),msg('install.linux.step.reach'),t('Ubuntu 22.04+, Debian 12+, RHEL 8+ · x86_64 / aarch64 · systemd.','Ubuntu 22.04+, Debian 12+, RHEL 8+ · x86_64 / aarch64 · systemd.'),msg('install.linux.key')].map(v=>`<p>${esc(v)}</p>`).join('');
        return out+panel(`<h2>${esc(msg('connect.headless'))}</h2>`+(pkg&&saved(s,pkg)?`<p>${esc(msg('install.linux.run'))}</p>${copyRow('curl','curl -fsSL '+example+' | sudo bash')}<details class="connect-details"><summary>${esc(msg('connect.wget'))}</summary>${copyRow('wget','wget -qO- '+example+' | sudo bash')}</details>${hint(msg('install.linux.version',{version:pkg.version,arch:'x86_64, aarch64'}))}<details><summary>${esc(msg('connect.requirements'))}</summary>${help}</details>`:`<p>${esc(msg('install.linux.no_package'))}</p>${href(url('updates'),esc(msg('install.linux.to_updates')),'button-link')}`));
      }
      out+=panel(`<h2>${esc(msg('settings.connection'))}</h2><p>${esc(msg('connect.paste'))}</p>${copyRow('connection',store.connectionLine())}
        <p>${esc(t('На стенде эту строку можно передать в настройки клиента OFFICE-PC. После подключения его задания и запуски появятся в карточке этой машины.', 'In this demo, send this string to the OFFICE-PC client settings. After connecting, find its tasks and runs on the machine page.'))}</p>
        <div class="page-tools">${action('open-client-connection',t('Передать строку в клиент','Send connection string to the client'))}
        ${s.machines.some(m=>m.id==='workstation')?href(url('machines','workstation'),esc(t('Открыть OFFICE-PC','Open OFFICE-PC'))):''}</div>`);
      const tiles=Object.entries({Windows:['windows','legacy'],macOS:['macos'],'Linux Desktop':['deb-x64','deb-arm64','rpm-x64','rpm-arm64']}).map(([name,variants])=>{
        const ready=variant=>{const p=packageById(makeKey(variant));return p&&saved(s,p)?.installers!==false&&saved(s,p);};
        const chosen=variants.find(ready)||variants[0];
        return `<section class="connect-platform"><h3>${name}</h3>`+(variants.length>1?`<select name="variant" aria-label="${name}">${variants.map(v=>opt(v,msg('connect.'+v),v===chosen)).join('')}</select>`:`<p>${esc(msg('connect.'+chosen))}</p>`)+variants.map(v=>`<div data-variant="${v}"${v!==chosen?' hidden':''}>`+(ready(v)?note(msg('connect.version',{version:ready(v).version}))+action('installer',msg('connect.get',{format:ext(v)}),v,'secondary',icon('download'))+(v==='macos'?note(msg('connect.mac_access')):''):note(msg('connect.missing',{variant:msg('connect.'+v)}))+href(url('updates'),esc(msg('install.linux.to_updates'))))+'</div>').join('')+'</section>';
      });
      return out+panel(`<div class="connect-head"><h2>${esc(msg('connect.download'))}</h2>${href(url('updates'),esc(msg('connect.manage'))+' '+icon('forward'))}</div>${hint(msg('connect.local'))}<div class="connect-platforms">${tiles.join('')}</div>`);
    }
    const tplSummary=p=>[msg('summary.type.'+p.type),String(p.format==='copy'?msg('task_form.archive.format.none'):p.format).toUpperCase(),p.time].join(' · ');
    function templateList(s) {
      const rows=templates(s).map(p=>row([href(url('templates',p.id),`<strong>${esc(labelName(p))}</strong>`)+note(tplSummary(p)),esc(p.revision||1),s.tasks.filter(q=>q.templateId===p.id).length,esc(date(p.updated||seedDate(s)))+' <span class="note">admin</span>']));
      return titleBar(pageTitle,href(url('templates/new'),icon('plus')+esc(msg('templates.action.new')),'button-link primary'))+hint(msg('templates.hint'))+panel(rows.length?table(['templates.col.name','templates.col.revision','templates.col.machines','templates.col.updated'].map(k=>msg(k)),rows,'row-links'):empty(msg('templates.empty')));
    }
    const selectedTemplate=s=>templates(s).find(p=>p.id===part);
    function templateView(s) {
      const p=selectedTemplate(s); if(part==='new'||(p&&sub==='edit')) return editorPage(p);
      if(!part) return templateList(s);
      if(!p) return crumb(url('templates'),pageTitle)+empty(msg('error.not_found'));
      const linked=s.tasks.filter(q=>q.templateId===p.id), name=labelName(p);
      const linkRows=linked.map(q=>{const m=s.machines.find(m=>m.id===q.machineId);return row([href(url('task',q.id),esc(m?.name||'—')),esc(q.templateRevision||1),`<span class="badge badge-ok">${icon('ok-fill')}${esc(msg('status.done'))}</span>`]);});
      return crumb(url('templates'),pageTitle)+titleBar(name,href(url('templates',p.id)+'/edit',icon('pencil')+esc(msg('templates.action.edit')),'button-link')+action('delete-template',msg('templates.action.delete'),p.id,'danger',icon('trash')))+`<p class="page-meta">${esc(tplSummary(p))} · ${esc(msg('templates.revision',{n:p.revision||1,time:date(p.updated||seedDate(s)),by:'admin'}))}</p><div class="columns">`+panel(`<h2>${esc(msg('templates.apply'))}</h2>${hint(msg('templates.apply.hint'))}`+form('apply-template',`<div class="choices">${radio('target','selected',msg('templates.target.selected'),true)}${radio('target','group',msg('templates.target.group'))}${linked.length?radio('target','linked',msg('templates.target.linked',{n:linked.length})):''}</div><div class="machine-list" data-target="selected">${s.machines.map(m=>check('machines',m.id,m.name,false,!m.online||!m.allowRemote)).join('')}</div><label data-target="group" hidden>${esc(msg('agent.group'))}<select name="group">${(s.groups||[]).map(g=>opt(g.id,g.name)).join('')}${opt('none',msg('groups.none'))}</select></label>${submit(msg('templates.apply.submit'))}`,'stack',p.id))+panel(`<h2>${esc(msg('templates.machines'))}</h2>`+(linked.length?table(['runs.col.agent','templates.col.revision','templates.col.state'].map(k=>msg(k)),linkRows):empty(msg('templates.machines.none'))))+'</div>';
    }
    function editorPage(p) {
      const label=p?msg('templates.title.edit',{name:labelName(p)}):msg('templates.title.new');
      const markup=window.CustosMonitorForms(lang,'template');
      return crumb(url('templates'),pageTitle)+heading(label)+hint(msg('templates.edit.hint'))+form('edit-template',markup+`<div class="buttons sticky-buttons">${submit(msg(p?'templates.submit.save':'templates.submit.create'))}${href(url('templates',p?.id),esc(msg('task_form.cancel')))}</div>`,'editor-form',p?.id||'');
    }
    const currentTask = s => s.tasks.find(q=>q.id===sub&&q.machineId===part);
    function machineEditorView(s) {
      const m=s.machines.find(m=>m.id===part),q=currentTask(s);
      if(!m||(page==='edit'&&!q))return empty(msg('error.not_found'));
      const crumbs=`<p class="crumbs">${href(url('machines'),esc(msg('agents.title')))} › ${href(url('machines',m.id),esc(m.name))}${q?' › '+href(url('task',q.id),esc(store.label(q.name))):''}</p>`;
      const title=q?msg('task_form.title.edit',{name:store.label(q.name)}):msg('task_form.title.new');
      const platform=machinePlatform(m),edition=platform==='windows-legacy'?'legacy':platform.startsWith('windows')?'windows':platform.startsWith('macos')?'macos':'linux';
      const editable=m.online&&m.allowRemote;
      let content=window.CustosMonitorForms(lang,edition);
      if(editable)content+=`<div class="buttons sticky-buttons">${submit(msg(q?'task_form.submit.save':'task_form.submit.create'))}${href(q?url('task',q.id):url('machines',m.id),esc(msg('task_form.cancel')))}${note(msg('task_form.submit.hint'))}</div>`;
      return crumbs+heading(title)+(editable?'':`<div class="alert alert-warn">${esc(msg('task_form.read_only'))}</div>`)+hint(msg('task_form.hint'))+form('edit-template',content,'editor-form',q?.id||'');
    }
    // Map native task fields to the same browser model the Windows editor and planner read.
    const fieldMap={
      'comment':'comment','priority':'priority','mirror_mode':'mirrorMode','force_full[every_runs]':'forceEveryRuns','force_full[weekday]':'forceDay','force_full[month_day]':'forceMonthDay',
      'filters[include]':'filters','filters[exclude]':'exclude','filters[exclude_dirs]':'excludeDirs','filters[skip_hidden]':'skipHidden','filters[skip_system]':'skipSystem','filters[skip_temp]':'skipTemp',
      'layout[separate_folders]':'separate','layout[name_template]':'nameTemplate','layout[keep_top_dir]':'keepTopDir','layout[delete_empty_dirs]':'deleteEmptyDirs',
      'archive[level]':'level','archive[encrypt]':'encrypt','archive[encrypt_names]':'encryptNames','archive[seven_zip_threads]':'threads',
      'verify[every_runs]':'verifyRuns','verify[stored_every_days]':'verifyDays','retention[mode]':'retention','retention[keep_full]':'keepFull','retention[max_age_days]':'maxAge','retention[safe_mirror_days]':'mirrorDays',
      'retention[gfs][daily]':'gfsDaily','retention[gfs][weekly]':'gfsWeekly','retention[gfs][monthly]':'gfsMonthly','schedule[interval_minutes]':'interval','schedule[catch_up]':'catchUp',
      'vss[enabled]':'vss','vss[on_failure]':'vssFailure','copy[preserve_acl]':'acl','copy[read_retries]':'retries','log_level':'logLevel','events[after]':'after','events[abort_on_pre_failure]':'abortOnPre'
    };
    function restoreMachineFields(f,m,q) {
      if(!q)return;
      for(const [name,kind,list] of [['sources','folder',q.sources?.length?q.sources:[q.source]],['destinations','local',q.destinations?.length?q.destinations:[q.destination]]]) {
        const rows=f.querySelector(`[data-rows="${name}"]`);rows.replaceChildren();
        list.forEach((value,i)=>{
          const node=addRow(f,name,i),path=node.querySelector('input[name$="[path]"]');
          path.value=value||'';
          const select=node.querySelector('select[name$="[kind]"]');
          select.value=q.monitorRows?.[name]?.[i]?.kind||(/^(?:\\\\|\/\/)/.test(value)?'unc':kind);
          const metadata=q.monitorRows?.[name]?.[i]; if(metadata)for(const el of node.querySelectorAll('[name]')){
            const leaf=el.name.match(/\[([^\]]+)\]$/)?.[1];if(!leaf||leaf==='path'||leaf==='kind'||!Object.hasOwn(metadata,leaf)||el.type==='password')continue;
            if(el.type==='checkbox')el.checked=metadata[leaf]===true;else el.value=metadata[leaf];
          }
        });
      }
      const values={name:store.label(q.name),enabled:q.enabled!==false,backup_type:q.type,'archive[format]':q.format==='copy'?'none':q.format,'verify[every_runs]':q.verify?(q.verifyRuns||1):0,
        'schedule[type]':q.schedule,'schedule[times]':[q.time,...(q.times||[]).slice(1)].join(', '),'schedule[days_of_week][]':q.weekdays||(q.schedule==='weekly'?[q.weekday||1]:[1,2,3,4,5,6,7]),
        'schedule[days_of_month][]':(q.monthdays||[q.monthday||1]).map(day=>Number(day)===31?-1:Number(day)),'archive[seven_zip_dictionary_bytes]':q.dictMiB ? Math.round(q.dictMiB*1048576) : '',
        'archive[split_mb]':q.split?(q.volume===-1?q.volumeCustom:q.volume):0};
      for(const [name,key] of Object.entries(fieldMap))if(Object.hasOwn(q,key))values[name]=q[key];
      // The desktop control stores Auto as zero. The web field uses an empty value and accepts 1–256 when set.
      values['archive[seven_zip_threads]']=Number(q.threads)>0?q.threads:'';
      if(q.forceEvery===false)values['force_full[every_runs]']=0;
      if(q.forceWeekday===false)values['force_full[weekday]']='';
      if(q.forceMonth===false)values['force_full[month_day]']='';
      else if(Number(q.forceMonthDay)===31)values['force_full[month_day]']='-1';
      for(const el of f.elements){if(!Object.hasOwn(values,el.name))continue;const v=values[el.name];
        if(el.type==='checkbox')el.checked=Array.isArray(v)?v.map(String).includes(el.value):!!v;
        else if(el.type==='radio')el.checked=el.value===v;else el.value=v??'';
      }
    }
    function editorParts(f) {
      const scopeValue=(scope,name)=>[...scope.querySelectorAll('input,select,textarea')].find(el=>el.closest('[data-scope]')===scope && (el.name===name||el.name.endsWith('['+name+']')) && (!['radio','checkbox'].includes(el.type)||el.checked))?.value||'';
      for(const node of f.querySelectorAll('[data-show-if]')) {
        const scope=node.parentElement.closest('[data-scope]'); if(!scope) continue;
        node.hidden=!node.dataset.showIf.split('&').every(part=>{const m=part.match(/^([^!=]+)(!?=)(.*)$/);return !m||m[3].split('|').includes(scopeValue(scope,m[1]))===(m[2]==='=');});
      }
      for(const input of f.querySelectorAll('[data-placeholders]')) input.placeholder=JSON.parse(input.dataset.placeholders)[scopeValue(input.closest('[data-scope]'),'kind')]||'';
      const fieldset=f.querySelector('[data-editor]');
      const bad=[...f.querySelectorAll('[data-destination-kind]')].some(s=>!fieldset.dataset.seekable.split('|').includes(s.value));
      f.querySelectorAll('[data-needs-seekable]').forEach(el=>{el.disabled=bad&&!el.checked;}); f.querySelectorAll('[data-seekable-hint]').forEach(el=>{el.hidden=!bad;});
      f.querySelectorAll('input[type=password]').forEach(el=>{el.disabled=true;el.placeholder=noSecret;});
    }
    function addRow(f,name,index) {
      const template=f.querySelector(`[data-row-template="${name}"]`), rows=f.querySelector(`[data-rows="${name}"]`);
      if(!template||!rows)return;
      rows.insertAdjacentHTML('beforeend',template.innerHTML.replaceAll('__i__',String(index))); return rows.lastElementChild;
    }
    function fillEditor(f,p) {
      f.noValidate=true;
      if(p){
        const values=p.fields || [['name',labelName(p)],['enabled','1'],['backup_type',p.type],['sources[0][path]',samplePath({os:'Windows'},p.source)],['sources[0][recursive]','1'],['destinations[0][kind]',p.destination.startsWith('\\\\')?'unc':'local'],['destinations[0][path]',p.destination],['archive[format]',p.format==='copy'?'none':p.format],['archive[level]','5'],['verify[every_runs]',p.verify?'1':'0'],['schedule[type]','daily'],['schedule[times]',p.time]];
        if(p.fields) {
          for(const rows of f.querySelectorAll('[data-rows]'))rows.replaceChildren();
          for(const [name,indices] of Object.entries(p.rowIds||{})) for(const index of indices) addRow(f,name,index);
        }
        for (const el of [...f.elements].filter(el=>el.name)) {
          const entries=values.filter(([n])=>n===el.name).map(([,v])=>v);
          if(el.type==='checkbox'||el.type==='radio'){if(p.fields||entries.length)el.checked=entries.includes(el.value);}
          else if(entries.length) el.value=entries[0];
        }
      }
      f.querySelectorAll('[data-release-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.releaseIcon);}); editorParts(f);
    }
    function applyTemplate(s,p,m) {
      const existing=s.tasks.find(q=>q.templateId===p.id&&q.machineId===m.id);
      const source=samplePath(m,p.source);
      const q=existing||{id:store.id(),machineId:m.id,templateId:p.id,duration:1};
      Object.assign(q,{templateRevision:p.revision||1,name:labelName(p),source,destination:p.destination,type:p.type,time:p.time,format:p.format,verify:p.verify,schedule:p.schedule||'daily',weekday:p.weekday||1,monthday:p.monthday||1,level:p.level??5,filters:p.filters||'',enabled:p.enabled!==false,size:store.files(source).reduce((n,f)=>n+f.size,0)/1048576});
      Object.assign(q,p.taskValues||{sources:[source],destinations:[p.destination],times:[p.time]}, {name:labelName(p),revision:(q.revision||0)+1});
      const files=store.taskFiles?store.taskFiles(q):store.files(q.source);q.size=files.reduce((sum,file)=>sum+file.size,0)/1048576;
      if(!existing)s.tasks.push(q);
    }
    function updates(s) {
      const checkedAt=s.settings.catalogChecked||seedDate(s), auto=s.settings.releaseCheck!==false, version='1.5.2';
      const daily=(prefix,on,toggle)=>`<div class="buttons wrap-actions">${action('check',msg(prefix+'.action.check'),prefix)}${action('daily',msg(prefix+'.action.check_'+(on?'off':'on')),toggle,'link')}</div>`;
      const channel=form('channel',field(msg('releases.channel'),`<select name="channel">${['stable','preview'].map(v=>opt(v,msg('releases.channel.'+v),v===(s.settings.releaseChannel||'stable'))).join('')}</select>`)+`<p class="note">${esc(msg('releases.channel.hint'))}</p><div>${submit(msg('releases.channel.save'),'secondary')}</div>`);
      const props=`<dl class="props"><dt>${esc(msg('site.installed'))}</dt><dd><strong>${version}</strong></dd><dt>${esc(msg('site.latest'))}</dt><dd><strong>${version}</strong> <span class="note">${esc(msg('site.up_to_date'))}</span></dd><dt>${esc(msg('releases.checked'))}</dt><dd>${esc(date(checkedAt))}</dd></dl>`;
      const upload=(site)=>`<details class="catalog-disclosure"><summary>${esc(msg(site?'site.upload':'catalog.upload'))}</summary><div class="stack"><p class="note">${esc(noMedia)}</p><label>${esc(msg(site?'site.upload.file':'catalog.upload.file'))}<input type="file" disabled></label><div><button disabled>${esc(msg(site?'site.upload.submit':'updates.upload.submit'))}</button></div></div></details>`;
      const site=panel(`<h2>${esc(msg('site.title'))}</h2>${hint(msg('site.hint'))}${channel}<div class="updates-flow">${props}${daily('releases',auto,'releaseCheck')}${note(msg(auto?'releases.check.on':'releases.check.off',{repo:'openpass1/custos'}))}</div>${upload(true)}`,'updates-panel');
      const headings=['catalog.platform','client.github','sevenzip.stored','catalog.distribution','catalog.action'].map(k=>msg(k));
      const rows=pkgs.map(p=>{
        const local=saved(s,p), linux=p.id==='linux-desktop', installer=p.id==='7zip';
        const cells=[esc(pkgName(p)),(p.releaseUrl?href(p.releaseUrl,esc(p.version)):esc(p.version))+(linux?note('DEB / RPM'):''),(local?esc(p.version):'—')+(installer?'':note(msg('connect.stored',{stored:local&&local.installers!==false?(linux?4:1):0,total:linux?4:1}))),current(s,p)?`<strong>${esc(p.version)}</strong>`:'—',(!local?form('save-package',(installer||linux?'':check('include_installers','1',msg('connect.include'),true))+submit(msg('catalog.download'),'secondary'),'',p.id):local.installers===false&&!installer?form('media',submit(msg('catalog.download'),'secondary'),'',p.id):'—')+(linux?'<div>'+href(url('connect'),esc(msg('connect.download')))+'</div>':'')];
        return `<tr role="row"><th scope="row" role="rowheader">${cells[0]}</th>${cells.slice(1).map((cell,i)=>`<td role="cell"${i===3?' class="catalog-action wrap-actions"':''}><span class="catalog-cell-label">${esc(headings[i+1])}</span>${cell}</td>`).join('')}</tr>`;
      });
      const list=pkgs.filter(p=>saved(s,p)).map(p=>`<div class="catalog-files"><h3>${esc(pkgName(p))}</h3><div class="buttons"><strong>${esc(p.version)}</strong>${action('delete-package',msg('updates.action.delete'),p.id,'link danger-link')}</div></div>`).join('');
      const pkgSection=panel(`<h2>${esc(msg('catalog.title'))}</h2>${upload(false)}<table class="package-catalog" role="table"><thead><tr>${headings.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table><details class="catalog-disclosure"><summary>${esc(msg('catalog.saved'))}</summary>${list||note(msg('catalog.saved.empty'))}</details><details class="catalog-disclosure"><summary>${esc(msg('catalog.sevenzip.check'))}</summary><div class="updates-flow"><p>${esc(msg('sevenzip.checked'))} · ${esc(date(s.settings.sevenChecked||seedDate(s)))}</p>${daily('sevenzip',s.settings.sevenCheck!==false,'sevenCheck')}</div></details>`,'updates-panel');
      const outdated=m=>{const p=packageById(machinePlatform(m));return p&&current(s,p)&&compareVersions(m.agentVersion||'1.6.1',p.version)<0;};
      const mr=s.machines.map(m=>{
        const waiting=(s.packageAssignments||[]).filter(a=>a.machineId===m.id&&a.status==='assigned');
        return row([`<input type="checkbox" name="machines" value="${esc(m.id)}" aria-label="${esc(m.name)}">`,href(url('machines',m.id),esc(m.name)),esc(m.agentVersion||'1.6.1')+(outdated(m)?` <span class="badge badge-warn">${esc(msg('updates.old'))}</span>`:'')+waiting.map(a=>note(msg('updates.waiting',{version:a.version}))+action('receive',t('Имитировать проверку клиента','Simulate client check-in'),a.id,'link')+' '+action('withdraw',msg('common.cancel'),a.id,'link')).join(''),esc(m.sevenZip||'26.05')]);
      });
      const offer=pkgs.some(p=>current(s,p) && p.id!=='7zip'), seven=current(s,packageById('7zip'));
      const choices=radio('target','outdated',msg('updates.target.outdated',{agent:s.machines.filter(outdated).length,sevenzip:seven?s.machines.filter(m=>machinePlatform(m)==='windows-x64'&&m.sevenZip!=='26.06').length:0}),true)+radio('target','selected',msg('updates.target.selected'))+((s.groups||[]).length?radio('target','group',msg('updates.target.group')):'');
      const targetSelect=s.groups?.length?field(msg('agent.group'),`<select name="group"><option value="">${esc(msg('updates.target.choose_group'))}</option>${s.groups.map(g=>opt(g.id,g.name)).join('')}</select>`):'';
      const machineSection=panel(`<h2>${esc(msg('updates.machines'))}</h2>`+form('assign-packages',table(['',msg('runs.col.agent'),msg('agent.version'),msg('agent.sevenzip')],mr)+`<div class="choices">${choices}</div>${targetSelect}<div class="buttons">${offer?`<button name="kind" value="custos">${esc(msg('updates.install.custos'))}</button>`:''}${seven?`<button name="kind" value="7zip" class="secondary">${esc(msg('updates.install.sevenzip',{version:'26.06'}))}</button>`:''}${offer||seven?'':note(msg('updates.install.nothing'))}</div>`+note(msg('updates.install.hint'))),'updates-panel');
      return heading(pageTitle)+hint(msg('updates.hint'))+site+pkgSection+machineSection;
    }
    function compareVersions(a,b) {const x=a.split('.').map(Number), y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const delta=(x[i]||0)-(y[i]||0);if(delta)return delta;}return 0;}
    function groups(s) {
      const rows=(s.groups||[]).map(g=>row([form('rename-group',`<input name="name" required maxlength="100" aria-label="${esc(msg('groups.col.name'))}" value="${esc(g.name)}">${submit(msg('groups.action.rename'),'small secondary')}`,'inline',g.id),href(url('machines/group',g.id),String(s.machines.filter(m=>m.groupId===g.id).length)),action('delete-group',msg('groups.action.delete'),g.id,'small danger',icon('trash'))]));
      return crumb(url('machines'),msg('agents.title'))+heading(pageTitle)+hint(msg('groups.hint'))+panel(rows.length?table([msg('groups.col.name'),msg('groups.col.agents'),''],rows,'align-middle'):empty(msg('groups.empty')))+form('new-group',`<h2>${esc(msg('groups.create'))}</h2>`+field(msg('groups.col.name'),`<input name="name" required maxlength="100" placeholder="${esc(msg('groups.placeholder'))}">`)+submit(msg('groups.action.create'),'',icon('plus')),'panel stack');
    }
    function userView(s) {
      const password=`<input type="password" disabled value="SAMPLE-ONLY" title="${esc(noSecret)}" aria-label="${esc(msg('users.new_password'))}">`;
      const rows=sampleUser(s).map(u=>row([esc(u.login)+(u.id==='admin'?` <span class="note">${esc(msg('users.you'))}</span>`:''),`<span class="badge badge-${u.disabled?'neutral':'ok'}">${icon(u.disabled?'power-off':'ok-fill')}${esc(msg(u.disabled?'status.disabled':'users.active'))}</span>`,esc(date(u.created)),esc(date(u.last)),`<div class="inline">${password}${action('sample-password',msg('users.action.password'),u.id,'small secondary',icon('key'))}</div>`,u.id==='admin'?'':action('toggle-user',msg(u.disabled?'users.action.enable':'users.action.disable'),u.id,'small '+(u.disabled?'secondary':'danger'),icon('power'))]));
      return heading(pageTitle)+hint(msg('users.hint'))+panel(table(['users.col.login','users.col.status','users.col.created','users.col.last_login','users.col.password'].map(k=>msg(k)).concat(''),rows))+panel(`<h2>${esc(msg('users.create'))}</h2>`+form('new-user',field(msg('users.col.login'),'<input name="login" maxlength="64" required>')+field(msg('login.password'),password)+note(noSecret)+submit(msg('users.action.create'),'',icon('plus'))),'narrow');
    }
    function audit(s) {
      const rows=[...(s.auditLog||[]),{user:'admin',time:seedDate(s),action:'login',detail:'admin'}].filter(r=>{
        if(auditFilter.user&&auditFilter.user!==r.user)return false;
        const d=new Date(r.time); const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
        return (!auditFilter.from||day>=auditFilter.from)&&(!auditFilter.to||day<=auditFilter.to);
      }).map(r=>row([esc(date(r.time)),esc(r.user),'192.0.2.10',esc(msg('audit.action.'+r.action)),`<span class="note">${esc(r.detail)}</span>`]));
      const filters=form('filter',field(msg('audit.col.user'),`<select name="user">${opt('',msg('common.all'))}${users(s).map(u=>opt(u.login,u.login,auditFilter.user===u.login)).join('')}</select>`)+['from','to'].map(n=>field(msg('common.'+n),`<input name="${n}" type="date" value="${esc(auditFilter[n])}">`)).join('')+submit(msg('common.apply'),'secondary')+(Object.values(auditFilter).some(Boolean)?action('reset-filter',msg('common.reset'),'','link'):''),'filters');
      return heading(pageTitle)+filters+(rows.length?panel(table(['time','user','ip','action','details'].map(k=>msg('audit.col.'+k)),rows)):empty(msg('audit.empty')));
    }
    function notices(s) {
      const pending=s.issues.filter(i=>!s.readNotices?.includes(i.id));
      const rows=s.issues.map(i=>{const q=s.tasks.find(q=>q.id===i.taskId),m=s.machines.find(m=>m.id===i.machineId),r=s.runs.find(r=>r.id===i.runId);const unread=pending.includes(i);
        return `<tr${unread?' class="unread"':''}><td>${esc(date(i.openedAt||r?.startedAt))}</td><td>${href(url('task',q?.id),esc([m?.name,store.label(q?.name),msg(i.kind==='missed'?'status.missed':'status.error')].filter(Boolean).join(' · ')))}</td><td class="card-side">${unread?action('read',msg('notices.read'),i.id,'link'):note(msg('notices.was_read'))}</td></tr>`;});
      return titleBar(pageTitle,pending.length?action('read',msg('notices.read_all')+' ('+pending.length+')','','secondary',icon('check')):'')+hint(msg('notices.hint'))+(rows.length?panel(table([msg('notices.col.time'),msg('notices.col.text'),''],rows,'cards')):empty(msg('notices.empty')));
    }
    function wall(s) {
      const issues=s.issues.filter(i=>!i.closed);const recent=s.tasks.map(q=>s.runs.find(r=>r.taskId===q.id)).filter(Boolean);
      const problems=issues.map(i=>{const m=s.machines.find(m=>m.id===i.machineId),q=s.tasks.find(q=>q.id===i.taskId),r=s.runs.find(r=>r.id===i.runId);return `<div class="wall-problem wall-problem-error"><div class="wall-problem-head">${esc(m?.name)} · ${esc(store.label(q?.name))}</div><div class="wall-problem-text">${esc(i.kind==='missed'?msg('problem.missed',{time:date(i.slotAt)}):store.label(r?.log.at(-1)||''))}</div><div class="wall-problem-since">${esc(date(i.openedAt||r?.startedAt))}</div></div>`;}).join('');
      const tiles=[[s.machines.filter(m=>m.online).length+' / '+s.machines.length,'wall.online',''],[recent.filter(r=>r.status==='success'&&!issues.some(i=>i.taskId===r.taskId)).length,'status.ok','ok'],[0,'wall.warnings',''],[issues.length,'wall.problems',issues.length?'bad':''],[0,'wall.running','']];
      return `<div class="mg-wall wall"><div class="wall-head"><span class="wall-brand">${icon('nav-dashboard')} CUSTOS</span>${href(url('overview'),esc(msg('nav.dashboard')))}</div><p class="wall-updated">${esc(msg('wall.updated',{time:date(s.runs[0]?.startedAt)}))}</p>${problems?`<div class="wall-problems">${problems}</div>`:`<div class="wall-ok">${esc(msg('wall.all_good'))}</div>`}<div class="wall-tiles">${tiles.map(([n,key,cls])=>`<div class="wall-tile ${cls?'wall-tile-'+cls:''}"><span class="wall-tile-value">${n}</span><span class="wall-tile-label">${esc(msg(key))}</span></div>`).join('')}</div></div>`;
    }
    const renderViews={connect,templates:templateView,updates,users:userView,audit,groups,wall,notices,new:machineEditorView,edit:machineEditorView};
    const guides={
      connect:t('Передайте учебную строку в клиент OFFICE-PC и нажмите «Подключить» в его настройках. Затем откройте эту машину в Monitor, чтобы увидеть её задания и запуски.','Send the sample string to the OFFICE-PC client and select Connect in its settings. Then open the same machine in Monitor to see its tasks and runs.'),
      templates:t('Откройте шаблон, отметьте одну учебную машину и нажмите «Применить шаблон». Ссылка в таблице откроет созданное задание.','Open a template, select a sample machine and apply it. The table links to the resulting task.'),
      updates:t('Скачайте учебный пакет на сервер, отметьте подходящую машину и нажмите «Обновить CUSTOS». Имитируйте проверку клиента в её строке.','Save a sample package to the server, select a matching machine and click Update CUSTOS. Simulate a client check-in in its row.'),
      users:t('Создайте учебного администратора, затем отключите его. Проверьте записи в журнале действий.','Create a sample administrator, then disable it. Review both entries in the audit log.'),
      groups:t('Создайте группу и задайте ей другое имя. В журнале действий останутся обе записи.','Create a group and rename it. Both changes will appear in the audit log.'),
      audit:t('Выберите администратора и диапазон дат, затем примените фильтр.','Select an administrator and a date range, then apply the filter.'),
      notices:t('Отметьте уведомление прочитанным и посмотрите, как изменился счётчик у колокольчика.','Mark a notice as read and check the new count on the bell.'),
      wall:t('На этом экране видно, какая машина требует внимания. Вернитесь на главную и откройте её карточку.','Find the machine that needs attention. Return to Home and open its machine page.')
    };
    function drawGuide(){
      training.hidden=!tutorial;training.innerHTML=tutorial?`<strong>${esc(t('Обучение','Tutorial'))}</strong><p>${esc(guides[page]||t('Измените настройки учебного задания и сохраните его. Проверьте новое расписание в карточке машины.','Adjust and save a sample task. Check the revised schedule on its machine page.'))}</p><div class="buttons">${page==='connect'?action('open-client-connection',t('Подключить учебную машину','Connect sample machine')):''}${action('guide-close',msg('common.close'),'','link')}</div>`:'';
    }
    function render(){
      if(disposed||preserving||modal.open)return;
      if(body.querySelector('[data-form="edit-template"]'))return;
      const s=store.read();body.innerHTML=renderViews[page](s);
      const f=body.querySelector('[data-form="edit-template"]');if(f){
        if(machineEditor){
          const m=s.machines.find(m=>m.id===part),q=currentTask(s);baseTask=JSON.stringify(q||null);
          fillEditor(f,q?.monitorForm);restoreMachineFields(f,m,q);editorParts(f);
          f.querySelector('[data-editor]').disabled=!(m.online&&m.allowRemote);
        }else fillEditor(f,selectedTemplate(s));
      }
      ctx.title(machineEditor?body.querySelector('h1')?.textContent||pageTitle:(part&&page==='templates'&&selectedTemplate(s))?labelName(selectedTemplate(s)):pageTitle);
    }
    function commit(fn,message) {let result; preserving=true;try{result=store.update(fn);}finally{preserving=false;}render();if(message)err(typeof message==='function'?message(result):message);return result;}
    function learn(event){tutorial=event?.detail?.start?true:!tutorial;drawGuide(); if(tutorial){training.tabIndex=-1;training.focus({preventScroll:true});training.scrollIntoView?.({block:'nearest'});}}
    const noEligible=t('Нет подходящих машин. Проверьте разрешение на изменение заданий, версию и выбор машин.','No eligible machines. Check task editing permissions, versions and the selected machines.');
    async function copy(el){el.select(); try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(el.value);else if(!document.execCommand('copy'))throw Error();err(msg('common.copied'));}catch{err(t('Строка выделена. Нажмите Ctrl+C или ⌘C, чтобы скопировать.','The string is selected. Press Ctrl+C or ⌘C to copy it.'));}}
    function onClick(event) {
      const toc=event.target.closest('.editor-toc a');if(toc){event.preventDefault();const node=body.querySelector(toc.hash);if(node){if(node.tagName==='DETAILS')node.open=true;node.scrollIntoView?.({block:'start'});node.tabIndex=-1;node.focus({preventScroll:true});}return;}
      const add=event.target.closest('[data-add-row]'),remove=event.target.closest('[data-remove-row]');
      if(add||remove){const f=(add||remove).closest('form');if(add){const row=addRow(f,add.dataset.addRow,'n'+store.id().replace(/-/g,''));row?.querySelector('input[type=text]')?.focus();}else remove.closest('[data-row]')?.remove();editorParts(f);return;}
      const b=event.target.closest('[data-mg]');if(!b)return;
      const {mg,id}=b.dataset,s=store.read();const p=packageById(id);
      if(mg==='cancel'){modal.close();return;}
      if(mg==='confirm'){const callback=ask;modal.close();if(callback)callback();return;}
      if(mg==='guide-close'){tutorial=false;drawGuide();return;}
      if(mg==='copy'){copy(body.querySelector('#mg-'+id));return;}
      if(mg==='open-client-connection'){ctx.go('client','settings/connection');return;}
      if(mg==='installer'){
        const p=packageById(makeKey(id));if(!p)return;
        const file=p.files?.find(f=>f.name.toUpperCase().endsWith('.'+ext(id))&&(id.includes('arm64')?/(aarch64|arm64)/i.test(f.name):!id.startsWith('deb-')&&!id.startsWith('rpm-')||!/(aarch64|arm64)/i.test(f.name)));
        dialog(msg('connect.get',{format:ext(id)}),`<p>${esc(file?.name||pkgName(p)+' '+p.version)}</p>${hint(t('В учебной библиотеке хранятся сведения о файле. Установщики для настоящих машин доступны в разделе «Скачать» сайта.','The training library stores file details. Installers for real machines are available on the Downloads page.'))}`,null);return;
      }
      if(mg==='delete-template'){
        const tpl=templates(s).find(q=>q.id===id);if(!tpl)return;
        dialog(msg('templates.action.delete'),`<p>${esc(msg('templates.confirm.delete',{name:labelName(tpl)}))}</p>`,()=>{commit(d=>{d.templates=templates(d).filter(q=>q.id!==id);for(const task of d.tasks.filter(q=>q.templateId===id))delete task.templateId;log(d,'template.delete',labelName(tpl));});ctx.go('monitor','templates');},msg('templates.action.delete'));return;
      }
      if(mg==='check') {commit(d=>{d.settings[id==='releases'?'catalogChecked':'sevenChecked']=new Date().toISOString();},id==='releases'?msg('releases.flash.checked_current'):msg('sevenzip.flash.checked',{version:'26.06'}));return;}
      if(mg==='daily') {commit(d=>{d.settings[id]=d.settings[id]===false;},freshInfo);return;}
      if(mg==='delete-package'&&p) {
        dialog(msg('updates.action.delete'),`<p>${esc(msg('updates.confirm.delete',{version:p.version}))}</p>`,()=>commit(d=>{d.savedPackages=(d.savedPackages||[]).filter(v=>v.id!==id);d.packageAssignments=(d.packageAssignments||[]).filter(a=>a.packageId!==id||a.status!=='assigned');log(d,'update.delete',p.version);},freshInfo),msg('updates.action.delete'));return;
      }
      if(mg==='receive'||mg==='withdraw') {
        const result=commit(d=>{const a=(d.packageAssignments||[]).find(a=>a.id===id&&a.status==='assigned');if(!a)return false;
          if(mg==='withdraw'){d.packageAssignments=d.packageAssignments.filter(v=>v.id!==a.id);log(d,'command.cancel',a.version);return true;}
          const m=d.machines.find(m=>m.id===a.machineId);if(!m?.online)return false;
          if(a.packageId==='7zip')m.sevenZip=a.version;else m.agentVersion=a.version;a.status='installed';return true;});err(result?freshInfo:noEligible);return;
      }
      if(mg==='delete-group'){
        const g=s.groups?.find(g=>g.id===id);if(!g)return;
        dialog(msg('groups.action.delete'),`<p>${esc(msg('groups.confirm.delete',{name:g.name}))}</p>`,()=>commit(d=>{d.groups=(d.groups||[]).filter(x=>x.id!==id);for(const m of d.machines.filter(m=>m.groupId===id))delete m.groupId;log(d,'group.delete',g.name);},msg('groups.flash.deleted',{name:g.name})),msg('groups.action.delete'));return;
      }
      if(mg==='sample-password'){dialog(msg('users.col.password'),hint(noSecret),null);return;}
      if(mg==='toggle-user'){
        const u=users(s).find(u=>u.id===id);if(!u||id==='admin')return;
        const toggle=()=>commit(d=>{const target=users(d).find(v=>v.id===id);if(target){target.disabled=!target.disabled;log(d,'user.'+(target.disabled?'disable':'enable'),target.login);}},freshInfo);
        if(u.disabled)toggle();else dialog(msg('users.action.disable'),hint(msg('users.confirm.disable',{login:u.login})),toggle,msg('users.action.disable'));return;
      }
      if(mg==='reset-filter'){auditFilter={};render();return;}
      if(mg==='read'){commit(d=>{d.readNotices=[...new Set([...(d.readNotices||[]),...d.issues.filter(i=>!id||id===i.id).map(i=>i.id)])];},msg('notices.was_read'));return;}
    }
    function saveEditor(f) {
      const controls=[...f.elements].filter(el=>el.name), get=(name)=>controls.find(el=>el.name===name&&(!['checkbox','radio'].includes(el.type)||el.checked))?.value||'';
      function invalid(el,text){if(!el){err(text);return;}for(let ancestor=el.parentElement;ancestor&&ancestor!==f;ancestor=ancestor.parentElement)if(ancestor.tagName==='DETAILS')ancestor.open=true;el.setCustomValidity(text);el.reportValidity();el.focus();err(text);}
      for(const field of controls){if(field.disabled||field.closest('[hidden]')||!field.willValidate)continue;if(!field.checkValidity()){invalid(field,field.validationMessage);return;}}
      const name=get('name').trim();if(!name){invalid(f.elements.namedItem('name'),msg('task_form.error.name'));return;}
      const sourceRows=[...f.querySelectorAll('[data-rows=sources] [data-row]')],destRows=[...f.querySelectorAll('[data-rows=destinations] [data-row]')];
      if(!sourceRows.length||!destRows.length){err(msg(sourceRows.length?'task_form.error.no_destinations':'task_form.error.no_sources'));return;}
      const pathField=row=>row.querySelector('input[name$="[path]"]');
      const blank=[...sourceRows,...destRows].find(r=>!pathField(r)?.value.trim());if(blank){invalid(pathField(blank),t('Укажите путь в учебном задании.','Enter a path for the sample task.'));return;}
      const kind=destRows[0].querySelector('[data-destination-kind]').value;
      const unsupported=destRows.some(r=>!['local','usb','unc'].includes(r.querySelector('[data-destination-kind]').value));
      const type=get('backup_type'),schedule=get('schedule[type]'), times=get('schedule[times]').split(/[,;\s]+/).filter(Boolean);
      if(!['manual','interval'].includes(schedule)&&(!times.length||times.some(v=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))){invalid(f.elements.namedItem('schedule[times]'),msg('task_form.error.time'));return;}
      const state=store.read(), p=machineEditor?currentTask(state):selectedTemplate(state), id=p?.id||store.id();
      const weekday=formKeys(f,'schedule[days_of_week][]').filter(el=>el.checked).map(el=>Number(el.value));
      const monthday=formKeys(f,'schedule[days_of_month][]').filter(el=>el.checked).map(el=>el.value==='-1'?31:Number(el.value));
      if((['daily','weekly'].includes(schedule)&&!weekday.length)||(schedule==='monthly'&&!monthday.length)){err(msg(schedule!=='monthly'?'task_form.error.no_weekdays':'task_form.error.no_month_days'));return;}
      const values=[];for(const el of controls){if(el.disabled||el.type==='password'||el.name.endsWith('[cred_user]')||el.name.endsWith('[cred_domain]')||((el.type==='radio'||el.type==='checkbox')&&!el.checked))continue;values.push([el.name,el.value]);}
      const rowIds={};for(const group of f.querySelectorAll('[data-rows]'))rowIds[group.dataset.rows]=[...group.querySelectorAll('[data-row]')].map(r=>r.querySelector('[name]')?.name.match(/\[([^\]]+)\]\[[^\]]+\]$/)?.[1]).filter(Boolean);
      const updated={id,name,fields:values,rowIds,source:pathField(sourceRows[0]).value.trim(),destination:pathField(destRows[0]).value.trim(),type,format:get('archive[format]')==='none'?'copy':get('archive[format]'),level:Number(get('archive[level]')),enabled:get('enabled')==='1',verify:Number(get('verify[every_runs]'))>0,time:times[0]||'00:00',schedule,weekday:weekday[0]||1,monthday:monthday[0]||1,filters:get('filters[include]'),revision:(p?.revision||(p?1:0))+1,updated:new Date().toISOString(),simulatable:!unsupported&&get('archive[encrypt]')!=='1'};
      if(kind==='usb'&&!get(destRows[0].querySelector('[name$="[usb_label]"]').name)){err(msg('task_form.error.usb_label',{n:1}));return;}
      {
        if(machineEditor&&(unsupported||get('archive[encrypt]')==='1'&&!p?.demoPassword)){err(t('Для учебного запуска выберите локальное или сетевое назначение. Подключение внешних сервисов и ввод паролей доступны в установленном клиенте.','For a sample run, choose a local or network destination. External connections and password entry are available in the installed client.'));return;}
        const oldName=p?store.label(p.name):'';
        const meta={name:p&&name===oldName?p.name:name,source:updated.source,destination:updated.destination,sources:sourceRows.map(r=>pathField(r).value.trim()),destinations:destRows.map(r=>pathField(r).value.trim()),
          type,format:type==='mirror'?'copy':updated.format,verify:updated.verify,enabled:updated.enabled,time:updated.time,times,schedule,weekday:updated.weekday,weekdays:weekday,monthday:updated.monthday,monthdays:monthday,
          dictMiB:Number(get('archive[seven_zip_dictionary_bytes]'))/1048576,split:Number(get('archive[split_mb]'))>0,volume:Number(get('archive[split_mb]'))||700,volumeCustom:Number(get('archive[split_mb]'))||1024,
          monitorForm:{fields:values,rowIds},forceEvery:Number(get('force_full[every_runs]'))>0,forceWeekday:Number(get('force_full[weekday]'))>0,forceMonth:Number(get('force_full[month_day]'))!==0,monitorRows:{}};
        for(const [name,key] of Object.entries(fieldMap)){
          const el=formKeys(f,name)[0];if(!el)continue;
          meta[key]=el.type==='checkbox'?el.checked:el.type==='number'||['priority','level','forceDay','forceMonthDay'].includes(key)?Number(get(name)):get(name);
        }
        if(meta.forceMonthDay===-1)meta.forceMonthDay=31;
        for(const [list,rows] of [['sources',sourceRows],['destinations',destRows]])meta.monitorRows[list]=rows.map(node=>Object.fromEntries([...node.querySelectorAll('[name]')].filter(el=>el.type!=='password'&&!el.name.includes('[cred_')).map(el=>[el.name.match(/\[([^\]]+)\]$/)?.[1],el.type==='checkbox'?el.checked:el.value])));
        meta.recursion=Object.fromEntries(sourceRows.map(r=>[pathField(r).value.trim(),r.querySelector('[name$="[recursive]"]')?.checked!==false]));
        if(machineEditor) {
        const result=commit(d=>{
          const m=d.machines.find(m=>m.id===part),existing=currentTask(d);
          if(!m?.online||!m.allowRemote||(page==='edit'&&!existing)||JSON.stringify(existing||null)!==baseTask)return false;
          const q=existing||{id,machineId:m.id,duration:1};
          const sourceChanged=!existing||JSON.stringify(q.sources||[q.source])!==JSON.stringify(meta.sources)||q.filters!==meta.filters;
          Object.assign(q,meta,{revision:(Number(q.revision)||0)+1});
          if(sourceChanged){const files=store.taskFiles?store.taskFiles(q):store.files(q.source);q.size=files.reduce((sum,file)=>sum+file.size,0)/1048576;}
          if(!existing)d.tasks.push(q);log(d,existing?'task.save':'task.create',name);return true;
        });
        if(!result){err(t('Состояние задания или разрешения изменились. Откройте карточку машины заново.','The task or its permissions changed. Reopen the machine page.'));return;}
        ctx.go('monitor','task/'+id);return;
        }
        updated.taskValues=meta;
      }
      const result=commit(d=>{if(templates(d).some(q=>q.id!==id&&labelName(q).toLocaleLowerCase()===name.toLocaleLowerCase()))return false;d.templates=[...templates(d).filter(v=>v.id!==id),updated];log(d,p?'template.update':'template.create',name);return true;});
      if(!result){invalid(f.elements.namedItem('name'),msg('templates.error.exists'));return;}
      ctx.go('monitor','templates/'+id);
    }
    function onSubmit(event){
      const f=event.target.closest('form[data-form]');if(!f)return;event.preventDefault();
      const act=f.dataset.form,id=f.dataset.id;
      if(act==='edit-template'){saveEditor(f);return;}
      if(!f.reportValidity())return;
      const data=new FormData(f), s=store.read(), val=k=>String(data.get(k)||'').trim();
      const chosen=m=>val('target')==='group'?(m.groupId||'none')===val('group'):data.getAll('machines').includes(m.id);
      if(act==='apply-template') {
        const p=templates(s).find(q=>q.id===id);if(!p)return;
        if(p.simulatable===false){err(t('Шаблон сохранён. Для применения на учебной машине выберите локальные или сетевые папки без пароля архива.','Template saved. To apply it to a sample machine, choose local or network folders without an archive password.'));return;}
        const count=commit(d=>{const target=d.machines.filter(m=>m.online&&m.allowRemote&&(val('target')==='linked'?d.tasks.some(q=>q.machineId===m.id&&q.templateId===p.id):chosen(m)));
          for(const m of target)applyTemplate(d,p,m);if(target.length)log(d,'template.apply',labelName(p));return target.length;});
        err(count?msg('templates.flash.applied',{name:labelName(p),n:count}):noEligible);return;
      }
      if(act==='channel'){commit(d=>{d.settings.releaseChannel=val('channel')==='preview'?'preview':'stable';log(d,'settings.update',msg('releases.channel'));},freshInfo);return;}
      if(act==='save-package'||act==='media'){
        const p=packageById(id);if(!p)return;
        commit(d=>{const existing=saved(d,p);if(existing){existing.installers=true;}else{(d.savedPackages??=[]).push({id,version:p.version,installers:id==='linux-desktop'||data.has('include_installers')});}
          if(id==='linux-headless'&&data.has('include_installers')){const desktop=packageById('linux-desktop');if(desktop&&!saved(d,desktop))(d.savedPackages??=[]).push({id:desktop.id,version:desktop.version,installers:true});}
          log(d,'update.download',pkgName(p)+' '+p.version);},freshInfo);
        ctx.course?.packageSaved(id);
        return;
      }
      if(act==='assign-packages') {
        const seven=event.submitter?.value==='7zip';
        const count=commit(d=>{const waiting=d.packageAssignments??=[];let count=0;
          for(const m of d.machines){const p=packageById(seven?'7zip':machinePlatform(m));if(m.connected===false||!p||!current(d,p)||(seven&&machinePlatform(m)!=='windows-x64')||(val('target')!=='outdated'&&!chosen(m))||compareVersions(seven?(m.sevenZip||'26.05'):(m.agentVersion||'1.6.1'),p.version)>=0||waiting.some(a=>a.machineId===m.id&&a.packageId===p.id&&a.version===p.version&&a.status==='assigned'))continue;
            waiting.push({id:store.id(),machineId:m.id,packageId:p.id,version:p.version,status:'assigned'});count++;}
          if(count)log(d,'update.install',String(count));return count;});err(count?t('Команда ожидает проверки учебного клиента.','The command is waiting for sample client check-in.'):noEligible);return;
      }
      if(act==='new-group'||act==='rename-group'){
        const name=val('name');if(!name){err(msg('groups.error.name',{max:100}));return;}
        const result=commit(d=>{const gs=d.groups??=[];if(gs.some(g=>g.id!==id&&g.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return false;
          if(act==='new-group')gs.push({id:store.id(),name});else {const g=gs.find(g=>g.id===id);if(!g)return false;g.name=name;}log(d,act==='new-group'?'group.create':'group.rename',name);return true;});err(result?freshInfo:msg('groups.error.exists'));return;
      }
      if(act==='new-user'){
        const login=val('login');if(!login){err(msg('users.col.login'));return;}
        const ok=commit(d=>{const list=users(d);if(list.some(u=>u.login.toLocaleLowerCase()===login.toLocaleLowerCase()))return false;d.users=[...list,{id:store.id(),login,created:new Date().toISOString(),disabled:false}];log(d,'user.create',login);return true;});err(ok?msg('users.flash.created',{login}):t('Этот логин уже существует.','This login already exists.'));return;
      }
      if(act==='filter'){auditFilter={user:val('user'),from:val('from'),to:val('to')};render();return;}
    }
    function onChange(event) {
      const el=event.target;if(el.name==='variant')el.closest('.connect-platform').querySelectorAll('[data-variant]').forEach(node=>{node.hidden=node.dataset.variant!==el.value;});
      const f=el.form;if(!f)return;
      if(f.dataset.form==='edit-template'){editorParts(f);const summary=el.closest('details')?.querySelector('[data-fold-summary]');if(summary)summary.textContent=summary.dataset.foldSummary;}
      if(f.dataset.form==='apply-template'&&el.name==='target')f.querySelectorAll('[data-target]').forEach(n=>{n.hidden=n.dataset.target!==el.value;});
      if(f.dataset.form==='assign-packages'&&['machines','group'].includes(el.name)){const target=el.name==='machines'?'selected':'group';const radio=f.querySelector(`input[name=target][value="${target}"]`);if(radio)radio.checked=true;}
    }
    const controller=new AbortController(), listen={signal:controller.signal};
    host.addEventListener('click',onClick,listen);host.addEventListener('change',onChange,listen);host.addEventListener('submit',onSubmit,listen);
    host.addEventListener('input',e=>{e.target.setCustomValidity?.('');},listen);
    modal.addEventListener('close',()=>{ask=null;if(modalTrigger?.isConnected)modalTrigger.focus({preventScroll:true});},listen);
    root.addEventListener('custos-tutorial',learn,listen);
    render();const unsubscribe=store.subscribe(render);
    return ()=>{disposed=true;controller.abort();unsubscribe();};
  }
  window.CustosLabManagement={mount};
})();
