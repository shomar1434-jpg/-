import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const guardCode=read('platform-persistence-guard.js'),storeCode=read('student-advisor-records-store.js');
const recordEngine=read('platform-record-save-engine.js');
const DRAFT='moajeh_system_database',ARCHIVE='student_advisor_records_archive_v2';
const pack=s=>'__PG_GZIP_B64_V1__:'+gzipSync(s).toString('base64');
function fixture({initial={},legacyLocal={},delay=0,allowMigration=false,module='student_advisor'}={}){
 class StorageMock{constructor(seed={}){this.map=new Map(Object.entries(seed));}getItem(k){return this.map.get(String(k))??null;}setItem(k,v){this.map.set(String(k),String(v));}removeItem(k){this.map.delete(String(k));}key(i){return [...this.map.keys()][i]??null;}get length(){return this.map.size;}}
 const signed={school:'school-a',user:'advisor-a'},db=new Map(),writes=[],alerts=[],events=new Map();
 const key=(m,s='user',school=signed.school,user=signed.user)=>[school,s==='school'?'school':user,m].join('|');
 function bucket(m,s='user'){const k=key(m,s);if(!db.has(k))db.set(k,new Map());return db.get(k);}
 for(const [k,v] of Object.entries(initial))bucket(module).set(k,v);
 let unavailable=false,writeFailure=false,loseAcknowledgement=false;
 async function pull(m,s,keys){if(delay)await new Promise(r=>setTimeout(r,delay));if(unavailable)throw Error('offline');return {ok:true,items:[...bucket(m,s)].filter(([k])=>!keys||keys.includes(k)).map(([k,value])=>({school_id:signed.school,owner_key:signed.user,state_key:k,payload:{value},deleted_at:null}))};}
 const engine={pull,async bulkUpsert(m,s,items){if(writeFailure)throw Error('write unavailable');writes.push({module:m,scope:s,school:signed.school,user:signed.user,items:structuredClone(items)});for(const row of items){if(row.deleted)bucket(m,s).delete(row.key);else bucket(m,s).set(row.key,row.value);}if(loseAcknowledgement){loseAcknowledgement=false;throw Error('lost acknowledgement');}return {ok:true};},async request(action,o){if(action==='pull'){const r=await pull(o.moduleKey,o.scope,o.keys);r.items=r.items.filter(r=>!o.prefix||r.state_key.startsWith(o.prefix));return r;}throw Error('unexpected '+action);}};
 const nodes=new Map();const document={readyState:'loading',visibilityState:'visible',body:{style:{}},documentElement:{style:{}},getElementById:id=>nodes.get(id)||null,createElement:()=>({style:{},textContent:'',appendChild(){}}),addEventListener(type,fn){events.set('document:'+type,fn)}};
 const ctx={window:null,Storage:StorageMock,localStorage:new StorageMock(legacyLocal),sessionStorage:new StorageMock(),document,location:{pathname:'/student_advisor_records.html',search:'',href:'https://test.invalid/student_advisor_records.html',origin:'https://test.invalid'},PlatformCloudSession:{schoolId:()=>signed.school,userId:()=>signed.user,ensure:async()=>true},PlatformStateEngine:engine,CLOUD_STATE_CONFIG:{moduleKey:module,scope:'user',keys:[DRAFT,ARCHIVE],prefixes:[]},PLATFORM_PERSISTENCE_DISABLE_LOCAL_MIGRATION:!allowMigration,crypto:webcrypto,TextEncoder,Uint8Array,Blob,Response,CompressionStream,DecompressionStream,atob,btoa,URLSearchParams,Map,Set,Date,setTimeout,clearTimeout,queueMicrotask,CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},StorageEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},console:{warn(){},error(){},log(){}},alert:m=>alerts.push(m),confirm:()=>true};
 ctx.window=ctx;ctx.addEventListener=(type,fn)=>events.set('window:'+type,fn);ctx.dispatchEvent=e=>events.get('window:'+e.type)?.(e);
 const context=vm.createContext(ctx);vm.runInContext(guardCode,context);vm.runInContext(recordEngine,context);vm.runInContext(storeCode,context);
 return {context,store:ctx.AdvisorRecordsStore,db,bucket,writes,events,nodes,signed,alerts,setOffline(v){unavailable=v},failWrite(v){writeFailure=v},loseAck(){loseAcknowledgement=true},async ready(){await ctx.PlatformPersistenceGuard.whenReady()}};
}
function attachForm(f){
 const source=read('student_advisor_records.html');
 const field={name:'case_student_initials',value:'',type:'text'},checkbox={name:'care_type_talented',value:'on',type:'checkbox',checked:false};
 const tbody={querySelectorAll:()=>[{}]};
 const form={inert:true,setAttribute(){},addEventListener(type,fn){f.events.set('form:'+type,fn)},querySelectorAll(selector){if(selector==='input[type="checkbox"]')return [checkbox];if(selector==='[name="case_student_initials"]')return [field];if(selector==='[name="care_type_talented"]')return [checkbox];return [];}};
 f.nodes.set('system-form',form);
 for(const id of ['header-edu-dir','header-school-name','header-day','header-academic-year','header-date-day','header-date-month','header-date-year','global-edu-dir','global-school-name','global-day','global-date-day','global-date-month','global-date-year','counselor-sig-preview','manager-sig-preview','school-stamp-preview'])f.nodes.set(id,{value:'',src:''});
 for(const id of ['emergency_table','group_students_table','martyrs_table','delay_table','absence_table','social_table','economic_table','health_psych_table','parent_visits_table'])f.nodes.set(id,{querySelector:()=>tbody});
 f.context.FormData=class{*entries(){yield [field.name,field.value];if(checkbox.checked)yield [checkbox.name,checkbox.value];}};
 for(const name of ['syncGlobalHeaders','setSignatureImage','addTableRow','buildHijriDropdowns','enhanceAdvisorRecordLayouts','switchTab','loadAdvisorArchiveEditHandoff'])f.context[name]=()=>{};
 f.context.advisorRenderDraftState=s=>{form.inert=s.state!=='ready'};f.context.advisorRecordsReadyResolve=()=>{};
 const start=source.indexOf('        function saveToLocalStorage()'),end=source.indexOf('        // تفريغ قاعدة البيانات',start);
 vm.runInContext(source.slice(start,end),f.context);
 const onload=source.match(/window.onload = async function\(\) \{([\s\S]*?)\n        \}/)[1];
 f.context.initializeForm=()=>vm.runInContext('(async()=>{'+onload+'})()',f.context);
 const focus=source.match(/addEventListener\('focusout', function\(\) \{([\s\S]*?)\}\);/)[1];
 return {field,checkbox,form,focus:()=>vm.runInContext(focus,f.context)};
}
test('actual form waits for delayed cloud restore; focusout cannot replace it with empty fields',async()=>{
 const raw=JSON.stringify({case_student_initials:'SYNTHETIC-CASE',care_type_talented:true});
 const f=fixture({initial:{[DRAFT]:raw},legacyLocal:{[DRAFT]:'{"case_student_initials":"STALE"}'},delay:15}),ui=attachForm(f);
 const loading=f.context.initializeForm();ui.focus();assert.equal(f.writes.length,0);assert.equal(ui.form.inert,true);
 await loading;assert.equal(ui.field.value,'SYNTHETIC-CASE');assert.equal(ui.checkbox.checked,true);assert.equal(ui.form.inert,false);assert.equal(f.writes.length,0);
 ui.focus();await f.store.draft.flush();assert.equal(JSON.parse(await f.context.PlatformPersistenceGuard.readExactValues({moduleKey:'student_advisor',scope:'user',keys:[DRAFT]}).then(r=>r.values[DRAFT])).case_student_initials,'SYNTHETIC-CASE');
 assert.ok(f.writes.flatMap(w=>w.items).some(r=>r.key.startsWith('moajeh_draft_recovery_v1:')));
});
test('failed hydration stays locked, cannot save, then retries from cloud without empty writes',async()=>{
 const f=fixture({initial:{[DRAFT]:'{"case_student_initials":"PRESERVED"}'}}),ui=attachForm(f);f.setOffline(true);
 await f.context.initializeForm();assert.equal(f.store.draft.state(),'error');assert.equal(ui.form.inert,true);ui.focus();assert.equal(f.writes.length,0);
 f.setOffline(false);assert.equal(await f.store.draft.retry(),true);assert.equal(ui.field.value,'PRESERVED');assert.equal(f.writes.length,0);
});
test('write failure retains unsaved values; retry verifies save and preserves old cloud snapshot',async()=>{
 const old='{"case_student_initials":"OLD"}',next='{"case_student_initials":"NEW"}';const f=fixture({initial:{[DRAFT]:old}});await f.store.draft.initialize(()=>{});
 f.failWrite(true);f.store.draft.queue(next);await assert.rejects(f.store.draft.flush());assert.equal(f.store.draft.hasPending(),true);assert.equal(f.bucket('student_advisor').get(DRAFT),old);
 f.failWrite(false);await f.store.draft.retry();assert.equal(f.bucket('student_advisor').get(DRAFT),next);assert.equal(f.store.draft.hasPending(),false);
 const recovery=[...f.bucket('student_advisor')].find(([k])=>k.startsWith('moajeh_draft_recovery_v1:'));assert.equal(JSON.parse(recovery[1]).value,old);
 const reopened=fixture({initial:Object.fromEntries(f.bucket('student_advisor'))});let restored;await reopened.store.draft.initialize(raw=>{restored=raw});assert.equal(restored,next);assert.equal(reopened.writes.length,0);
});
test('lost write acknowledgement retries idempotently; another window is not overwritten',async()=>{
 const f=fixture({initial:{[DRAFT]:'{}'}});await f.store.draft.initialize(()=>{});f.store.draft.queue('{"note":"A"}');f.loseAck();await assert.rejects(f.store.draft.flush());const count=f.writes.length;await f.store.draft.retry();assert.equal(f.writes.length,count);
 f.bucket('student_advisor').set(DRAFT,'{"note":"OTHER WINDOW"}');f.store.draft.queue('{"note":"UNSAVED HERE"}');await assert.rejects(f.store.draft.flush(),/نافذة أخرى/);assert.equal(f.bucket('student_advisor').get(DRAFT),'{"note":"OTHER WINDOW"}');assert.equal(f.store.draft.hasPending(),true);
});
test('compressed old cloud records restore and save through the real persistence guard',async()=>{
 const old=JSON.stringify({case_student_initials:'LEGACY',details:'x'.repeat(250000)});const f=fixture({initial:{[DRAFT]:pack(old)}});let restored;await f.store.draft.initialize(raw=>{restored=raw});assert.equal(restored,old);
 const next=JSON.stringify({case_student_initials:'UPDATED',details:'y'.repeat(250000)});f.store.draft.queue(next);await f.store.draft.flush();assert.ok(f.bucket('student_advisor').get(DRAFT).startsWith('__PG_GZIP_B64_V1__:'));assert.equal(f.store.draft.raw(),next);
});
test('no cloud data does not auto-migrate an unverified browser copy; other pages keep their existing migration default',async()=>{
 const stale='{"case_student_initials":"UNVERIFIED"}';const f=fixture({legacyLocal:{[DRAFT]:stale}}),ui=attachForm(f);await f.context.initializeForm();assert.equal(ui.field.value,'');assert.equal(f.writes.length,0);assert.equal(f.context.localStorage.getItem(DRAFT),stale);
 const other=fixture({legacyLocal:{[DRAFT]:stale},allowMigration:true});await other.ready();assert.equal(other.bucket('student_advisor').get(DRAFT),stale);
});
test('school/user context changes block draft and archive writes',async()=>{
 const f=fixture({initial:{[DRAFT]:'{}'}});await f.store.draft.initialize(()=>{});f.store.draft.queue('{"note":"A"}');f.signed.school='school-b';await assert.rejects(f.store.draft.flush(),/المدرسة/);assert.equal(f.writes.length,0);assert.equal(f.bucket('student_advisor').has(DRAFT),false);
});
test('archive loads compressed canonical records even without a secondary catalog; opening never rewrites cloud',async()=>{
 const rows=[{id:1,folderId:'case-tab',htmlContent:'<p>synthetic confidential case</p>',formValues:[{name:'case_student_initials',value:'A'}]},{id:2,folderId:'social-tab',htmlContent:'<p>social</p>'}];
 const f=fixture({initial:{[ARCHIVE]:pack(JSON.stringify(rows))}});await f.ready();const loaded=await f.store.loadArchive();assert.equal(loaded.length,2);assert.equal(loaded[0].htmlContent,rows[0].htmlContent);assert.equal(f.writes.length,0);
 await f.store.saveRecord({...loaded[0],htmlContent:'<p>updated</p>'});const newRows=await f.store.loadArchive();assert.equal(newRows.length,2);assert.equal(newRows.find(r=>r.id===2).htmlContent,'<p>social</p>');assert.equal(newRows.find(r=>r.id===1).htmlContent,'<p>updated</p>');
 const backups=[...f.bucket('student_advisor')].filter(([k])=>k.startsWith('moajeh_archive_recovery_v1:'));assert.equal(backups.length,1);
});
test('archive preserves authoritative records and adds catalog-only history without duplicating IDs',async()=>{
 const f=fixture({initial:{[ARCHIVE]:JSON.stringify([{id:1,folderId:'case-tab',htmlContent:'CANONICAL'}])}});await f.ready();
 for(const [id,html] of [[1,'OLD CATALOG'],[2,'HISTORY']])await f.context.PlatformRecordSaveEngine.save({moduleKey:'student_advisor_records',recordType:'advisor_record',recordId:String(id),academicYear:'1448',semester:'سنوي',scope:'user',folderId:'case-tab',data:{id,folderId:'case-tab',htmlContent:html}}).then(r=>r.verification);
 const before=f.writes.length,rows=await f.store.loadArchive();assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id===1).htmlContent,'CANONICAL');assert.equal(f.writes.length,before);
});
test('malformed cloud archive fails explicitly without replacing it with an empty list',async()=>{
 const f=fixture({initial:{[ARCHIVE]:'broken JSON'}});await f.ready();await assert.rejects(f.store.loadArchive());await assert.rejects(f.store.saveRecord({id:3,folderId:'case-tab'}));assert.equal(f.writes.length,0);assert.equal(f.bucket('student_advisor').get(ARCHIVE),'broken JSON');
});
test('actual archive UI restores cloud counts and displays a read failure instead of an empty archive',async()=>{
 const f=fixture({initial:{[ARCHIVE]:pack('[{"id":1,"folderId":"case-tab","htmlContent":"<p>A</p>"}]')}});await f.ready();
 const content={innerHTML:'',textContent:'',appendChild(){}},view={style:{}};f.nodes.set('advisor-records-archive-content',content);f.nodes.set('advisor-records-archive-view',view);
 const code=read('student_advisor.html').match(/<script id="ADVISOR_RECORDS_ARCHIVE_ENGINE">([\s\S]*?)<\/script>/)[1];vm.runInContext(code,f.context);await f.context.openAdvisorRecordsArchiveView();assert.match(content.innerHTML,/1 سجل/);
 f.setOffline(true);await f.context.openAdvisorRecordsArchiveView();assert.match(content.textContent,/تعذر تحميل الأرشيف/);
});
test('actual archive adapter saves, edits the same ID, and reopens without losing historical records',async()=>{
 const f=fixture({initial:{[ARCHIVE]:JSON.stringify([{id:100,folderId:'social-tab',htmlContent:'HISTORY'},{id:101,folderId:'health-psych-tab',htmlContent:'HEALTH-HISTORY'},{id:102,folderId:'absence-tab',htmlContent:'ABSENCE-HISTORY'}])}});await f.ready();
 f.nodes.set('advisor-records-archive-content',{innerHTML:'',textContent:'',appendChild(){}});f.nodes.set('advisor-records-archive-view',{style:{display:'none'}});
 vm.runInContext(read('student_advisor.html').match(/<script id="ADVISOR_RECORDS_ARCHIVE_ENGINE">([\s\S]*?)<\/script>/)[1],f.context);
 assert.equal(await f.context.saveAdvisorRecordToArchive({folderId:'case-tab',personName:'SYNTHETIC',htmlContent:'CASE-V1',formValues:[{name:'case_student_initials',value:'A'}]}),true);
 const rows=await f.store.loadArchive(),saved=rows.find(r=>r.folderId==='case-tab');assert.equal(rows.length,4);assert.ok(saved);
 f.context.sessionStorage.setItem('advisor_record_edit_id',String(saved.id));
 assert.equal(await f.context.saveAdvisorRecordToArchive({folderId:'case-tab',personName:'SYNTHETIC',htmlContent:'CASE-V2'}),true);
 const final=await f.store.loadArchive();assert.equal(final.length,4);assert.equal(final.find(r=>r.id===100).htmlContent,'HISTORY');assert.equal(final.find(r=>r.id===saved.id).htmlContent,'CASE-V2');
 await f.context.openAdvisorRecordsArchiveView();assert.match(f.nodes.get('advisor-records-archive-content').innerHTML,/1 سجل/);
});
test('legacy cloud module restores without migrating until a deliberate edit',async()=>{
 const f=fixture();f.bucket('student_advisor_records').set(DRAFT,'{"case_student_initials":"LEGACY-CLOUD"}');let restored;await f.store.draft.initialize(r=>{restored=r});assert.match(restored,/LEGACY-CLOUD/);assert.equal(f.writes.length,0);
 f.store.draft.queue('{"case_student_initials":"EDITED"}');await f.store.draft.flush();assert.equal(f.bucket('student_advisor_records').get(DRAFT),'{"case_student_initials":"LEGACY-CLOUD"}');assert.equal(f.bucket('student_advisor').get(DRAFT),'{"case_student_initials":"EDITED"}');
});
test('archive view cache is never reused after a school or user switch',async()=>{
 const f=fixture({initial:{[ARCHIVE]:'[{"id":1,"folderId":"case-tab","htmlContent":"SCHOOL-A-ONLY"}]'}});await f.ready();
 const c={innerHTML:'',textContent:'',appendChild(){}};f.nodes.set('advisor-records-archive-content',c);f.nodes.set('advisor-records-archive-view',{style:{}});
 vm.runInContext(read('student_advisor.html').match(/<script id="ADVISOR_RECORDS_ARCHIVE_ENGINE">([\s\S]*?)<\/script>/)[1],f.context);await f.context.openAdvisorRecordsArchiveView();
 f.signed.school='school-b';f.signed.user='advisor-b';await f.context.openAdvisorRecordsArchiveView();assert.ok(!c.innerHTML.includes('1 سجل'));assert.equal((await f.store.loadArchive()).length,0);assert.equal(f.writes.length,0);
});
test('archiving is blocked before restoration and single-flight blocks repeated submissions',async()=>{
 const f=fixture();let captures=0;f.context.capturePrintableRecord=()=>{captures++;return null};
 const body=read('student_advisor_records.html').match(/window.sendCurrentRecordToAdvisorArchive = async function\(\)\{([\s\S]*?)\n  \};/)[1];
 vm.runInContext('window.sendCurrentRecordToAdvisorArchive=async function(){'+body+'};',f.context);
 await f.context.sendCurrentRecordToAdvisorArchive();assert.equal(captures,0);assert.equal(f.writes.length,0);assert.match(f.alerts[0],/انتظر/);
 await f.store.draft.initialize(()=>{});f.context.saveToLocalStorage=()=>{};f.context.__advisorArchiveSaving=true;await f.context.sendCurrentRecordToAdvisorArchive();assert.equal(captures,0);
});
test('actual input listener queues the last edit before blur; unload warns only while it remains unconfirmed',async()=>{
 const f=fixture({initial:{[DRAFT]:'{"case_student_initials":"OLD"}'}}),ui=attachForm(f);await f.context.initializeForm();
 const source=read('student_advisor_records.html'),start=source.indexOf("        ['input','change'].forEach"),end=source.indexOf('        // تهيئة التشغيل',start);
 vm.runInContext(source.slice(start,end),f.context);ui.field.value='LAST-KEYSTROKE';f.events.get('form:input')();assert.equal(f.store.draft.hasPending(),true);
 const body=source.match(/window.addEventListener\('beforeunload',function\(event\)\{([\s\S]*?)\}\);/)[1];let prevented=0;f.context.unloadEvent={preventDefault(){prevented++}};
 vm.runInContext('(function(event){'+body+'})(unloadEvent)',f.context);assert.equal(prevented,1);
 await f.store.draft.flush();assert.equal(JSON.parse(f.store.draft.raw()).case_student_initials,'LAST-KEYSTROKE');
 vm.runInContext('(function(event){'+body+'})(unloadEvent)',f.context);assert.equal(prevented,1);
});
test('a partial catalog outage preserves canonical rows and makes the incomplete load visible',async()=>{
 const f=fixture({initial:{[ARCHIVE]:'[{"id":1,"folderId":"case-tab","htmlContent":"CANONICAL"}]'}});await f.ready();
 f.context.PlatformStateEngine.request=async()=>{throw Error('catalog temporarily unavailable')};
 const rows=await f.store.loadArchive();assert.equal(rows.length,1);assert.match(rows.catalogWarning,/لم يكتمل/);assert.equal(f.writes.length,0);
 const c={innerHTML:'',textContent:'',appendChild(){}};f.nodes.set('advisor-records-archive-content',c);f.nodes.set('advisor-records-archive-view',{style:{}});
 vm.runInContext(read('student_advisor.html').match(/<script id="ADVISOR_RECORDS_ARCHIVE_ENGINE">([\s\S]*?)<\/script>/)[1],f.context);await f.context.openAdvisorRecordsArchiveView();assert.match(c.innerHTML,/لم يكتمل/);assert.match(c.innerHTML,/1 سجل/);
});
test('editing an archived multirow record rebuilds its rows before filling values and never saves during restoration',async()=>{
 const archived={id:9,folderId:'absence-tab',formValues:[0,1,2].map(i=>({name:'absence_student_'+i,type:'text',value:'SYNTHETIC-'+i}))};
 const f=fixture({initial:{[ARCHIVE]:JSON.stringify([archived])}});await f.ready();
 const controls=[{name:'absence_student_0',value:'STALE',type:'text'}];
 const tbody={querySelectorAll(sel){return sel==='tr'?controls:controls.slice(0,1)},querySelector(){return {remove(){controls.pop()}}}};
 const table={id:'absence_table',querySelector:()=>tbody};
 f.nodes.set('absence-tab',{querySelectorAll:sel=>sel==='table[id]'?[table]:controls});
 f.context.document.querySelector=sel=>controls.find(c=>sel==='[name="'+c.name+'"]')||null;
 f.context.CSS={escape:v=>v};f.context.switchTab=()=>{};f.context.addTableRow=()=>{controls.push({name:'absence_student_'+controls.length,type:'text',value:''})};
 const source=read('student_advisor_records.html'),start=source.indexOf('        async function loadAdvisorArchiveEditHandoff(){'),end=source.indexOf('        // تصفية وقفل',start);vm.runInContext(source.slice(start,end),f.context);
 f.context.sessionStorage.setItem('advisor_record_edit_payload','{"id":9}');await f.context.loadAdvisorArchiveEditHandoff();
 assert.equal(controls.length,3);assert.deepEqual(controls.map(c=>c.value),['SYNTHETIC-0','SYNTHETIC-1','SYNTHETIC-2']);assert.equal(f.writes.length,0);assert.equal(f.context.__advisorRecordRestoring,0);
});
