import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDate, normalizeHealth, readHealth, HEALTH_KEY, weekEntries, weekTotal} from '../dist/health.js';
import {day} from '../dist/workout.js';
test('validates calendar dates and leap days',()=>{
 assert.equal(parseDate("2026-02-29"),null);
 assert.equal(day(parseDate("2024-02-29")),"2024-02-29");
 assert.equal(parseDate("2026-2-29"),null);
});
test('retains explicit zero distinct from no data; clears empty dates',()=>{
 assert.deepEqual(normalizeHealth({steps:0,mood:"bien",energy:4,note:"   Bien   "}),{steps:0,mood:"bien",energy:4,note:"Bien"});
 assert.equal(normalizeHealth({steps:1.75,energy:6,mood:"unknown",note:"   "}),null);
 assert.equal(normalizeHealth({steps:null,energy:null,mood:null,note:" "}),null);
});
test('sanitizes health storage independent from training storage',()=>{
 const log=readHealth(key=>{
  assert.equal(key,HEALTH_KEY);
  return '{"2026-12-17":{"steps":4200,"note":"hola"},"2026-13-09":{"steps":1},"__proto__":{"steps":2}}';
 });
 assert.deepEqual(log,{"2026-12-17":{steps:4200,note:"hola",mood:null,energy:null}});
 assert.deepEqual(readHealth(()=>{throw Error('disabled')}),{});
});
test('sums exactly the Monday–Sunday week and counts a recorded zero',()=>{
 const l={"2026-12-28":{steps:3900},"2026-12-30":{steps:0},"2027-01-03":{steps:1350},"2027-01-04":{steps:700}};
 const series=weekEntries(l,parseDate("2027-01-01"));
 assert.equal(series[0].key,"2026-12-28");assert.equal(series[6].key,"2027-01-03");
 assert.deepEqual(weekTotal(series),{total:5250,recorded:3});
 assert.equal(series[1].steps,null);
});
