(function (root) {
  'use strict';
  const finite = v => v!==null && v!==undefined && v!=='' && Number.isFinite(Number(v));
  function validate(s) {
    if (!s || typeof s.testId !== 'string' || !s.testId) return 'Choose a test.';
    if (![s.startAt, s.endAt, s.practiceAt].every(finite)) return 'Enter valid schedule dates and times.';
    if (Number(s.endAt) <= Number(s.startAt)) return 'The closing time must be after the opening time.';
    if (Number(s.practiceAt) < Number(s.endAt)) return 'Practice cannot open before the test closes.';
    if (!(Number(s.duration) >= 1 && Number(s.duration) <= 600)) return 'Duration must be between 1 and 600 minutes.';
    if (!(Number(s.marks) > 0 && Number(s.deduction) >= 0 && Number(s.deduction) <= Number(s.marks))) return 'Check the marking scheme.';
    return '';
  }
  function state(s, now = Date.now()) {
    if (validate(s)) return 'INVALID';
    if (now < s.startAt) return 'LOCKED';
    if (now < s.endAt) return 'LIVE';
    if (now < s.practiceAt) return 'RELEASE_PENDING';
    return 'PRACTICE_OPEN';
  }
  function access(s, now = Date.now()) {
    const status = state(s, now);
    if (status === 'LIVE' && now < Number(s.startAt) + 10 * 60 * 1000 && !s.officialAttemptId) return {allowed: true, mode: 'official', status};
    if (status === 'PRACTICE_OPEN') return {allowed: true, mode: 'practice', status};
    return {allowed: false, mode: null, status};
  }
  function fromKolkata(value) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value || '')) return NaN;
    const ms = Date.parse(value + ':00+05:30');
    if (!Number.isFinite(ms)) return NaN;
    const back = new Date(ms + 19800000).toISOString().slice(0,16);
    return back === value ? ms : NaN;
  }
  function toKolkata(ms) { return new Date(Number(ms) + 19800000).toISOString().slice(0,16); }
  const label = status => ({LOCKED:'Upcoming',LIVE:'Live now',RELEASE_PENDING:'Practice opens later',PRACTICE_OPEN:'Practice available'})[status] || status;
  const dateLabel = n => new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(Number(n)))+' IST';
  // Upcoming and live test windows only; released practice is available in Protected Tests.
  function homeSchedule(workspace,now=Date.now(),subject=t=>t.librarySubject||t.subject||t.paper||'Other',includePractice=false) {
    const tests=new Map((workspace.tests||[]).map(t=>[t.id,t]));
    const priority={LIVE:0,LOCKED:1,RELEASE_PENDING:2,...(includePractice?{PRACTICE_OPEN:3}:{})};
    const rows=(Array.isArray(workspace.personalProtectedTests)?workspace.personalProtectedTests:[]).filter(s=>{
      const t=tests.get(s?.testId);
      return t&&Array.isArray(t.qs)&&t.qs.length&&Object.hasOwn(priority,state(s,now));
    }).sort((a,b)=>priority[state(a,now)]-priority[state(b,now)]||Number(a.startAt)-Number(b.startAt));
    return {total:rows.length,items:rows.slice(0,4).map(s=>{
      const t=tests.get(s.testId),a=access(s,now);
      return {id:String(s.id),title:String(t.name||'Untitled test'),subject:String(subject(t)),status:a.status,label:label(a.status),opens:dateLabel(s.startAt),closes:dateLabel(s.endAt),practice:dateLabel(s.practiceAt),duration:Number(s.duration),questions:t.qs.length,maximumMarks:Number(s.marks)*t.qs.length,nextAt:a.status==='LOCKED'?Number(s.startAt):a.status==='LIVE'?Number(s.endAt):a.status==='RELEASE_PENDING'?Number(s.practiceAt):null,allowed:a.allowed,mode:a.mode||'',note:a.status==='LIVE'&&!a.allowed?(s.officialAttemptId?'Official attempt already started':'Entry window closed'):''};
    })};
  }
  const api = {validate, state, access, fromKolkata, toKolkata, homeSchedule};
  root.MLPersonalTestModel = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
