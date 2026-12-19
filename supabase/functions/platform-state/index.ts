import {canonicalSchoolRole,hasAnySchoolMembership,hasActiveSchoolRole} from '../_shared/school-role-membership.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors={
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type, x-platform-session, x-client-version',
  'Access-Control-Allow-Methods':'GET, POST, OPTIONS'
};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const sha256=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const safeKey=(v:unknown,max=120)=>String(v||'').trim().replace(/[^\p{L}\p{N}._:@/\-]+/gu,'_').slice(0,max);
const managers=new Set(['manager','owner','school_manager','principal','مدير','مديرة']);
const agents=new Set(['agent','agency','wakil','vice','deputy','وكيل','وكيلة']);
const schoolAggregateModules=new Set(['teacher_comprehensive','admin_performance','admin_employee_records','weekly_teacher_work']);
// RL258: only server-issued, school/user-scoped rows authorize a reopened week.
const reopenedWeekKey=(weekId:string)=>'weekly_reopened_plan_v1:'+String(weekId);
function selectTeacherWeekPlanRows(data:any[],schoolId:string,teacherId:string,weekId:string){
  const rows=(data||[]).filter((row:any)=>{if(row.deleted_at)return false;try{const p=JSON.parse(String(row.payload?.value||'{}'));return String(p.week_id||'')===weekId&&String(p.school_id||'')===schoolId&&String(p.teacher_id||'')===teacherId}catch(_){return row.state_key===reopenedWeekKey(weekId)}});
  rows.sort((a:any,b:any)=>{const byTime=String(b.updated_at||'').localeCompare(String(a.updated_at||''));if(byTime)return byTime;const closed=(r:any)=>{try{const p=JSON.parse(r.payload?.value||'{}');return p.execution_state==='closed'||['مغلق','مؤرشف'].includes(p.status)?1:0}catch(_){return 1}};return closed(b)-closed(a)});
  return rows[0]||null;
}
async function readTeacherWeekPlan(sb:any,schoolId:string,teacherId:string,weekId:string){
  const result=await sb.from('platform_module_state').select('state_key,payload,deleted_at,updated_at').eq('school_id',schoolId).eq('owner_key',teacherId).eq('module_key','weekly_teacher_work').in('state_key',['weekly_active_plan_v1',reopenedWeekKey(weekId)]).is('deleted_at',null);
  if(result.error)return {data:null,error:result.error};
  return {data:selectTeacherWeekPlanRows(result.data||[],schoolId,teacherId,weekId),error:null};
}
// /RL258 helpers

const MAX_ITEMS=250;
const MAX_TOTAL_CHARS=6_500_000;
const PRIVATE_PERFORMANCE_MODULES=new Set(['manager','teacher','agent','student_advisor','student_advisor_analysis_tool','health_advisor','activity_leader','kindergarten_teacher','administrative_employee_portal','administrative_employee_library','admin_employee_management','admin_performance']);
const isPrivatePerformanceState=(moduleKey:string,stateKey:string)=>{
  const mk=String(moduleKey||'').toLowerCase(), sk=String(stateKey||'').toLowerCase();
  if(!PRIVATE_PERFORMANCE_MODULES.has(mk))return false;
  return /(^|_)perf_index_v1$/.test(sk)||/(^|_)perf_report_v1_/.test(sk)||/_performance_deleted_v1$/.test(sk)||/^performance_reports_archive_v2/.test(sk)||sk==='reports_archive'||sk==='school_reports'||/performance_reports_clean_v[123]$/.test(sk)||/^ss_performance_profile/.test(sk)||/^school_performance_module_v1:/.test(sk);
};
const performanceModulesForRole=(role:unknown)=>{
  const r=String(role||'').toLowerCase();
  if(['manager','principal','school_manager','owner','مدير','مديرة'].includes(r))return ['manager'];
  if(['agent','deputy','vice','wakil','agency','وكيل','وكيلة'].includes(r))return ['agent'];
  if(['teacher','performance','معلم','معلمة'].includes(r))return ['teacher'];
  if(['student_advisor','advisor','counselor'].includes(r))return ['student_advisor','student_advisor_analysis_tool'];
  if(['health_advisor','health-advisor'].includes(r))return ['health_advisor'];
  if(['activity_leader','activity-leader','activity'].includes(r))return ['activity_leader'];
  if(['kindergarten_teacher','kindergarten-teacher'].includes(r))return ['kindergarten_teacher'];
  if(['administrative_employee','admin_employee','employee_admin'].includes(r))return ['administrative_employee_portal','administrative_employee_library','admin_employee_management','admin_performance'];
  return [];
};

