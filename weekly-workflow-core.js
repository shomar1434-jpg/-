(function(root){'use strict';
const digits=v=>String(v??'').replace(/[٠-٩۰-۹]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)>=0?'٠١٢٣٤٥٦٧٨٩'.indexOf(c):'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
function periodKey(w){const year=digits(w?.year||'').match(/\d{4}/)?.[0]||'',raw=digits(w?.term||'').replace(/\s+/g,' ').trim(),term=/الأول|الاول|semester_1|^1$/.test(raw)?'1':/الثاني|semester_2|^2$/.test(raw)?'2':/الثالث|semester_3|^3$/.test(raw)?'3':raw,number=digits(w?.number||w?.week_number||'').match(/\d+/)?.[0]||'';return year&&term&&number?[year,term,String(Number(number))].join('|'):''}
function mergeSubmission(a,b){if(!a)return {...b,source_submission_keys:[b.cloud_submission_key].filter(Boolean)};const newest=String(b.updated_at||b.submitted_at||'')>=String(a.updated_at||a.submitted_at||'')?b:a,old=newest===b?a:b,items={...(old.items||{})};for(const [key,item] of Object.entries(newest.items||{})){const prior=items[key];if(prior&&JSON.stringify(prior)!==JSON.stringify(item))items[key]={...item,previous_variants:[...(item.previous_variants||[]),{...prior,previous_variants:undefined}]};else items[key]=item}return {...old,...newest,items,source_submission_keys:[...new Set([...(a.source_submission_keys||[]),a.cloud_submission_key,...(b.source_submission_keys||[]),b.cloud_submission_key].filter(Boolean))]}}
function wait(promise,ms=60000){let timer;return Promise.race([promise,new Promise((_,reject)=>timer=setTimeout(()=>reject(new Error('لم يكتمل التأكيد خلال المهلة؛ احتفظ النظام بالمسودة. أعد المحاولة دون إعادة رفع الملف.')),ms))]).finally(()=>clearTimeout(timer))}
function planKey(p){return p.reopen_only===true?'weekly_reopened_plan_v1:'+p.week_id:'weekly_active_plan_v1'}
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v}
async function publicationSnapshot(engine,p){
 const key=planKey(p),res=await engine.pullSchoolUsers('weekly_teacher_work',[key]);
 if(!Array.isArray(res?.items)||res.ok===false||String(res.reviewerId)!==String(p.reviewer_id)||String(res.schoolId)!==String(p.school_id))throw new Error('تعذرت قراءة حالة النشر السابقة؛ لم تبدأ إعادة النشر.');
 const map=new Map();
 for(const row of res.items){if(row.deleted_at||row.state_key!==key)continue;try{const v=JSON.parse(row.payload.value);if(v.school_id===p.school_id&&String(v.teacher_id)===String(row.owner_key))map.set(String(row.owner_key),v)}catch(_){}}
 return map;
}
async function publishVerified(engine,teacherId,p,snapshot){
 const previous=snapshot?.get(String(teacherId));
 if(previous&&Object.keys(p).every(k=>k==='published_at'||k==='reviewer_role'||JSON.stringify(canonical(previous[k]))===JSON.stringify(canonical(p[k]))))return previous;
 const r=await engine.publishWeeklyPlan(teacherId,p);
 if(r?.ok!==true||String(r.ownerKey)!==String(teacherId)||r.stateKey!==planKey(p)||String(r.weekId)!==String(p.week_id)||String(r.reviewerId)!==String(p.reviewer_id))throw new Error('لم يتأكد وصول الخطة: إيصال النشر غير مطابق.');
 return p;
}
root.WeeklyWorkflowCore={periodKey,mergeSubmission,wait,publicationSnapshot,publishVerified};
})(typeof window!=='undefined'?window:globalThis);

