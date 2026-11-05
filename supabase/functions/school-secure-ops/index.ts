// SEC-20261105: server-authoritative replacements for direct browser access to
// school_readiness_plans and the external-access RPCs. The school and the acting
// user are always taken from the verified platform session, never from the body.
import {canonicalSchoolRole,hasAnySchoolMembership,hasActiveSchoolRole} from '../_shared/school-role-membership.ts';
import {createClient} from 'npm:@supabase/supabase-js@2';

const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,x-client-info,apikey,content-type,x-platform-session','Access-Control-Allow-Methods':'POST,OPTIONS'};
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const t=(v:unknown,n=2000)=>String(v??'').trim().slice(0,n);
const sha256=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const SEMESTERS=new Set(['first','second','third']);
const MAX_READINESS_BYTES=4_000_000;

Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
 const url=Deno.env.get('SUPABASE_URL'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!service)return json({error:'ENV_MISSING'},500);
 const requestId=crypto.randomUUID();
 try{
  const body:any=await req.json().catch(()=>({}));
  const action=t(body.action,80);
  const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});

  // ---- session ----
  const raw=t(req.headers.get('x-platform-session'),600);
  if(!raw)return json({error:'SESSION_MISSING',requestId},401);
  const now=new Date().toISOString();
  const ss=await sb.from('platform_sessions').select('*').eq('session_token_hash',await sha256(raw)).eq('status','active').gt('expires_at',now).maybeSingle();
  if(ss.error)throw ss.error;
  const s:any=ss.data;
  if(!s)return json({error:'SESSION_INVALID',requestId},401);
  const schoolId=String(s.school_id),userId=String(s.user_id),role=canonicalSchoolRole(s.role);

  // ---- membership (same rule as platform-directory) ----
  const mem=await sb.from('school_members').select('school_id,user_id,role,status').eq('school_id',schoolId).eq('user_id',userId);
  if(mem.error)throw mem.error;
  let member=hasActiveSchoolRole(mem.data||[],schoolId,userId,role)||role==='manager';
  if(!member&&!hasAnySchoolMembership(mem.data||[],schoolId,userId)){
   const legacy=await sb.from('users').select('id,school_id,role,status,active').eq('id',userId).maybeSingle();
   if(legacy.error)throw legacy.error;
   const u:any=legacy.data;
   member=!!u&&String(u.school_id)===schoolId&&canonicalSchoolRole(u.role)===role&&u.status==='active'&&u.active===true;
  }
  if(!member)return json({error:'MEMBERSHIP_ROLE_MISMATCH',requestId},403);
  const school=await sb.from('schools').select('id,status').eq('id',schoolId).maybeSingle();
  if(school.error)throw school.error;
  if(!school.data)return json({error:'SCHOOL_NOT_FOUND',requestId},404);
  if(school.data.status&&school.data.status!=='active')return json({error:'SCHOOL_INACTIVE',requestId},403);

  const year=Number(body.academicYear);
  const semester=t(body.semester||'first',20);

  // ---- readiness plans ----
  if(action==='readiness-load'){
   if(!Number.isInteger(year)||year<1400||year>1600)return json({error:'INVALID_YEAR',requestId},400);
   if(!SEMESTERS.has(semester))return json({error:'INVALID_SEMESTER',requestId},400);
   const q=await sb.from('school_readiness_plans').select('id,readiness_data,updated_at').eq('school_id',schoolId).eq('academic_year',year).eq('semester',semester).maybeSingle();
   if(q.error)throw q.error;
   return json({ok:true,plan:q.data||null,requestId});
  }
  if(action==='readiness-save'){
   if(!Number.isInteger(year)||year<1400||year>1600)return json({error:'INVALID_YEAR',requestId},400);
   if(!SEMESTERS.has(semester))return json({error:'INVALID_SEMESTER',requestId},400);
   const data=body.readinessData;
   if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'INVALID_READINESS_DATA',requestId},400);
   if(JSON.stringify(data).length>MAX_READINESS_BYTES)return json({error:'READINESS_DATA_TOO_LARGE',requestId},413);
   const existing=await sb.from('school_readiness_plans').select('id').eq('school_id',schoolId).eq('academic_year',year).eq('semester',semester).maybeSingle();
   if(existing.error)throw existing.error;
   const payload:any={school_id:schoolId,academic_year:year,semester,status:'active',readiness_data:data,updated_at:now,updated_by:userId};
   if(!existing.data)payload.created_by=userId;
   const up=await sb.from('school_readiness_plans').upsert(payload,{onConflict:'school_id,academic_year,semester'}).select('id,updated_at').single();
   if(up.error)throw up.error;
   return json({ok:true,plan:up.data,requestId});
  }

  // ---- external access links (manager only) ----
  if(action==='external-access-register'||action==='external-access-revoke'){
   if(role!=='manager')return json({error:'NOT_AUTHORIZED',requestId},403);
   const token=t(body.token,500);
   if(token.length<16)return json({error:'TOKEN_TOO_SHORT',requestId},400);
   if(action==='external-access-revoke'){
    const r=await sb.rpc('revoke_school_external_access',{p_token:token,p_school_id:schoolId,p_revoked_by:userId});
    if(r.error)return json({error:r.error.message||'REVOKE_FAILED',requestId},400);
    return json({ok:true,revoked:!!r.data,requestId});
   }
   const expires=t(body.expiresAt,60);
   const r=await sb.rpc('register_school_external_access',{
    p_token:token,p_school_id:schoolId,p_access_type:t(body.accessType,40),p_created_by:userId,
    p_visit_number:t(body.visitNumber,80)||null,
    p_permissions:body.permissions&&typeof body.permissions==='object'?body.permissions:{},
    p_metadata:body.metadata&&typeof body.metadata==='object'?body.metadata:{},
    p_status:t(body.status||'active',20),p_expires_at:expires||null
   });
   if(r.error)return json({error:r.error.message||'REGISTER_FAILED',requestId},400);
   return json({ok:true,id:r.data,requestId});
  }

  return json({error:'UNKNOWN_ACTION',requestId},400);
 }catch(e){
  console.error('school-secure-ops',requestId,e);
  return json({error:'SERVER_ERROR',details:String((e as any)?.message||e).slice(0,300),requestId},500);
 }
});
