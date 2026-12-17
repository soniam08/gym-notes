import {day,shift} from "./workout.js";
import {HEALTH_KEY,moods,normalizeHealth,parseDate,readHealth,weekEntries,weekTotal,monday,type HealthEntry} from "./health.js";

const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const training=el("tab-training"),health=el("tab-health");
const trainingPanel=el("panel-training"),healthPanel=el("panel-health");
function tab(name:"training"|"health",focus=false){
  const isHealth=name==="health";
  trainingPanel.hidden=isHealth;healthPanel.hidden=!isHealth;
  for(const [item,selected] of [[training,!isHealth],[health,isHealth]] as const){
    item.setAttribute("aria-selected",String(selected));item.tabIndex=selected?0:-1;
  }
  if(focus)(isHealth?health:training).focus();
}
training.onclick=()=>tab("training");health.onclick=()=>tab("health");
el("gym-tabs").onkeydown=e=>{
  const selected=health.getAttribute("aria-selected")==="true";
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"||e.key==="Home"||e.key==="End"){
    e.preventDefault();tab(e.key==="Home"?"training":e.key==="End"?"health":selected?"training":"health",true);
  }
};

const form=el<HTMLFormElement>("health-form");
const date=el<HTMLInputElement>("health-date"),steps=el<HTMLInputElement>("health-steps");
const mood=el<HTMLSelectElement>("health-mood"),energy=el<HTMLSelectElement>("health-energy");
const note=el<HTMLTextAreaElement>("health-note");
const notice=el("health-message"), chart=el("health-chart"), caption=el("health-chart-caption");
const next=el<HTMLButtonElement>("health-next");
const log=readHealth(key=>localStorage.getItem(key));
const today=new Date(), now=day(today), shortDate=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short"});
const longDate=new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long"});
const number=new Intl.NumberFormat("es-ES");
const dayNames=["L","M","X","J","V","S","D"];
let selected=now,focusWeek=today;
const make=<T extends keyof HTMLElementTagNameMap>(tag:T,text="",cls="")=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
function showNotice(text:string,error=false){notice.textContent=text;notice.classList.toggle("error",error);}
function loadFields(){
  date.value=selected;const entry=log[selected];
  steps.value=entry?.steps==null?"":String(entry.steps);
  mood.value=entry?.mood??"";energy.value=entry?.energy==null?"":String(entry.energy);
  note.value=entry?.note??"";
}
function renderChart(focusKey?:string){
  const days=weekEntries(log,focusWeek), result=weekTotal(days);
  const max=Math.max(1,...days.map(d=>d.steps??0));
  el("health-week-label").textContent=shortDate.format(days[0].date)+" – "+shortDate.format(days[6].date)+" · "+days[6].date.getFullYear();
  el("health-week-total").textContent=number.format(result.total);
  caption.textContent=result.recorded===0?"Aún no has anotado pasos esta semana.":"Pasos anotados en "+result.recorded+" de 7 días.";
  next.disabled=day(monday(focusWeek))>=day(monday(today));
  chart.replaceChildren();
  for(const [i,d] of days.entries()){
    const item=make("li"),button=make("button","","health-day");
    button.type="button";button.disabled=d.key>now;
    button.setAttribute("aria-pressed",String(d.key===selected));
    button.setAttribute("aria-label",longDate.format(d.date)+": "+(d.steps===null?"sin pasos anotados":number.format(d.steps)+" pasos"));
    const track=make("span","","health-track"),bar=make("span","","health-bar");
    track.setAttribute("aria-hidden","true");bar.style.setProperty("--bar",((d.steps??0)/max*100)+"%");
    if(d.steps===null)track.classList.add("is-empty");
    if(d.steps===0)track.classList.add("is-zero");
    track.append(bar);
    button.append(track,make("span",dayNames[i],"health-letter"),make("span",String(d.date.getDate()),"health-number"));
    button.onclick=()=>selectDate(d.key,true);
    item.append(button);chart.append(item);
    if(focusKey===d.key)button.focus();
  }
  const picked=days.find(d=>d.key===selected);
  el("health-day-summary").textContent=picked?longDate.format(picked.date)+": "+(picked.steps===null?"sin pasos anotados":number.format(picked.steps)+" pasos"):"Elige un día para consultar o anotar sus pasos.";
}
function selectDate(key:string,focus=false){
  const parsed=parseDate(key);
  if(!parsed||key>now){date.value=selected;showNotice("Elige hoy o una fecha anterior.",true);return;}
  selected=key;focusWeek=parsed;showNotice("");loadFields();renderChart(focus?key:undefined);
}
function changeWeek(dir:number){
  const target=shift(monday(focusWeek),dir*7),targetKey=day(target);
  if(targetKey>now)return;
  selectDate(day(monday(today))===targetKey?now:targetKey);
}
el<HTMLButtonElement>("health-prev").onclick=()=>changeWeek(-1);
next.onclick=()=>changeWeek(1);
el<HTMLButtonElement>("health-today").onclick=()=>selectDate(now);
date.max=now;date.min="1000-01-01";date.onchange=()=>selectDate(date.value);
form.onsubmit=e=>{
  e.preventDefault();
  if(date.value!==selected||!parseDate(date.value)){showNotice("Elige una fecha válida primero.",true);return;}
  if(steps.value!==""&&(!Number.isInteger(Number(steps.value))||Number(steps.value)<0||Number(steps.value)>99999)){
    showNotice("Escribe un número entero de pasos entre 0 y 99 999.",true);steps.focus();return;
  }
  const entry=normalizeHealth({steps:steps.value===""?null:Number(steps.value),mood:mood.value||null,energy:energy.value===""?null:Number(energy.value),note:note.value} satisfies {steps:number|null;mood:string|null;energy:number|null;note:string});
  const prior:HealthEntry|undefined=log[selected];
  if(entry)log[selected]=entry;else delete log[selected];
  try{localStorage.setItem(HEALTH_KEY,JSON.stringify(log));}
  catch{
    if(prior)log[selected]=prior;else delete log[selected];
    showNotice("No se pudo guardar en este navegador. Tus cambios siguen en el formulario.",true);
    return;
  }
  showNotice(entry?"Día guardado.":prior?"Día borrado.":"No había nada que guardar.");
  loadFields();renderChart();
};
loadFields();renderChart();
