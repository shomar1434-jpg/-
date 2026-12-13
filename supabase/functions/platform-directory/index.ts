import {canonicalSchoolRole,hasAnySchoolMembership,hasActiveSchoolRole,statusChangeMemberships} from '../_shared/school-role-membership.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import {loginUpstreamFetch,loginServiceFailure} from '../_shared/login-upstream.ts';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,x-client-info,apikey,content-type,x-platform-session','Access-Control-Allow-Methods':'POST,OPTIONS'};
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const t=(v:unknown,n=2000)=>String(v??'').trim().slice(0,n), low=(v:unknown)=>t(v).toLowerCase();
const sha256=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const hmacHex=async(secret:string,msg:string)=>{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(msg));return Array.from(new Uint8Array(sig)).map(x=>x.toString(16).padStart(2,'0')).join('')};
const managers=new Set(['manager','owner','school_manager','principal','leadership','مدير','مديرة','مدير المدرسة','مديرة المدرسة']);
const agents=new Set(['agent','deputy','vice','wakil','agency','وكيل','وكيلة']);
const allowedRegistrationRoles=new Set(['agent','teacher','student_advisor','activity_leader','kindergarten_teacher','health_advisor','administrative_employee']);
const REGISTRATION_CONTRACT_VERSION='RL92-school-bound-registration-v1';
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors}); if(req.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
 const url=Deno.env.get('SUPABASE_URL'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!url||!service)return json({error:'ENV_MISSING'},500);
 const requestId=crypto.randomUUID();
 const adminLinkToken=async(schoolId:string,supervisorUserId:string,supervisorRole:string,exp:number)=>`${exp}.${await hmacHex(service,`${schoolId}|${supervisorUserId}|${supervisorRole}|${exp}`)}`;
 const verifyAdminLinkToken=async(token:string,schoolId:string,supervisorUserId:string,supervisorRole:string)=>{const [expRaw,sig]=String(token||'').split('.');const exp=Number(expRaw);if(!Number.isFinite(exp)||Date.now()>exp||!sig)return false;const expected=await hmacHex(service,`${schoolId}|${supervisorUserId}|${supervisorRole}|${exp}`);if(expected.length!==sig.length)return false;let diff=0;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^sig.charCodeAt(i);return diff===0};
 try{
  const body:any=await req.json().catch(()=>({})),action=t(body.action,80);
  const sb=createClient(url,service,{...(action==='inspect-login-school'?{global:{fetch:loginUpstreamFetch(35000,fetch,30000)}}:{}),auth:{persistSession:false,autoRefreshToken:false}});
  if(action==='registration-contract-version')return json({ok:true,version:REGISTRATION_CONTRACT_VERSION,requestId});
  if(action==='inspect-login-school'){
   // The school login link is public. Resolve only its school identity, never a user or registration secret.
   const sid=t(body.schoolId,100),scode=t(body.schoolCode,100);
   if(!sid&&!scode)return json({error:'SCHOOL_REFERENCE_REQUIRED',requestId},400);
   let row:any=null;
   const ref=sid||scode;
   if(sid){
    // Old links may carry a school code or a registered alias in schoolId.
    // Never send a non-UUID to the UUID column (Postgres rejects it before alias lookup).
    if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sid)){
     const q=await sb.from('schools').select('id,school_name,school_code,status').eq('id',sid).maybeSingle();
     if(q.error)throw q.error;
     row=q.data||null;
    }
    if(!row){
     const aliasQ=await sb.from('school_identity_aliases').select('canonical_school_id,status').eq('alias',sid).eq('status','active').maybeSingle();
     if(aliasQ.error)throw aliasQ.error;
     if(aliasQ.data?.canonical_school_id){
      const canonicalQ=await sb.from('schools').select('id,school_name,school_code,status').eq('id',aliasQ.data.canonical_school_id).maybeSingle();
      if(canonicalQ.error)throw canonicalQ.error;
      row=canonicalQ.data||null;
     }
    }
    if(!row&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sid)){
     const q=await sb.from('schools').select('id,school_name,school_code,status').eq('school_code',sid).limit(2);
     if(q.error)throw q.error;
     if((q.data||[]).length>1)return json({error:'SCHOOL_REFERENCE_AMBIGUOUS',requestId},409);
     row=(q.data||[])[0]||null;
    }
    // When an ID is present it is authoritative; aliases may only point to one canonical school.
    if(!row)return json({error:'SCHOOL_NOT_FOUND',requestId},404);
   }else{
    const q=await sb.from('schools').select('id,school_name,school_code,status').eq('school_code',scode).limit(2);
    if(q.error)throw q.error;
    if((q.data||[]).length>1)return json({error:'SCHOOL_REFERENCE_AMBIGUOUS',requestId},409);
    row=(q.data||[]).length===1?q.data[0]:null;
    if(!row){
     const aliasQ=await sb.from('school_identity_aliases').select('canonical_school_id,status').eq('alias',scode).eq('status','active').maybeSingle();
     if(aliasQ.error)throw aliasQ.error;
     if(aliasQ.data?.canonical_school_id){
      const canonicalQ=await sb.from('schools').select('id,school_name,school_code,status').eq('id',aliasQ.data.canonical_school_id).maybeSingle();
      if(canonicalQ.error)throw canonicalQ.error;
      row=canonicalQ.data||null;
     }
    }
   }
   if(!row||['disabled','inactive','suspended','deleted'].includes(low(row.status)))return json({error:'SCHOOL_NOT_FOUND',requestId},404);
   return json({ok:true,school:{id:row.id,schoolId:row.id,school_name:row.school_name,schoolName:row.school_name,school_code:row.school_code,schoolCode:row.school_code,status:row.status},canonicalizedFrom:ref!==String(row.id)?ref:null,requestId});
  }
  const findSchool=async()=>{
   const sid=t(body.schoolId,100),scode=t(body.schoolCode,100),reg=t(body.registrationCode,160);
   if(!reg)return null;
   let row:any=null;
   // RL92: schoolId هو المرجع الأقوى. registrationCode هو مفتاح صلاحية الرابط.
   // schoolCode يبقى مرجعًا احتياطيًا/وصفيًا ولا يبطل رابطًا صحيحًا إذا تغير لاحقًا.
   if(sid){
    const q=await sb.from('schools').select('*').eq('id',sid).maybeSingle();if(q.error)throw q.error;row=q.data||null;
   }
   if(!row){
    const q=await sb.from('schools').select('*').eq('registration_code',reg).limit(2);if(q.error)throw q.error;
    row=(q.data||[]).length===1?q.data[0]:null;
   }
   if(!row&&scode){
    const q=await sb.from('schools').select('*').eq('school_code',scode).limit(2);if(q.error)throw q.error;
    row=(q.data||[]).length===1?q.data[0]:null;
   }
   if(!row)return null;
   if(t(row.registration_code,160)!==reg)return null;
   if(['disabled','inactive','suspended','deleted'].includes(low(row.status)))return null;
   return row;
  };
  if(action==='inspect-school'){
   const school=await findSchool();if(!school)return json({error:'SCHOOL_NOT_FOUND'},404);return json({ok:true,school:{id:school.id,school_id:school.id,school_name:school.school_name,school_code:school.school_code,status:school.status,school_edition:school.school_edition||'public'},contractVersion:REGISTRATION_CONTRACT_VERSION,requestId});
  }
  if(action==='register-user'){
   const registrationCode=t(body.registrationCode,160);
   if(!registrationCode)return json({error:'REGISTRATION_TOKEN_REQUIRED'},403);
   const school=await findSchool();if(!school||t(school.registration_code,160)!==registrationCode)return json({error:'REGISTRATION_LINK_INVALID'},403);
   const schoolId=String(school.id),role=low(body.role),email=low(body.email),name=t(body.name,300),password=t(body.password,300),source=t(body.registrationSource,100);
   if(!allowedRegistrationRoles.has(role)||!email||!name||password.length<4)return json({error:'REGISTRATION_FIELDS_INVALID'},400);
   let supervisorUserId=t(body.supervisorUserId,100),supervisorRole=low(body.adminSupervisor||body.supervisor);
   if(role==='administrative_employee'){
    const adminRegistrationToken=t(body.adminRegistrationToken||body.adminToken,500);
    if(source!=='administrative_employee_link'||!supervisorUserId||!['manager','agent'].includes(supervisorRole)||!(await verifyAdminLinkToken(adminRegistrationToken,schoolId,supervisorUserId,supervisorRole)))return json({error:'ADMIN_REGISTRATION_LINK_INVALID_OR_EXPIRED'},403);
    const sq=await sb.from('school_members').select('user_id,role,status').eq('school_id',schoolId).eq('user_id',supervisorUserId).eq('status','active');if(sq.error)throw sq.error;
    const roles=(sq.data||[]).map((x:any)=>low(x.role));if(!roles.includes(supervisorRole))return json({error:'ADMIN_SUPERVISOR_NOT_AUTHORIZED'},403);
   } else {
    // RL92 — التسجيل العام هو رابط مدرسة واحد، بغض النظر عن الجهة التي نسخته.
    // لا تاريخ انتهاء ولا توقيع مدير؛ الصلاحية = مدرسة فعالة + registration_code مطابق.
    // الحساب لا يتفعل هنا، بل تبقى العضوية pending حتى يعتمدها مدير المدرسة.
    supervisorUserId='';supervisorRole='';
   }
   // RL91 — هوية التسجيل تُحسم أولًا داخل المدرسة، وليس بالبريد عالميًا.
   // school_members هو مصدر العزل: نفس البريد يمكن أن تكون له عضويات في مدارس مستقلة دون أن يخلط التسجيل بينها.
   let mq=await sb.from('school_members').select('*').eq('school_id',schoolId).eq('email',email).eq('role',role).neq('status','deleted').limit(1).maybeSingle();if(mq.error)throw mq.error;
   let user:any=null;
   if(mq.data){
    const own=await sb.from('users').select('*').eq('id',mq.data.user_id).maybeSingle();if(own.error)throw own.error;user=own.data||null;
    // لا نسمح بتغيير كلمة مرور هوية موجودة داخل نفس المدرسة عن طريق إعادة التسجيل.
    if(user&&t(user.password)&&t(user.password)!==password)return json({error:'EXISTING_SCHOOL_IDENTITY_PASSWORD_MISMATCH'},409);
   }
   if(!user){
    // users.email فريد عالميًا في المخطط الحالي؛ لذلك إن كانت الهوية موجودة في مدرسة أخرى نعيد استخدام صف الهوية
    // وننشئ عضوية مستقلة لهذه المدرسة بدل إنشاء صف users مكرر أو ربط التسجيل بمدرسة الهوية القديمة.
    const identity=await sb.from('users').select('*').eq('email',email).limit(1).maybeSingle();if(identity.error)throw identity.error;user=identity.data||null;
    if(user&&['owner','system_admin','platform_owner'].includes(low(user.role)))return json({error:'PROTECTED_GLOBAL_IDENTITY'},403);
    if(!user){const ins=await sb.from('users').insert({school_id:schoolId,full_name:name,email,password,role,status:'pending',active:false}).select('*').single();if(ins.error)throw ins.error;user=ins.data}
   }
   if(!mq.data){mq=await sb.from('school_members').select('*').eq('school_id',schoolId).eq('user_id',user.id).eq('role',role).neq('status','deleted').limit(1).maybeSingle();if(mq.error)throw mq.error}
   const roleLabel=role==='administrative_employee'?`ADMIN_EMPLOYEE_SUPERVISOR:${supervisorRole}`:null;
   if(mq.data){const up=await sb.from('school_members').update({email,role_label:roleLabel,supervisor_user_id:supervisorUserId||null,status:'pending',updated_at:new Date().toISOString()}).eq('id',mq.data.id).select('*').single();if(up.error)throw up.error;mq=up}else{const ins=await sb.from('school_members').insert({school_id:schoolId,user_id:user.id,email,role,status:'pending',role_label:roleLabel,supervisor_user_id:supervisorUserId||null}).select('*').single();if(ins.error)throw ins.error;mq=ins}
   return json({ok:true,user:{id:user.id,email,full_name:name},membership:mq.data,school:{id:schoolId,school_name:school.school_name},contractVersion:REGISTRATION_CONTRACT_VERSION,requestId});
  }

  const raw=t(req.headers.get('x-platform-session'),600);if(!raw)return json({error:'SESSION_MISSING',requestId},401);const h=await sha256(raw),now=new Date().toISOString();const ss=await sb.from('platform_sessions').select('*').eq('session_token_hash',h).eq('status','active').gt('expires_at',now).maybeSingle();if(ss.error)throw ss.error;const s:any=ss.data;if(!s)return json({error:'SESSION_INVALID',requestId},401);
  const schoolId=String(s.school_id),userId=String(s.user_id),role=low(s.role),isManager=managers.has(role),isAgent=agents.has(role);
  const membership=await sb.from('school_members').select('*').eq('school_id',schoolId).eq('user_id',userId);if(membership.error)throw membership.error;
  if(!hasActiveSchoolRole(membership.data||[],schoolId,userId,role)&&!isManager){
   let legacyAllowed=false;
   if(!hasAnySchoolMembership(membership.data||[],schoolId,userId)){
    const legacy=await sb.from('users').select('id,school_id,role,status,active').eq('id',userId).maybeSingle();if(legacy.error)throw legacy.error;
    const u=legacy.data;legacyAllowed=!!u&&String(u.school_id)===schoolId&&canonicalSchoolRole(u.role)===canonicalSchoolRole(role)&&u.status==='active'&&u.active===true;
   }
   if(!legacyAllowed)return json({error:'عضوية حساب المسؤول في هذه المدرسة غير مفعلة أو لا تطابق دوره. يجب إعادة تفعيل الحساب من إدارة المستخدمين بواسطة مدير المدرسة.',code:'MEMBERSHIP_ROLE_MISMATCH',requestId},403);
  }
  const schoolQ=await sb.from('schools').select('id,school_name,school_code,status,school_edition').eq('id',schoolId).maybeSingle();if(schoolQ.error)throw schoolQ.error;if(!schoolQ.data)return json({error:'SCHOOL_NOT_FOUND'},404);
  const ownUser=async()=>{const q=await sb.from('users').select('id,full_name,email,role,status,active').eq('id',userId).maybeSingle();if(q.error)throw q.error;return q.data};
  const supervisorOwns=async(target:any)=>{
    if(!target)return false;if(String(target.supervisor_user_id||'')===userId)return true;
    if(target.supervisor_user_id)return false;
    const mm=String(target.role_label||'').match(/^ADMIN_EMPLOYEE_SUPERVISOR:(manager|agent)$/i),kind=mm?mm[1].toLowerCase():'manager';if((kind==='manager'&&!isManager)||(kind==='agent'&&!isAgent))return false;
    // Legacy safe recovery is allowed only when exactly one active supervisor of this role exists in the school.
    const q=await sb.from('school_members').select('user_id').eq('school_id',schoolId).eq('role',kind).eq('status','active');if(q.error)throw q.error;const ids=[...new Set((q.data||[]).map((x:any)=>String(x.user_id||'')).filter(Boolean))];if(ids.length!==1||ids[0]!==userId)return false;
    const up=await sb.from('school_members').update({supervisor_user_id:userId,updated_at:now}).eq('id',target.id).is('supervisor_user_id',null);if(up.error)throw up.error;return true;
  };
  if(action==='health')return json({ok:true,version:'1.7.0-RL154-manager-profile-name',schoolId,userId,role,requestId});
  if(action==='school-registration-context'){
   if(!isManager&&!isAgent)return json({error:'SUPERVISOR_REQUIRED'},403);
   const full=await sb.from('schools').select('id,school_name,school_code,registration_code,status').eq('id',schoolId).maybeSingle();if(full.error)throw full.error;if(!full.data)return json({error:'SCHOOL_NOT_FOUND'},404);
   const sr=isAgent?'agent':'manager',exp=Date.now()+24*60*60*1000,adminRegistrationToken=await adminLinkToken(schoolId,userId,sr,exp);
   return json({ok:true,school:full.data,registrationCode:full.data.registration_code||'',supervisorUserId:userId,supervisorRole:sr,adminRegistrationToken,adminRegistrationExpiresAt:new Date(exp).toISOString(),canCreateGeneralRegistration:isManager,requestId});
  }
  if(action==='me'){return json({ok:true,user:await ownUser(),school:schoolQ.data,membership:(membership.data||[]).find((x:any)=>low(x.role)===role)||membership.data?.[0]||null,requestId});}
  if(action==='update-manager-profile'){
   // تعديل آمن ومحدود للاسم فقط. لا يقبل هذا المسار بريدًا أو دورًا أو كلمة مرور أو معرّف مستخدم من العميل.
   if(!isManager)return json({error:'MANAGER_REQUIRED',requestId},403);
   const name=t(body.name||body.full_name,300);if(name.length<2)return json({error:'MANAGER_NAME_REQUIRED',requestId},400);
   const beforeUser=await sb.from('users').select('id,full_name,email,role').eq('id',userId).maybeSingle();if(beforeUser.error)throw beforeUser.error;if(!beforeUser.data)return json({error:'MANAGER_USER_NOT_FOUND',requestId},404);
   if(!managers.has(low(beforeUser.data.role))&&!roles.some((x:string)=>managers.has(x)))return json({error:'MANAGER_IDENTITY_MISMATCH',requestId},403);
   const beforeSchool=await sb.from('schools').select('id,manager_name,manager_email').eq('id',schoolId).maybeSingle();if(beforeSchool.error)throw beforeSchool.error;if(!beforeSchool.data)return json({error:'SCHOOL_NOT_FOUND',requestId},404);
   const userUpdate=await sb.from('users').update({full_name:name,updated_at:now}).eq('id',userId).select('id,full_name,email,role,status,active').maybeSingle();if(userUpdate.error)throw userUpdate.error;if(!userUpdate.data)return json({error:'MANAGER_NAME_UPDATE_NOT_CONFIRMED',requestId},500);
   const isPrimaryManager=!low(beforeSchool.data.manager_email)||low(beforeSchool.data.manager_email)===low(beforeUser.data.email);
   let school:any={...schoolQ.data,manager_name:beforeSchool.data.manager_name,manager_email:beforeSchool.data.manager_email};
   if(isPrimaryManager){
    const schoolUpdate=await sb.from('schools').update({manager_name:name,updated_at:now}).eq('id',schoolId).select('id,school_name,school_code,status,school_edition,manager_name,manager_email').maybeSingle();
    if(schoolUpdate.error||!schoolUpdate.data){await sb.from('users').update({full_name:beforeUser.data.full_name,updated_at:now}).eq('id',userId);if(schoolUpdate.error)throw schoolUpdate.error;return json({error:'SCHOOL_MANAGER_NAME_UPDATE_NOT_CONFIRMED',requestId},500)}
    school=schoolUpdate.data;
   }
   console.info('[platform-directory-manager-profile]',{requestId,schoolId,userId,isPrimaryManager});
   return json({ok:true,user:userUpdate.data,school,isPrimaryManager,requestId});
  }
  if(action==='list-admin-employees'){
   if(!isManager&&!isAgent)return json({error:'SUPERVISOR_REQUIRED'},403);const q=await sb.from('school_members').select('*').eq('school_id',schoolId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').order('created_at');if(q.error)throw q.error;const allowed=[];for(const m of q.data||[])if(await supervisorOwns(m))allowed.push(m);
   const ids=allowed.map((x:any)=>x.user_id).filter(Boolean);let users:any[]=[];if(ids.length){const uq=await sb.from('users').select('id,full_name,email,status,active').in('id',ids);if(uq.error)throw uq.error;users=uq.data||[]}
   return json({ok:true,memberships:allowed,users,school:schoolQ.data,supervisorUserId:userId,requestId});
  }
  if(action==='set-admin-status'||action==='remove-admin-employee'){
   if(!isManager&&!isAgent)return json({error:'SUPERVISOR_REQUIRED'},403);const targetId=t(body.userId||body.id,100);const mq=await sb.from('school_members').select('*').eq('school_id',schoolId).eq('user_id',targetId).in('role',['administrative_employee','admin_employee']).neq('status','deleted').maybeSingle();if(mq.error)throw mq.error;if(!mq.data||!(await supervisorOwns(mq.data)))return json({error:'ADMIN_NOT_OWNED_BY_SUPERVISOR'},403);
   if(action==='set-admin-status'){const status=low(body.status);if(!['pending','active','disabled'].includes(status))return json({error:'STATUS_INVALID'},400);const up=await sb.from('school_members').update({status,updated_at:now}).eq('id',mq.data.id).select('*').single();if(up.error)throw up.error;if(status==='active')await sb.from('users').update({status:'active',active:true}).eq('id',targetId);return json({ok:true,membership:up.data,requestId})}
   const del=await sb.from('school_members').delete().eq('id',mq.data.id).eq('school_id',schoolId);if(del.error)throw del.error;const remain=await sb.from('school_members').select('id').eq('user_id',targetId).neq('status','deleted').limit(1);if(remain.error)throw remain.error;if(!(remain.data||[]).length)await sb.from('users').delete().eq('id',targetId);return json({ok:true,userId:targetId,requestId});
  }
  if(action==='list-users'){
   if(!isManager)return json({error:'MANAGER_REQUIRED'},403);
   const [mq,uq]=await Promise.all([sb.from('school_members').select('*').eq('school_id',schoolId).order('created_at'),sb.from('users').select('id,full_name,email,role,status,active,school_id,mobile_number,mobile_verified').eq('school_id',schoolId).neq('status','deleted').order('created_at')]);if(mq.error)throw mq.error;if(uq.error)throw uq.error;
   const localUsers=new Map((uq.data||[]).map((u:any)=>[String(u.id),u]));
   const memberships:any[]=(mq.data||[]).flatMap((m:any)=>{
    if(low(m.status)!=='deleted')return [m];
    const u:any=localUsers.get(String(m.user_id));
    if(u&&u.status==='active'&&u.active===true&&canonicalSchoolRole(u.role)===canonicalSchoolRole(m.role))return [{...m,status:'disabled',stored_membership_status:'deleted',needs_membership_reactivation:true}];
    return [];
   }),byKey=new Set((mq.data||[]).map((m:any)=>`${String(m.user_id||'')}|${canonicalSchoolRole(m.role)}`));
   for(const u of uq.data||[]){const k=`${String(u.id||'')}|${canonicalSchoolRole(u.role)}`;if(!byKey.has(k)){memberships.push({id:`legacy:${u.id}`,school_id:schoolId,user_id:u.id,email:u.email,role:u.role,status:u.status||'active',role_label:null,supervisor_user_id:null,legacy_user_row:true});byKey.add(k)}}
   const ids=[...new Set(memberships.map((x:any)=>x.user_id).filter(Boolean))];let users:any[]=[];if(ids.length){const all=await sb.from('users').select('id,full_name,email,role,status,active,school_id,mobile_number,mobile_verified').in('id',ids);if(all.error)throw all.error;users=all.data||[]}
   return json({ok:true,memberships,users,school:schoolQ.data,requestId});
  }
  if(action==='list-follow-users'){
   if(!isManager&&!isAgent)return json({error:'SUPERVISOR_REQUIRED',requestId},403);
   const requestedRole=low(body.role||'teacher');
   if(requestedRole!=='teacher')return json({error:'FOLLOW_ROLE_NOT_ALLOWED',requestId},400);
   const mq=await sb.from('school_members').select('id,school_id,user_id,email,role,status,role_label').eq('school_id',schoolId).eq('role','teacher').order('created_at');
   if(mq.error)throw mq.error;
   const memberships:any[]=(mq.data||[]).filter((m:any)=>low(m.status)!=='deleted');
   const memberIds=new Set((mq.data||[]).map((m:any)=>String(m.user_id||'')).filter(Boolean));
   const legacyQ=await sb.from('users').select('id,full_name,email,role,status,active,school_id').eq('school_id',schoolId).eq('role','teacher').neq('status','deleted').order('created_at');
   if(legacyQ.error)throw legacyQ.error;
   for(const u of legacyQ.data||[]){
    if(!memberIds.has(String(u.id||''))){
     memberships.push({id:`legacy:${u.id}`,school_id:schoolId,user_id:u.id,email:u.email,role:'teacher',status:u.status||((u.active===false)?'disabled':'active'),role_label:null,legacy_user_row:true});
     memberIds.add(String(u.id||''));
    }
   }
   const ids=[...memberIds];let users:any[]=[];
   if(ids.length){const uq=await sb.from('users').select('id,full_name,email,role,status,active,school_id').in('id',ids);if(uq.error)throw uq.error;users=uq.data||[]}
   return json({ok:true,memberships,users,school:schoolQ.data,requestId});
  }
  if(action==='set-user-status'||action==='delete-user'||action==='upsert-user'||action==='reset-user-password'){
   if(!isManager)return json({error:'MANAGER_REQUIRED'},403);
   const belongs=async(target:string)=>{if(!target)return null;const uq=await sb.from('users').select('*').eq('id',target).maybeSingle();if(uq.error)throw uq.error;if(!uq.data)return null;if(String(uq.data.school_id||'')===schoolId)return uq.data;const mq=await sb.from('school_members').select('id').eq('school_id',schoolId).eq('user_id',target).neq('status','deleted').limit(1);if(mq.error)throw mq.error;return (mq.data||[]).length?uq.data:null};
   if(action==='reset-user-password'){
    const target=t(body.userId,100),newPassword=t(body.newPassword,300);
    if(!target||newPassword.length<8||newPassword.length>128)return json({error:'PASSWORD_REQUIREMENTS_NOT_MET'},400);
    const targetUser=await belongs(target);if(!targetUser)return json({error:'TARGET_USER_OUTSIDE_SCHOOL'},403);
    if(['owner','manager','system_admin','platform_owner'].includes(low(targetUser.role)))return json({error:'PROTECTED_ACCOUNT'},403);

    // هوية users عالمية؛ لا يسمح لمدير مدرسة بتغيير سر هوية مرتبطة بمدرسة أخرى.
    const memberQ=await sb.from('school_members').select('school_id,status').eq('user_id',target).neq('status','deleted');if(memberQ.error)throw memberQ.error;
    const linkedSchools=[...new Set([String(targetUser.school_id||''),...(memberQ.data||[]).map((m:any)=>String(m.school_id||''))].filter(Boolean))];
    if(linkedSchools.some((id:string)=>id!==schoolId))return json({error:'SHARED_IDENTITY_REQUIRES_SELF_RECOVERY'},409);

    // لا نستخدم Admin Auth في المتصفح، ولا نفترض أن كل حساب legacy موجود في Auth.
    let authUser:any=null;
    if(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(target)){
     const authLookup=await sb.auth.admin.getUserById(target);
     if(authLookup.data?.user)authUser=authLookup.data.user;
     else if(authLookup.error&&Number((authLookup.error as any).status||0)!==404)return json({error:'AUTH_LOOKUP_FAILED'},502);
    }
    // بعض الحسابات القديمة لا يساوي users.id فيها معرّف Auth؛ نطابق البريد كي لا تبقى كلمة Auth القديمة صالحة.
    if(!authUser&&low(targetUser.email)){
     let scanComplete=false;
     for(let page=1;page<=10&&!authUser;page++){
      const listed=await sb.auth.admin.listUsers({page,perPage:1000});if(listed.error)return json({error:'AUTH_LOOKUP_FAILED'},502);
      authUser=(listed.data?.users||[]).find((x:any)=>low(x.email)===low(targetUser.email))||null;
      if((listed.data?.users||[]).length<1000){scanComplete=true;break}
     }
     if(!authUser&&!scanComplete)return json({error:'AUTH_DIRECTORY_SCAN_LIMIT'},503);
    }
    const before=await sb.from('users').select('id,password,must_change_password').eq('id',target).maybeSingle();if(before.error)throw before.error;if(!before.data)return json({error:'TARGET_USER_NOT_FOUND'},404);
    const changed=await sb.from('users').update({password:newPassword,must_change_password:false,updated_at:now}).eq('id',target).select('id').maybeSingle();if(changed.error)throw changed.error;if(!changed.data)return json({error:'PASSWORD_UPDATE_NOT_CONFIRMED'},500);
    if(authUser){
     const authUpdate=await sb.auth.admin.updateUserById(String(authUser.id),{password:newPassword});
     if(authUpdate.error){await sb.from('users').update({password:before.data.password,must_change_password:before.data.must_change_password,updated_at:now}).eq('id',target);return json({error:'AUTH_PASSWORD_SYNC_FAILED'},502)}
    }
    const verify=await sb.from('users').select('password').eq('id',target).maybeSingle();if(verify.error)throw verify.error;if(!verify.data||String(verify.data.password||'')!==newPassword)return json({error:'PASSWORD_UPDATE_NOT_CONFIRMED'},500);
    const revoke=await sb.from('platform_sessions').update({status:'revoked',revoked_at:now}).eq('school_id',schoolId).eq('user_id',target).eq('status','active');
    if(revoke.error)console.error('[platform-directory-password-session-revoke]',requestId,revoke.error);
    console.info('[platform-directory-password-reset]',{requestId,schoolId,actorUserId:userId,targetUserId:target,authSynced:Boolean(authUser)});
    return json({ok:true,userId:target,schoolId,authSynced:Boolean(authUser),sessionsRevoked:!revoke.error,requestId});
   }
   if(action==='set-user-status'){
    const target=t(body.userId,100),status=low(body.status);if(!target||!['pending','active','disabled'].includes(status))return json({error:'INVALID_INPUT'},400);const targetUser=await belongs(target);if(!targetUser)return json({error:'TARGET_USER_OUTSIDE_SCHOOL'},403);if(['owner','manager'].includes(low(targetUser.role))&&target!==userId)return json({error:'PROTECTED_ACCOUNT'},403);
    const beforeM=await sb.from('school_members').select('id,school_id,user_id,status,role,email').eq('school_id',schoolId).eq('user_id',target);if(beforeM.error)throw beforeM.error;
    let memberships:any[]=statusChangeMemberships(beforeM.data||[],targetUser,schoolId,status),createdMembershipId='';
    if(!memberships.length&&(beforeM.data||[]).length)return json({error:'لا يمكن تغيير عضوية ملغاة دون طلب إعادة تفعيل صريح لحساب المدرسة نفسه.',code:'MEMBERSHIP_REACTIVATION_REQUIRED',requestId},409);
    if(!memberships.length){
      if(String(targetUser.school_id||'')!==schoolId)return json({error:'TARGET_USER_OUTSIDE_SCHOOL'},403);
      const mi=await sb.from('school_members').insert({school_id:schoolId,user_id:target,email:targetUser.email,role:targetUser.role,status:targetUser.status||'pending'}).select('*').single();if(mi.error)throw mi.error;memberships=[mi.data];createdMembershipId=String(mi.data.id||'');
    }
    const membershipIds=memberships.map((m:any)=>String(m.id));
    const mq=await sb.from('school_members').update({status,updated_at:now}).eq('school_id',schoolId).eq('user_id',target).in('id',membershipIds).select('*');if(mq.error)throw mq.error;
    const uu=await sb.from('users').update({status,active:status==='active',updated_at:now}).eq('id',target).select('id,status,active,school_id').maybeSingle();
    if(uu.error||!uu.data){
      for(const m of memberships){if(createdMembershipId&&String(m.id)===createdMembershipId)await sb.from('school_members').delete().eq('id',m.id);else await sb.from('school_members').update({status:m.status,updated_at:now}).eq('id',m.id)}
      if(uu.error)throw uu.error;return json({error:'USER_STATUS_UPDATE_NOT_CONFIRMED',requestId},500);
    }
    const verifyM=await sb.from('school_members').select('id,status').eq('school_id',schoolId).eq('user_id',target).in('id',membershipIds);if(verifyM.error)throw verifyM.error;
    const membershipOk=(verifyM.data||[]).length===membershipIds.length&&(verifyM.data||[]).every((m:any)=>low(m.status)===status);const userOk=low(uu.data.status)===status&&Boolean(uu.data.active)===(status==='active');
    if(!membershipOk||!userOk)return json({error:'ACCOUNT_STATUS_SYNC_FAILED',requestId},500);
    return json({ok:true,userId:target,schoolId,status,memberships:verifyM.data||[],requestId});
   }
   if(action==='delete-user'){
    const target=t(body.userId,100);if(!target||target===userId)return json({error:'INVALID_TARGET'},400);const targetUser=await belongs(target);if(!targetUser)return json({error:'TARGET_USER_OUTSIDE_SCHOOL'},403);if(['owner','manager'].includes(low(targetUser.role)))return json({error:'PROTECTED_ACCOUNT'},403);
    const del=await sb.from('school_members').delete().eq('school_id',schoolId).eq('user_id',target);if(del.error)throw del.error;const remain=await sb.from('school_members').select('school_id,role,status').eq('user_id',target).neq('status','deleted').limit(1);if(remain.error)throw remain.error;if(!(remain.data||[]).length)await sb.from('users').delete().eq('id',target);else{const r=remain.data[0];await sb.from('users').update({school_id:r.school_id,role:r.role,status:r.status,active:r.status==='active'}).eq('id',target)}return json({ok:true,userId:target,requestId});
   }
   const x=body.user||{},email=low(x.email),name=t(x.full_name||x.name,300),rawTarget=t(x.id,100),target=(rawTarget.startsWith('user_')||rawTarget.startsWith('reg_'))?'':rawTarget,targetRole=low(x.role),requestedStatus=low(x.status||'pending');if(!email||!name||!targetRole)return json({error:'USER_FIELDS_REQUIRED'},400);if(!['pending','active','disabled'].includes(requestedStatus))return json({error:'STATUS_INVALID'},400);if(['owner','manager','system_admin'].includes(targetRole))return json({error:'ROLE_NOT_ALLOWED_FOR_MANAGER_CREATE'},403);let user:any=null;
   if(target){user=await belongs(target);if(!user)return json({error:'TARGET_USER_OUTSIDE_SCHOOL'},403)}else{const q=await sb.from('users').select('*').eq('email',email).limit(1).maybeSingle();if(q.error)throw q.error;user=q.data;if(user&&String(user.school_id||'')!==schoolId){const m=await sb.from('school_members').select('id').eq('school_id',schoolId).eq('user_id',user.id).neq('status','deleted').limit(1);if(m.error)throw m.error;if(!(m.data||[]).length)return json({error:'EMAIL_BELONGS_TO_ANOTHER_SCHOOL'},409)}}
   if(user){if(['owner','manager'].includes(low(user.role)))return json({error:'PROTECTED_ACCOUNT'},403);const updateRow:any={full_name:name,email,role:targetRole,status:requestedStatus,active:requestedStatus==='active',updated_at:now};const newPassword=t(x.password,300);if(newPassword)updateRow.password=newPassword;const up=await sb.from('users').update(updateRow).eq('id',user.id).select('*').single();if(up.error)throw up.error;user=up.data}else{const ins=await sb.from('users').insert({school_id:schoolId,full_name:name,email,password:t(x.password,300)||null,role:targetRole,status:requestedStatus,active:requestedStatus==='active'}).select('*').single();if(ins.error)throw ins.error;user=ins.data}
   const existingM=await sb.from('school_members').select('*').eq('school_id',schoolId).eq('user_id',user.id).eq('role',targetRole).neq('status','deleted').limit(1).maybeSingle();if(existingM.error)throw existingM.error;let membership:any=null;
   if(existingM.data){const mu=await sb.from('school_members').update({email,status:requestedStatus,updated_at:now}).eq('id',existingM.data.id).select('*').single();if(mu.error)throw mu.error;membership=mu.data}else{const mi=await sb.from('school_members').insert({school_id:schoolId,user_id:user.id,email,role:targetRole,status:requestedStatus}).select('*').single();if(mi.error)throw mi.error;membership=mi.data}
   const verifyU=await sb.from('users').select('id,school_id,email,role,status,active').eq('id',user.id).single();if(verifyU.error)throw verifyU.error;const verifyM=await sb.from('school_members').select('id,school_id,user_id,email,role,status').eq('id',membership.id).single();if(verifyM.error)throw verifyM.error;
   if(String(verifyM.data.school_id)!==schoolId||String(verifyM.data.user_id)!==String(user.id)||low(verifyM.data.status)!==requestedStatus||low(verifyU.data.status)!==requestedStatus||Boolean(verifyU.data.active)!==(requestedStatus==='active'))return json({error:'ACCOUNT_CREATE_SYNC_FAILED',requestId},500);
   return json({ok:true,user:verifyU.data,membership:verifyM.data,school:schoolQ.data,schoolId,requestId});
  }
  return json({error:'ACTION_UNSUPPORTED',requestId},400);
 }catch(e){console.error('[platform-directory]',requestId,e);const failure=loginServiceFailure(e,requestId);return json(failure.body,failure.status)}
});

