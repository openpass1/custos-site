(() => {
  "use strict";
  const demo = document.querySelector("[data-demo]");
  if (!demo) return;
  const ru = document.documentElement.lang === "ru";
  const msg = (r, e) => ru ? r : e;
  const byId = id => document.getElementById(id);
  const versions = [...demo.querySelectorAll("[data-version]")];
  const startTour = byId("start-tour");
  const endTour = byId("end-tour");
  const finishTour = byId("finish-tour");
  const isClient = demo.dataset.demo === "client";
  const steps = isClient ? [
    ["[data-version='1']", msg("Выберите копию за 2 декабря. Под именем файла появится её дата, а в таблице — вчерашняя сумма.", "Select the 2 December backup to see its date and yesterday’s total.")],
    ["#restore", msg("Сверьте итоговую сумму и нажмите «Восстановить в другую папку».", "Check the total, then click “Restore to another folder”.")],
    ["#recovered", msg("Посмотрите на два пути. Текущая смета осталась в «Документах», а выбранная версия появилась в папке восстановления.", "Compare the two paths. The current estimate is still in Documents, and the recovered version is in the restore folder.")]
  ] : [
    [".machine:nth-of-type(4) .lane", msg("Сдвиньте задание проектного отдела с 23:45 на 00:40. Можно нажать «Расставить» или выбрать полосу и использовать клавиши со стрелками.", "Move the design team's task from 23:45 to 00:40. You can also use Arrange tasks, or focus the bar and press the arrow keys.")],
    ["#apply", msg("Пересечений больше нет. Нажмите «Применить в демо», чтобы сохранить расписание для этого примера.", "The overlap is resolved. Select “Apply in demo” to keep this schedule for this example.")],
    ["#undo", msg("Расписание применено. Кнопка «Отменить» возвращает предыдущие времена. Попробуйте её или завершите обучение.", "The schedule is applied. Undo restores the previous start times. Try it or finish the tutorial.")]
  ];
  let step = -1;
  let highlighted = null;
  let restart = () => {};
  function showStep(index) {
    highlighted?.classList.remove("tour-focus");
    step = index;
    byId("tour-panel").hidden = index < 0;
    document.querySelector(".tour-start").hidden = index >= 0;
    if (index < 0) return;
    byId("tour-count").textContent = msg("Шаг ","Step ") + (index + 1) + msg(" из "," of ") + steps.length;
    byId("tour-copy").textContent = steps[index][1];
    finishTour.hidden = index !== steps.length - 1;
    highlighted = !isClient && index === 0 ? demo.querySelectorAll(".lane")[1] : document.querySelector(steps[index][0]);
    highlighted.classList.add("tour-focus");
  }
  startTour.addEventListener("click", () => { restart(); showStep(0); endTour.focus({preventScroll:true}); });
  for (const button of [endTour, finishTour]) {
    button.addEventListener("click", () => {showStep(-1); startTour.focus({preventScroll:true});});
  }

  if (isClient) {
    const dates = msg(["3 декабря","2 декабря","1 декабря"],["3 December","2 December","1 December"]);
    const amounts = [[184500,76000],[172000,74000],[165000,70000]];
    const format = new Intl.NumberFormat(ru ? "ru-RU" : "en-GB");
    const file = msg("Смета.xlsx","Estimate.xlsx");
    const restored = new Set();
    let version = 0;
    function drawFile() {
      versions.forEach((v,i) => v.setAttribute("aria-pressed", String(i === version)));
      byId("version-date").textContent = msg("Копия от ","Backup from ") + dates[version] + " · 09:00";
      const [m,l] = amounts[version];
      byId("materials").textContent = format.format(m);
      byId("labour").textContent = format.format(l);
      byId("total").textContent = format.format(m+l);
      byId("restore").disabled = restored.has(version);
      const output = byId("recovered");
      output.replaceChildren();
      output.classList.toggle("recovered-list", restored.size > 0);
      if (!restored.size) return;
      const title=document.createElement("strong");
      title.textContent=msg("Файлы после восстановления","Files after recovery");
      const list=document.createElement("ul");
      const paths=[msg("Документы / Тендер / ","Documents / Tender / ") + file + " · " + dates[0],
        ...[...restored].map(i => msg("Восстановлено / ","Recovered / ")+ dates[i] + " / " + file)];
      for (const path of paths) {
        const item=document.createElement("li"); item.textContent=path; list.append(item);
      }
      output.append(title,list);
    }
    function select(i) {
      version=i; drawFile();
      if (step>=0 && step<2) showStep(i === 1 ? 1 : 0);
    }
    versions.forEach((v,i) => v.addEventListener("click",() => select(i)));
    byId("restore").addEventListener("click", () => {
      restored.add(version); drawFile();
      if (step === 1 && version === 1) {showStep(2); finishTour.focus({preventScroll:true});}
    });
    restart=() => { restored.clear(); version=0; drawFile(); };
    drawFile();
  } else {
    const durations=[90,60,50], initial=[60,105,230], rows=[...demo.querySelectorAll(".machine")];
    let starts=[...initial], applied=[...initial], previous=null;
    const time=n => {
      const t=(22*60+n)%1440;
      return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
    };
    function drawPlanner() {
      const clash=new Set();
      let overlaps=0;
      for(let a=0;a<starts.length;a++) {
        for(let b=a+1;b<starts.length;b++) {
          const gap=Math.max(starts[a],starts[b])-Math.min(starts[a]+durations[a],starts[b]+durations[b]);
          if(gap<10){clash.add(a);clash.add(b);}
          if(gap<0) overlaps++;
        }
      }
      rows.forEach((row,i)=>{
        const lane=row.querySelector(".lane"), input=row.querySelector("input");
        lane.style.setProperty("--start",starts[i]/360*100+"%");
        lane.style.setProperty("--span",durations[i]/360*100+"%");
        lane.style.setProperty("--handle",lane.clientWidth*durations[i]/360+"px");
        row.querySelector(".bar").textContent=time(starts[i]);
        row.classList.toggle("clash",clash.has(i));
        input.value=starts[i];
        input.setAttribute("aria-valuetext",time(starts[i])+" – "+time(starts[i]+durations[i]));
      });
      const result=byId("overlap");
      result.textContent=overlaps ? msg("Пересечений заданий: ","Overlapping pairs: ")+overlaps : clash.size ?
        msg("Между заданиями меньше 10 минут","Less than 10 minutes between tasks") :
        msg("Между заданиями минимум 10 минут","At least 10 minutes between tasks");
      result.classList.toggle("ok",clash.size===0);
      byId("apply").disabled=Boolean(clash.size) || starts.every((n,i)=>n===applied[i]);
      byId("undo").hidden=!previous;
      if(step===0 && !byId("apply").disabled)showStep(1);
      else if(step===1 && clash.size)showStep(0);
    }
    rows.forEach((row,i)=>row.querySelector("input").addEventListener("input",event=>{
      starts[i]=Number(event.currentTarget.value); byId("saved").textContent="";drawPlanner();
    }));
    byId("arrange").addEventListener("click",()=>{
      let minute=60;
      starts=durations.map(duration=>{const start=minute;minute+=duration+10;return start;});
      byId("saved").textContent="";drawPlanner();
    });
    function reset(){
      starts=[...initial];applied=[...initial];previous=null;byId("saved").textContent="";drawPlanner();
    }
    byId("reset").addEventListener("click",()=>{reset();if(step>=0)showStep(0);});
    byId("apply").addEventListener("click",()=>{
      previous=[...applied];applied=[...starts];byId("saved").textContent=msg("Расписание применено в демо.","Demo schedule applied.");drawPlanner();
      if(step===1){showStep(2);finishTour.focus({preventScroll:true});}
    });
    byId("undo").addEventListener("click",()=>{
      if(!previous)return;
      starts=[...previous];applied=[...previous];previous=null;drawPlanner();byId("saved").textContent=msg("Прежние времена восстановлены.","Previous start times restored.");
      if(step===2){showStep(-1);startTour.focus({preventScroll:true});}
    });
    restart=reset;drawPlanner();
    new ResizeObserver(drawPlanner).observe(demo);
  }
})();
