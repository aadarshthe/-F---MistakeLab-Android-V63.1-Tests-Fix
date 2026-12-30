const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const M=require('../js/49-personal-test-model.js');
test('home can display released practice without changing the existing schedule gate',()=>{
 const schedule={id:'p',testId:'a',startAt:1000,endAt:3000,practiceAt:4000,duration:60,marks:2.5,deduction:.83};
 const data={tests:[{id:'a',name:'CSAT',qs:[{},{}]}],personalProtectedTests:[schedule]};
 const before=JSON.stringify(data);
 assert.equal(M.homeSchedule(data,5000).total,0);
 const item=M.homeSchedule(data,5000,t=>t.name,true).items[0];
 assert.equal(item.status,'PRACTICE_OPEN');assert.equal(item.mode,'practice');
 assert.equal(item.maximumMarks,5);assert.equal(item.nextAt,null);
 assert.equal(M.homeSchedule(data,2000,t=>t.name,true).items[0].nextAt,3000);
 assert.equal(M.homeSchedule(data,3500,t=>t.name,true).items[0].allowed,false);
 assert.equal(JSON.stringify(data),before);
});
test('mobile dock is attached to body, fixed at bottom, with active exam guard and five tabs',()=>{
 const js=read('js/42-mobile.js'),css=read('css/android-ultimate.css');
 assert.match(js,/body\.append\(navDock\)/);assert.doesNotMatch(js,/frame\.append\(navDock\)/);
 assert.match(js,/\['dashboard','Home','home'\].*\['dailyPlanner','Plan','plan'\].*\['exam','Tests','test'\].*\['insights','Stats','chart'\].*\['mobileMore','More','more'\]/);
 assert.match(css,/position:fixed!important;inset:auto 0 0!important/);
 assert.match(js,/scrollPositions\.set\(before,window\.scrollY\)/);
 assert.match(js,/b\.disabled=taking&&b\.dataset\.m!=='exam'/);
 assert.match(js,/href="'\+converterUrl\+'/);
 assert.doesNotMatch(read('js/51-scheduled-home.js'),/Open PYQ Converter in browser/);
});
function exportHarness(){
 class Anchor{constructor(url,name){this.href=url;this.download=name;const u=new URL(url);this.origin=u.origin;this.pathname=u.pathname;}hasAttribute(k){return k==='download'&&this.download!==undefined;}click(){this.normal=true;}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result='data:'+blob.type+';base64,'+Buffer.from(b).toString('base64');this.onload()});}}
 const ctx=vm.createContext({window:{},location:new URL('https://aadarshthe.github.io/MistakeLab-PYQ-Converter/'),document:{addEventListener(){}},HTMLAnchorElement:Anchor,URL,Blob,FileReader:Reader,fetch:async raw=>new Response(new Blob(['actual export bytes'],{type:'application/pdf'})),console});
 vm.runInContext(read('native/converter-export.js'),ctx);
 return {api:ctx.window.__mlExport,Anchor};
}
test('converter captures a real download anchor, returns matching bounded export bytes and clears queue',async()=>{
 const {api,Anchor}=exportHarness(),a=new Anchor('blob:https://aadarshthe.github.io/fake','questions.pdf');
 a.click();await new Promise(r=>setTimeout(r,25));const info=api.info();
 assert.equal(info.name,'questions.pdf');assert.equal(info.mime,'application/pdf');
 assert.equal(Buffer.from(api.chunk(0,info.length),'base64').toString(),'actual export bytes');
 assert.equal(a.normal,undefined);api.clear();assert.equal(api.info(),null);
});
test('converter download hook refuses foreign origins and preserves non-download navigation',async()=>{
 const {api,Anchor}=exportHarness(),foreign=new Anchor('https://example.com/other.pdf','other.pdf');
 foreign.click();assert.equal(foreign.normal,true);
 await api.capture('https://example.com/other.pdf','other.pdf');assert.equal(api.info(),null);
 const ordinary=new Anchor('https://aadarshthe.github.io/MistakeLab-PYQ-Converter/settings');
 ordinary.click();assert.equal(ordinary.normal,true);
});
