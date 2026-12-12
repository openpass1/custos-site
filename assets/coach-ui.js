/* A single tip follows the active control, including in native modal dialogs. */
(() => {
  'use strict';
  const t=(ru,en)=>document.documentElement.lang==='ru'?ru:en;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const controls='button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex]';

  function viewport(){
    const view=window.visualViewport;
    const left=view?.offsetLeft || 0, top=view?.offsetTop || 0;
    const width=view?.width || document.documentElement.clientWidth;
    const height=view?.height || document.documentElement.clientHeight;
    return {left,top,right:left+width,bottom:top+height,width,height};
  }

  // A row may sit inside both a scrollable table and a scrollable app pane.
  function visibleRect(target,view){
    const rect=target.getBoundingClientRect();
    let left=Math.max(view.left,rect.left), top=Math.max(view.top,rect.top);
    let right=Math.min(view.right,rect.right), bottom=Math.min(view.bottom,rect.bottom);
    for(let node=target.parentElement;node && node!==document.body;node=node.parentElement){
      const style=getComputedStyle(node);
      if(style.overflowX==='visible' && style.overflowY==='visible')continue;
      const bounds=node.getBoundingClientRect();
      if(style.overflowX!=='visible'){
        left=Math.max(left,bounds.left);right=Math.min(right,bounds.right);
      }
      if(style.overflowY!=='visible'){
        top=Math.max(top,bounds.top);bottom=Math.min(bottom,bounds.bottom);
      }
      if(node.matches('dialog[open]'))break;
    }
    return {left,top,right,bottom,width:right-left,height:bottom-top,rect};
  }

  function create(actions){
    const host=document.createElement('div');
    host.dataset.coachUi='';
    const popover=typeof host.showPopover==='function';
    if(popover)host.setAttribute('popover','manual');
    const locate=t('Перейти к элементу','Go to the control');
    const exit=t('Выйти из урока','Exit lesson');
    const restart=t('Пройти заново','Restart lesson');
    const icon=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
    host.innerHTML=`
      <div class="coach-ring" aria-hidden="true"></div>
      <div class="coach-tip">
        <section class="coach-card" aria-label="${t('Подсказка к уроку','Lesson tip')}" tabindex="-1">
          <div class="coach-head">
            <span class="coach-count"></span>
            <button type="button" class="coach-fold" data-coach-action="fold" aria-expanded="true">
              <span class="coach-lesson"></span>${icon('<path d="m6 15 6-6 6 6"/>')}
            </button>
            <button type="button" data-coach-action="locate" aria-label="${locate}" title="${locate} · Alt+J" aria-keyshortcuts="Alt+J">
              ${icon('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>')}
            </button>
            <button type="button" data-coach-action="restart" aria-label="${restart}" title="${restart}">
              ${icon('<path d="M3 11a9 9 0 1 1 2.8 7.5M3 4v7h7"/>')}
            </button>
            <button type="button" data-coach-action="exit" aria-label="${exit}" title="${exit}">
              ${icon('<path d="m6 6 12 12M6 18 18 6"/>')}
            </button>
          </div>
          <div class="coach-content" role="status" aria-atomic="true">
            <strong class="coach-title"></strong>
            <p class="coach-text"></p>
            <p class="coach-hint"></p>
          </div>
          <div class="coach-countdown" role="timer" hidden>
            ${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}
            <span></span>
          </div>
          <div class="coach-actions">
            <button type="button" data-coach-action="recover">${t('Вернуться к шагу','Return to step')}</button>
            <button type="button" data-coach-action="next"></button>
            <button type="button" data-coach-action="choose">${t('Другой урок','Another lesson')}</button>
            <button type="button" data-coach-action="exit">${t('Завершить','Finish')}</button>
          </div>
        </section>
      </div>`;
    const get=selector=>host.querySelector(selector);
    const tip=get('.coach-tip'),ring=get('.coach-ring'),card=get('.coach-card');
    const button=name=>get('[data-coach-action="'+name+'"]');
    const controller=new AbortController();
    const {signal}=controller;
    let step=null, target=null, frame=0, settle=0, destroyed=false;

    function obscured(box){
      if(box.width+1<box.rect.width || box.height+1<box.rect.height)return true;
      // Sticky toolbars don't reduce the bounding box of their scroll container.
      const {left,top,width,height}=box;
      return [.18,.5,.82].some(part=>{
        const hit=document.elementFromPoint(left+width/2,top+height*part);
        return hit && !target.contains(hit) && !host.contains(hit);
      });
    }

    function position(){
      frame=0;
      if(destroyed || !host.isConnected)return;
      const v=viewport(), margin=v.width<520?8:14, gap=17;
      const width=Math.min(368,v.width-2*margin);
      tip.style.width=width+'px';
      let box=target?.isConnected?visibleRect(target,v):null;
      if(box && settle && obscured(box)){
        target.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
        box=visibleRect(target,v);
      }
      // A newly expanded list or floating field label can settle after first paint.
      if(settle>0 && --settle)queue();
      if(!box || box.width<=0 || box.height<=0)box=null;
      ring.hidden=!box;
      const available=v.height-2*margin;
      const natural=Math.min(card.scrollHeight+2,available);
      let x=v.left+(v.width-width)/2, y=v.top+(v.height-natural)/2;
      let side='',arrow=0,maxHeight=available;
      if(box){
        const cx=(box.left+box.right)/2,cy=(box.top+box.bottom)/2;
        Object.assign(ring.style,{left:box.left-4+'px',top:box.top-4+'px',width:box.width+8+'px',height:box.height+8+'px'});
        // Keep the entire confirmation dialog or toolbar clear whenever possible.
        const group=target.closest('dialog[open], [role=toolbar], .page-tools, .ce-layout > footer, .cw-dialogbar');
        const bounds=group?.getBoundingClientRect();
        const spaces=area=>({
          left:area.left-v.left-gap-margin,right:v.right-area.right-gap-margin,
          top:area.top-v.top-gap-margin,bottom:v.bottom-area.bottom-gap-margin
        });
        const fits=room=>Math.max(room.left,room.right)>=width || Math.max(room.top,room.bottom)>=natural;
        // A drop-down can extend past its toolbar.
        const contains=bounds && bounds.left<=box.left && bounds.right>=box.right &&
          bounds.top<=box.top && bounds.bottom>=box.bottom;
        const area=contains && fits(spaces(bounds))?bounds:box;
        const {left,right,top,bottom}=area;
        const {right:after,left:before,bottom:below,top:above}=spaces(area);
        const footer=target.closest('.cl-dialog-foot, .cw-form-foot, .ce-layout > footer, dialog footer');
        const preferVertical=(footer || box.width>v.width/3) && Math.max(above,below)>=natural;
        if(!preferVertical && Math.max(after,before)>=width){
          side=after>=before?'right':'left';
          x=side==='right'?right+gap:left-gap-width;
          y=clamp(cy-natural/2,v.top+margin,v.bottom-margin-natural);
          arrow=clamp(cy-y,19,natural-19);
        }else{
          side=below>=above || (footer && below>=natural)?'below':'above';
          x=clamp(cx-width/2,v.left+margin,v.right-margin-width);
          maxHeight=Math.min(available,Math.max(58,above,below));
          const height=Math.min(natural,maxHeight);
          y=side==='below'?bottom+gap:top-gap-height;
          y=clamp(y,v.top+margin,v.bottom-margin-height);
          arrow=clamp(cx-x,20,width-20);
          // Leave room to read the log or restored file before closing its dialog.
          if(side==='above' && target.closest('.cl-dialog-foot') && area===box){
            y=v.top+margin;
            side='';
          }
        }
        // A timed step can move the highlight while the visitor still has
        // a caret in the previous field. Leave room to see and edit that value.
        const focus=document.activeElement;
        if(focus!==target && focus?.matches('.ce-editor input[name=name], .ce-editor input[name=times]')){
          const field=visibleRect(focus,v);
          if(field.width>0 && field.height>0 && x<field.right && x+width>field.left &&
             y<field.bottom && y+natural>field.top){
            const under=field.bottom+gap, over=field.top-gap-natural;
            const fitsAt=top=>top>=v.top+margin && top+natural<=v.bottom-margin &&
              (x>=box.right || x+width<=box.left || top>=box.bottom+gap || top+natural<=box.top-gap);
            if(fitsAt(under) || fitsAt(over)){
              y=fitsAt(under)?under:over;
              if(side==='right'||side==='left')arrow=clamp(cy-y,19,natural-19);
              else side='';
            }
          }
        }
      }else if(step.mode==='step' || step.mode==='wait'){
        y=v.bottom-margin-natural;
      }
      tip.dataset.side=side;
      tip.style.setProperty('--coach-arrow',Math.round(arrow)+'px');
      card.style.maxHeight=Math.floor(maxHeight)+'px';
      tip.style.left=Math.round(x)+'px';
      tip.style.top=Math.round(y)+'px';
      tip.style.visibility='visible';
    }
    function queue(){
      if(!frame && !destroyed)frame=requestAnimationFrame(position);
    }
    const observer=new ResizeObserver(queue);
    observer.observe(card);
    function locateTarget(){
      if(!target?.isConnected)return;
      const focusable=target.matches(controls)?target:target.querySelector(controls);
      focusable?.focus({preventScroll:true});
      target.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      queue();
    }
    function fold(collapsed) {
      host.classList.toggle('coach-folded',collapsed);
      const label=collapsed?t('Развернуть подсказку','Expand tip'):t('Свернуть подсказку','Collapse tip');
      button('fold').setAttribute('aria-expanded',String(!collapsed));
      button('fold').title=label;
      button('fold').setAttribute('aria-label',label);
      queue();
    }
    function show(data){
      if(destroyed)return;
      const fresh=step?.key!==data.key || step?.mode!==data.mode;
      const dialog=document.activeElement?.closest('dialog[open]') ||
        (data.target?.isConnected && data.target.closest('dialog[open]')) ||
        [...document.querySelectorAll('dialog[open]')].at(-1);
      const parent=dialog || document.body;
      const element=parent.contains(data.target)?data.target:null;
      if(element!==target){
        if(target)observer.unobserve(target);
        target=element;
        if(target)observer.observe(target);
        settle=3;
      }
      step=data;
      const complete=data.mode==='complete',recover=data.mode==='recover';
      if(host.parentElement!==parent){
        tip.style.visibility='hidden';
        parent.appendChild(host);
      }
      if(popover && !host.matches(':popover-open'))host.showPopover();
      const set=(selector,text)=>{
        const node=get(selector);
        if(node.textContent!==(text || ''))node.textContent=text || '';
      };
      set('.coach-count',data.index+' / '+data.total);
      set('.coach-lesson',data.lesson);
      set('.coach-title',data.title);
      set('.coach-text',data.text);
      set('.coach-hint',data.hint);
      get('.coach-countdown').hidden=!data.countdown;
      if(data.countdown)set('.coach-countdown span',t('Следующий шаг через '+data.countdown+' с','Next step in '+data.countdown+' s'));
      set('[data-coach-action="next"]',data.nextLabel);
      if(host.dataset.mode!==data.mode)host.dataset.mode=data.mode;
      tip.style.setProperty('--coach-progress',Math.min(100,data.index/Math.max(1,data.total)*100)+'%');
      button('locate').hidden=!target || complete;
      button('recover').hidden=!recover;
      button('choose').hidden=!complete;
      button('next').hidden=!complete || !data.nextLabel;
      get('.coach-actions').hidden=!complete && !recover;
      get('.coach-actions [data-coach-action="exit"]').hidden=!complete;
      if(fresh){
        settle=3;
        card.scrollTop=0;
        fold(false);
      }
      queue();
    }

    // Only the card captures input. Pointer events on the highlight pass through.
    host.addEventListener('click',event=>{
      event.stopPropagation();
      const action=event.target.closest('button')?.dataset.coachAction;
      if(action==='fold')fold(!host.classList.contains('coach-folded'));
      else if(action==='locate')locateTarget();
      else if(action)actions[action]?.();
    });
    for(const name of ['pointerdown','pointermove','pointerup','mousedown','mouseup','dblclick','keyup','focusin','focusout']){
      host.addEventListener(name,event=>event.stopPropagation());
    }
    host.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(event.key==='Escape'){event.preventDefault();actions.exit();}
    });
    document.addEventListener('keydown',event=>{
      if(!event.altKey || event.ctrlKey || event.metaKey || event.code!=='KeyJ')return;
      event.preventDefault();
      event.stopPropagation();
      if(host.contains(document.activeElement) && target)locateTarget();
      else card.focus({preventScroll:true});
    },{capture:true,signal});
    window.addEventListener('scroll',queue,{capture:true,passive:true,signal});
    window.addEventListener('resize',queue,{signal});
    window.visualViewport?.addEventListener('scroll',queue,{signal});
    window.visualViewport?.addEventListener('resize',queue,{signal});
    function destroy(){
      destroyed=true;
      cancelAnimationFrame(frame);
      controller.abort();
      observer.disconnect();
      host.remove();
    }
    return {show,destroy};
  }
  window.CustosCoachUI={create};
})();
