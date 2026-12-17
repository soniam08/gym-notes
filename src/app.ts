import { interpret, validEntry, workoutWeight, day, shift, readGym, STORAGE_KEY, type Reps, type Warmup } from "./workout.js";
interface VoiceResult { results: ArrayLike<ArrayLike<{transcript:string}>> }
interface Recognition {lang:string;interimResults:boolean;maxAlternatives:number;continuous:boolean;onresult:((event:VoiceResult)=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;abort():void;start():void}
const speechWindow: Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition} = window;
// IDs in the static page define the precise DOM interface.
type IdElements = {
  "add-machine": HTMLElementTagNameMap["button"];
  "machine-dialog": HTMLElementTagNameMap["dialog"];
  "machine-form": HTMLElementTagNameMap["form"];
  "name": HTMLElementTagNameMap["input"];
  "machine-camera": HTMLElementTagNameMap["button"];
  "machine-gallery": HTMLElementTagNameMap["button"];
  "photo": HTMLElementTagNameMap["input"];
  "photo-gallery": HTMLElementTagNameMap["input"];
  "photo-preview": HTMLElementTagNameMap["img"];
  "session-dialog": HTMLElementTagNameMap["dialog"];
  "session-form": HTMLElementTagNameMap["form"];
  "sets": HTMLElementTagNameMap["input"];
  "reps": HTMLElementTagNameMap["input"];
  "kg": HTMLElementTagNameMap["input"];
  "warmup-on": HTMLElementTagNameMap["input"];
  "warmup-reps": HTMLElementTagNameMap["input"];
  "warmup-kg": HTMLElementTagNameMap["input"];
  "date": HTMLElementTagNameMap["input"];
  "speak": HTMLElementTagNameMap["button"];
};
function $<K extends string>(id: K): K extends keyof IdElements ? IdElements[K] : HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error("Missing element: "+id);
  return element as K extends keyof IdElements ? IdElements[K] : HTMLElement;
}
function create<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = ""): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), {textContent:text, className});
}

