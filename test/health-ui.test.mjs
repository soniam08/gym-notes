import {test} from 'node:test';
import assert from 'node:assert/strict';
test('Salud navigation, per-day data, chart updates and save failure',async()=>{
 const nodes=new Map();
 class MockElement {
   constructor(){this.value="";this.textContent="";this.children=[];this.attrs=new Map();this.classList={add(){},toggle(){}};this.style={setProperty(){}};}
   replaceChildren(...xs){this.children=xs;}
   append(...xs){this.children.push(...xs);}
   setAttribute(key,value){this.attrs.set(key,value)}
   getAttribute(key){return this.attrs.get(key)}
   focus(){}
 }
 function byId(id){if(!nodes.has(id))nodes.set(id,new MockElement());return nodes.get(id)}
 globalThis.document={getElementById:byId,createElement:()=>new MockElement()};
 const stored=new Map();
 let preventSave=false;
 globalThis.localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>{if(preventSave)throw Error("storage");stored.set(k,v)}};
 await import('../dist/health-ui.js');
 const read=k=>byId(k).textContent, value=k=>byId(k).value;
 byId('tab-health').onclick();
 assert.equal(byId('panel-training').hidden,true);
 assert.equal(byId('panel-health').hidden,false);
 assert.equal(byId('tab-health').getAttribute('aria-selected'),'true');
 assert.equal(read('health-week-total'),'0');
 assert.equal(byId('health-chart').children.length,7);
 const day=value('health-date');
 byId('health-steps').value='650';byId('health-mood').value='bien';byId('health-energy').value='4';
 byId('health-note').value='Un paseo tranquilo';
 byId('health-form').onsubmit({preventDefault(){}});
 assert.equal(read('health-week-total'),'650');
 assert.deepEqual(JSON.parse(stored.get('gym-notes-salud-v1'))[day],{steps:650,mood:'bien',energy:4,note:'Un paseo tranquilo'});
 byId('health-prev').onclick();assert.notEqual(value('health-date'),day);
 assert.equal(read('health-week-total'),'0');
 byId('health-today').onclick();
 assert.equal(value('health-date'),day);
 assert.equal(value('health-note'),'Un paseo tranquilo');
 assert.equal(byId('health-next').disabled,true);
 preventSave=true;
 byId('health-steps').value='400';
 byId('health-form').onsubmit({preventDefault(){}});
 assert.equal(value('health-steps'),'400');
 assert.match(read('health-message'),/No se pudo guardar/);
 assert.equal(read('health-week-total'),'650');
 byId('gym-tabs').onkeydown({key:'ArrowRight',preventDefault(){}});
 assert.equal(byId('panel-training').hidden,false);
 assert.equal(byId('panel-health').hidden,true);
});
