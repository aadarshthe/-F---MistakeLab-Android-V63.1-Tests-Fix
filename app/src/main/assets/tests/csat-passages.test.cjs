const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f),'utf8');
const src=read('13-pdf-extraction-parsers.js');
const c=vm.createContext({console});
vm.runInContext(src.split('\n').filter(x=>/^function (uClean|uHeads|uOptions|uQuestions|uSolutions)\(/.test(x)).join('\n')+
src.slice(src.indexOf('function csatMath'),src.indexOf('async function uRead'))+
src.slice(src.indexOf('function csatKey'),src.indexOf('function csatDraft')),c);
const run=s=>vm.runInContext(s,c);
test('shared passage is attached to both questions without losing original options',()=>{
 c.raw='Directions: Read the following passage and answer questions 1 to 2.\nThe town stores water in tanks to prepare for dry months.\nQ1. According to the passage, why are tanks used?\n(a) Water storage\n(b) Road construction\n(c) Electricity\n(d) Transport\nQ2. Which statement follows from the passage?\n(a) Dry months occur\n(b) Roads are empty\n(c) Tanks are absent\n(d) Transport is free\nQ3. What is 2 + 3?\n(a) 4\n(b) 5\n(c) 6\n(d) 7';
 const rows=run('csatQuestions(raw,3)');
 assert.equal(rows.size,3);assert.match(rows.get(1).text,/The town stores water/);assert.match(rows.get(2).text,/The town stores water/);
 assert.doesNotMatch(rows.get(3).text,/The town stores water/);assert.equal(rows.get(3).opts[1],'5');
});
test('passage-dependent question without context is flagged for review',()=>{
 c.raw='Q1. According to the passage, what is the conclusion?\n(a) A\n(b) B\n(c) C\n(d) D';
 assert.equal(run('csatQuestions(raw,1).get(1).needsPassage'),true);
});
test('superscript reconstruction preserves exponent rather than treating it as a separate line',()=>{
 c.items=[{str:'5',width:6,height:10,transform:[1,0,0,1,10,20]},{str:'2',width:3,height:6,transform:[1,0,0,1,16,24]}];
 const out=run('csatMath(items)');assert.equal(out[1].str,'^(2)');assert.equal(out[1].transform[5],20);
});
