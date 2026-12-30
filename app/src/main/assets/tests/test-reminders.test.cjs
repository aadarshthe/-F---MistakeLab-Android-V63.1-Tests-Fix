const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../js/49-personal-test-model.js');
const {buildEvents}=require('../js/53-test-reminders.js');
const start=Date.parse('2027-01-02T09:00:00+05:30'), m=60000;
const schedule={id:'daily-1',testId:'test-1',startAt:start,endAt:start+30*m,practiceAt:start+45*m,duration:30,marks:2,deduction:0.66};
const ws={tests:[{id:'test-1',name:'Polity daily test',qs:[{}]}],personalProtectedTests:[schedule],attempts:[]};
test('all seven requested advance offsets, opening, entry warning, practice release',()=>{
  const e=buildEvents(ws,start-800*m);
  assert.deepEqual(e.map(x=>(x.at-start)/m),[-720,-180,-60,-55,-30,-10,-2,0,8,45]);
  assert.equal(new Set(e.map(x=>x.id)).size,10);
  assert.ok(e.every(x=>x.expires>x.at&&x.body.includes('Polity daily test')));
  assert.ok(e[0].body.includes('IST'));
});
test('skip stale phases; only most relevant event remains eligible if OS delays',()=>{
  const e=buildEvents(ws,start-54*m);
  assert.deepEqual(e.map(x=>(x.at-start)/m),[-55,-30,-10,-2,0,8,45]);
  assert.equal(e[0].expires,start-30*m);
});
test('official attempt already started suppresses official reminders; practice attempt suppresses release',()=>{
  const w={...ws,personalProtectedTests:[{...schedule,officialAttemptId:'attempt'}]};
  assert.deepEqual(buildEvents(w,start-800*m).map(e=>(e.at-start)/m),[45]);
  assert.deepEqual(buildEvents({...w,attempts:[{personalScheduleId:'daily-1',personalMode:'practice'}]},start-800*m),[]);
});
test('deleted and invalid tests are omitted; no last-call for short entry window',()=>{
  assert.deepEqual(buildEvents({...ws,tests:[]},start-800*m),[]);
  assert.deepEqual(buildEvents({...ws,personalProtectedTests:[{...schedule,endAt:start}]},start-800*m),[]);
  const e=buildEvents({...ws,personalProtectedTests:[{...schedule,endAt:start+m}]},start-800*m);
  assert.equal(e.length,9);
  assert.equal(e.find(x=>x.at===start).expires,start+m);
});
test('rescheduling changes event IDs and preserves separate test schedules',()=>{
  const e=buildEvents(ws,start-800*m);
  const later={...schedule,startAt:start+60*m,endAt:start+90*m,practiceAt:start+105*m};
  const newEvents=buildEvents({...ws,personalProtectedTests:[later]},start-800*m);
  assert.ok(newEvents.every(x=>!e.some(y=>x.id===y.id)));
  assert.equal(buildEvents({...ws,personalProtectedTests:[schedule,{...schedule,id:'daily-2'}]},start-800*m).length,20);
});
test('practice release expires after one hour',()=>{
  assert.deepEqual(buildEvents(ws,start+106*m),[]);
});
