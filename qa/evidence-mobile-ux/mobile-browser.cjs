/* Chromium viewport regression, not a device/emulator test. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const width of [320,393,768]){
   const page=await browser.newPage({viewport:{width,height:850},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__mlLocalReady===true,{timeout:12000});
   await page.evaluate(()=>{
    data.examGoal={id:'upsc',title:'UPSC Prelims 2027',date:'2027-05-23'};
    const q={n:1,text:'Synthetic QA question',opts:['One','Two','Three','Four'],key:0,subject:'CSAT',topic:'Arithmetic',tag:'Test',level:'Easy',explanation:'Synthetic'};
    data.tests=[{id:'fixture-1',name:'QA CSAT Weekly',paper:'CSAT',qs:[q],kind:'Weekly'}];
    const n=Date.now();
    data.personalProtectedTests=[{id:'scheduled-1',testId:'fixture-1',title:'QA CSAT Weekly',startAt:n+60000,endAt:n+180000,practiceAt:n+360000,duration:40,marks:2.5,deduction:.83}];
    document.getElementById('cloudGate').classList.add('cloud-hidden');
    document.querySelector('main').inert=false;show('dashboard');render();
   });
   await page.locator('#scheduled-home').waitFor({state:'visible'});
   let dock=page.locator('#m-dock');
   const geometry=async()=>page.evaluate(()=>{let el=document.getElementById('m-dock'),r=el.getBoundingClientRect();return {parent:el.parentElement.tagName,top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height),innerHeight,overflow:document.documentElement.scrollWidth>innerWidth+1,position:getComputedStyle(el).position}});
   let initial=await geometry();
   assert.equal(initial.position,'fixed');assert.equal(initial.parent,'BODY');assert.equal(initial.bottom,initial.innerHeight);assert.equal(initial.height,72);assert.equal(initial.overflow,false);
   assert.match(await page.locator('#scheduled-home').innerText(),/QA CSAT Weekly/);
   assert.match(await page.locator('#scheduled-home').innerText(),/2.50 marks/);
   assert.equal(await page.locator('#scheduled-home [data-upcoming=start]').isDisabled(),true);
   assert.equal(await page.locator('.m-home-tools a').getAttribute('href'),'https://aadarshthe.github.io/MistakeLab-PYQ-Converter/');
   await page.evaluate(()=>window.scrollTo(0,200));
   const prevScroll=await page.evaluate(()=>scrollY);
   for(let pass=0;pass<2;pass++) for(const [k,id] of [['dailyPlanner','dailyPlanner'],['exam','exam'],['insights','insights'],['mobileMore','mobileMore'],['dashboard','dashboard']]){
    await dock.locator('[data-m='+k+']').click();
    await page.locator('#'+id).waitFor({state:'visible'});
    assert.equal(await dock.locator('[data-m='+k+']').getAttribute('aria-current'),'page');
    const now=await geometry();
    assert.deepEqual(now,initial,JSON.stringify({width,k,initial,now}));
   }
   assert.equal(await page.evaluate(()=>scrollY),prevScroll);
   await page.evaluate(()=>{window.ml341ApplyTheme('dark');render()});
   assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(16, 16, 16)');
   assert.deepEqual(await geometry(),initial);
   await page.evaluate(()=>{window.ml341ApplyTheme('light');render();window.scrollTo(0,0)});
   assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(247, 243, 239)');
   await page.locator('#scheduled-home [data-upcoming=all]').click();
   await page.locator('#protectedTests').waitFor({state:'visible'});
   assert.equal(await page.locator('#protectedTests [data-pt=start]').isDisabled(),true);
   await page.evaluate(()=>{data.personalProtectedTests[0].startAt=Date.now()-1000;render()});
   await page.locator('#protectedTests [data-pt=start]').click();
   await page.waitForFunction(()=>!!active);
   assert.equal(await page.evaluate(()=>active.personalMode),'official');
   assert.equal(await page.evaluate(()=>active.limit),2400);
   assert.deepEqual(await geometry(),initial);
   assert.equal(await dock.locator('[data-m=dashboard]').isDisabled(),true);
   await page.locator('.ml-quiz-submit').click();
   await page.locator('.ml-confirm').waitFor({state:'visible'});
   await page.getByRole('button',{name:'Cancel',exact:true}).click();
   assert.equal(await page.evaluate(()=>!!active),true);
   await page.locator('.ml-quiz-submit').click();
   await page.locator('.ml-confirm-actions button').last().click();
   await page.waitForFunction(()=>!active&&data.attempts.length===1);
   assert.equal(await page.evaluate(()=>data.attempts[0].personalMode),'official');
   assert.equal(errors.length,0,errors.join('\n'));
   console.log('PASS '+width+'px: dock stable, 5 routes twice, scroll restoration, palette, converter target, protected start, submit/cancel, no overflow or JS errors.');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
