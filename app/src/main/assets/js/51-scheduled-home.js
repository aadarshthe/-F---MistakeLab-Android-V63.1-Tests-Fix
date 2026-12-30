/* Both the classic Android home and native snapshot use the same read-only schedule model. */
(() => {
  'use strict';
  const M=MLPersonalTestModel;
  const widget=document.createElement('section');
  widget.id='scheduled-home';widget.className='m-upcoming panel';widget.setAttribute('aria-label','Upcoming tests');
  let fingerprint='';
  const schedule=()=>M.homeSchedule(data,Date.now(),ml30Subject);
  function mount(force=false){
    if(tab!=='dashboard')return;
    const host=document.querySelector('#m-home');
    if(!host)return;
    const result=schedule(),next=JSON.stringify(result);
    if(widget.parentNode!==host){host.prepend(widget);force=true}
    if(!force&&next===fingerprint)return;
    const changed=next!==fingerprint;fingerprint=next;
    widget.innerHTML='<div class="m-upcoming-head"><h3>Upcoming tests</h3><button type="button" class="alt" data-upcoming="all">View all</button></div>'+
      (result.total?'<p class="muted">'+result.total+' scheduled test'+(result.total===1?'':'s')+' · India time</p>':'<p class="muted">No upcoming test windows. Schedule a test from your library.</p>')+
      result.items.map(t=>'<article><div class="m-upcoming-meta"><span>'+esc(t.subject)+'</span><span class="pt-badge pt-'+esc(t.status.toLowerCase())+'">'+esc(t.label)+'</span></div><h4>'+esc(t.title)+'</h4><p class="muted">'+t.questions+' questions · '+t.duration+' min</p><p><strong>Opens:</strong> '+esc(t.opens)+'<br><strong>Closes:</strong> '+esc(t.closes)+'<br><strong>Practice:</strong> '+esc(t.practice)+'</p>'+(t.note?'<p class="muted">'+esc(t.note)+'</p>':'')+(t.allowed?'<button type="button" data-upcoming="start" data-id="'+esc(t.id)+'">Start official test</button>':'')+'</article>').join('')+'<p><a href="https://aadarshthe.github.io/MistakeLab-PYQ-Converter/">Open PYQ Converter in browser</a></p>';
    if(changed)try{window.MistakeLabUpdates?.changed()}catch(_){}
  }
  widget.addEventListener('click',e=>{
    const b=e.target.closest('[data-upcoming]');if(!b)return;
    if(b.dataset.upcoming==='all'){show('protectedTests');return;}
    const s=(data.personalProtectedTests||[]).find(x=>String(x.id)===b.dataset.id);
    if(!s||!M.access(s).allowed){mount(true);return;}
    show('exam');if(tab==='exam'){window.mlOpenTests?.();startExam(s.testId);}
  });
  const previousRender=render;
  render=function(...args){const value=previousRender.apply(this,args);mount();return value};
  // One lightweight check per second, and no hidden-route rendering. Repaint only on state change.
  setInterval(()=>{if(tab==='dashboard')mount();},1000);
  mount();
})();