// RL238: حماية قوائم أرشيف الأداء الخاصة (‎*_perf_index_v1) عند كل كتابة، لكل المدارس وكل نسخ الصفحات:
//  1) لا تُسقِط الكتابة تقريرًا موجودًا في القائمة الحالية ومحتواه حي، إلا إذا حُذف في نفس الطلب
//     (مفتاح التقرير محذوف أو فارغ، أو مُدرج في قائمة المحذوفات المرسلة) — يمنع الكتابة فوقها بنسخة قديمة من جهاز/تبويب آخر.
//  2) لا تُدخل الكتابة في قائمة المستخدم تقريرًا محتواه لمستخدم آخر فقط — يمنع انتقال القوائم المشتركة القديمة لغير أصحابها.
// لا يُحذف أي محتوى؛ القائمة وحدها تُصحَّح قبل الحفظ.
async function guardPerformanceIndexRows(sb:any,s:any,moduleKey:string,rows:any[]){
  const user=String(s.user_id||''),out={kept:0,dropped:0};
  if(!user||!PRIVATE_PERFORMANCE_MODULES.has(String(moduleKey||'').toLowerCase()))return out;
  const isIndex=(k:string)=>/(^|_)perf_index_v1$/i.test(k);
  const reportKeyOf=(indexKey:string,e:any)=>String(e?.stateKey||'')||(indexKey.replace(/perf_index_v1$/i,'perf_report_v1_')+String(e?.id??'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,120));
  const parse=(v:any)=>{try{const x=JSON.parse(String(v??''));return Array.isArray(x)?x:null}catch(_){return null}};
  // ما يحذفه هذا الطلب صراحة
  const removedKeys=new Set<string>(),removedIds=new Set<string>();
  for(const r of rows){
    const k=String(r.state_key||'');
    if(/perf_report_v1_/i.test(k)&&(r.deleted_at||String(r.payload?.value??'')===''))removedKeys.add(k);
    if(/(performance|perf)_deleted_v1$/i.test(k)){for(const d of parse(r.payload?.value)||[]){const id=String(d?.id??d??'');if(id)removedIds.add(id);if(d?.stateKey)removedKeys.add(String(d.stateKey));}}
  }
  for(const row of rows){
    const indexKey=String(row.state_key||'');
    if(!isIndex(indexKey)||row.deleted_at||String(row.owner_key)!==user)continue;
    const list=parse(row.payload?.value);if(!list)continue;
    const cur=await sb.from('platform_module_state').select('payload').eq('school_id',s.school_id).eq('owner_key',user).eq('module_key',moduleKey).eq('state_key',indexKey).is('deleted_at',null).maybeSingle();
    if(cur.error)throw cur.error;
    const serverList=parse(cur.data?.payload?.value)||[];
    const clientIds=new Set(list.map((e:any)=>String(e?.id??'')));
    const missing=serverList.filter((e:any)=>{const id=String(e?.id??'');return id&&!clientIds.has(id)&&!removedIds.has(id)&&!removedKeys.has(reportKeyOf(indexKey,e));});
    const keys=[...new Set([...list,...missing].map((e:any)=>reportKeyOf(indexKey,e)).filter(Boolean))];
    if(!keys.length)continue;
    const owners=new Map<string,{mine:boolean,other:boolean,live:boolean}>();
    for(let i=0;i<keys.length;i+=200){
      const b=await sb.from('platform_module_state').select('state_key,owner_key,updated_by').eq('school_id',s.school_id).eq('module_key',moduleKey).in('state_key',keys.slice(i,i+200)).is('deleted_at',null).neq('payload->>value','');
      if(b.error)throw b.error;
      for(const x of b.data||[]){
        const author=String(x.owner_key)==='school'?String(x.updated_by||''):String(x.owner_key);
        const o=owners.get(String(x.state_key))||{mine:false,other:false,live:true};
        if(author===user)o.mine=true;else o.other=true;owners.set(String(x.state_key),o);
      }
    }
    // (2) إسقاط ما محتواه لمستخدم آخر فقط
    const cleaned=list.filter((e:any)=>{const o=owners.get(reportKeyOf(indexKey,e));const foreign=!!o&&o.other&&!o.mine;if(foreign)out.dropped++;return !foreign;});
    // (1) إبقاء ما سقط من القائمة ومحتواه حي ولصاحب القائمة
    const keep=missing.filter((e:any)=>{const o=owners.get(reportKeyOf(indexKey,e));return !!o&&o.mine;});
    out.kept+=keep.length;
    if(keep.length||cleaned.length!==list.length)row.payload={value:JSON.stringify(cleaned.concat(keep))};
  }
  return out;
}

// Compare-and-swap: concurrent tabs cannot silently replace a newer draft/submission/review.
async function writeWeeklyState(sb:any,row:any,previous:any){
  row={...row,payload:{...row.payload,revision:crypto.randomUUID()}};
  const conflict=()=>{const e:any=new Error('تغير السجل أثناء الحفظ؛ أعد تأكيد العملية دون إعادة رفع الملفات.');e.code='STATE_WEEKLY_CONCURRENT_UPDATE';return e;};
  if(!previous){const result=await sb.from('platform_module_state').insert(row);if(result.error){if(result.error.code==='23505')throw conflict();throw result.error;}return;}
  let q=sb.from('platform_module_state').update(row).eq('school_id',row.school_id).eq('owner_key',row.owner_key).eq('module_key',row.module_key).eq('state_key',row.state_key);
  const revision=previous.payload?.revision;
  q=revision?q.eq('payload->>revision',String(revision)):q.is('payload->>revision',null);
  if(!revision&&previous.updated_at)q=q.eq('updated_at',previous.updated_at);
  const result=await q.select('state_key');if(result.error)throw result.error;if(!result.data?.length)throw conflict();
}

Deno.serve(async(req)=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:cors});
  const supabaseUrl=Deno.env.get('SUPABASE_URL');
  const serviceRole=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!supabaseUrl||!serviceRole) return json({error:'إعدادات محرك الاستمرارية غير مكتملة',code:'STATE_ENV_MISSING'},500);
  const sb=createClient(supabaseUrl,serviceRole,{auth:{persistSession:false,autoRefreshToken:false}});
  const requestId=crypto.randomUUID();
  try{
    const raw=req.headers.get('x-platform-session')||'';
    if(!raw) return json({error:'جلسة المنصة مفقودة',code:'STATE_SESSION_MISSING',requestId},401);
    const hash=await sha256(raw), now=new Date().toISOString();
    const sessionLookup=await sb.from('platform_sessions').select('*').eq('session_token_hash',hash).eq('status','active').gt('expires_at',now).maybeSingle();
    if(sessionLookup.error) return json({error:'تعذر التحقق من جلسة المنصة',code:'STATE_SESSION_LOOKUP_FAILED',requestId},500);
    const s=sessionLookup.data;
    if(!s) return json({error:'انتهت جلسة المنصة',code:'STATE_SESSION_EXPIRED',requestId},401);
    await sb.from('platform_sessions').update({last_seen_at:now}).eq('id',s.id);

    const action=new URL(req.url).searchParams.get('action')||'';
    const body=req.method==='GET'?{}:await req.json().catch(()=>({}));
    const expectedSchoolId=String(body.expectedSchoolId||'').trim();
    if(expectedSchoolId && expectedSchoolId!==String(s.school_id||'')){
      return json({error:'جلسة السحابة لا تطابق المدرسة المفتوحة',code:'STATE_SCHOOL_CONTEXT_MISMATCH',requestId,sessionSchoolId:s.school_id,expectedSchoolId},409);
    }
    const sessionRole=String(s.role||'').toLowerCase();
    const isManager=managers.has(sessionRole)||managers.has(String(s.role||''));
    const isAgent=agents.has(sessionRole)||agents.has(String(s.role||''));
    const supervisorKey=isAgent?'agent':isManager?'manager':'';
    const isAdministrativeSupervisor=!!supervisorKey;
  // RL238: خطة جاهزية المدرسة عبر الخادم ومربوطة بمدرسة الجلسة فقط — بدل الكتابة المباشرة من المتصفح للجدول
  if(action==='readiness-load'||action==='readiness-save'){
    const ryear=Number(String(body.academicYear||'1448').replace(/\D/g,''))||1448;
    if(action==='readiness-load'){
      const rq=await sb.from('school_readiness_plans').select('id,readiness_data,updated_at').eq('school_id',s.school_id).eq('academic_year',ryear).eq('semester','first').maybeSingle();
      if(rq.error)throw rq.error;
      return json({ok:true,plan:rq.data||null,requestId});
    }
    const rdata=body.readinessData;
    if(!rdata||typeof rdata!=='object'||Array.isArray(rdata))return json({error:'بيانات الجاهزية غير صالحة',code:'READINESS_DATA_INVALID',requestId},400);
    if(JSON.stringify(rdata).length>4000000)return json({error:'حجم خطة الجاهزية أكبر من المسموح',code:'READINESS_TOO_LARGE',requestId},413);
    const rex=await sb.from('school_readiness_plans').select('id').eq('school_id',s.school_id).eq('academic_year',ryear).eq('semester','first').maybeSingle();
    if(rex.error)throw rex.error;
    const rrow:any={school_id:s.school_id,academic_year:ryear,semester:'first',status:'active',readiness_data:rdata,updated_at:now,updated_by:s.user_id};
    if(!rex.data)rrow.created_by=s.user_id;
    const rsave=await sb.from('school_readiness_plans').upsert(rrow,{onConflict:'school_id,academic_year,semester'}).select('id,updated_at').single();
    if(rsave.error)throw rsave.error;
    return json({ok:true,id:rsave.data.id,updated_at:rsave.data.updated_at,requestId});
  }
    const supervisorOwnsMembership=async(m:any)=>{
      if(!m||!isAdministrativeSupervisor)return false;
      const exact=String(m.supervisor_user_id||'').trim();
      if(exact)return exact===String(s.user_id||'');
      const mm=String(m.role_label||'').match(/^ADMIN_EMPLOYEE_SUPERVISOR:(manager|agent)$/i);
      const legacyRole=(mm?mm[1]:'manager').toLowerCase();
      if(legacyRole!==supervisorKey)return false;
      const sq=await sb.from('school_members').select('user_id').eq('school_id',s.school_id).eq('role',legacyRole).eq('status','active');
      if(sq.error)throw sq.error;
      const ids=[...new Set((sq.data||[]).map((x:any)=>String(x.user_id||'')).filter(Boolean))];
      if(ids.length!==1||ids[0]!==String(s.user_id||''))return false;
      if(m.id){const up=await sb.from('school_members').update({supervisor_user_id:s.user_id,updated_at:now}).eq('id',m.id).is('supervisor_user_id',null);if(up.error)throw up.error;}
      return true;
    };
    const moduleKey=safeKey(body.moduleKey||new URL(req.url).searchParams.get('moduleKey')||'',100);
    const scope=String(body.scope||'user')==='school'?'school':'user';
    const requestedOwnerKey=scope==='school'?'school':String(s.user_id||'');
    const ownerKey=requestedOwnerKey;
    if(!moduleKey&&action!=='health') return json({error:'moduleKey مطلوب',code:'STATE_MODULE_REQUIRED',requestId},400);
    if(isAgent&&['deputy_weekly_followup','weekly_teacher_work'].includes(moduleKey)){
      const mq=await sb.from('school_members').select('school_id,user_id,role,status').eq('school_id',s.school_id).eq('user_id',s.user_id);if(mq.error)throw mq.error;
      let allowed=hasActiveSchoolRole(mq.data||[],String(s.school_id),String(s.user_id),sessionRole);
      if(!allowed&&!hasAnySchoolMembership(mq.data||[],String(s.school_id),String(s.user_id))){
        const uq=await sb.from('users').select('id,school_id,role,status,active').eq('id',s.user_id).maybeSingle();if(uq.error)throw uq.error;
        const u=uq.data;allowed=!!u&&String(u.school_id)===String(s.school_id)&&canonicalSchoolRole(u.role)===canonicalSchoolRole(sessionRole)&&u.status==='active'&&u.active===true;
      }
      if(!allowed)return json({error:'عضوية حساب المسؤول في المدرسة غير مفعلة. يجب إعادة تفعيل الحساب من إدارة المستخدمين بواسطة المدير.',code:'MEMBERSHIP_ROLE_MISMATCH',requestId},403);
    }



    // The legacy mixed snapshot remains immutable. Project only attributable entries.
    if(moduleKey==='evaluation_operational_nafis_analyzer'){
      const sid=String(s.school_id), key='school_analyzer_workspace_v2', old='school_analyzer_workspace_v1';
      const deny=()=>json({error:'يلزم تحديث صفحة المحلل والتحقق من المدرسة',requestId},409);
      if(!isManager || scope!=='school'||String(body.expectedSchoolId||'')!==sid)return deny();
      if(action==='pull'){
        if(body.keys?.length!==1||body.keys[0]!==key)return deny();
        const q=await sb.from('platform_module_state').select('state_key,payload,deleted_at').eq('school_id',sid).eq('owner_key','school').eq('module_key',moduleKey).in('state_key',[key,old]);
        if(q.error)throw q.error;
        const row=q.data?.find((x:any)=>x.state_key===key)||q.data?.find((x:any)=>x.state_key===old);
        let items:any[]=[];
        if(row&&!row.deleted_at){
          const d=JSON.parse(row.payload.value);
          if(d.schoolId!==sid)return deny();
          let value=row.payload.value;
          if(row.state_key===old){
            const dir=await sb.from('schools').select('school_name,school_code').eq('id',sid).single();if(dir.error)throw dir.error;
            const code=String(dir.data.school_code||'').trim(),name=String(dir.data.school_name||'').trim();
            const uniq=code?await sb.from('schools').select('id').eq('school_code',code).limit(2):null;
            if(uniq?.error)throw uniq.error;
            const sameName=name?await sb.from('schools').select('id').eq('school_name',name).limit(2):null;
            if(sameName?.error)throw sameName.error;
            const matches=(sc:any)=>{const c=String(sc?.ministry||'').trim(),n=String(sc?.name||'').trim();
              if((c&&c!==code)||(n&&n!==name))return false;
              const ids=c?uniq?.data:n?sameName?.data:null;
              return ids?.length===1&&String(ids[0].id)===sid;
            };
            const select=(a:any,ok:(v:any)=>boolean)=>Array.isArray(a)?a.filter(x=>x&&ok(x)):[];
            value=JSON.stringify({schemaVersion:2,schoolId:sid,current:null,analyses:select(d.analyses,x=>matches(x)&&matches(x.acc?.school)),plans:select(d.plans,x=>matches(x.school)),nafs:select(d.nafs,x=>matches(x.school)&&Array.isArray(x.cards)&&x.cards.every((c:any)=>matches(c?.school)))});
          }
          items=[{owner_key:'school',state_key:key,payload:{value}}];
        }
        return json({ok:true,analyzerScope:2,schoolId:sid,items});
      }
      if(action!=='bulk-upsert'||body.items?.length!==1||body.items[0]?.key!==key||body.items[0].deleted)return deny();
      const d=JSON.parse(String(body.items[0]?.value||'null'));
      if(d?.schemaVersion!==2||d.schoolId!==sid||!['analyses','plans','nafs'].every(k=>Array.isArray(d[k])))return deny();
    }

    if(action==='health') return json({ok:true,version:'1.11.0-RL232-operational-plan-canonical-read',schoolId:s.school_id,userId:s.user_id,role:s.role});

    if(action==='recover-operational-plan'){
      if(!isAdministrativeSupervisor)return json({error:'استعادة الخطة تتطلب صلاحية مدير أو وكيل المدرسة',code:'STATE_OPERATIONAL_PLAN_SUPERVISOR_REQUIRED',requestId},403);
      const stateKey=safeKey(body.stateKey,220),expected=`operationalPlanIntegratedV14Annual:${s.school_id}`;
      if(stateKey!==expected)return json({error:'مفتاح الخطة لا يطابق المدرسة الحالية',code:'STATE_OPERATIONAL_PLAN_SCOPE_MISMATCH',requestId},409);
      const canonical=await sb.from('platform_module_state').select('*').eq('school_id',s.school_id).eq('owner_key','school').eq('module_key','interactive_operational_plan').eq('state_key',stateKey).is('deleted_at',null).maybeSingle();
      if(canonical.error)throw canonical.error;
      if(canonical.data)return json({ok:true,recovered:false,source:'canonical-school',stateKey,updatedAt:canonical.data.updated_at});
      const candidates=await sb.from('platform_module_state').select('*').eq('school_id',s.school_id).eq('state_key',stateKey).is('deleted_at',null).order('updated_at',{ascending:false}).limit(100);
      if(candidates.error)throw candidates.error;
      const scored=(candidates.data||[]).map((row:any)=>{
        let value:any={};try{value=JSON.parse(String(row?.payload?.value||'{}'))}catch(_){value={}}
        const arrays=['people','team','meetings','programs','difficulties','classStats','results','accountabilities','improvements','surveys','surveyImports'];
        const populated=arrays.reduce((sum,key)=>sum+(Array.isArray(value?.[key])?value[key].length:0),0);
        const fields=value?.fields&&typeof value.fields==='object'?Object.values(value.fields).filter(x=>String(x??'').trim()).length:0;
        return {row,score:populated*100+fields,valueChars:String(row?.payload?.value||'').length};
      }).sort((a:any,b:any)=>b.score-a.score||b.valueChars-a.valueChars||String(b.row.updated_at||'').localeCompare(String(a.row.updated_at||'')));
      const source=scored[0]?.row;
      if(!source)return json({ok:true,recovered:false,source:'none',stateKey});
      const up=await sb.from('platform_module_state').upsert({school_id:s.school_id,owner_key:'school',module_key:'interactive_operational_plan',state_key:stateKey,payload:source.payload,updated_by:s.user_id,updated_at:now,deleted_at:null},{onConflict:'school_id,owner_key,module_key,state_key'}).select('state_key,updated_at').single();
      if(up.error)throw up.error;
      return json({ok:true,recovered:true,sourceModule:source.module_key,sourceOwner:source.owner_key,stateKey,updatedAt:up.data?.updated_at});
    }

    if(action==='pull'){
      const keys=Array.isArray(body.keys)&&body.keys.length?body.keys.slice(0,500).map((x:unknown)=>safeKey(x,220)).filter(Boolean):[];
      let q=sb.from('platform_module_state').select('module_key,state_key,payload,deleted_at,updated_at,owner_key,updated_by').eq('school_id',s.school_id).eq('module_key',moduleKey).in('owner_key',[requestedOwnerKey,String(s.user_id||'')]).order('updated_at',{ascending:true}).limit(4000);
      if(keys.length)q=q.in('state_key',keys);
      const {data,error}=await q;if(error)throw error;
      // RL232: operational-plan state was historically written under several host module keys.
      // Preserve every legacy row, but read the newest school/user-scoped value across aliases.
      const OPERATIONAL_PLAN_MODULE_ALIASES=[
        'interactive_operational_plan',
        'school_command_center',
        'school_information_center',
        'administrative_employee_portal',
        'admin_employee_management',
        'school_readiness'
      ];
      const isOperationalPlanKey=(key:unknown)=>/^operationalPlan(?:Integrated|ResetBackup)V14/i.test(String(key||''));
      let pulled:any[]=[...(data||[])];
      if(OPERATIONAL_PLAN_MODULE_ALIASES.includes(moduleKey)){
        const requestedPlanKeys=keys.filter(isOperationalPlanKey);
        let pq=sb.from('platform_module_state')
          .select('module_key,state_key,payload,deleted_at,updated_at,owner_key,updated_by')
          .eq('school_id',s.school_id)
          .in('module_key',OPERATIONAL_PLAN_MODULE_ALIASES)
          .in('owner_key',[requestedOwnerKey,String(s.user_id||'')])
          .is('deleted_at',null)
          .order('updated_at',{ascending:true})
          .limit(500);
        pq=requestedPlanKeys.length?pq.in('state_key',requestedPlanKeys):pq.like('state_key','operationalPlan%');
        const extra=await pq;if(extra.error)throw extra.error;
        const newestByKey=new Map<string,any>();
        for(const row of extra.data||[]){
          if(String(row.owner_key)!==requestedOwnerKey||!isOperationalPlanKey(row.state_key))continue;
          const prior=newestByKey.get(String(row.state_key));
          if(!prior||new Date(String(row.updated_at||0)).getTime()>=new Date(String(prior.updated_at||0)).getTime()){
            newestByKey.set(String(row.state_key),row);
          }
        }
        pulled=pulled.filter((row:any)=>!isOperationalPlanKey(row.state_key));
        for(const row of newestByKey.values())pulled.push({...row,module_key:moduleKey});
      }
      const accepted:any[]=[];const legacy:any[]=[];
      // RL238: صف المستخدم الخاص (ولو محذوفًا) هو المرجع؛ لا يُكتب فوقه صف قديم من نطاق المدرسة ولا يُعاد المحذوف.
      const ownPrivate=new Set((pulled||[]).filter((r:any)=>String(r.owner_key)===String(s.user_id)).map((r:any)=>String(r.state_key)));
      for(const row of pulled){
        const priv=isPrivatePerformanceState(moduleKey,String(row.state_key||''));
        if(priv){
          if(String(row.owner_key)===String(s.user_id))accepted.push(row);
          else if(String(row.owner_key)==='school'&&String(row.updated_by||'')===String(s.user_id)&&!ownPrivate.has(String(row.state_key))){accepted.push({...row,owner_key:String(s.user_id)});legacy.push(row);}
        }else if(String(row.owner_key)===requestedOwnerKey)accepted.push(row);
      }
      // Safe legacy recovery: a school-scoped personal state is migrated only when updated_by proves the same current user.
      for(const row of legacy){
        const up={school_id:s.school_id,owner_key:String(s.user_id),module_key:moduleKey,state_key:row.state_key,payload:row.payload,updated_by:s.user_id,updated_at:row.updated_at||now,deleted_at:row.deleted_at||null};
        const r=await sb.from('platform_module_state').upsert(up,{onConflict:'school_id,owner_key,module_key,state_key'});if(r.error)console.warn('[platform-state][legacy-private-recovery]',r.error);
      }
      return json({items:accepted.map(({updated_by,...x}:any)=>x),scope,ownerKey:requestedOwnerKey,privateRecovered:legacy.length});
    }

    if(action==='pull-performance-archive'){
      const requestedTarget=String(body.ownerUserId||body.userId||'').trim();
      let archiveOwner=String(s.user_id||'');
      let archiveRole=String(s.role||'');
      let managerFollow=false;
      if(requestedTarget&&requestedTarget!==archiveOwner){
        if(!isManager&&!isAgent)return json({error:'قراءة أرشيف مستخدم آخر تتطلب صلاحية مدير المدرسة أو الوكيل',code:'STATE_PERFORMANCE_MANAGER_REQUIRED',requestId},403);
        // RL238: كانت المتابعة مقصورة على المدير والمعلمة، فتعرض صفحات الموجه والوكيل ورائد النشاط وغيرها أرشيف المدير نفسه،
        // ولا يرى الوكيل أرشيف المعلمين أصلًا. قراءة فقط ضمن نفس المدرسة:
        // المدير: أي عضو نشط له أرشيف أداء (عدا أدوار الإدارة العليا). الوكيل: المعلمون فقط (نفس قاعدة مكتبة الملفات).
        const membership=await sb.from('school_members').select('user_id,role,status').eq('school_id',s.school_id).eq('user_id',requestedTarget).eq('status','active');
        if(membership.error)throw membership.error;
        const followable=(membership.data||[]).find((m:any)=>{const mods=performanceModulesForRole(m.role);if(!mods.length||mods.includes('manager'))return false;return isManager||mods.includes('teacher');});
        if(!followable)return json({error:'المستخدم المحدد ليس عضوًا نشطًا في المدرسة الحالية',code:'STATE_PERFORMANCE_TARGET_NOT_IN_SCHOOL',requestId},403);
        archiveOwner=requestedTarget;
        archiveRole=String(followable.role||'teacher');
        managerFollow=true;
      }
      const modules=performanceModulesForRole(archiveRole);
      if(!modules.length)return json({items:[],scope:managerFollow?'manager-follow-performance':'user-performance',ownerKey:archiveOwner,role:archiveRole});
      const keys=Array.isArray(body.keys)&&body.keys.length?body.keys.slice(0,500).map((x:unknown)=>safeKey(x,220)).filter(Boolean):[];
      let query=sb.from('platform_module_state').select('module_key,state_key,payload,deleted_at,updated_at,owner_key,updated_by').eq('school_id',s.school_id).in('module_key',modules).in('owner_key',[archiveOwner,'school']).is('deleted_at',null).order('updated_at',{ascending:false}).limit(5000);
      if(keys.length)query=query.in('state_key',keys);
      const q=await query;
      if(q.error)throw q.error;
      const accepted:any[]=[];const legacy:any[]=[];
      // RL238: النسخة الخاصة بالمستخدم هي المرجع دائمًا. كان الاسترجاع من الصفوف القديمة (owner=school) يكتب فوق
      // نسخة المستخدم الأحدث، ويعيد تقريرًا حذفه المستخدم (deleted_at) إلى الظهور. الآن: لا يُستخدم الصف القديم
      // إلا إذا لم يوجد للمستخدم صف بنفس المفتاح إطلاقًا (ولو محذوفًا)، ولا كتابة أثناء المتابعة (قراءة فقط).
      const ownSig=new Set<string>();
      {
        let oq=sb.from('platform_module_state').select('module_key,state_key').eq('school_id',s.school_id).in('module_key',modules).eq('owner_key',archiveOwner).limit(5000);
        if(keys.length)oq=oq.in('state_key',keys);
        const o=await oq;if(o.error)throw o.error;
        for(const r of o.data||[])ownSig.add(String(r.module_key)+'|'+String(r.state_key));
      }
      for(const row of q.data||[]){
        if(!isPrivatePerformanceState(String(row.module_key||''),String(row.state_key||'')))continue;
        if(String(row.owner_key)===archiveOwner)accepted.push(row);
        else if(String(row.owner_key)==='school'&&String(row.updated_by||'')===archiveOwner&&!ownSig.has(String(row.module_key)+'|'+String(row.state_key))){accepted.push({...row,owner_key:archiveOwner});if(!managerFollow)legacy.push(row);}
      }
      for(const row of legacy){
        const up={school_id:s.school_id,owner_key:archiveOwner,module_key:row.module_key,state_key:row.state_key,payload:row.payload,updated_by:archiveOwner,updated_at:row.updated_at||now,deleted_at:null};
        const r=await sb.from('platform_module_state').upsert(up,{onConflict:'school_id,owner_key,module_key,state_key'});if(r.error)console.warn('[platform-state][performance-recovery]',r.error);
      }
      return json({items:accepted.map(({updated_by,...x}:any)=>x),scope:managerFollow?'manager-follow-performance':'user-performance',ownerKey:archiveOwner,role:archiveRole,modules,recovered:legacy.length,readOnly:managerFollow});
    }

    if(action==='pull-school-users'){
      if(!isManager && !(['admin_performance','admin_employee_records'].includes(moduleKey)&&isAgent) && !(moduleKey==='weekly_teacher_work'&&isAgent)) return json({error:'هذه القراءة تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(!schoolAggregateModules.has(moduleKey)) return json({error:'هذا المصدر غير متاح للتجميع المدرسي',code:'STATE_AGGREGATE_MODULE_FORBIDDEN',requestId},403);
      const keys=Array.isArray(body.keys)?body.keys.slice(0,50).map((x:unknown)=>safeKey(x,220)).filter(Boolean):[];
      let allowedOwners:string[]|null=null;
      if(['admin_performance','admin_employee_records'].includes(moduleKey)&&isAdministrativeSupervisor){
        const {data:members,error:memberError}=await sb.from('school_members').select('id,user_id,role_label,status,supervisor_user_id').eq('school_id',s.school_id).in('role',['administrative_employee','admin_employee']).neq('status','deleted');if(memberError)throw memberError;
        const owned:any[]=[];for(const m of members||[])if(await supervisorOwnsMembership(m))owned.push(m);
        allowedOwners=owned.map((m:any)=>String(m.user_id||'')).filter(Boolean);
        if(!allowedOwners.length)return json({items:[],scope:'school-users',schoolId:s.school_id,supervisor:supervisorKey});
      }
      let q=sb.from('platform_module_state').select('module_key,state_key,payload,deleted_at,updated_at,owner_key').eq('school_id',s.school_id).eq('module_key',moduleKey).neq('owner_key','school').order('updated_at',{ascending:true}).limit(5000);
      if(allowedOwners)q=q.in('owner_key',allowedOwners);if(keys.length)q=q.in('state_key',keys);
      const {data,error}=await q;if(error)throw error;
      let result:any[]=data||[];
      if(moduleKey==='weekly_teacher_work'){
        // Legacy evidence drafts did not carry reviewer/school metadata. Resolve
        // read-only using a non-deleted plan/submission for exactly owner + week.
        // Never infer a reviewer from the current week or from a display name.
        const anchors=new Map<string,Set<string>>();
        for(const row of result){
          if(row.deleted_at)continue;
          const key=String(row.state_key||'');
          if(key!=='weekly_active_plan_v1'&&!key.startsWith('weekly_reopened_plan_v1:')&&!key.startsWith('weekly_submission_v1:'))continue;
          try{const p=JSON.parse(String(row.payload?.value||'{}')),rid=String(p.reviewer_id||''),week=String(p.week_id||'');
            if(!rid||!week||(p.school_id&&String(p.school_id)!==String(s.school_id)))continue;
            const k=JSON.stringify([String(row.owner_key),week]);const ids=anchors.get(k)||new Set<string>();ids.add(rid);anchors.set(k,ids);
          }catch(_){}
        }
        result=result.flatMap((row:any)=>{
          if(row.deleted_at)return [];
          try{
            const payload=JSON.parse(String(row?.payload?.value||'{}'));
            if(payload.school_id&&String(payload.school_id)!==String(s.school_id))return [];
            if(payload.teacher_id&&String(payload.teacher_id)!==String(row.owner_key))return [];
            let rid=String(payload.reviewer_id||'').trim();
            if(!rid&&String(row.state_key||'').startsWith('weekly_evidence_draft_v1:')){
              const ids=anchors.get(JSON.stringify([String(row.owner_key),String(payload.week_id||'')]));
              if(ids?.size===1)rid=Array.from(ids)[0];
            }
            if(rid!==String(s.user_id||''))return [];
            return [{...row,payload:{...row.payload,value:JSON.stringify({...payload,school_id:s.school_id,teacher_id:String(row.owner_key),reviewer_id:rid})}}];
          }catch(_){return [];}
        });
      }
      return json({items:result,scope:'school-users',schoolId:s.school_id,reviewerId:moduleKey==='weekly_teacher_work'?String(s.user_id||''):undefined,supervisor:['admin_performance','admin_employee_records'].includes(moduleKey)?supervisorKey:undefined});
    }

    if(action==='reset-weekly-context'){
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر التهيئة الأسبوعية غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const mode=String(body.mode||'teacher').toLowerCase(),weekId=String(body.weekId||'').trim();
      const supervisorReset=mode==='supervisor';
      if(supervisorReset&&!isManager&&!isAgent)return json({error:'تهيئة متابعة المدرسة تتطلب صلاحية المدير أو الوكيل',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      const resetGeneration=crypto.randomUUID(),markerPayload=(owner:string)=>JSON.stringify({schema:'weekly_reset_marker_v1',school_id:s.school_id,owner_user_id:owner,week_id:weekId||null,mode:supervisorReset?'supervisor':'teacher',reset_at:now,reset_generation:resetGeneration,reset_by:String(s.user_id||''),reviewer_id:supervisorReset?String(s.user_id||''):''});
      let owners:string[]=[];
      if(supervisorReset){
        const members=await sb.from('school_members').select('user_id,role,status').eq('school_id',s.school_id).neq('status','deleted');
        if(members.error)throw members.error;
        owners=[...new Set((members.data||[]).filter((m:any)=>['teacher','performance','معلم','معلمة'].includes(String(m.role||'').toLowerCase())).map((m:any)=>String(m.user_id||'')).filter(Boolean))];
      }else owners=[String(s.user_id||'')];
      const existing=owners.length?await sb.from('platform_module_state').select('owner_key,state_key,payload,updated_at,deleted_at').eq('school_id',s.school_id).eq('module_key','weekly_teacher_work').in('owner_key',owners):{data:[],error:null};
      if(existing.error)throw existing.error;
      const rows:any[]=[];
      for(const row of (existing.data||[])){
        const key=String(row.state_key||'');
        const isExecution=key==='weekly_active_plan_v1'||key.startsWith('weekly_reopened_plan_v1:')||key.startsWith('weekly_submission_v1:')||key.startsWith('weekly_evidence_draft_v1:');
        if(!isExecution)continue;
        if(supervisorReset){
          let payload:any={};try{payload=JSON.parse(String(row.payload?.value||'{}'))}catch(_){}
          if(payload.reviewer_id&&String(payload.reviewer_id)!==String(s.user_id||''))continue;
        }
        rows.push({school_id:s.school_id,owner_key:String(row.owner_key),module_key:'weekly_teacher_work',state_key:key,payload:row.payload||null,updated_by:s.user_id,updated_at:now,deleted_at:now});
      }
      for(const owner of owners)rows.push({school_id:s.school_id,owner_key:owner,module_key:'weekly_teacher_work',state_key:'weekly_reset_marker_v1',payload:{value:markerPayload(owner)},updated_by:s.user_id,updated_at:now,deleted_at:null});
      if(rows.length){const up=await sb.from('platform_module_state').upsert(rows,{onConflict:'school_id,owner_key,module_key,state_key'});if(up.error)throw up.error;}
      if(supervisorReset){
        await sb.from('platform_notifications').update({read_at:now}).eq('school_id',s.school_id).eq('recipient_user_id',String(s.user_id||'')).is('read_at',null).ilike('action_url','%deputy_weekly_teacher_followup%');
        if(owners.length)await sb.from('platform_notifications').update({read_at:now}).eq('school_id',s.school_id).in('recipient_user_id',owners).is('read_at',null).ilike('action_url','%teacher_weekly_tasks%');
      }else await sb.from('platform_notifications').update({read_at:now}).eq('school_id',s.school_id).eq('recipient_user_id',String(s.user_id||'')).is('read_at',null).ilike('action_url','%teacher_weekly_tasks%');
      return json({ok:true,mode:supervisorReset?'supervisor':'teacher',resetAt:now,resetGeneration,owners:owners.length,archivedStates:rows.filter((r:any)=>r.deleted_at).length});
    }


    if(action==='weekly-plan-history'){
      if(!['teacher','performance','معلم','معلمة'].includes(sessionRole))return json({error:'هذا العرض مخصص لحساب المعلم',code:'STATE_TEACHER_REQUIRED',requestId},403);
      const planRow=await sb.from('platform_module_state').select('state_key,payload,deleted_at,updated_at').eq('school_id',s.school_id).eq('owner_key',String(s.user_id)).eq('module_key','weekly_teacher_work').eq('state_key','weekly_active_plan_v1').maybeSingle();
      if(planRow.error)throw planRow.error;
      const reopenedRows=await sb.from('platform_module_state').select('state_key,payload,updated_at').eq('school_id',s.school_id).eq('owner_key',String(s.user_id)).eq('module_key','weekly_teacher_work').like('state_key','weekly_reopened_plan_v1:%').is('deleted_at',null);
      if(reopenedRows.error)throw reopenedRows.error;
      const reopenedPlans=(reopenedRows.data||[]).flatMap((row:any)=>{try{const p=JSON.parse(String(row.payload?.value||'{}'));if(p.reopen_only!==true||p.school_id!==s.school_id||String(p.teacher_id)!==String(s.user_id)||row.state_key!==reopenedWeekKey(String(p.week_id||'')))return [];const effective=selectTeacherWeekPlanRows([row,...(planRow.data?[planRow.data]:[])],String(s.school_id),String(s.user_id),String(p.week_id));return effective?[{...JSON.parse(String(effective.payload?.value||'{}')),reopen_only:true}]:[]}catch(_){return []}});
      if(!planRow.data||planRow.data.deleted_at)return json({ok:true,weeks:[],reopenedPlans,reason:'NO_PUBLISHED_PLAN'});
      let plan:any={};try{plan=JSON.parse(String(planRow.data.payload?.value||'{}'))}catch(_){return json({error:'خطة الأسبوع غير صالحة',code:'STATE_WEEK_PLAN_INVALID',requestId},409)}
      const periods=await sb.from('platform_module_state').select('payload,updated_at').eq('school_id',s.school_id).eq('owner_key','school').eq('module_key','deputy_weekly_followup').like('state_key','record_v1:weekly_followup_period:%').is('deleted_at',null).order('updated_at',{ascending:false}).limit(20);
      if(periods.error)throw periods.error;
      const digits=(v:any)=>String(v??'').replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
      const year=(v:any)=>digits(v).match(/\d{4}/)?.[0]||'';
      const term=(v:any)=>{const x=String(v||'');return /الأول|الاول|semester_1/.test(x)?'1':/الثاني|semester_2/.test(x)?'2':/الثالث|semester_3/.test(x)?'3':x.trim()};
      const number=(v:any)=>Number(digits(v).match(/\d+/)?.[0]||0),seen=new Set<number>(),weeks:any[]=[];
      for(const row of periods.data||[]){let data:any={};try{data=JSON.parse(String(row.payload?.value||'{}'))?.data||{}}catch(_){continue;}
        for(const w of Array.isArray(data.weeks)?data.weeks:[]){const n=number(w.number);if(!n||n>=number(plan.week_number)||seen.has(n)||year(w.year)!==year(plan.year)||term(w.term)!==term(plan.term))continue;seen.add(n);
          weeks.push({id:String(w.id),number:w.number,year:w.year,term:w.term,start:w.start,end:w.end,status:'مؤرشف',execution_state:'history',history_only:true,source_status:String(w.status||''),source_confirmed_at:String(w.execution_confirmed_at||''),school_id:s.school_id,teacher_id:String(s.user_id)});
        }
      }
      return json({ok:true,weeks:weeks.sort((a,b)=>number(a.number)-number(b.number)),activeWeekId:plan.week_id,reopenedPlans,readOnly:true});
    }

    if(action==='publish-weekly-plan'){
      if(!isManager&&!isAgent)return json({error:'هذه العملية تتطلب صلاحية المدير أو الوكيل',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر خطة الأسبوع غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||'').trim();
      if(!targetUserId)return json({error:'معرف المعلم مطلوب',code:'STATE_TARGET_USER_REQUIRED',requestId},400);
      const membership=await sb.from('school_members').select('id,user_id,role,status').eq('school_id',s.school_id).eq('user_id',targetUserId).neq('status','deleted').maybeSingle();
      if(membership.error)throw membership.error;
      if(!membership.data)return json({error:'المعلم غير مرتبط بالمدرسة الحالية',code:'STATE_TARGET_NOT_SCHOOL_MEMBER',requestId},403);
      const role=String(membership.data.role||'').toLowerCase();
      if(!['teacher','performance','معلم','معلمة'].includes(role))return json({error:'المستخدم المستهدف ليس معلمًا',code:'STATE_TARGET_NOT_TEACHER',requestId},403);
      const payload=body.payload&&typeof body.payload==='object'?body.payload:{};
      if(!payload.week_id||!payload.execution_confirmed_at)return json({error:'لا يمكن نشر أسبوع غير مؤكد للتنفيذ',code:'STATE_WEEK_NOT_CONFIRMED',requestId},400);
      payload.school_id=s.school_id;payload.teacher_id=targetUserId;payload.reviewer_id=String(s.user_id||'');payload.reviewer_role=isAgent?'agent':'manager';payload.published_at=now;
      const reopening=payload.reopen_only===true;let previousGrantRow:any=null;
      if(reopening){
        const previousGrant=await sb.from('platform_module_state').select('payload,deleted_at,updated_at').eq('school_id',s.school_id).eq('owner_key',targetUserId).eq('module_key','weekly_teacher_work').eq('state_key',reopenedWeekKey(String(payload.week_id))).maybeSingle();if(previousGrant.error)throw previousGrant.error;previousGrantRow=previousGrant.data;
        if(String(membership.data.status||'').toLowerCase()!=='active')return json({error:'حساب المعلم غير مفعل',code:'STATE_TARGET_INACTIVE',requestId},403);
        if(payload.execution_state!=='in_progress'||['مغلق','مؤرشف','إجازة','اختبارات'].includes(String(payload.status||'')))return json({error:'حالة إعادة الفتح غير صالحة',code:'STATE_WEEK_REOPEN_INVALID',requestId},409);
        if(String(payload.week_id).length>180)return json({error:'معرف الأسبوع غير صالح',code:'STATE_WEEK_REOPEN_INVALID',requestId},400);
        const prior=await readTeacherWeekPlan(sb,String(s.school_id),targetUserId,String(payload.week_id));if(prior.error)throw prior.error;
        let before:any={};try{before=JSON.parse(String(prior.data?.payload?.value||'{}'))}catch(_){return json({error:'تعذر قراءة الخطة السابقة؛ لم تستبدل',code:'STATE_WEEK_PLAN_INVALID',requestId},409)}
        if(before.reviewer_id&&String(before.reviewer_id)!==String(s.user_id))return json({error:'هذا الأسبوع يتبع مسؤولاً آخر',code:'STATE_WEEK_REVIEWER_MISMATCH',requestId},403);
        payload.closed_at='';payload.reopened_at=before.reopen_only&&before.execution_state==='in_progress'?(before.reopened_at||now):now;
        payload.reopened_by=String(s.user_id);payload.reopening_history=[...(Array.isArray(before.reopening_history)?before.reopening_history:[]),...(!before.reopen_only||before.execution_state!=='in_progress'?[{opened_at:now,opened_by:String(s.user_id),previous_closed_at:before.closed_at||''}]:[])];
      }
      const planStateKey=reopening?reopenedWeekKey(String(payload.week_id)):'weekly_active_plan_v1';
      const value=JSON.stringify(payload);if(value.length>MAX_TOTAL_CHARS)return json({error:'حجم خطة الأسبوع كبير جدًا',code:'STATE_PAYLOAD_TOO_LARGE',requestId},413);
      const planRecord={school_id:s.school_id,owner_key:targetUserId,module_key:'weekly_teacher_work',state_key:planStateKey,payload:{value},updated_by:s.user_id,updated_at:now,deleted_at:null};
      if(reopening){
        await writeWeeklyState(sb,planRecord,previousGrantRow);
      }else{const up=await sb.from('platform_module_state').upsert(planRecord,{onConflict:'school_id,owner_key,module_key,state_key'});if(up.error)throw up.error;}
      return json({ok:true,ownerKey:targetUserId,stateKey:planStateKey,weekId:payload.week_id,reviewerId:String(s.user_id||'')});
    }


    if(action==='close-weekly-plan'){
      if(!isManager&&!isAgent)return json({error:'هذه العملية تتطلب صلاحية المدير أو الوكيل',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر خطة الأسبوع غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||'').trim(),weekId=String(body.weekId||'').trim();
      if(!targetUserId||!weekId)return json({error:'معرف المعلم والأسبوع مطلوبان',code:'STATE_WEEK_CLOSE_INPUT_REQUIRED',requestId},400);
      const existing=await readTeacherWeekPlan(sb,String(s.school_id),targetUserId,weekId);
      if(existing.error)throw existing.error;
      if(!existing.data||existing.data.deleted_at)return json({error:'لا توجد خطة أسبوع منشورة لهذا المعلم',code:'STATE_WEEK_PLAN_NOT_FOUND',requestId},404);
      let payload:any={};try{payload=JSON.parse(String(existing.data.payload?.value||'{}'))}catch(_){return json({error:'بيانات خطة الأسبوع تالفة',code:'STATE_WEEK_PLAN_INVALID',requestId},409)}
      if(String(payload.week_id||'')!==weekId)return json({error:'الخطة المنشورة الحالية تخص أسبوعًا آخر',code:'STATE_WEEK_PLAN_MISMATCH',requestId},409);
      if(String(payload.reviewer_id||'')!==String(s.user_id||''))return json({error:'لا يمكن إغلاق أسبوع يتبع مسؤولاً آخر',code:'STATE_WEEK_REVIEWER_MISMATCH',requestId},403);
      payload.status='مغلق';payload.execution_state='closed';payload.closed_at=payload.closed_at||now;payload.updated_at=now;
      await writeWeeklyState(sb,{school_id:s.school_id,owner_key:targetUserId,module_key:'weekly_teacher_work',state_key:existing.data.state_key,payload:{value:JSON.stringify(payload)},updated_by:s.user_id,updated_at:now,deleted_at:null},existing.data);
      return json({ok:true,ownerKey:targetUserId,weekId,closedAt:payload.closed_at});
    }

    if(action==='save-weekly-evidence-draft'){
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر الشاهد غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const teacherId=String(s.user_id||'').trim(),incoming=body.payload&&typeof body.payload==='object'?body.payload:{},weekId=String(incoming.week_id||'').trim(),itemKey=safeKey(incoming.item_key,180);
      if(!teacherId||!weekId||!itemKey)return json({error:'بيانات ربط الشاهد غير مكتملة',code:'STATE_WEEKLY_EVIDENCE_INPUT_REQUIRED',requestId},400);
      const planRow=await readTeacherWeekPlan(sb,String(s.school_id),teacherId,weekId);
      if(planRow.error)throw planRow.error;
      if(!planRow.data||planRow.data.deleted_at)return json({error:'لا توجد خطة أسبوع مؤكدة ومنشورة لك',code:'STATE_WEEK_PLAN_NOT_FOUND',requestId},409);
      let plan:any={};try{plan=JSON.parse(String(planRow.data.payload?.value||'{}'))}catch(_){return json({error:'بيانات خطة الأسبوع تالفة',code:'STATE_WEEK_PLAN_INVALID',requestId},409)}
      if(String(plan.week_id||'')!==weekId)return json({error:'الشاهد لا يطابق الأسبوع المؤكد حاليًا',code:'STATE_WEEK_EVIDENCE_WEEK_MISMATCH',requestId},409);
      if(String(plan.execution_state||'')!=='in_progress'||['مغلق','مؤرشف','إجازة'].includes(String(plan.status||'')))return json({error:'تم إغلاق هذا الأسبوع ولا يمكن رفع شاهد جديد',code:'STATE_WEEK_CLOSED',requestId},409);
      const ids=[...new Set((Array.isArray(incoming.cloud_file_ids)?incoming.cloud_file_ids:[]).map((x:unknown)=>String(x||'').trim()).filter(Boolean))].slice(0,10);
      if(!ids.length)return json({error:'معرف الملف السحابي مطلوب',code:'STATE_WEEKLY_EVIDENCE_FILE_REQUIRED',requestId},400);
      const files=await sb.from('platform_files').select('id,display_name,original_name,mime_type,file_size,owner_user_id,uploaded_by,ownership_scope').eq('school_id',s.school_id).in('id',ids).eq('status','active').is('deleted_at',null);
      if(files.error)throw files.error;
      const ownedFiles=(files.data||[]).filter((x:any)=>String(x.owner_user_id||x.uploaded_by||'')===teacherId);
      if(ownedFiles.length!==ids.length)return json({error:'تعذر التحقق من ملكية الشاهد',code:'STATE_WEEKLY_EVIDENCE_VERIFICATION_FAILED',requestId},403);
      const stateKey='weekly_evidence_draft_v1:'+weekId+':'+teacherId;
      const existing=await sb.from('platform_module_state').select('payload,deleted_at,updated_at').eq('school_id',s.school_id).eq('owner_key',teacherId).eq('module_key','weekly_teacher_work').eq('state_key',stateKey).maybeSingle();
      if(existing.error)throw existing.error;
      let draft:any={week_id:weekId,teacher_id:teacherId,items:{}};if(existing.data&&!existing.data.deleted_at){try{draft=JSON.parse(String(existing.data.payload?.value||'{}'))||draft}catch(_){}}
      const previous=draft.items&&typeof draft.items==='object'?draft.items[itemKey]:null;
      if(previous&&Array.isArray(previous.cloud_file_ids)&&previous.cloud_file_ids.length===ids.length&&ids.every((id:string)=>previous.cloud_file_ids.includes(id))){
        return json({ok:true,idempotent:true,stateKey,weekId,itemKey,cloud_file_ids:ids});
      }
      if(previous&&Array.isArray(previous.cloud_file_ids)&&previous.cloud_file_ids.length){
        const submissionKey='weekly_submission_v1:'+weekId+':'+teacherId;
        const submissionRow=await sb.from('platform_module_state').select('payload,deleted_at,updated_at').eq('school_id',s.school_id).eq('owner_key',teacherId).eq('module_key','weekly_teacher_work').eq('state_key',submissionKey).maybeSingle();
        if(submissionRow.error)throw submissionRow.error;
        let reviewStatus='',reviewedAt='';if(submissionRow.data&&!submissionRow.data.deleted_at){try{const submission=JSON.parse(String(submissionRow.data.payload?.value||'{}'));reviewStatus=String(submission.items?.[itemKey]?.review_status||'');reviewedAt=String(submission.items?.[itemKey]?.reviewed_at||'')}catch(_){}}
        const previousSavedAt=String(previous.cloud_synced_at||previous.updated_at||'');
        if(submissionRow.data&&!submissionRow.data.deleted_at&&(!['returned','rejected'].includes(reviewStatus)||(reviewedAt&&previousSavedAt&&previousSavedAt>reviewedAt)))return json({error:'يوجد شاهد محفوظ لهذه المهمة؛ لا يسمح برفع بديل إلا بعد إعادته أو رفضه من المسؤول',code:'STATE_WEEKLY_EVIDENCE_ALREADY_LOCKED',requestId},409);
      }
      draft.items=draft.items&&typeof draft.items==='object'?draft.items:{};const primary:any=ownedFiles[0]||{};
      draft.items[itemKey]={...(draft.items[itemKey]||{}),evidence_history:[...(previous?.evidence_history||[]),...(previous?[{...previous,evidence_history:undefined}]:[])],cloud_file_ids:ids,file_name:String(incoming.file_name||primary.display_name||primary.original_name||''),file_type:String(incoming.file_type||primary.mime_type||''),file_size:Number(incoming.file_size||primary.file_size||0),cloud_synced_at:now,review_status:'',review_reason:'',updated_at:now};draft.week_id=weekId;draft.teacher_id=teacherId;draft.school_id=s.school_id;draft.reviewer_id=String(plan.reviewer_id||'');draft.reviewer_email=String(plan.reviewer_email||'');draft.teacher_email=String(plan.teacher_email||'');draft.updated_at=now;
      const value=JSON.stringify(draft);if(value.length>MAX_TOTAL_CHARS)return json({error:'حجم مسودة الشواهد كبير جدًا',code:'STATE_PAYLOAD_TOO_LARGE',requestId},413);
      await writeWeeklyState(sb,{school_id:s.school_id,owner_key:teacherId,module_key:'weekly_teacher_work',state_key:stateKey,payload:{value},updated_by:teacherId,updated_at:now,deleted_at:null},existing.data);
      return json({ok:true,stateKey,weekId,itemKey,cloud_file_ids:ids});
    }

    if(action==='submit-weekly-submission'){
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر التسليم غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const payload=body.payload&&typeof body.payload==='object'?body.payload:{};
      const teacherId=String(s.user_id||'').trim(),weekId=String(payload.week_id||'').trim();
      if(!teacherId||!weekId)return json({error:'تعذر تحديد المعلم أو الأسبوع',code:'STATE_WEEKLY_SUBMISSION_INPUT_REQUIRED',requestId},400);
      const planRow=await readTeacherWeekPlan(sb,String(s.school_id),teacherId,weekId);
      if(planRow.error)throw planRow.error;
      if(!planRow.data||planRow.data.deleted_at)return json({error:'لا توجد خطة أسبوع مؤكدة ومنشورة لك',code:'STATE_WEEK_PLAN_NOT_FOUND',requestId},409);
      let plan:any={};try{plan=JSON.parse(String(planRow.data.payload?.value||'{}'))}catch(_){return json({error:'بيانات خطة الأسبوع تالفة',code:'STATE_WEEK_PLAN_INVALID',requestId},409)}
      if(String(plan.week_id||'')!==weekId)return json({error:'التنفيذ المرسل لا يطابق الأسبوع المؤكد حاليًا',code:'STATE_WEEK_SUBMISSION_WEEK_MISMATCH',requestId},409);
      if(String(plan.execution_state||'')!=='in_progress'||['مغلق','مؤرشف','إجازة'].includes(String(plan.status||'')))return json({error:'تم إغلاق هذا الأسبوع ولا يمكن رفع أو إرسال شواهد جديدة له',code:'STATE_WEEK_CLOSED',requestId},409);
      const reviewerId=String(plan.reviewer_id||'').trim();
      if(!reviewerId)return json({error:'لم يتم تحديد مسؤول مراجعة الأسبوع',code:'STATE_WEEK_REVIEWER_REQUIRED',requestId},409);
      payload.school_id=s.school_id;payload.teacher_id=teacherId;payload.reviewer_id=reviewerId;payload.reviewer_email=String(plan.reviewer_email||payload.reviewer_email||'');payload.reviewer_role=String(plan.reviewer_role||payload.reviewer_role||'agent');payload.reviewer_name=String(plan.reviewer_name||payload.reviewer_name||'');payload.delivery_status='delivered';payload.delivered_at=payload.delivered_at||now;payload.updated_at=now;
      const submissionItems=payload.items&&typeof payload.items==='object'?payload.items:{};
      const allEvidenceIds:string[]=[];const missingRequired:string[]=[];
      for(const [itemKey,itemValue] of Object.entries(submissionItems)){
       const item:any=itemValue&&typeof itemValue==='object'?itemValue:{};const ids=[...new Set((Array.isArray(item.cloud_file_ids)?item.cloud_file_ids:[]).map((x:unknown)=>String(x||'').trim()).filter(Boolean))].slice(0,10);item.cloud_file_ids=ids;allEvidenceIds.push(...ids);
       const completed=['تم التنفيذ','مكتمل','مكلف وتم التنفيذ'].includes(String(item.status||''));const hasText=!!String(item.evidence_value||'').trim();if(item.evidence_required===true&&completed&&!ids.length&&!hasText)missingRequired.push(String(item.title||itemKey));
      }
      if(missingRequired.length)return json({error:'الشاهد المطلوب غير مرفق لـ: '+missingRequired.join('، '),code:'STATE_WEEKLY_REQUIRED_EVIDENCE_MISSING',requestId},409);
      const uniqueEvidenceIds=[...new Set(allEvidenceIds)];
      if(uniqueEvidenceIds.length){const evidenceRows=await sb.from('platform_files').select('id,owner_user_id,uploaded_by').eq('school_id',s.school_id).in('id',uniqueEvidenceIds).eq('status','active').is('deleted_at',null);if(evidenceRows.error)throw evidenceRows.error;const verified=new Set((evidenceRows.data||[]).filter((x:any)=>String(x.owner_user_id||x.uploaded_by||'')===teacherId).map((x:any)=>String(x.id)));if(verified.size!==uniqueEvidenceIds.length)return json({error:'تعذر التحقق من ملكية أحد الشواهد قبل التسليم',code:'STATE_WEEKLY_EVIDENCE_VERIFICATION_FAILED',requestId},403)}
      payload.items=submissionItems;payload.evidence_count=uniqueEvidenceIds.length;payload.evidence_verified_at=now;
      const stateKey='weekly_submission_v1:'+weekId+':'+teacherId;
      const previousRow=await sb.from('platform_module_state').select('payload,deleted_at,updated_at').eq('school_id',s.school_id).eq('owner_key',teacherId).eq('module_key','weekly_teacher_work').eq('state_key',stateKey).maybeSingle();
      if(previousRow.error)throw previousRow.error;
      const receipt=await sha256(JSON.stringify({schoolId:s.school_id,teacherId,weekId,reviewerId,submittedAt:payload.submitted_at,items:payload.items}));
      payload.submission_receipt=receipt;
      if(previousRow.data&&!previousRow.data.deleted_at){
        let previous:any={};try{previous=JSON.parse(String(previousRow.data.payload?.value||'{}'))}catch(_){return json({error:'تعذر قراءة التسليم السابق؛ لم يستبدل',code:'STATE_WEEKLY_PREVIOUS_INVALID',requestId},409)}
        if(previous.submission_receipt===receipt&&previous.delivery_status==='delivered')return json({ok:true,idempotent:true,teacher_id:teacherId,stateKey,weekId,reviewerId,receipt});
        payload.submission_history=[...(previous.submission_history||[]),{...previous,submission_history:undefined}];
        for(const [key,item] of Object.entries(payload.items||{})){
          const prior=previous.items?.[key];const next:any=item;
          if(prior&&['approved','returned','rejected'].includes(String(prior.review_status||''))&&JSON.stringify(prior.cloud_file_ids||[])===JSON.stringify(next.cloud_file_ids||[])&&String(prior.evidence_value||'')===String(next.evidence_value||'')){
            next.review_status=prior.review_status;next.reviewed_at=prior.reviewed_at;next.reviewed_by=prior.reviewed_by;next.review_reason=prior.review_reason;
          }else{next.review_status='';next.reviewed_at='';next.reviewed_by='';next.review_reason='';}
        }
      }else{for(const item of Object.values(payload.items||{})){const next:any=item;next.review_status='';next.reviewed_at='';next.reviewed_by='';next.review_reason='';}}
      const value=JSON.stringify(payload);if(value.length>MAX_TOTAL_CHARS)return json({error:'حجم التسليم كبير جدًا',code:'STATE_PAYLOAD_TOO_LARGE',requestId},413);
      await writeWeeklyState(sb,{school_id:s.school_id,owner_key:teacherId,module_key:'weekly_teacher_work',state_key:stateKey,payload:{value},updated_by:teacherId,updated_at:now,deleted_at:null},previousRow.data);
      return json({ok:true,teacher_id:teacherId,stateKey,weekId,reviewerId,receipt});
    }

    if(action==='review-weekly-submission'){
      if(!isManager&&!isAgent)return json({error:'هذه العملية تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(moduleKey!=='weekly_teacher_work')return json({error:'مصدر التسليم غير صحيح',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||'').trim(),stateKey=safeKey(body.stateKey,220),itemKey=String(body.itemKey||'').trim(),decision=String(body.decision||'').trim(),reason=String(body.reason||'').trim();
      if(!targetUserId||!stateKey||!itemKey)return json({error:'بيانات قرار المراجعة غير مكتملة',code:'STATE_REVIEW_INPUT_REQUIRED',requestId},400);
      if(!['approved','returned','rejected'].includes(decision))return json({error:'قرار المراجعة غير مدعوم',code:'STATE_REVIEW_DECISION_INVALID',requestId},400);
      if((decision==='returned'||decision==='rejected')&&!reason)return json({error:'سبب الإعادة أو عدم الاعتماد إلزامي',code:'STATE_REVIEW_REASON_REQUIRED',requestId},400);
      const existing=await sb.from('platform_module_state').select('payload,deleted_at,owner_key,updated_at').eq('school_id',s.school_id).eq('owner_key',targetUserId).eq('module_key','weekly_teacher_work').eq('state_key',stateKey).maybeSingle();
      if(existing.error)throw existing.error;
      if(!existing.data||existing.data.deleted_at)return json({error:'تعذر العثور على تسليم المعلم',code:'STATE_WEEKLY_SUBMISSION_NOT_FOUND',requestId},404);
      let payload:any={};try{payload=JSON.parse(String(existing.data.payload?.value||'{}'))}catch(_){return json({error:'بيانات التسليم تالفة',code:'STATE_WEEKLY_SUBMISSION_INVALID',requestId},409)}
      const rid=String(payload.reviewer_id||'').trim();
      if(!rid||rid!==String(s.user_id||''))return json({error:'هذا التسليم مرتبط بمسؤول آخر',code:'STATE_WEEKLY_REVIEWER_MISMATCH',requestId},403);
      const items=payload.items&&typeof payload.items==='object'?payload.items:{};const item=items[itemKey];
      if(!item)return json({error:'المهمة غير موجودة داخل التسليم',code:'STATE_WEEKLY_ITEM_NOT_FOUND',requestId},404);
      const evidencePatch=body.evidencePatch&&typeof body.evidencePatch==='object'?body.evidencePatch:null;
      if(evidencePatch&&Array.isArray(evidencePatch.cloud_file_ids)&&evidencePatch.cloud_file_ids.length){
       const requestedIds=[...new Set(evidencePatch.cloud_file_ids.map((x:unknown)=>String(x||'').trim()).filter(Boolean))].slice(0,10);
       const files=await sb.from('platform_files').select('id,school_id,owner_user_id,uploaded_by,ownership_scope,status,deleted_at,display_name,original_name,mime_type,file_size').eq('school_id',s.school_id).in('id',requestedIds).eq('status','active').is('deleted_at',null);
       if(files.error)throw files.error;
       const owned=(files.data||[]).filter((x:any)=>String(x.owner_user_id||x.uploaded_by||'')===targetUserId);const valid=owned.map((x:any)=>String(x.id));
       if(valid.length!==requestedIds.length)return json({error:'تعذر التحقق من ملكية أحد الشواهد المرفقة',code:'STATE_WEEKLY_EVIDENCE_OWNERSHIP_MISMATCH',requestId},403);
       const primary:any=owned[0]||{};
       item.cloud_file_ids=requestedIds;item.file_name=String(evidencePatch.file_name||primary.display_name||primary.original_name||item.file_name||'');item.file_type=String(evidencePatch.file_type||primary.mime_type||item.file_type||'');item.file_size=Number(evidencePatch.file_size||primary.file_size||item.file_size||0);item.cloud_synced_at=item.cloud_synced_at||now;
      }
      item.review_status=decision;item.reviewed_at=now;item.reviewed_by=String(s.user_id||'');item.review_reason=reason;
      if(decision==='approved')item.status='مكتمل';else if(decision==='returned')item.status='ناقص';else item.status='غير منفذ';
      const reviewedItems=Object.values(items);const approvedCount=reviewedItems.filter((x:any)=>x&&x.review_status==='approved').length;
      payload.items=items;payload.approved_count=approvedCount;payload.approved_executive_score=Math.round(approvedCount*100/(reviewedItems.length||1));payload.updated_at=now;payload.last_review_at=now;payload.last_review_by=String(s.user_id||'');
      await writeWeeklyState(sb,{school_id:s.school_id,owner_key:targetUserId,module_key:'weekly_teacher_work',state_key:stateKey,payload:{value:JSON.stringify(payload)},updated_by:s.user_id,updated_at:now,deleted_at:null},existing.data);
      return json({ok:true,payload,ownerKey:targetUserId,stateKey});
    }

    if(action==='pull-user'){
      if(!isAdministrativeSupervisor) return json({error:'هذه القراءة تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(!['admin_performance','admin_employee_records','teacher_comprehensive','teacher_comprehensive_records'].includes(moduleKey)) return json({error:'هذه القراءة غير متاحة لهذا القسم',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||body.userId||'').trim();
      if(!targetUserId) return json({error:'معرف المستخدم المطلوب متابعته مفقود',code:'STATE_TARGET_USER_REQUIRED',requestId},400);
      if(['teacher_comprehensive','teacher_comprehensive_records'].includes(moduleKey)){
        const mq=await sb.from('school_members').select('user_id,role,status').eq('school_id',s.school_id).eq('user_id',targetUserId).neq('status','deleted');
        if(mq.error)throw mq.error;
        const teacher=(mq.data||[]).some((m:any)=>['teacher','performance','معلم','معلمة'].includes(String(m.role||'').trim().toLowerCase())&&String(m.status||'active').toLowerCase()==='active');
        if(!teacher)return json({error:'المستخدم ليس معلمًا مفعلاً في المدرسة الحالية',code:'STATE_TARGET_NOT_TEACHER',requestId},403);
        const keys=Array.isArray(body.keys)?body.keys.slice(0,100).map((x:unknown)=>safeKey(x,220)).filter(Boolean):[];
        let q=sb.from('platform_module_state').select('module_key,state_key,payload,deleted_at,updated_at,owner_key').eq('school_id',s.school_id).eq('module_key',moduleKey).eq('owner_key',targetUserId).order('updated_at',{ascending:true}).limit(2000);
        if(keys.length)q=q.in('state_key',keys);
        const {data,error}=await q;if(error)throw error;
        return json({items:data||[],scope:'target-user',ownerKey:targetUserId,readOnly:true});
      }
      const membership=await sb.from('school_members').select('id,user_id,role,status,role_label,supervisor_user_id').eq('school_id',s.school_id).eq('user_id',targetUserId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').maybeSingle();
      if(membership.error) throw membership.error;
      if(!membership.data) return json({error:'المستخدم ليس موظفًا إداريًا في المدرسة الحالية',code:'STATE_TARGET_NOT_ADMIN_EMPLOYEE',requestId},403);
      if(!(await supervisorOwnsMembership(membership.data)))return json({error:'هذا الموظف يتبع مسؤولاً مباشرًا آخر',code:'STATE_TARGET_SUPERVISOR_MISMATCH',requestId},403);
      const keys=Array.isArray(body.keys)?body.keys.slice(0,100).map((x:unknown)=>safeKey(x,220)).filter(Boolean):[];
      let q=sb.from('platform_module_state').select('module_key,state_key,payload,deleted_at,updated_at,owner_key').eq('school_id',s.school_id).eq('module_key',moduleKey).eq('owner_key',targetUserId).order('updated_at',{ascending:true}).limit(2000);
      if(keys.length) q=q.in('state_key',keys);
      const {data,error}=await q;if(error) throw error;
      return json({items:data||[],scope:'target-user',ownerKey:targetUserId});
    }

    if(action==='manager-upsert-user'){
      if(!isAdministrativeSupervisor) return json({error:'هذه العملية تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(!['admin_performance','admin_employee_records'].includes(moduleKey)) return json({error:'هذه العملية مخصصة لأداء الموظف الإداري',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||body.userId||'').trim();
      if(!targetUserId) return json({error:'معرف الموظف الإداري مطلوب',code:'STATE_TARGET_USER_REQUIRED',requestId},400);
      const membership=await sb.from('school_members').select('id,user_id,role,status,role_label,supervisor_user_id').eq('school_id',s.school_id).eq('user_id',targetUserId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').maybeSingle();
      if(membership.error) throw membership.error;
      if(!membership.data) return json({error:'المستخدم ليس موظفًا إداريًا في المدرسة الحالية',code:'STATE_TARGET_NOT_ADMIN_EMPLOYEE',requestId},403);
      if(!(await supervisorOwnsMembership(membership.data)))return json({error:'هذا الموظف يتبع مسؤولاً مباشرًا آخر',code:'STATE_TARGET_SUPERVISOR_MISMATCH',requestId},403);
      const items=Array.isArray(body.items)?body.items:[];
      if(items.length>MAX_ITEMS) return json({error:`الحد الأعلى ${MAX_ITEMS} عنصرًا في الدفعة`,code:'STATE_BATCH_TOO_LARGE',requestId},413);
      const rows:any[]=[];let totalChars=0;
      for(const item of items){const stateKey=safeKey(item?.key,220);if(!stateKey)continue;const deleted=!!item?.deleted;const value=deleted?null:String(item?.value??'');totalChars+=value?.length||0;rows.push({school_id:s.school_id,owner_key:targetUserId,module_key:moduleKey,state_key:stateKey,payload:deleted?null:{value},updated_by:s.user_id,updated_at:now,deleted_at:deleted?now:null});}
      // Keep each teacher performance report and its archive index in the same database upsert.
      // This repairs the failure mode where the report write succeeds but the following index request is aborted.
      if(moduleKey==='teacher'&&!rows.some((r:any)=>r.state_key==='teacher_perf_index_v1')){
        const reportRows=rows.filter((r:any)=>!r.deleted_at&&String(r.state_key||'').startsWith('teacher_perf_report_v1_')&&r.payload?.value);
        if(reportRows.length){
          const iq=await sb.from('platform_module_state').select('payload').eq('school_id',s.school_id).eq('owner_key',String(s.user_id)).eq('module_key','teacher').eq('state_key','teacher_perf_index_v1').is('deleted_at',null).maybeSingle();
          if(iq.error)throw iq.error;
          let index:any[]=[];
          try{const parsed=JSON.parse(String(iq.data?.payload?.value||'[]'));if(Array.isArray(parsed))index=parsed;}catch(_){index=[];}
          for(const rr of reportRows){
            let full:any=null;try{full=JSON.parse(String(rr.payload?.value||''));}catch(_){full=null;}
            if(!full||typeof full!=='object')continue;
            const id=String(full.id||'').trim(),cat=String(full.category||full.archiveFolderId||'').trim();
            if(!id||!cat)continue;
            const sk=String(rr.state_key||'');
            const meta={id,programName:String(full.programName||full.title||'تقرير'),title:String(full.title||full.programName||'تقرير'),category:cat,categoryName:String(full.categoryName||full.archiveFolderName||''),archiveFolderId:cat,archiveFolderName:String(full.archiveFolderName||full.categoryName||''),archiveRole:'teacher',archiveType:'performanceReport',createdAt:String(full.createdAt||''),updatedAt:String(full.updatedAt||''),stateKey:sk,storageEngine:'PerformanceArchiveCleanV5',__archiveSource:'clean',readOnly:false};
            const pos=index.findIndex((x:any)=>String(x?.id||'')===id||String(x?.stateKey||'')===sk);
            if(pos>=0)index[pos]={...index[pos],...meta};else index.push(meta);
          }
          const indexValue=JSON.stringify(index);
          totalChars+=indexValue.length;
          rows.push({school_id:s.school_id,owner_key:String(s.user_id),module_key:'teacher',state_key:'teacher_perf_index_v1',payload:{value:indexValue},updated_by:s.user_id,updated_at:now,deleted_at:null});
        }
      }
      if(totalChars>MAX_TOTAL_CHARS) return json({error:'حجم بيانات المزامنة في الدفعة كبير جدًا',code:'STATE_PAYLOAD_TOO_LARGE',requestId},413);
      if(rows.length){const {error}=await sb.from('platform_module_state').upsert(rows,{onConflict:'school_id,owner_key,module_key,state_key'});if(error)throw error;}
      return json({ok:true,upserted:rows.length,scope:'target-user',ownerKey:targetUserId});
    }


    if(action==='admin-employee-status'){
      if(!isAdministrativeSupervisor) return json({error:'هذه العملية تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(moduleKey!=='admin_performance') return json({error:'هذه العملية مخصصة للموظف الإداري',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||body.userId||'').trim();
      const status=String(body.status||'').trim().toLowerCase();
      if(!targetUserId||!['pending','active','disabled'].includes(status)) return json({error:'بيانات حالة الموظف الإداري غير مكتملة',code:'STATE_ADMIN_STATUS_INVALID',requestId},400);
      const membership=await sb.from('school_members').select('id,user_id,role,status,role_label,supervisor_user_id').eq('school_id',s.school_id).eq('user_id',targetUserId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').maybeSingle();
      if(membership.error) throw membership.error;
      if(!membership.data) return json({error:'المستخدم ليس موظفًا إداريًا في المدرسة الحالية',code:'STATE_TARGET_NOT_ADMIN_EMPLOYEE',requestId},403);
      if(!(await supervisorOwnsMembership(membership.data))) return json({error:'هذا الموظف يتبع مسؤولاً مباشرًا آخر',code:'STATE_TARGET_SUPERVISOR_MISMATCH',requestId},403);
      const mu=await sb.from('school_members').update({status,updated_at:now}).eq('id',membership.data.id);if(mu.error)throw mu.error;
      if(status==='active'){
        const uu=await sb.from('users').update({status:'active',active:true}).eq('id',targetUserId);if(uu.error)throw uu.error;
      }else if(status==='disabled'){
        const other=await sb.from('school_members').select('id,status').eq('user_id',targetUserId).neq('school_id',s.school_id).eq('status','active').limit(1);
        if(other.error)throw other.error;
        if(!(other.data||[]).length){const uu=await sb.from('users').update({status:'disabled',active:false}).eq('id',targetUserId);if(uu.error)throw uu.error;}
      }
      return json({ok:true,userId:targetUserId,status,supervisor:supervisorKey});
    }

    if(action==='admin-employee-delete'){
      if(!isAdministrativeSupervisor) return json({error:'هذه العملية تتطلب صلاحية المسؤول المباشر',code:'STATE_SUPERVISOR_REQUIRED',requestId},403);
      if(moduleKey!=='admin_performance') return json({error:'هذه العملية مخصصة للموظف الإداري',code:'STATE_TARGET_MODULE_FORBIDDEN',requestId},403);
      const targetUserId=String(body.ownerUserId||body.userId||'').trim();
      if(!targetUserId) return json({error:'معرف الموظف الإداري مطلوب',code:'STATE_TARGET_USER_REQUIRED',requestId},400);
      const membership=await sb.from('school_members').select('id,user_id,role,status,role_label,supervisor_user_id').eq('school_id',s.school_id).eq('user_id',targetUserId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').maybeSingle();
      if(membership.error) throw membership.error;
      if(!membership.data) return json({error:'المستخدم ليس موظفًا إداريًا في المدرسة الحالية',code:'STATE_TARGET_NOT_ADMIN_EMPLOYEE',requestId},403);
      if(!(await supervisorOwnsMembership(membership.data))) return json({error:'هذا الموظف يتبع مسؤولاً مباشرًا آخر',code:'STATE_TARGET_SUPERVISOR_MISMATCH',requestId},403);
      // RL238: تعطيل بدل حذف نهائي — العضوية والحساب وبيانات الأداء تبقى قابلة للاستعادة
  const md=await sb.from('school_members').update({status:'deleted',updated_at:new Date().toISOString()}).eq('id',membership.data.id);if(md.error)throw md.error;
      const remaining=await sb.from('school_members').select('school_id,role,status').eq('user_id',targetUserId).neq('status','deleted').order('updated_at',{ascending:false}).limit(1);if(remaining.error)throw remaining.error;
      if((remaining.data||[]).length){const r=(remaining.data||[])[0];const uu=await sb.from('users').update({school_id:r.school_id,role:r.role,status:r.status==='active'?'active':'pending',active:r.status==='active'}).eq('id',targetUserId);if(uu.error)throw uu.error;}
      else{const ud=await sb.from('users').update({status:'disabled',active:false}).eq('id',targetUserId);if(ud.error)throw ud.error;}
      /* RL238: بيانات أداء الموظف تبقى محفوظة */
      return json({ok:true,userId:targetUserId,supervisor:supervisorKey});
    }

    if(action==='bulk-upsert'){
      const items=Array.isArray(body.items)?body.items:[];
      if(!items.length) return json({ok:true,upserted:0});
      if(items.length>MAX_ITEMS) return json({error:`الحد الأعلى ${MAX_ITEMS} عنصرًا في الدفعة`,code:'STATE_BATCH_TOO_LARGE',requestId},413);
      let totalChars=0;
      const rows:any[]=[];
      for(const item of items){
        const stateKey=safeKey(item?.key,220); if(!stateKey) continue;
        if(moduleKey==='weekly_teacher_work'&&(stateKey==='weekly_active_plan_v1'||stateKey.startsWith('weekly_reopened_plan_v1:')))return json({error:'تعديل إتاحة الأسبوع يتطلب مسار النشر الخاص بالمسؤول',code:'STATE_WEEK_PLAN_WRITE_FORBIDDEN',requestId},403);
        const deleted=!!item?.deleted;
        const value=deleted?null:String(item?.value??'');
        totalChars+=value?.length||0;
        rows.push({
          school_id:s.school_id,
          owner_key:isPrivatePerformanceState(moduleKey,stateKey)?String(s.user_id):requestedOwnerKey,
          module_key:moduleKey,
          state_key:stateKey,
          payload:deleted?null:{value},
          updated_by:s.user_id,
          updated_at:now,
          deleted_at:deleted?now:null
        });
      }
      if(totalChars>MAX_TOTAL_CHARS) return json({error:'حجم بيانات المزامنة في الدفعة كبير جدًا',code:'STATE_PAYLOAD_TOO_LARGE',requestId},413);
      if(!rows.length) return json({ok:true,upserted:0});
      const indexGuard=await guardPerformanceIndexRows(sb,s,moduleKey,rows);
      const {error}=await sb.from('platform_module_state').upsert(rows,{onConflict:'school_id,owner_key,module_key,state_key'});
      if(error) throw error;
      return json({ok:true,upserted:rows.length,scope,ownerKey:requestedOwnerKey,privateUserIsolation:true,indexGuard});
    }

    if(action==='purge-module'){
      // RL238: موقوفة — كانت تحذف بيانات قسم كامل للمدرسة حذفًا نهائيًا، ولا تستخدمها الواجهة
      return json({error:'عملية الحذف الشامل موقوفة لحماية بيانات المدرسة',code:'STATE_PURGE_DISABLED',requestId},410);
      if(!isManager) return json({error:'هذه العملية تتطلب صلاحية المدير'},403);
      const targetScope=String(body.scope||'school')==='school'?'school':'user';
      const targetOwner=targetScope==='school'?'school':String(body.ownerUserId||s.user_id||'');
      const {error}=await sb.from('platform_module_state').delete().eq('school_id',s.school_id).eq('module_key',moduleKey).eq('owner_key',targetOwner);
      if(error) throw error;
      return json({ok:true});
    }

    return json({error:'عملية غير مدعومة',code:'STATE_ACTION_UNSUPPORTED',requestId},400);
  }catch(e){
    if((e as any)?.code==='STATE_WEEKLY_CONCURRENT_UPDATE')return json({error:(e as Error).message,code:'STATE_WEEKLY_CONCURRENT_UPDATE',requestId},409);
    console.error('[platform-state]',requestId,e);
    return json({error:e instanceof Error?e.message:String(e),code:'STATE_FATAL_ERROR',requestId},500);
  }
});