const node=create;
const key=STORAGE_KEY, today=new Date(), now=day(today), seeds=[{id:"press",name:"Prensa de piernas"},{id:"pull",name:"Jalón al pecho"},{id:"row",name:"Remo sentado"}];
const sample=[{id:"d1",machine:"press",date:day(shift(today,-1)),sets:4,reps:10,kg:25,stamp:1,demo:true},{id:"d2",machine:"pull",date:day(shift(today,-3)),sets:3,reps:12,kg:17.5,stamp:0,demo:true}];
const state=readGym({getItem:key=>window.localStorage.getItem(key)},{machines:seeds,logs:sample});
let pendingPhoto="", waitingPhoto=false, photoTurn=0;
let target:string|null=null, activeVoice:Recognition|null=null;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+Math.random().toString(36).slice(2);
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}};
const df=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const kgfmt=new Intl.NumberFormat("es-ES",{maximumFractionDigits:2});
const description=(x:Reps)=>x.sets+" × "+x.reps+" · "+(x.kg===null?"sin peso anotado":kgfmt.format(x.kg)+" kg");
const warmupDescription=(x:Warmup)=>"Calentamiento: "+description({sets:1,...x});
function showWarmup(on:boolean){$("warmup-fields").hidden=!on;for(const id of ["warmup-reps","warmup-kg"] as const){$(id).disabled=!on;$(id).required=on;}}
$("warmup-on").addEventListener("change",()=>showWarmup($("warmup-on").checked));
const find=(id:string|null)=>state.machines.find(m=>m.id===id);
const sorted=()=>[...state.logs].sort((a,b)=>b.date.localeCompare(a.date)||b.stamp-a.stamp);
const toast=(text:string,ok=true)=>{$("toast").textContent=text;$("toast").classList.toggle("error",!ok);};
const icon='<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M11 16h10m-15-5h5v10H6zm15 0h5v10h-5zM3 13v6m26-6v6"/></svg>';
function render(){
 const logs=sorted(), machines=$("machines"), hist=$("history"), week=$("days-grid");
 machines.replaceChildren(); hist.replaceChildren(); week.replaceChildren();
 for(const m of state.machines){
  const button=node("button","","machine");button.type="button";button.addEventListener("click",()=>openWorkout(m.id));
  const thumb=node("span","","machine-icon");if(m.photo&&/^data:image\/jpeg;base64,/.test(m.photo)){const img=node("img");img.alt="";img.src=m.photo;thumb.append(img);}else{thumb.innerHTML=icon;}
  const text=node("span"), last=logs.find(l=>l.machine===m.id);text.append(node("strong",m.name),node("small",last?description(last):"Sin series"));button.append(thumb,text);machines.append(button);
 }
 const monday=shift(today,-((today.getDay()+6)%7)), marks=new Map();
 for(const x of logs){if(!marks.has(x.date)||!x.demo)marks.set(x.date,x.demo?"ejemplo":"entrenamiento");}
 let count=0;
 for(let i=0;i<7;i++){const d=shift(monday,i),s=day(d), mark=marks.get(s);if(mark&&s<=now)count++;const elm=node("li","",(mark?"is-done ":"")+(s===now?"is-today":""));const info=mark?(" · "+mark):"";elm.setAttribute("aria-label",["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"][i]+" "+d.getDate()+info);elm.append(node("span",["Lu","Ma","Mi","Ju","Vi","Sá","Do"][i]),node("strong",String(d.getDate()),"daynum"));week.append(elm);}
 $("days").textContent=String(count);$("days-label").textContent=count===1?"día de gimnasio":"días de gimnasio";
 $("empty").hidden=logs.length>0;
 for(const x of logs.slice(0,25)){const li=node("li"), text=node("div");text.append(node("strong",find(x.machine)?.name??"Máquina"),node("span",description(x)+(x.demo?" · Ejemplo":"")));if(x.warmup)text.append(node("span",warmupDescription(x.warmup),"warmup-info"));const time=node("time",df.format(new Date(x.date+"T12:00Z")));time.dateTime=x.date;li.append(text,time);hist.append(li);}
}
function openWorkout(id:string){
 target=id;const m=find(id), previous=sorted().find(x=>x.machine===id);if(!m)return;
 $("warmup-on").checked=false;$("warmup-reps").value="";$("warmup-kg").value="";showWarmup(false);
 $("session-title").textContent=m.name;$("last").hidden=!previous;$("last").textContent=previous?"La última vez: "+description(previous):"";
 $("sets").value=previous?String(previous.sets):"";$("reps").value=previous?String(previous.reps):"";$("kg").value=previous?.kg==null?"":String(previous.kg).replace(".",",");$("date").value=now;$("date").max=now;$("speech-result").textContent="";$("session-error").textContent="";$("session-dialog").showModal();$("sets").focus();
}
$("add-machine").onclick=()=>{$("machine-form").reset();pendingPhoto="";waitingPhoto=false;photoTurn++;$("photo-preview").hidden=true;$("photo-state").textContent="";$("machine-dialog").showModal();$("name").focus();};
$("machine-camera").onclick=()=>$("photo").click();
$("machine-gallery").onclick=()=>$("photo-gallery").click();
$("photo").onchange=$("photo-gallery").onchange=({currentTarget:input})=>{
 if(!(input instanceof HTMLInputElement))return;
 const file=input.files?.[0], turn=++photoTurn;pendingPhoto="";waitingPhoto=false;$("photo-preview").hidden=true;$("photo-state").textContent="";
 input.value="";
 if(!file)return;
 if(file.size>15*1024*1024){$("photo-state").textContent="Elige una imagen de menos de 15 MB.";$("photo").value="";return;}
 waitingPhoto=true;const image=new Image(), blob=URL.createObjectURL(file);
 image.onload=()=>{URL.revokeObjectURL(blob);if(turn!==photoTurn)return;waitingPhoto=false;
  try{const c=document.createElement("canvas"),scale=Math.min(1,180/Math.max(image.naturalWidth,image.naturalHeight));c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale));const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas no disponible");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);pendingPhoto=c.toDataURL("image/jpeg",.76);$("photo-preview").src=pendingPhoto;$("photo-preview").hidden=false;}catch{$("photo-state").textContent="No se pudo preparar la foto. Puedes guardar la máquina sin ella.";}
 };
 image.onerror=()=>{URL.revokeObjectURL(blob);if(turn!==photoTurn)return;waitingPhoto=false;$("photo-state").textContent="No se pudo abrir la imagen. Prueba otra o guarda sin foto.";};image.src=blob;
};
$("machine-form").onsubmit=e=>{e.preventDefault();const name=$("name").value.trim();if(!name){$("photo-state").textContent="Escribe el nombre de la máquina.";return;}if(waitingPhoto){$("photo-state").textContent="Un momento, la imagen aún se está preparando.";return;}const id=uid();state.machines.push({id,name,photo:pendingPhoto});const ok=save();$("machine-dialog").close();render();toast(ok?"Máquina guardada.":"Máquina añadida para esta sesión. El navegador no pudo guardarla.",ok);};
$("session-form").onsubmit=e=>{e.preventDefault();const sets=Number($("sets").value),reps=Number($("reps").value),w=$("kg").value.trim(),kg=workoutWeight(w),date=$("date").value;
 if(!validEntry(sets,reps,kg)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>now||target===null||!find(target)){$("session-error").textContent="Revisa series, repeticiones, peso y fecha.";return;}
 const warmup=$("warmup-on").checked?{reps:Number($("warmup-reps").value),kg:workoutWeight($("warmup-kg").value.trim())}:null;
 if(warmup&&(warmup.kg===null||!validEntry(1,warmup.reps,warmup.kg))){$("session-error").textContent="Revisa las repeticiones y el peso de calentamiento.";return;}
 state.logs.push({id:uid(),machine:target,date,sets,reps,kg,...(warmup?{warmup}:{}),stamp:Date.now(),demo:false});const ok=save();$("session-dialog").close();render();toast(ok?"Series guardadas.":"Series anotadas para esta sesión. El navegador no pudo guardarlas.",ok);
};
document.querySelectorAll<HTMLButtonElement>("[data-close]").forEach(b=>b.onclick=()=>{const dialog=document.getElementById(b.dataset.close??"");if(dialog instanceof HTMLDialogElement)dialog.close();});
const Speech=speechWindow.SpeechRecognition||speechWindow.webkitSpeechRecognition;
if(!Speech){$("speak").disabled=true;$("speech-help").textContent="El dictado no está disponible en este navegador. Puedes escribir las series o usar el micro del teclado.";}
$("speak").onclick=()=>{
 if(!Speech||activeVoice)return;
 try{const r=new Speech();r.lang="es-ES";r.interimResults=false;r.maxAlternatives=1;r.continuous=false;
 r.onresult=e=>{const words=e.results?.[0]?.[0]?.transcript??"",p=interpret(words);if(p.sets===null||p.reps===null){$("speech-result").textContent="Prueba con «cuatro series de diez». Puedes corregir los campos a mano.";return;}$("sets").value=String(p.sets);$("reps").value=String(p.reps);const prev=sorted().find(x=>x.machine===target);$("kg").value=p.kg!==null?String(p.kg).replace(".",","):"";$("speech-result").textContent=p.kg!==null?"Revisa las series y el peso, y pulsa Guardar series.":prev?.kg!=null?"No dijiste el peso. Si repetiste el anterior, escribe "+kgfmt.format(prev.kg)+" kg.":"No dijiste el peso. Puedes escribirlo o dejarlo en blanco.";};
 r.onerror=()=>{$("speech-result").textContent="No se pudo usar el micro. Puedes introducir las series a mano.";};
 r.onend=()=>{if(activeVoice===r)activeVoice=null;$("speak").disabled=false;};
 activeVoice=r;$("speak").disabled=true;$("speech-result").textContent="Escuchando…";r.start();}catch{activeVoice=null;$("speak").disabled=false;$("speech-result").textContent="No se pudo iniciar el dictado.";}
};
$("session-dialog").onclose=()=>{if(activeVoice){activeVoice.abort();activeVoice=null;}if(Speech)$("speak").disabled=false;};
render();
