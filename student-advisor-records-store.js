(function(){
'use strict';
if(window.AdvisorRecordsStore)return;
const MODULE='student_advisor',DRAFT='moajeh_system_database',ARCHIVE='student_advisor_records_archive_v2';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function context(){
 const s=window.PlatformCloudSession;
 const school=String(s?.schoolId?.()||''),user=String(s?.userId?.()||'');
 if(!school||!user)throw new Error('تعذر التحقق من جلسة المدرسة والمستخدم. أعد الدخول.');
 return school+'|'+user+'|'+String(window.CLOUD_STATE_CONFIG?.ownerUserId||'');
}
function unchanged(ctx){if(context()!==ctx)throw new Error('تغير حساب المستخدم أو المدرسة. أعد فتح الصفحة قبل المتابعة.');}
async function guard(){
 const g=window.PlatformPersistenceGuard;
 if(!g?.readExactValues||!g?.writeExactValues)throw new Error('خدمة حفظ السجلات غير جاهزة. أعد تحميل الصفحة.');
 await g.whenReady?.();
 return g;
}
async function read(key,ctx,moduleKey=MODULE){
 const g=await guard();unchanged(ctx);
 const r=await g.readExactValues({moduleKey,scope:'user',keys:[key],ownerUserId:window.CLOUD_STATE_CONFIG?.ownerUserId||''});
 unchanged(ctx);
 if(!r?.ok)throw new Error(r?.error||'تعذر استرجاع بيانات السجلات من السحابة.');
 return own(r.values||{},key)?r.values[key]:undefined;
}
async function write(values,ctx){
 const g=await guard();unchanged(ctx);
 const r=await g.writeExactValues({moduleKey:MODULE,scope:'user',values,ownerUserId:window.CLOUD_STATE_CONFIG?.ownerUserId||''});
 unchanged(ctx);
 if(!r?.ok)throw new Error(r?.error||'تعذر تأكيد حفظ السجلات في السحابة.');
 // Check the actual persisted value, including full form content, before success.
 for(const key of Object.keys(values))if(await read(key,ctx)!==values[key])throw new Error('لم يكتمل التحقق من النسخة المحفوظة. أعد المحاولة.');
}
function object(raw){const v=JSON.parse(raw);if(!v||Array.isArray(v)||typeof v!=='object')throw new Error('صيغة بيانات السجل غير صالحة؛ أُوقف الحفظ لحماية النسخة السابقة.');return v;}
function rows(raw){if(raw===undefined)return [];const v=JSON.parse(raw);if(!Array.isArray(v))throw new Error('تعذر قراءة فهرس الأرشيف؛ لم يتم استبداله بقائمة فارغة.');return v;}
function recoveryKey(kind){
 const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join('');
 return 'moajeh_'+kind+'_recovery_v1:'+new Date().toISOString()+':'+id;
}
function snapshot(value,ctx){return JSON.stringify({context:ctx,createdAt:new Date().toISOString(),value});}
async function readDraft(ctx){
 const raw=await read(DRAFT,ctx);
 return raw===undefined?read(DRAFT,ctx,'student_advisor_records'):raw;
}
function createDraftController(){
 let state='loading',ctx='',last,latest,task=null,timer,restore,notify=()=>{},backedUp=false,error='';
 function status(next,message=''){state=next;error=message;notify({state,pending:latest!==undefined,message});}
 async function initialize(apply,onState){
  if(latest!==undefined)throw new Error('توجد تعديلات غير محفوظة؛ أعد محاولة الحفظ أولًا.');
  restore=apply;notify=onState||notify;status('loading');
  try{
   const current=context(),raw=await readDraft(current);if(raw!==undefined)object(raw);
   unchanged(current);ctx=current;last=raw;
   await restore(raw);unchanged(ctx);
   if(raw!==undefined)(await guard()).setLocalSilently?.(DRAFT,raw);
   status('ready');return true;
  }catch(e){status('error',e.message||String(e));return false;}
 }
 function queue(raw){
  if(state!=='ready')return false;
  unchanged(ctx);object(raw);
  if(raw===last&&latest===undefined)return true;
  latest=raw;clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>{}),650);status('ready');return true;
 }
 async function flush(){
  clearTimeout(timer);
  if(task)return task;
  if(state!=='ready')throw new Error(error||'انتظر اكتمال استرجاع البيانات قبل الحفظ.');
  task=(async()=>{
   try{
    while(latest!==undefined){
     const raw=latest;unchanged(ctx);
     const current=await readDraft(ctx);
     // A lost acknowledgement may have followed a successful write. Do not replay it.
     if(current!==raw){
      if(current!==last)throw new Error('تغيرت المسودة من نافذة أخرى. بقيت تعديلاتك في هذه الصفحة؛ لم نستبدل النسخة السحابية.');
      const values={[DRAFT]:raw};
      if(!backedUp&&current!==undefined)values[recoveryKey('draft')]=snapshot(current,ctx);
      await write(values,ctx);
     }
     backedUp=true;last=raw;if(latest===raw)latest=undefined;
     (await guard()).setLocalSilently?.(DRAFT,raw);
    }
    status('ready');return true;
   }catch(e){status('error',e.message||String(e));throw e;}
  })().finally(()=>{task=null;});return task;
 }
 async function retry(){
  if(latest!==undefined){status('ready');return flush();}
  return initialize(restore,notify);
 }
 return {initialize,queue,flush,retry,canEdit:()=>state==='ready',hasPending:()=>latest!==undefined,raw:()=>last,state:()=>state};
}
let archiveTail=Promise.resolve(),archiveBackedUp=false,archiveContext='';
async function canonical(ctx){let raw=await read(ARCHIVE,ctx);if(raw===undefined)raw=await read('advisor_records_archive_v1',ctx);return {raw,items:rows(raw)};}
async function loadArchive(){
 const ctx=context(),base=await canonical(ctx),map=new Map();let catalogWarning='';
 for(const r of base.items)if(r?.id!==undefined)map.set(String(r.id),r);
 const engine=window.PlatformRecordSaveEngine;
 if(engine&&!engine.isSystemAdminContext()){
  try{
   const catalog=await engine.listAll({moduleKey:'student_advisor_records',recordType:'advisor_record',scope:'user'});
   unchanged(ctx);
   for(const record of catalog||[]){
    if(record.meta?.schoolId&&record.meta.schoolId!==ctx.split('|')[0])throw new Error('رفض سجل من مدرسة أخرى.');
    const r=Object.assign({},record.data||{}, {academicYear:record.meta?.academicYear,semester:record.meta?.semester});
    if(r.id!==undefined&&!map.has(String(r.id)))map.set(String(r.id),r);
   }
  }catch(e){if(base.raw===undefined)throw e;catalogWarning='لم يكتمل تحميل بعض السجلات. أعد المحاولة لعرض الأرشيف كاملًا.';console.warn('[advisor optional catalog]',e.message);}
 }
 unchanged(ctx);const result=[...map.values()];result.catalogWarning=catalogWarning;return result;
}
function mutateArchive(change){
 const ctx=context();
 const operation=archiveTail.catch(()=>{}).then(async()=>{
  unchanged(ctx);const base=await canonical(ctx),next=change(base.items);
  const raw=JSON.stringify(next),values={[ARCHIVE]:raw};
  if((!archiveBackedUp||archiveContext!==ctx)&&base.raw!==undefined)values[recoveryKey('archive')]=snapshot(base.raw,ctx);
  // Optimistic check; no browser cache is used to replace the cloud index.
  const check=await canonical(ctx);if(check.raw!==base.raw)throw new Error('تغير الأرشيف أثناء الحفظ. أعد المحاولة.');
  await write(values,ctx);archiveBackedUp=true;archiveContext=ctx;
  (await guard()).setLocalSilently?.(ARCHIVE,raw);return next;
 });archiveTail=operation;return operation;
}
function saveRecord(record){
 if(!record||record.id===undefined||!record.folderId)return Promise.reject(new Error('هوية السجل أو مجلده غير مكتملة.'));
 return mutateArchive(items=>{const next=items.slice(),i=next.findIndex(r=>String(r.id)===String(record.id));if(i<0)next.push(record);else next[i]=Object.assign({},next[i],record);return next;});
}
function removeRecord(id){return mutateArchive(items=>items.filter(r=>String(r.id)!==String(id)));}
window.AdvisorRecordsStore={context,createDraftController,loadArchive,saveRecord,removeRecord};
window.AdvisorRecordsStore.draft=createDraftController();
})();
