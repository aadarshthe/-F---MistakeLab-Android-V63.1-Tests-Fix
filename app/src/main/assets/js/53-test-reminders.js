(function (root) {
  'use strict';
  const MINUTE = 60000;
  const ADVANCE = [[720,'12-hour'],[180,'3-hour'],[60,'1-hour'],[55,'55-minute'],[30,'30-minute'],[10,'10-minute'],[2,'2-minute']];
  const dateLabel = ms => new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ms))+' IST';
  // Pure mapping of the same schedule and entry-window rules used by Protected Tests.
  function buildEvents(workspace, now = Date.now()) {
    const tests = new Map((workspace.tests || []).map(t => [t.id,t]));
    const attemptedPractice = new Set((workspace.attempts || []).filter(a => a.personalMode === 'practice').map(a => a.personalScheduleId));
    const events = [];
    for (const s of workspace.personalProtectedTests || []) {
      if (!s || root.MLPersonalTestModel.validate(s) || typeof s.id !== 'string' || !s.id || s.id.length > 256) continue;
      const t = tests.get(s.testId);
      if (!Array.isArray(t?.qs) || !t.qs.length) continue;
      const start = Number(s.startAt), end = Number(s.endAt), practice = Number(s.practiceAt);
      if (![start,end,practice].every(x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000)) continue;
      const close = Math.min(end,start+10*MINUTE);
      const name = String(t.name||'Scheduled test').slice(0,160);
      const add = (phase,at,expires,title,body) => {
        if (at > 0 && expires > Math.max(now,at)) events.push({id:JSON.stringify([s.id,phase,at]),scheduleId:s.id,at,expires,title,body});
      };
      if (!s.officialAttemptId) {
        ADVANCE.forEach(([minutes,label],i)=>{
          const next = i+1<ADVANCE.length ? start-ADVANCE[i+1][0]*MINUTE : start;
          add('before-'+minutes,start-minutes*MINUTE,next,label+' test reminder',name+' opens '+dateLabel(start)+'.');
        });
        const lastCall = close - 2*MINUTE;
        add('opens',start,lastCall>start?lastCall:close,'Official test is open',name+' · Enter before '+dateLabel(close)+'.');
        if (lastCall>start) add('entry-closes',lastCall,close,'Test entry closes soon',name+' · Official entry closes '+dateLabel(close)+'.');
      }
      if (!attemptedPractice.has(s.id)) add('practice',practice,practice+60*MINUTE,'Practice is available',name+' · Open Protected Tests to practise.');
    }
    return events.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
  }
  const api = {buildEvents};
  root.MLTestReminders = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
  const bridge = root.MistakeLabReminders;
  if (!bridge || typeof bridge.reconcileTests !== 'function') return;

  let fingerprint = null, queued = null;
  function state() { try { return JSON.parse(bridge.testSettings()); } catch (_) { return {}; } }
  function reconcile() {
    if (!root.mlTestReminderSnapshotReady?.()) return;
    const settings = state();
    if (!settings.enabled) { fingerprint = null; return; }
    try {
      const snapshot = JSON.stringify({owner:root.mlTestReminderOwner(),events:buildEvents(data)});
      if (snapshot !== fingerprint && bridge.reconcileTests(snapshot)) fingerprint = snapshot;
    } catch (_) { /* Wait for a valid, fully loaded snapshot. */ }
  }
  function openTarget() {
    if (!root.mlTestReminderSnapshotReady?.() || root.mlTestReminderNavigationBusy?.()) return;
    try {
      const id = bridge.takeTestReminderTarget();
      if (!id) return;
      show('protectedTests');
      const card = [...document.querySelectorAll('#protectedTests [data-pt="start"]')].find(b=>b.dataset.id===id)?.closest('article');
      if (card) requestAnimationFrame(()=>card.scrollIntoView({block:'start'}));
    } catch (_) {}
  }
  function refreshControls() {
    const panel = document.getElementById('m-test-reminder-settings');
    if (!panel) return;
    const s = state();
    panel.querySelector('input').checked = !!s.enabled;
    panel.querySelector('[data-test-notify]').hidden = !s.enabled || !!s.permission;
    panel.querySelector('[data-test-exact]').hidden = !s.enabled || !!s.exact;
    panel.querySelector('[role=status]').textContent = !s.enabled ? 'Off'
      : !s.permission ? 'Allow notifications to receive reminders.'
      : !s.exact ? 'Enabled · timing may be delayed. Allow alarms for more precise delivery.'
      : 'Enabled · '+Number(s.count||0)+' pending reminders. Android may delay close-together alerts.';
  }
  function run() { queued=null; reconcile(); refreshControls(); openTarget(); }
  function queue() { if (queued===null) queued=setTimeout(run,60); }
  root.mlMountTestReminderSettings = panel => {
    panel.innerHTML = '<div class="m-reminders"><h3>Scheduled test reminders</h3><p>12h, 3h, 1h, 55m, 30m, 10m and 2m before opening; also at opening, before entry closes and at practice release. For the selected exam goal.</p><label class="m-reminder-row"><span><input type="checkbox"> Enable test reminders</span></label><button type="button" class="m-link" data-test-notify>Allow notifications</button><button type="button" class="m-link" data-test-exact>Allow precise reminders</button><small role="status"></small></div>';
    panel.querySelector('input').onchange = e => {
      try {
        bridge.setTestRemindersEnabled(e.target.checked);
        fingerprint = null;
        reconcile();
        refreshControls();
        if (e.target.checked && !state().permission) bridge.requestTestNotifications();
      } catch (_) {}
    };
    panel.querySelector('[data-test-notify]').onclick=()=>bridge.requestTestNotifications();
    panel.querySelector('[data-test-exact]').onclick=()=>bridge.requestTestExactPermission();
    refreshControls();
  };
  root.mlRefreshTestReminders = () => { try { bridge.rearmTestReminders(); } catch (_) {} queue(); };
  const oldRender = render;
  render = function(...args) { try { return oldRender.apply(this,args); } finally { queue(); } };
  root.addEventListener('ml-auth-ready',queue);
  root.addEventListener('load',queue);
  root.addEventListener('focus',queue);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) root.mlRefreshTestReminders();});
  // Low-frequency fallback for cloud sync / native resume / changes without render.
  setInterval(()=>{if(!document.hidden)queue();},10000);
  queue();
})(globalThis);
