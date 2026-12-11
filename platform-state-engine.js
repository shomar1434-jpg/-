(function(){
  'use strict';
  if(window.PlatformStateEngine) return;
  const VERSION='1.11.1-weekly-read-status';
  const cfg={
    base:()=> (localStorage.getItem('smartSchoolSupabaseUrl')||'https://cijhgvbtrvmmlcssgxht.supabase.co').replace(/\/$/,'')+'/functions/v1/platform-state',
    anon:()=>localStorage.getItem('smartSchoolSupabaseAnonKey')||'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNpamhndmJ0cnZtbWxjc3NneGh0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2OTY4MzUsImV4cCI6MjA5NDI3MjgzNX0.1sbfDvL1V12kj9oVcYJqYhj8NPuLpYjId7CO9QGj3bM',
    token:()=>window.PlatformCloudSession?.token?.()||sessionStorage.getItem('platform_tab_session_token_v1')||localStorage.getItem('platform_file_session_token')||''
  };
  async function ensureSession(){
    if(window.PlatformCloudSession&&typeof window.PlatformCloudSession.ensure==='function'){
      try{await window.PlatformCloudSession.ensure();}catch(_){ }
      if(cfg.token()) return cfg.token();
    }
    if(cfg.token()) return cfg.token();
    return '';
  }
  function expectedSchoolId(){
    return String(
      window.PlatformCloudSession?.schoolId?.() ||
      sessionStorage.getItem('smart_school_tab_school_v1') ||
      localStorage.getItem('active_school_id') ||
      localStorage.getItem('current_school_id') ||
      localStorage.getItem('school_id') ||
      localStorage.getItem('smart_school_id') ||
      window.PlatformCloudSession?.schoolId?.() || ''
    ).trim();
  }
  async function request(action,body={},opts={}){
    const token=await ensureSession();
    if(!token) throw new Error('الجلسة السحابية غير متاحة');
    const expectedSchool=expectedSchoolId();
    const tokenSchool=String(window.PlatformCloudSession?.schoolId?.()||'').trim();
    if(!expectedSchool) throw new Error('تعذر تحديد المدرسة الحالية قبل المزامنة السحابية');
    if(!tokenSchool || tokenSchool!==expectedSchool){
      if(window.PlatformCloudSession?.recover) await window.PlatformCloudSession.recover();
      const repaired=String(window.PlatformCloudSession?.schoolId?.()||'').trim();
      if(repaired!==expectedSchool) throw new Error('جلسة السحابة لا تطابق المدرسة الحالية');
    }
    body={...body,expectedSchoolId:expectedSchool};
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),opts.timeout||30000);
    try{
      const send=async()=>{
        const r=await fetch(`${cfg.base()}?action=${encodeURIComponent(action)}`,{
          method:'POST',
          headers:{apikey:cfg.anon(),'x-platform-session':cfg.token(),'x-client-version':VERSION,'content-type':'application/json'},
          body:JSON.stringify(body),
          signal:controller.signal,
          keepalive:!!opts.keepalive
        });
        const j=await r.json().catch(()=>({}));
        return {r,j};
      };
      let res=await send();
      if(res.r.status===401&&window.PlatformCloudSession?.recover){await window.PlatformCloudSession.recover();res=await send();}
      for(let attempt=0;attempt<2&&res.r.status===409&&res.j.code==='STATE_WEEKLY_CONCURRENT_UPDATE';attempt++){
        await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));res=await send();
      }
      if(!res.r.ok || res.j.ok===false){const e=new Error(res.j.error||`فشلت مزامنة الحالة (${res.r.status})`);e.status=res.r.status;e.code=res.j.code;e.requestId=res.j.requestId;throw e;}
      return res.j;
    }catch(error){
      if(error&&error.name==='AbortError'){
        const reading=['pull','pull-user','pull-school-users'].includes(action);
        throw new Error(reading?'انتهت مهلة قراءة البيانات من السحابة. تعذر تحديث العرض؛ لا يعني ذلك حذف التسليمات.':'انتهت مهلة تأكيد العملية لدى الخادم. تحقق من حالتها قبل إعادة تنفيذها.');
      }
      throw error;
    }finally{clearTimeout(timer)}
  }
  const pull=(moduleKey,scope='user',keys)=>request('pull',{moduleKey,scope,keys});
  const pullUser=(moduleKey,ownerUserId,keys)=>request('pull-user',{moduleKey,ownerUserId,keys});
  const pullSchoolUsers=(moduleKey,keys)=>request('pull-school-users',{moduleKey,keys});
  const bulkUpsert=(moduleKey,scope='user',items,opts)=>request('bulk-upsert',{moduleKey,scope,items},opts);
  const managerUpsertUser=(moduleKey,ownerUserId,items,opts)=>request('manager-upsert-user',{moduleKey,ownerUserId,items},opts);
  const publishWeeklyPlan=(ownerUserId,payload)=>request('publish-weekly-plan',{moduleKey:'weekly_teacher_work',ownerUserId,payload},{timeout:60000});
  const closeWeeklyPlan=(ownerUserId,weekId)=>request('close-weekly-plan',{moduleKey:'weekly_teacher_work',ownerUserId,weekId},{timeout:60000});
  const submitWeeklySubmission=(payload)=>request('submit-weekly-submission',{moduleKey:'weekly_teacher_work',payload},{timeout:60000});
  const saveWeeklyEvidenceDraft=(payload)=>request('save-weekly-evidence-draft',{moduleKey:'weekly_teacher_work',payload},{timeout:60000});
  const reviewWeeklySubmission=(ownerUserId,stateKey,itemKey,decision,reason,evidencePatch)=>request('review-weekly-submission',{moduleKey:'weekly_teacher_work',ownerUserId,stateKey,itemKey,decision,reason,evidencePatch:evidencePatch||null},{timeout:60000});
  const resetWeeklyContext=(mode='teacher',weekId='')=>request('reset-weekly-context',{moduleKey:'weekly_teacher_work',mode,weekId});
  const updateAdministrativeEmployeeStatus=(ownerUserId,status)=>request('admin-employee-status',{moduleKey:'admin_performance',ownerUserId,status});
  const removeAdministrativeEmployee=(ownerUserId)=>request('admin-employee-delete',{moduleKey:'admin_performance',ownerUserId});
  const health=()=>request('health',{});
  window.PlatformStateEngine={VERSION,request,pull,pullUser,pullSchoolUsers,bulkUpsert,managerUpsertUser,publishWeeklyPlan,closeWeeklyPlan,submitWeeklySubmission,saveWeeklyEvidenceDraft,reviewWeeklySubmission,resetWeeklyContext,updateAdministrativeEmployeeStatus,removeAdministrativeEmployee,health};
})();


