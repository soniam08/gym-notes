export interface Warmup {reps:number;kg:number|null}
export interface Reps {sets:number;reps:number;kg:number|null}
export interface Session extends Reps {id:string;machine:string;date:string;stamp:number;demo:boolean;warmup?:Warmup}
export interface Machine {id:string;name:string;photo?:string}
export interface GymState {machines:Machine[];logs:Session[]}
export const STORAGE_KEY="a-mi-ritmo-demo-v1";
function object(x:unknown): x is Record<string,unknown> {return typeof x==="object"&&x!==null}
export function readGym(storage:Pick<Storage,"getItem">,fallback:GymState):GymState {
 try {
  const x:unknown=JSON.parse(storage.getItem(STORAGE_KEY)??"null");
  if(!object(x)||!Array.isArray(x.machines)||!Array.isArray(x.logs))return fallback;
  const machines: Machine[] = x.machines.flatMap((m:unknown)=>object(m)&&typeof m.id==="string"&&typeof m.name==="string"?[{id:m.id,name:m.name,...(typeof m.photo==="string"&&/^data:image\/jpeg;base64,/.test(m.photo)?{photo:m.photo}:{})}]:[]);
  const logs: Session[] = x.logs.flatMap((l:unknown)=>{
    if(!object(l)||typeof l.id!=="string"||typeof l.machine!=="string"||typeof l.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(l.date)||!Number.isFinite(Date.parse(l.date+"T12:00Z"))||typeof l.stamp!=="number"||!Number.isFinite(l.stamp)||typeof l.sets!=="number"||typeof l.reps!=="number"||(l.kg!==null&&typeof l.kg!=="number")||!validEntry(l.sets,l.reps,l.kg))return [];
    const w=l.warmup;
    const warmup=object(w)&&typeof w.reps==="number"&&(w.kg===null||typeof w.kg==="number")&&validEntry(1,w.reps,w.kg)?{reps:w.reps,kg:w.kg}:undefined;
    return [{id:l.id,machine:l.machine,date:l.date,stamp:l.stamp,sets:l.sets,reps:l.reps,kg:l.kg,demo:l.demo===true,...(warmup?{warmup}:{})}];
  });
  return {machines,logs};
 }catch{return fallback}
}
const WORDS:Record<string,number>={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100};
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
const num=(s:string):number|null=>{const t=s.trim();if(/^\d+(?:[.,]\d+)?$/.test(t))return Number(t.replace(",","."));if(Object.hasOwn(WORDS,t))return WORDS[t];const parts=t.split(" y ");if(parts.length===2&&WORDS[parts[0]]>=30&&WORDS[parts[0]]<=90&&WORDS[parts[1]]<=9)return WORDS[parts[0]]+WORDS[parts[1]];return null;};
function interpret(input:string){
 const t=norm(input), pattern="(?:\\d+(?:[.,]\\d+)?|(?:[a-z]+)(?: y [a-z]+)?)";
 const ses=t.match(new RegExp("\\b("+pattern+") series?(?: de| por| x) ("+pattern+")(?: repeticiones?)?\\b"));
 const weight=t.match(new RegExp("\\b("+pattern+") (?:kilos?|kg|kilogramos?)\\b"));
 return {sets:ses?num(ses[1]):null,reps:ses?num(ses[2]):null,kg:weight?num(weight[1]):null};
}
const day=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const shift=(d:Date,n:number)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
function validEntry(sets:number,reps:number,kg:number|null){return Number.isInteger(sets)&&sets>=1&&sets<=99&&Number.isInteger(reps)&&reps>=1&&reps<=999&&(kg===null||(Number.isFinite(kg)&&kg>=0&&kg<=1500));}
const workoutWeight=(s:string):number|null=>s?(/^[0-9]+(?:[,.][0-9]{1,2})?$/.test(s)?num(s):NaN):null;

export { interpret, validEntry, workoutWeight, day, shift };
