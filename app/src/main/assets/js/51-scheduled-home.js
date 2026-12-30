/* Upcoming tests: existing schedule model and access rules are authoritative. */
(() => {
  'use strict';
  const M=MLPersonalTestModel;
  const widget=document.createElement('section');
  widget.id='scheduled-home';widget.className='m-upcoming panel';widget.setAttribute('aria-label','Upcoming tests');
  let fingerprint='';
  const schedule=()=>M.homeSchedule(data,Date.now(),ml30Subject,true);
  const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const calendar=icon('M3 6h18v15H3ZM7 3v5m10-5v5M3 11h18');
  function countdown(){
    for(const el of widget.querySelectorAll('[data-upcoming-count]')){
      const n=Math.max(0,Math.ceil((Number(el.dataset.upcomingCount)-Date.now())/1000));
      el.textContent=(n>=86400?Math.floor(n/86400)+'d ':'')+[Math.floor(n%86400/3600),Math.floor(n%3600/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
    }
  }
  function mount(force=false){
    if(tab!=='dashboard')return;
    const host=document.querySelector('#m-home');
    if(!host)return;
    const result=schedule(),next=JSON.stringify(result);
    if(widget.parentNode!==host){host.prepend(widget);force=true}
    if(!force&&next===fingerprint){countdown();return}
    fingerprint=next;
    widget.innerHTML='<div class="m-upcoming-banner"><div class="m-upcoming-head"><div>'+calendar+'<h2>Upcoming tests</h2></div><button type="button" class="alt" data-upcoming="all">View all '+icon('M4 12h16m-7-7 7 7-7 7')+'</button></div>'+
      '<p>'+ (result.total?result.total+' scheduled test'+(result.total===1?'':'s')+' · India time':'No scheduled tests yet')+'</p></div>'+
      (result.total?'':'<p class="m-upcoming-empty">Schedule a test from your library to see its opening and practice times here.</p>')+
      result.items.map(t=>'<article><div class="m-upcoming-meta"><span class="m-subject">'+esc(t.subject)+'</span><span class="pt-badge pt-'+esc(t.status.toLowerCase())+'">'+esc(t.label)+'</span></div><h3>'+esc(t.title)+'</h3><p class="m-test-metrics"><span>'+t.questions+' questions</span><span>'+t.duration+' min</span><span>'+Number(t.maximumMarks).toFixed(2)+' marks</span></p><dl class="m-test-dates">'+[['Opens',t.opens],['Closes',t.closes],['Practice',t.practice]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+
      (t.nextAt!==null?'<p class="m-test-count">'+(t.status==='LIVE'?'Official window ends in':t.status==='LOCKED'?'Opens in':'Practice opens in')+' <strong data-upcoming-count="'+t.nextAt+'"></strong></p>':'')+
      (t.note?'<p class="muted">'+esc(t.note)+'</p>':'')+
      '<div class="m-test-actions"><button type="button" data-upcoming="start" data-id="'+esc(t.id)+'" '+(t.allowed?'':'disabled')+'>'+ (t.mode==='practice'?'Start practice':'Start official test')+'</button><button type="button" class="alt" data-upcoming="history" data-id="'+esc(t.id)+'">Attempt history</button></div></article>').join('');
    countdown();
  }
  widget.addEventListener('click',e=>{
    const b=e.target.closest('[data-upcoming]');if(!b)return;
    if(b.dataset.upcoming==='all'){show('protectedTests');return;}
    const s=(data.personalProtectedTests||[]).find(x=>String(x.id)===b.dataset.id);
    if(!s)return;
    if(b.dataset.upcoming==='history'){
      show('protectedTests');if(tab!=='protectedTests')return;
      [...document.querySelectorAll('#protectedTests [data-pt=history]')].find(x=>x.dataset.id===String(s.id))?.click();return;
    }
    if(!M.access(s).allowed){mount(true);return;}
    show('exam');if(tab==='exam'){window.mlOpenTests?.();startExam(s.testId);}
  });
  const previousRender=render;
  render=function(...args){const value=previousRender.apply(this,args);mount();return value};
  setInterval(()=>{if(!document.hidden&&tab==='dashboard')mount();},1000);
  mount();
})();
