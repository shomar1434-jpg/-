/* RL254 additive extension: original page, school keys, save, archives and session remain authoritative. */
(function(){
'use strict';if(window.OperationalPlanAdditions||window.SCHOOL_SECTION_ADDITIONS_DISABLED)return;
const originalPlanPrint=window.preparePrint;const baseNav=window.nav,baseLoad=window.load;let loaded=!!state.meta;
function assertPlanReady(){requireOperationalPlanScope();if(!loaded)throw new Error('انتظر اكتمال تحميل الخطة الأصلية قبل استخدام الإضافات');}
let progFormOwners=[];
const _hijriFmt=(()=>{try{return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'})}catch(e){return null}})();
const BUILDER_FIELD_MAP={name:"name",type:"ptype",parent:"parent",code:"refCode",strat:"strategicText",op:"operational",desc:"desc",mech:"mech",start:"from",end:"to",audience:"target",reqs:"req",main:"owners",support:"supports",external:"external",kpi:"indicator",unit:"kpiUnit",target:"desired",baseline:"baseline",bdate:"bdate",bsrc:"bsrc",tool:"tool",evidence:"evidence",survey:"survey"};
let _builderRenderT=null;
const PlanBridge={
  ready:true,
  builderState(){const b=ensureBuilderState();return {m:builderMeta(),progs:(state.programs||[]).map(builderView),f:b.f,i:b.i,imp:b.imp}},
  views(){return (state.programs||[]).map(builderView)},
  getLogo(){return ensureBuilderState().logo||""},
  setLogo(x){assertPlanReady();ensureBuilderState().logo=x||"";this.changed()},
  addProgram(obj){assertPlanReady();
    const rec={id:obj.id||uid(),name:"",domain:"",standard:"",strategic:"",operational:"",baseline:"",desired:"",parent:"",desc:"",methods:[],from:"",to:"",target:"",targetCount:"",place:"",cost:"",req:"",ownerId:"",supportId:"",external:"",indicator:"",supervision:"",refCode:"",refIndicator:"",status:"",verification:"",motivation:"",followId:"",createdIn:"builder"};
    state.programs.push(rec);const v=builderView(rec);
    Object.keys(obj).forEach(k=>{if(k!=="id"&&k in v&&obj[k]!=null&&obj[k]!=="")v[k]=obj[k]});
    rec.manualEdits={};this.changed(true);return rec.id;
  },
  deleteProgram(id){assertPlanReady();const i=state.programs.findIndex(p=>p.id===id);if(i>=0)state.programs.splice(i,1);const b=ensureBuilderState();delete b.f[id];delete b.i[id];delete b.imp[id];this.changed(true)},
  changed(full){
    assertPlanReady();scheduleAutoSave();
    clearTimeout(_builderRenderT);
    _builderRenderT=setTimeout(()=>{try{
      document.querySelectorAll('[data-key]').forEach(el=>{if(document.activeElement!==el)setKeyedFieldValue(el,state.fields?.[el.dataset.key])});
      ["renderPrograms","renderAssignments","renderTracking","renderProgramTimeline","updateStats","updateAcademicYearUI"].forEach(f=>{try{if(typeof window[f]==="function")window[f]()}catch(e){}});
    }catch(e){}},full?200:900);
  },
  resize(h){const fr=document.getElementById("builderFrame");if(fr&&h)fr.style.height=Math.max(600,Math.ceil(h)+8)+"px"},
  openPlanSection(id){nav(id)},
};
const PLAN_IMPORT_FIELD_LABELS={schoolName:"اسم المدرسة",stage:"المرحلة",ministryNo:"الرقم الوزاري",eduAdmin:"إدارة التعليم",educationOffice:"مكتب التعليم",city:"المدينة/المحافظة",address:"العنوان",schoolPhone:"هاتف المدرسة",schoolEmail:"البريد الإلكتروني",buildingType:"نوع المبنى",year:"العام الدراسي",term:"الفصل الدراسي",studentsCount:"عدد الطلاب/الطالبات",teachersCount:"عدد المعلمين/المعلمات",adminsCount:"عدد الإداريين/الإداريات",schoolLocation:"موقع المدرسة",principalName:"مدير/ة المدرسة",principalQualification:"المؤهل",principalMobile:"جوال المدير/ة",facilities:"المرافق التعليمية والخدمية",stageGoals:"أهداف المرحلة",intro:"المقدمة",principalWord:"كلمة مدير/ة المدرسة",theories:"النظريات المطبقة",vision:"الرؤية",mission:"الرسالة",values:"القيم",schoolGoals:"الأهداف التفصيلية للمدرسة",strengths:"نقاط القوة",weaknesses:"نقاط الضعف",opportunities:"الفرص",threats:"التهديدات/التحديات",issues:"القضايا الملحة",sources:"مصادر بناء الخطة",finalAgenda:"محاور الاجتماع الختامي",finalRecommendations:"التوصيات",conclusion:"الخاتمة"};
function openProgram(i=-1){editProgram=i;programForm.style.display='block';let p=i>=0?state.programs[i]:{};pDomain.value=p.domain||"";pStandard.innerHTML=options(DOMAINS[p.domain]||[],p.standard||"");pStrategic.value=p.strategic||"";pOperational.value=p.operational||"";pBaseline.value=p.baseline||"";pDesired.value=p.desired||"";pParent.value=p.parent||"";pName.value=p.name||"";pDesc.value=p.desc||"";[...pMethod.options].forEach(o=>o.selected=(p.methods||[]).includes(o.value));pFrom.value=p.from||"";pTo.value=p.to||"";pTarget.value=p.target||"";pTargetCount.value=p.targetCount||"";pPlace.value=p.place||"";pCost.value=p.cost||"";pReq.value=p.req||"";pOwner.innerHTML=personOptions("");pOwnerText.value="";progFormOwners=programOwners(p).map(o=>({id:o.id,text:o.text||o.label}));renderFormOwners();pSupport.innerHTML=personOptions(p.supportId||"");pExternal.value=p.external||"";pIndicator.value=p.indicator||"";pSupervision.value=p.supervision||"";fillProgramRefOptions(p.refCode||"",p);pRefIndicator.value=p.refIndicator||((REFERENCE_INDICATORS.find(r=>r.code===p.refCode)||{}).indicator||"");setKeyedFieldValue(pDomain,p.domain||"");setKeyedFieldValue(pStandard,p.standard||"");setKeyedFieldValue(pStrategic,p.strategic||p.strategicText||"");progFormSupports=programSupports(p).map(o=>({id:o.id,text:o.text}));pSupport.value='';document.getElementById('pSupportText').value='';renderFormSupports();pRefIndicator.value=indicatorTerms(pRefIndicator.value);pIndicator.value=indicatorTerms(pIndicator.value);programForm.scrollIntoView({behavior:'smooth'})}
function saveProgram(){if(!pName.value||!pDomain.value||!pStandard.value||!pStrategic.value)return alert("أكمل اسم البرنامج والمجال والمعيار والهدف الاستراتيجي.");if(!validDate(pFrom.value)||!validDate(pTo.value))return alert("اكتب التاريخ بصيغة يوم-شهر-سنة مثل 01-09-1448.");let p={...(editProgram>=0?state.programs[editProgram]:{}),id:editProgram>=0?state.programs[editProgram].id:uid(),domain:pDomain.value,standard:pStandard.value,strategic:pStrategic.value,operational:pOperational.value,baseline:pBaseline.value,desired:pDesired.value,parent:pParent.value,name:pName.value,desc:pDesc.value,methods:[...pMethod.selectedOptions].map(o=>o.value),from:pFrom.value,to:pTo.value,target:pTarget.value,targetCount:pTargetCount.value,place:pPlace.value,cost:pCost.value,req:pReq.value,ownerId:pOwner.value,supportId:pSupport.value,external:pExternal.value,indicator:pIndicator.value,supervision:pSupervision.value,refCode:pRefCode.value,refIndicator:pRefIndicator.value,status:editProgram>=0?(state.programs[editProgram].status||""):"",verification:editProgram>=0?(state.programs[editProgram].verification||""):"",motivation:editProgram>=0?(state.programs[editProgram].motivation||""):"",followId:editProgram>=0?(state.programs[editProgram].followId||""):""};if(pOwnerText.value.trim()||pOwner.value)addFormOwner();setProgramOwners(p,progFormOwners.slice());if(document.getElementById('pSupportText').value.trim()||pSupport.value)addFormSupport();setProgramSupports(p,progFormSupports.slice());p.indicator=indicatorTerms(p.indicator);p.refIndicator=indicatorTerms(p.refIndicator);
if(REFERENCE_INDICATORS.some(r=>r.code===p.refCode&&r.indicator===p.refIndicator))delete p.refReview;
if(editProgram>=0){const old=state.programs[editProgram];p.manualEdits=Object.assign({},old.manualEdits||{});Object.keys(p).forEach(k=>{if(k!=="manualEdits"&&JSON.stringify(p[k]??"")!==JSON.stringify(old[k]??""))p.manualEdits[k]=true});
  {const visibleOld=(old.methods||[]).filter(m=>METHODS.includes(m));
   if(JSON.stringify(p.methods||[])===JSON.stringify(visibleOld)){p.methods=old.methods||[];delete p.manualEdits.methods}
   else{const custom=String(old.mech||"").split("\n").map(x=>x.trim()).filter(x=>x&&!METHODS.includes(x));p.mech=custom.concat(p.methods||[]).join("\n")}}}
if(editProgram>=0)state.programs[editProgram]=p;else state.programs.push(p);closeProgram();renderPrograms();renderAssignments();renderTracking();updateStats();saveAll(false)}
function renderPrograms(){programList.innerHTML=state.programs.length?state.programs.map((p,i)=>`<div class="program-card"><div class="program-head"><div><small>المجال</small><b>${esc(p.domain)}</b></div><div><small>المعيار</small><b>${esc(p.standard)}</b>${p.refReview?' <span class="pill" style="background:#FFF4E5;color:#9A5B12">راجع المؤشر</span>':""}</div><div><small>الهدف الاستراتيجي</small><b>${esc(p.strategic||p.strategicText||"")}</b></div><div><small>خط الأساس</small><b>${esc(p.baseline)}</b></div><div><small>المستهدف</small><b>${esc(p.desired||"")}</b></div></div><div class="program-body"><div><b>${esc(p.name)}</b><p>${esc(p.desc)}</p></div><div><small>أساليب التنفيذ</small><p>${esc(progMethodsLabel(p))}</p><small>المدة</small><p>${esc(progFromLabel(p))} ← ${esc(progToLabel(p))}</p></div><div><small>مسؤول التنفيذ</small><p>${esc(ownerLabel(p))}</p><small>مؤشر التحقق</small><p>${esc(indicatorTerms(p.indicator))}</p></div><div><button class="btn primary" onclick="openProgramInBuilder('${p.id}')">البطاقة والمتابعة والأثر</button> <button class="btn secondary" onclick="openProgram(${i})">تعديل</button> <button class="btn danger" onclick="state.programs.splice(${i},1);renderPrograms();renderAssignments();renderTracking();updateStats()">حذف</button></div></div></div>`).join(''):'<div class="empty">لا توجد برامج حتى الآن.</div>';renderTracking();renderAccountabilities();renderThanks()}
function renderProgramTimeline(){
  if(!window.programTimelineTable)return;
  if(!state.programs.length){
    programTimelineTable.innerHTML='<div class="empty">تظهر الخطة الزمنية تلقائيًا بعد إضافة برامج الخطة.</div>';
    return;
  }
  programTimelineTable.innerHTML=`<div class="table-wrap"><table class="timeline-table"><thead><tr>
    <th>م</th><th>اسم البرنامج</th><th>المجال</th><th>من</th><th>إلى</th><th>مسؤول التنفيذ</th><th>الحالة</th><th>ملاحظات زمنية</th>
  </tr></thead><tbody>${state.programs.map((p,i)=>{
    let c=p.status==="نفذ"?"done":p.status==="متأخر"||p.status==="لم ينفذ"?"late":p.status==="قيد التنفيذ"?"active":"planned";
    return `<tr><td>${i+1}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.domain)}</td><td>${esc(progFromLabel(p))}</td><td>${esc(progToLabel(p))}</td><td>${esc(ownerLabel(p))}</td><td><span class="timeline-chip ${c}">${esc(p.status||"مخطط")}</span></td><td><input value="${esc(p.timelineNote||"")}" oninput="state.programs[${i}].timelineNote=this.value"></td></tr>`;
  }).join("")}</tbody></table></div>`;
}
function renderAssignments(){teamAssignments.innerHTML=state.team.length?state.team.map((t,i)=>`<div class="program-card"><div class="program-head"><div><small>المكلف</small><b>${esc(personName(t.personId))}</b></div><div><small>الدور</small><b>${esc(personRole(t.personId))}</b></div><div><small>صفة الفريق</small><b>${esc(t.teamRole)}</b></div><div><small>المهمة</small><b>${esc(t.task)}</b></div><div><span class="pill">خطاب تكليف</span></div></div></div>`).join(''):'<div class="empty">أضف أعضاء فريق التخطيط أولًا.</div>';
programAssignments.innerHTML=state.programs.length?`<div class="table-wrap"><table><thead><tr><th>م</th><th>اسم البرنامج</th><th>من</th><th>إلى</th><th>المنفذ</th><th>الصفة</th><th>المسمى الوظيفي</th><th>التوقيع</th></tr></thead><tbody>${assignmentRowsHTML()}</tbody></table></div>`:'<div class="empty">لا توجد برامج.</div>'}
function renderTracking(){motivationTable.innerHTML=state.programs.length?`<div class="table-wrap"><table><thead><tr><th>م</th><th>اسم البرنامج</th><th>المسؤول المنفذ</th><th>أساليب التحفيز</th><th>ملاحظات</th></tr></thead><tbody>${state.programs.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${esc(ownerLabel(p))}</td><td><input value="${esc(p.motivation||"")}" oninput="state.programs[${i}].motivation=this.value"></td><td><input value="${esc(p.motivationNote||"")}" oninput="state.programs[${i}].motivationNote=this.value"></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">أضف برامج لتظهر تلقائيًا.</div>';
indicatorTable.innerHTML=state.programs.length?`<div class="table-wrap"><table><thead><tr><th>م</th><th>اسم البرنامج</th><th>تاريخ التفعيل</th><th>مؤشر تحقق البرنامج</th><th>نوع التحقق</th></tr></thead><tbody>${state.programs.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${esc(progFromLabel(p))} إلى ${esc(progToLabel(p))}</td><td>${esc(indicatorTerms(p.indicator))}</td><td><select onchange="state.programs[${i}].verification=this.value"><option></option><option ${p.verification==='عالي'?'selected':''}>عالي</option><option ${p.verification==='متوسط'?'selected':''}>متوسط</option><option ${p.verification==='منخفض'?'selected':''}>منخفض</option></select></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">أضف برامج لتظهر تلقائيًا.</div>';
followTable.innerHTML=state.programs.length?`<div class="table-wrap"><table><thead><tr><th>م</th><th>اسم البرنامج</th><th>من</th><th>إلى</th><th>مسؤول التنفيذ</th><th>مستوى التنفيذ</th><th>مسؤول المتابعة</th><th>الصفة الإدارية</th><th>التوقيع</th></tr></thead><tbody>${state.programs.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${esc(progFromLabel(p))}</td><td>${esc(progToLabel(p))}</td><td>${esc(ownerLabel(p))}</td><td><select onchange="state.programs[${i}].status=this.value;updateStats();renderAccountabilities();renderThanks();renderProgramTimeline()"><option></option><option ${p.status==='نفذ'?'selected':''}>نفذ</option><option ${p.status==='متأخر'?'selected':''}>متأخر</option><option ${p.status==='لم ينفذ'?'selected':''}>لم ينفذ</option></select></td><td><select onchange="state.programs[${i}].followId=this.value">${personOptions(p.followId||"")}</select></td><td>${esc(personRole(p.followId))}</td><td></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">أضف برامج لتظهر تلقائيًا.</div>'}
function fillAccountabilityFromProgram(){
  let p=state.programs.find(x=>x.id===accProgram.value);
  accOwner.value=p?ownerLabel(p):"";
  accRole.value=p?personRole(p.ownerId):"";
  accFrom.value=p?.from||"";
  accTo.value=p?.to||"";
}
function renderAccountabilities(){
  refreshAccountabilityProgramOptions();
  if(window.accProgram){
    accProgram.onchange=fillAccountabilityFromProgram;
  }
  accountabilityTable.innerHTML=state.accountabilities.length?`<div class="table-wrap"><table><thead><tr><th>م</th><th>البرنامج</th><th>المسؤول</th><th>سبب عدم التنفيذ</th><th>رأي المدير/ة</th><th>الموعد البديل</th><th>إجراء</th></tr></thead><tbody>${state.accountabilities.map((a,i)=>{let p=state.programs.find(x=>x.id===a.programId);return `<tr><td>${i+1}</td><td>${esc(p?.name||"")}</td><td>${esc(personName(a.ownerId))}</td><td>${esc(a.reason)}</td><td>${esc(a.decision)}</td><td>${esc(a.reschedule)}</td><td><button class="btn danger" onclick="state.accountabilities.splice(${i},1);renderAccountabilities();saveAll(false)">حذف</button></td></tr>`}).join("")}</tbody></table></div>`:'<div class="empty">لا توجد استمارات مساءلة محفوظة.</div>';
}
function renderThanks(){
  let done=state.programs.filter(p=>p.status==="نفذ");
  thanksList.innerHTML=done.length?programOwnerPairs(done,true).map(({p,o})=>`<div class="program-card"><div class="program-head"><div><small>المنفذ</small><b>${esc(o.label)}</b></div><div><small>المسمى الوظيفي</small><b>${esc(o.role||"")}</b></div><div><small>البرنامج</small><b>${esc(p.name)}</b></div><div><small>العام الدراسي</small><b>${esc(state.fields.year||"")}</b></div><div><span class="pill">شهادة جاهزة للطباعة</span></div></div><div class="program-body" style="grid-template-columns:1fr .25fr"><div><p>بعد الاطلاع على تقارير سير برامج خطة المدرسة، نتقدم بخالص الشكر والتقدير للمنفذ/ة على الجهود المخلصة في تنفيذ البرنامج في الزمن المحدد.</p></div><div><button class="btn secondary" onclick="preparePrint()">طباعة</button></div></div></div>`).join(""):'<div class="empty">تظهر شهادات الشكر تلقائيًا بعد تسجيل أي برنامج بحالة «نفذ».</div>';
}
function collectCurrentFormValues(){
  state.fields=state.fields||{};
  document.querySelectorAll('[data-key]').forEach(el=>{
    if(el.type==="checkbox") state.fields[el.dataset.key]=!!el.checked;
    else if(el.tagName==="SELECT"&&!el.value&&String(state.fields[el.dataset.key]||"").trim()) return; // لا تمسح قيمة محفوظة بسبب قائمة لا تحتويها
    else state.fields[el.dataset.key]=el.value;
  });
  state.meta=state.meta||{};
  if(!state.meta.academicYear)state.meta.academicYear=normalizeAcademicYear(state.fields.year||"");
  state.meta.lastSavedAt=new Date().toISOString();
}
function renderVisualPreviews(announce=false){
  const grid=document.getElementById("visualPreviewGrid");
  const status=document.getElementById("visualStatus");
  if(!grid)return;

  document.querySelectorAll("[data-key]").forEach(el=>state.fields[el.dataset.key]=el.value);

  const programs=state.programs||[];
  const implemented=programs.filter(p=>p.status==="نفذ");
  const delayed=programs.filter(p=>p.status==="متأخر"||p.status==="لم ينفذ");
  const rate=programs.length?Math.round((implemented.length/programs.length)*100):0;
  const difficulties=state.difficulties||[];
  const domains=Object.keys(DOMAINS);

  const txt=(v,fallback="لم تُدخل البيانات بعد")=>String(v||"").trim()||fallback;
  const short=(v,n=150)=>{v=String(v||"").trim();return v.length>n?v.slice(0,n)+"…":v};
  const logo='https://salogos.b-cdn.net/logos/svg/1774895141785-5zgexuf8.svg';
  const brand=()=>`<div class="vbrand"><div><b>المملكة العربية السعودية</b><br>وزارة التعليم<br>${esc(txt(state.fields.eduAdmin,"إدارة التعليم"))}</div><img src="${logo}"><div class="vleft"><b>${esc(txt(state.fields.schoolName,"اسم المدرسة"))}</b><br>الخطة التشغيلية<br>${esc(txt(state.fields.year,"العام الدراسي"))}</div></div>`;
  const page=(no,title,body,cls="")=>`<article class="vpage ${cls} visual-flash"><span class="vpage-no">${no}/10</span>${cls.includes("vcover")?"":brand()}${cls.includes("vcover")?"":`<div class="vtitle">${title}</div>`}${body}</article>`;

  const domainCounts=domains.map(d=>({name:d,count:programs.filter(p=>p.domain===d).length}));
  const maxDomain=Math.max(1,...domainCounts.map(x=>x.count));
  const topPrograms=programs.slice(0,7);
  const indicatorPrograms=programs.filter(p=>p.indicator||p.refIndicator).slice(0,7);
  const values=String(state.fields.values||"").split(/\n|،/).map(x=>x.trim()).filter(Boolean).slice(0,10);

  let pages=[];

  pages.push(page("01","",`
    <div class="vcover-inner">
      <img class="vcover-logo" src="${logo}">
      <h2>الخطة التشغيلية</h2>
      <h3>${esc(txt(state.fields.schoolName,"اسم المدرسة"))}</h3>
      <p>${esc(txt(state.fields.stage,"المرحلة التعليمية"))}</p>
      <p>${esc(txt(state.fields.year,"العام الدراسي"))}</p>
      <p>${esc(txt(state.fields.principalName,"مدير/ة المدرسة"))}</p>
    </div>`,"vcover"));

  pages.push(page("02","الملخص التنفيذي",`
    <div class="vgrid-4">
      <div class="vmetric"><b>${programs.length}</b><span>إجمالي البرامج</span></div>
      <div class="vmetric"><b>${implemented.length}</b><span>برامج منفذة</span></div>
      <div class="vmetric"><b>${delayed.length}</b><span>متأخر/غير منفذ</span></div>
      <div class="vmetric"><b>${rate}%</b><span>نسبة الإنجاز</span></div>
    </div>
    <div class="vgrid-2" style="margin-top:10px">
      <div class="vcard"><h5>القضايا الرئيسية</h5><p>${esc(short(state.fields.issues,220)||"لم تُسجل قضايا رئيسية.")}</p></div>
      <div class="vcard"><h5>مصادر الخطة</h5><p>${esc(short(state.fields.sources,220)||"لم تُسجل مصادر الخطة.")}</p></div>
    </div>
    <div style="margin-top:10px">
      ${domainCounts.map(x=>`<div class="vbar-row"><span>${esc(x.name)}</span><div class="vbar"><i style="width:${Math.max(3,Math.round(x.count/maxDomain*100))}%"></i></div><b>${x.count}</b></div>`).join("")}
    </div>`));

  pages.push(page("03","الرؤية والرسالة والقيم",`
    <div class="vgrid-2">
      <div class="vcard"><h5>الرؤية</h5><p>${esc(txt(state.fields.vision))}</p></div>
      <div class="vcard"><h5>الرسالة</h5><p>${esc(txt(state.fields.mission))}</p></div>
    </div>
    <div class="vcard" style="margin-top:10px"><h5>القيم المؤسسية</h5>
      <div>${values.length?values.map(v=>`<span class="vtag">${esc(v)}</span>`).join(""):'<span class="vtag">لم تُدخل القيم بعد</span>'}</div>
    </div>
    <div class="vcard" style="margin-top:10px"><h5>أهداف المرحلة</h5><p>${esc(short(state.fields.stageGoals,300)||"لم تُدخل أهداف المرحلة بعد.")}</p></div>`));

  pages.push(page("04","تحليل الواقع المدرسي SWOT",`
    <div class="vgrid-2">
      <div class="vcard" style="border-top:4px solid var(--teal)"><h5>نقاط القوة</h5><p>${esc(short(state.fields.strengths,190))}</p></div>
      <div class="vcard" style="border-top:4px solid var(--blue)"><h5>نقاط الضعف</h5><p>${esc(short(state.fields.weaknesses,190))}</p></div>
      <div class="vcard" style="border-top:4px solid var(--green)"><h5>الفرص</h5><p>${esc(short(state.fields.opportunities,190))}</p></div>
      <div class="vcard" style="border-top:4px solid var(--gold)"><h5>التحديات</h5><p>${esc(short(state.fields.threats,190))}</p></div>
    </div>`));

  pages.push(page("05","الأهداف والمجالات والمعايير",`
    <div class="vgrid-2">
      <div>
        ${domainCounts.map(x=>`<div class="vbar-row"><span>${esc(x.name)}</span><div class="vbar"><i style="width:${Math.max(3,Math.round(x.count/maxDomain*100))}%"></i></div><b>${x.count}</b></div>`).join("")}
      </div>
      <div class="vcard"><h5>التوزيع حسب المجالات</h5>
        <div class="vdonut" style="--pct:${Math.max(1,rate)}%" data-label="${rate}%"></div>
        <p style="text-align:center">نسبة تنفيذ البرامج المسجلة حتى الآن</p>
      </div>
    </div>
    <table class="vmini-table" style="margin-top:10px"><thead><tr><th>المجال</th><th>المعايير المرجعية</th></tr></thead><tbody>
      ${domains.map(d=>`<tr><td>${esc(d)}</td><td>${esc((DOMAINS[d]||[]).join("، "))}</td></tr>`).join("")}
    </tbody></table>`));

  pages.push(page("06","خارطة البرامج والمبادرات",topPrograms.length?`
    <table class="vmini-table"><thead><tr><th>البرنامج</th><th>المجال</th><th>المعيار</th><th>المسؤول</th><th>الحالة</th></tr></thead><tbody>
      ${topPrograms.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.domain)}</td><td>${esc(p.standard)}</td><td>${esc(ownerLabel(p))}</td><td>${esc(p.status||"—")}</td></tr>`).join("")}
    </tbody></table>
    ${programs.length>7?`<p class="vsubtitle" style="margin-top:9px">يتم عرض أول 7 برامج في المعاينة، وتظهر جميع البرامج في مخرجات الطباعة.</p>`:""}`:
    `<div class="vempty">لم تُضف برامج إلى الخطة بعد.<br>عند إنشاء بطاقات البرامج ستظهر خارطة البرامج هنا تلقائيًا.</div>`));

  pages.push(page("07","الخارطة الزمنية للتنفيذ",topPrograms.length?`
    <div class="vtimeline">
      ${topPrograms.map((p,i)=>`<div class="vtime"><b>${esc(p.name)}</b><div class="vtime-track"><i style="width:${35+((i*9)%60)}%"></i></div><span>${esc(p.from||"—")} ← ${esc(p.to||"—")}</span></div>`).join("")}
    </div>
    <div class="vcard" style="margin-top:12px"><h5>ملاحظة تنفيذية</h5><p>الخارطة الزمنية تستمد أسماء البرامج وتواريخ «من–إلى» مباشرة من بطاقات البرامج في الخطة.</p></div>`:
    `<div class="vempty">لا توجد بيانات زمنية لأن بطاقات البرامج لم تُنشأ بعد.</div>`));

  pages.push(page("08","مؤشرات الأداء والتحقق",indicatorPrograms.length?`
    <table class="vmini-table"><thead><tr><th>البرنامج</th><th>رمز المؤشر</th><th>المؤشر المرجعي / مؤشر التحقق</th><th>نوع التحقق</th></tr></thead><tbody>
      ${indicatorPrograms.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.refCode||"—")}</td><td>${esc(short(indicatorTerms(p.refIndicator||p.indicator),95))}</td><td>${esc(p.verification||"—")}</td></tr>`).join("")}
    </tbody></table>`:
    `<div class="vempty">لا توجد مؤشرات مرتبطة بالبرامج حتى الآن.<br>استخدم «دليل بناء البرامج وفق المعايير والمؤشرات» أو أدخل مؤشر تحقق البرنامج.</div>`));

  pages.push(page("09","التنفيذ والتحديات",`
    <div class="vgrid-3">
      <div class="vmetric"><b>${implemented.length}</b><span>منفذ</span></div>
      <div class="vmetric"><b>${programs.filter(p=>p.status==="متأخر").length}</b><span>متأخر</span></div>
      <div class="vmetric"><b>${programs.filter(p=>p.status==="لم ينفذ").length}</b><span>لم ينفذ</span></div>
    </div>
    <div style="margin-top:10px">
      ${difficulties.length?`<table class="vmini-table"><thead><tr><th>البرنامج</th><th>الصعوبة</th><th>الإجراء</th><th>الحالة</th></tr></thead><tbody>
        ${difficulties.slice(0,6).map(d=>{let p=programs.find(x=>x.id===d.programId);return `<tr><td>${esc(p?.name||"")}</td><td>${esc(d.difficulty)}</td><td>${esc(d.action)}</td><td>${esc(d.status)}</td></tr>`}).join("")}
      </tbody></table>`:`<div class="vempty">لم تُسجل صعوبات تنفيذ حتى الآن.</div>`}
    </div>`));

  pages.push(page("10","الخلاصة التنفيذية والتوصيات",`
    <div class="vgrid-2">
      <div class="vcard"><h5>ملخص الإنجاز</h5><div class="vdonut" style="--pct:${Math.max(1,rate)}%" data-label="${rate}%"></div><p style="text-align:center">${implemented.length} من ${programs.length} برنامجًا مسجلًا بحالة «نفذ».</p></div>
      <div class="vcard"><h5>توصيات التطوير</h5><p>${esc(txt(state.fields.finalRecommendations,"لم تُدخل توصيات الاجتماع الختامي بعد."))}</p></div>
    </div>
    <div class="vgrid-2" style="margin-top:10px">
      <div class="vcard"><h5>مدير/ة المدرسة</h5><p>${esc(txt(state.fields.principalName,"—"))}</p></div>
      <div class="vcard"><h5>العام الدراسي</h5><p>${esc(txt(state.fields.year,"—"))}</p></div>
    </div>`));

  grid.innerHTML=pages.join("");
  if(status){
    status.textContent=`تم إنشاء ${pages.length} صفحات بصرية من بيانات الخطة الحالية${programs.length?`، وتتضمن ${programs.length} برنامجًا`:""}.`;
  }
  if(announce)grid.scrollIntoView({behavior:"smooth",block:"start"});
}
async function readPlanDocumentFile(file){
  const name=String(file.name||"").toLowerCase();
  const E=window.PlanImportEngine;
  if(name.endsWith(".pdf")||file.type==="application/pdf"){
    if(!window.pdfjsLib)throw new Error("تعذر تحميل مكتبة قراءة PDF. تأكد من اتصال الإنترنت ثم أعد المحاولة.");
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    const pages=await E.readPdf(await file.arrayBuffer(),pdfjsLib,(i,n)=>setPlanImportStatus("busy",`جارٍ قراءة صفحات الخطة... ${i} / ${n}`));
    return pages;
  }
  if(name.endsWith(".docx")){
    if(!window.mammoth)throw new Error("تعذر تحميل مكتبة قراءة Word. تأكد من اتصال الإنترنت ثم أعد المحاولة.");
    const res=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
    return E.docxHtmlToPages(res.value||"");
  }
  if(name.endsWith(".doc"))throw new Error("ملفات Word القديمة بصيغة DOC لا يمكن تحليلها داخل المتصفح مباشرة. احفظها من Word بصيغة DOCX ثم أعد الاستيراد.");
  throw new Error("الصيغة غير مدعومة. استخدم PDF أو Word بصيغة DOCX.");
}
function renderImportedPlanPreview(data){
  const entries=Object.entries(data.fields||{}).filter(([,v])=>String(v||"").trim());
  const progs=data.programs||[];
  planImportKpis.innerHTML=[
    [entries.length,"حقول تم التعرف عليها"],[progs.filter(p=>p._kind!=="مبادرة").length,"بطاقات برامج"],[progs.filter(p=>p._kind==="مبادرة").length,"مبادرات"],
    [(data.people||[]).length,"أسماء وأدوار"],[(data.meetings||[]).length,"اجتماعات"],[data.pagesCount||0,"صفحات مقروءة"]
  ].map(([n,l])=>`<div class="plan-import-kpi"><b>${n}</b><span>${l}</span></div>`).join("");
  planImportPreview.innerHTML=entries.length?entries.map(([k,v])=>`<div class="plan-import-field"><small>${esc(PLAN_IMPORT_FIELD_LABELS[k]||k)}</small><b>${esc(String(v).slice(0,260))}${String(v).length>260?"…":""}</b></div>`).join(""):`<div class="empty" style="grid-column:1/-1">لم يتم التعرف تلقائيًا على حقول أساسية.</div>`;
  const ppl=data.people||[],team=data.team||[];
  const extra=[];
  if(ppl.length)extra.push(`<div class="plan-import-block"><div class="plan-import-block-head"><label><input type="checkbox" id="planImportPeople" checked> الأسماء والأدوار وفريق التخطيط</label><small>${ppl.length} اسم — ${team.length} عضو فريق</small></div><div class="plan-import-chips">${ppl.map(p=>`<span>${esc(p.name)}<i>${esc(p.role||"")}</i></span>`).join("")}</div></div>`);
  if((data.meetings||[]).length)extra.push(`<div class="plan-import-block"><div class="plan-import-block-head"><label><input type="checkbox" id="planImportMeetings" checked> اجتماعات فريق التخطيط</label><small>${data.meetings.length}</small></div><div class="plan-import-chips">${data.meetings.map(m=>`<span>${esc(m.title)}<i>${esc([m.day,m.date].filter(Boolean).join(" "))}</i></span>`).join("")}</div></div>`);
  if((data.classStats||[]).length)extra.push(`<div class="plan-import-block"><div class="plan-import-block-head"><label><input type="checkbox" id="planImportClasses" checked> أعداد الطلاب والفصول</label><small>${data.classStats.length} صفوف</small></div><div class="plan-import-chips">${data.classStats.map(c=>`<span>${esc(c.grade)}<i>${esc(c.saudi)} طالب/ة — ${esc(c.classes)} فصول</i></span>`).join("")}</div></div>`);
  planImportProgramsBox.innerHTML=extra.join("")+(progs.length?`<div class="plan-import-block"><div class="plan-import-block-head"><label><input type="checkbox" id="planImportCheckAll" checked onchange="document.querySelectorAll('.plan-import-program-check').forEach(c=>c.checked=this.checked)"> البرامج والمبادرات المكتشفة</label><small>${progs.length}</small></div>
    <div class="plan-import-programs"><div class="plan-import-program-row head"><span></span><span>البرنامج / المبادرة</span><span>المجال — المعيار</span><span>الزمن</span><span>مسؤول التنفيذ</span><span>مؤشر التحقق</span></div>
    ${progs.map((p,i)=>`<div class="plan-import-program-row"><input type="checkbox" class="plan-import-program-check" data-index="${i}" checked style="width:auto"><b>${esc(p.name)}${p._kind==="مبادرة"?' <em class="pi-tag">مبادرة</em>':""}${(state.programs||[]).some(x=>PlanImportEngine.nk(x.name)===PlanImportEngine.nk(p.name))?' <em class="pi-tag pi-exist">موجود — يُدمج</em>':""}<small>ص ${p._page||"—"}</small></b><span>${esc(p.domain||"—")}<small>${esc(p.standard||p.standardText||"")}</small></span><span>${esc(p.from&&p.to?`${p.from} ← ${p.to}`:(p.timelineNote||"—"))}</span><span>${esc(splitOwnerText(p.ownerText).join("، ")||"—")}${splitOwnerText(p.ownerText).length>1?` <em class="pi-tag">${splitOwnerText(p.ownerText).length} منفذين</em>`:""}${p.supportText?`<small>${esc(p.supportText)}</small>`:""}</span><span>${esc(indicatorTerms(p.indicator||"—").slice(0,120))}</span></div>`).join("")}</div></div>`:"");
  const existing=progs.filter(p=>(state.programs||[]).some(x=>PlanImportEngine.nk(x.name)===PlanImportEngine.nk(p.name))).length;
  if(existing)planImportProgramsBox.insertAdjacentHTML("afterbegin",`<div class="note" style="margin-top:12px">${existing} من البرامج المكتشفة موجودة في الخطة مسبقًا: لن تُكرر، وتُدمج بياناتها حقلًا بحقل (في وضع «تعبئة الفارغ» تُملأ الخانات الفارغة فقط). الحقول التي عدّلتها يدويًا، وبيانات المتابعة وقياس الأثر وخطة التحسين، لا تُستبدل أبدًا.</div>`);
  planImportSourceText.textContent=(data.text||"").slice(0,30000)+(data.text&&data.text.length>30000?"\n… تم اختصار المعاينة فقط.":"");
  planImportWorkspace.style.display="block";
}
async function handlePlanDocumentFile(file){
  if(!file)return;
  try{
    setPlanImportStatus("busy","جارٍ قراءة الملف وتحليل محتوى الخطة...");planImportWorkspace.style.display="none";
    const pages=await readPlanDocumentFile(file);
    const chars=pages.reduce((a,p)=>a+(p.text||"").length,0);
    if(chars<30)throw new Error("لم يتم استخراج نص كافٍ. إذا كان PDF صورًا ممسوحة ضوئيًا فحوّله إلى PDF نصي أولًا.");
    setPlanImportStatus("busy","جارٍ تحليل الأقسام والجداول وبطاقات البرامج...");
    await new Promise(r=>setTimeout(r,20));
    importedPlanDocument=PlanImportEngine.analyzePages(pages,planImportCtx());importedPlanDocument.fileName=file.name;
    renderImportedPlanPreview(importedPlanDocument);
    const d=importedPlanDocument;
    setPlanImportStatus("ok",`تمت قراءة «${file.name}» (${d.pagesCount} صفحة) وتحليلها: ${Object.keys(d.fields).length} حقلًا، ${d.programs.length} برنامجًا/مبادرة، ${d.people.length} اسمًا. راجع البيانات ثم اضغط «عكس البيانات على النموذج».`);
  }catch(err){console.error("PLAN_IMPORT_ERROR",err);importedPlanDocument=null;setPlanImportStatus("bad",err?.message||"تعذر قراءة الملف.")}
}
function importedProgramToState(p,created,allowCreate){
  return{id:uid(),domain:p.domain||"",standard:p.standard||"",strategic:p.strategic||"",strategicText:p.strategicText||"",operational:p.operational||"",baseline:p.baseline||"",desired:p.desired||"",parent:p.parent||"",name:p.name||"",desc:p.desc||"",methods:p.methods||[],
    from:p.from||"",to:p.to||"",term:p.term||"",week:p.week||"",timelineNote:p.timelineNote||"",target:p.target||"",targetCount:p.targetCount||"",place:p.place||"",cost:p.cost||"",req:p.req||"",
    owners:splitOwnerText(p.ownerText).map(t=>({id:findOrCreatePersonByText(t,created,allowCreate),text:t})),
    supports:splitOwnerText(p.supportText).map(text=>({id:findOrCreatePersonByText(text,created,allowCreate),text})),
    ownerId:findOrCreatePersonByText(splitOwnerText(p.ownerText)[0]||p.ownerText,created,allowCreate),supportId:findOrCreatePersonByText(p.supportText,created,allowCreate),ownerText:splitOwnerText(p.ownerText)[0]||p.ownerText||"",supportText:p.supportText||"",external:p.external||"",
    indicator:indicatorTerms(p.indicator||""),supervision:p.supervision||"",refCode:p.refCode||"",refIndicator:indicatorTerms(p.refIndicator||""),status:"",verification:"",motivation:"",followId:"",
    importOrigin:{type:p._kind==="مبادرة"?"plan-initiative":"plan-document",page:p._page||"",file:importedPlanDocument?.fileName||"",importedAt:new Date().toISOString()}};
}
function applyImportedPlanDocument(){
  const D=importedPlanDocument;if(!D)return alert("اختر ملف خطة أولًا.");
  const mode=planImportMode.value,fields=D.fields||{},overwrite=mode==="overwrite";
  const currentYear=normalizeAcademicYear(state.meta?.academicYear||state.fields?.year||""),incomingYear=normalizeAcademicYear(fields.year||"");
  if(currentYear&&incomingYear&&currentYear!==incomingYear&&!confirm(`العام الدراسي في الملف (${fields.year}) يختلف عن العام الحالي (${state.fields.year||state.meta.academicYear}).\n\nهل تريد متابعة الاستيراد مع إبقاء العام الحالي دون تغييره؟`))return;
  state.fields=state.fields||{};const n={fields:0,people:0,team:0,meetings:0,classes:0,programs:0,updated:0,owners:0,protected:0};
  // 1) الحقول
  Object.entries(fields).forEach(([k,v])=>{v=String(v||"").trim();if(!v)return;
    if(k==="year"){if(currentYear&&incomingYear&&currentYear!==incomingYear)return;v=incomingYear;}
    const el=document.querySelector(`[data-key="${k}"]`);if(el&&el.tagName==="SELECT")v=matchSelectOption(el,v);
    if(!overwrite&&String(state.fields[k]||"").trim())return;
    state.fields[k]=v;n.fields++});
  if(state.fields.year&&!currentYear){state.meta=state.meta||{};state.meta.academicYear=normalizeAcademicYear(state.fields.year)}
  // 2) الأسماء وفريق التخطيط
  const idOf=new Map();
  if(document.getElementById("planImportPeople")?.checked!==false){
    const sameName=(a,b)=>PlanImportEngine.nk(a)===PlanImportEngine.nk(b);
    (D.people||[]).forEach(p=>{let ex=state.people.find(x=>sameName(x.name,p.name));
      if(!ex){ex={id:uid(),name:p.name,role:p.role||"",spec:p.spec||"",phone:p.phone||"",email:p.email||""};state.people.push(ex);n.people++}
      else{["role","phone","email"].forEach(k=>{if(p[k]&&(!ex[k]||overwrite))ex[k]=p[k]})}
      idOf.set(p,ex.id)});
    (D.team||[]).forEach(t=>{const per=(D.people||[]).find(p=>p===t.person||p.name===t.person||p.name===t.person?.name);const pid=per?idOf.get(per):"";if(!pid)return;
      const ex=state.team.find(x=>x.personId===pid);if(ex){if(overwrite){ex.teamRole=t.teamRole;ex.task=t.task||ex.task}return}
      state.team.push({personId:pid,task:t.task||"",teamRole:t.teamRole||"عضو",sign:""});n.team++});
  }
  // 3) الاجتماعات
  if(document.getElementById("planImportMeetings")?.checked!==false){
    (D.meetings||[]).forEach(m=>{const k=PlanImportEngine.nk(m.title);if(state.meetings.some(x=>PlanImportEngine.nk(x.title)===k))return;
      state.meetings.push({title:m.title,day:m.day||"",date:m.date||"",place:m.place||"إدارة المدرسة",agenda:m.agenda||"",discussion:m.discussion||"",recommendations:m.recommendations||"",attendees:[]});n.meetings++});
  }
  // 4) أعداد الطلاب والفصول
  if(document.getElementById("planImportClasses")?.checked!==false&&(D.classStats||[]).length){
    if(overwrite)state.classStats=[];
    D.classStats.forEach(c=>{if(state.classStats.some(x=>PlanImportEngine.nk(x.grade)===PlanImportEngine.nk(c.grade)))return;state.classStats.push({grade:c.grade,classes:c.classes||"",saudi:c.saudi||"",nonSaudi:c.nonSaudi||""});n.classes++});
  }
  // 5) البرامج والمبادرات
  if(planImportPrograms.checked){
    const allowCreate=!!document.getElementById("planImportCreateOwners")?.checked;const created={};const before=state.people.length;
    const checks=[...document.querySelectorAll(".plan-import-program-check:checked")];
    for(const c of checks){const p=D.programs[Number(c.dataset.index)];if(!p?.name)continue;
      const k=PlanImportEngine.nk(p.name);const idx=state.programs.findIndex(x=>PlanImportEngine.nk(x.name)===k);
      const np=importedProgramToState(p,created,allowCreate);
      if(idx>=0){ // دمج حقلًا بحقل مع حماية ما عدّله المستخدم يدويًا؛ بيانات المتابعة والأثر لا تُمس
        const old=state.programs[idx],prot=old.manualEdits||{};let ch=0;
        Object.keys(np).forEach(f=>{
          if(["id","status","verification","motivation","followId","motivationNote","manualEdits","timelineNote"].includes(f))return;
          if(f==="importOrigin"){old.importOrigin=np.importOrigin;return}
          const nv=np[f],ov=old[f],emptyOld=ov==null||ov===""||(Array.isArray(ov)&&!ov.length),emptyNew=nv==null||nv===""||(Array.isArray(nv)&&!nv.length);
          if(emptyNew)return;
          const OWN=["owners","ownerId","ownerText"];const SUP=['supports','supportId','supportText'];const isProt=prot[f]||(OWN.includes(f)&&OWN.some(g=>prot[g]))||(SUP.includes(f)&&SUP.some(g=>prot[g]));
          if(isProt){if(JSON.stringify(nv)!==JSON.stringify(ov)&&f!=="ownerId"&&f!=="ownerText")n.protected++;return}
          if(overwrite?JSON.stringify(nv)!==JSON.stringify(ov):emptyOld){old[f]=nv;ch++}
        });
        if(ch)n.updated++;continue}
      state.programs.push(np);n.programs++}
    n.owners=state.people.length-before;
  }
  state.meta=state.meta||{};state.meta.lastDocumentImport={fileName:D.fileName||"",importedAt:new Date().toISOString(),...n};
  if(typeof refreshWholePlanUI==="function")refreshWholePlanUI();
  document.querySelectorAll("[data-key]").forEach(el=>{const k=el.dataset.key;if(Object.prototype.hasOwnProperty.call(state.fields,k)){if(el.type==="checkbox")el.checked=!!state.fields[k];else el.value=state.fields[k]??""}});
  saveAll(false);
  ["renderPeople","renderTeam","renderMeetings","renderClassStats","renderPrograms","renderAssignments","renderTracking","renderDifficulties","renderProgramTimeline","updateStats","updateAcademicYearUI","renderVisualPreviews"].forEach(f=>{try{if(typeof window[f]==="function")window[f]()}catch(e){console.warn(f,e)}});
  closePlanDocumentImport();try{refreshBuilderFrame();}catch(e){}
  alert(`تم عكس بيانات الخطة على النموذج بنجاح.\n\nالحقول المطبقة: ${n.fields}\nالأسماء المضافة: ${n.people}\nأعضاء فريق التخطيط: ${n.team}\nالاجتماعات: ${n.meetings}\nصفوف الطلاب والفصول: ${n.classes}\nالبرامج والمبادرات المضافة: ${n.programs}${n.updated?`\nبرامج موجودة حُدّثت: ${n.updated}`:""}${n.protected?`\nحقول لم تُستبدل لأنك عدّلتها يدويًا: ${n.protected}`:""}${n.owners?`\nجهات تنفيذ أضيفت للوحة الأسماء: ${n.owners}`:""}\n\nلم يتم حذف أي بيانات من الأقسام غير الموجودة في الملف.\n\nتم الحفظ تلقائيًا. يُنصح الآن بالضغط على «تصدير البيانات» لحفظ نسخة احتياطية.`);
}
function programPrintReference(p,i){
  let h=`<table><tbody>
    <tr><th>المجال</th><td colspan="3">${esc(p.domain)}</td><th>المعيار</th><td>${esc(p.standard)}</td></tr>
    <tr><th>الهدف الاستراتيجي</th><td colspan="5">${esc(p.strategic||p.strategicText||"")}</td></tr>
    <tr><th>الهدف التشغيلي</th><td colspan="5">${esc(p.operational)}</td></tr>
    <tr><th>خط الأساس</th><td colspan="2">${esc(p.baseline)}</td><th>المستهدف</th><td colspan="2">${esc(p.desired||"")}</td></tr>
    <tr><th>البرنامج الرئيس</th><td colspan="5">${esc(p.parent)}</td></tr>
  </tbody></table>`;
  let t=rowsTable(["م","اسم البرنامج","وصف البرنامج","أساليب التنفيذ","من","إلى","الفئة المستهدفة","المتطلبات","مسؤول التنفيذ","الجهة المساندة","الدعم الخارجي","مؤشر تحقق البرنامج"],
  [`<tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${esc(p.desc)}</td><td>${esc(progMethodsLabel(p))}</td><td>${esc(progFromLabel(p))}</td><td>${esc(progToLabel(p))}</td><td>${esc(p.target)}</td><td>${esc(p.req)}</td><td>${esc(ownerLabel(p))}</td><td>${esc(supportLabel(p))}</td><td>${esc(p.external)}</td><td>${esc(indicatorTerms(p.indicator))}</td></tr>`]);
  return page(`برامج الخطة — ${esc(p.name)}`,h+`<div style="height:4mm"></div>`+t);
}
function programPrintAdmin(p,i){
  return page(`نموذج بناء البرامج — ${esc(p.name)}`,`
  <div class="admin-program-print">
    <div class="admin-title">نموذج بناء البرامج</div>
    <table class="meta"><tbody>
      <tr><th>المجال</th><td colspan="5">${esc(p.domain)}</td></tr>
      <tr><th>الهدف الاستراتيجي</th><td colspan="5">${esc(p.strategic||p.strategicText||"")}</td></tr>
      <tr><th>الهدف التفصيلي</th><td colspan="5">${esc(p.operational)}</td></tr>
      <tr><th>مؤشر قياس الأداء</th><td colspan="5">${esc(indicatorTerms(p.indicator))}</td></tr>
      <tr><th>مستهدف مؤشر قياس الأداء</th><td>خط الأساس</td><td>${esc(p.baseline)}</td><td>المستهدف</td><td colspan="2">${esc(p.desired||"")}</td></tr>
    </tbody></table>
    <div style="height:4mm"></div>
    <table><thead>
      <tr><th rowspan="2">م</th><th rowspan="2">اسم البرنامج (المبادرة)</th><th colspan="2">المستهدفون</th><th colspan="2">تاريخ التنفيذ</th><th rowspan="2">مكان التنفيذ</th><th colspan="2">جهة التنفيذ</th><th rowspan="2">التكلفة المالية</th><th rowspan="2">أسلوب التنفيذ</th><th rowspan="2">متطلبات التنفيذ</th><th rowspan="2">مؤشر الإنجاز</th></tr>
      <tr><th>الفئة</th><th>العدد</th><th>من</th><th>إلى</th><th>الرئيسية</th><th>المساندة</th></tr>
    </thead><tbody>
      <tr><td>${i+1}</td><td>${esc(p.name)}</td><td>${esc(p.target)}</td><td>${esc(p.targetCount||"")}</td><td>${esc(progFromLabel(p))}</td><td>${esc(progToLabel(p))}</td><td>${esc(p.place||"")}</td><td>${esc(ownerLabel(p))}</td><td>${esc(supportLabel(p))}</td><td>${esc(p.cost||"")}</td><td>${esc(progMethodsLabel(p))}</td><td>${esc(p.req)}</td><td>${esc(indicatorTerms(p.indicator))}</td></tr>
      <tr><td>2</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
      <tr><td>3</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
    </tbody></table>
  </div>`);
}
function progMethodsLabel(p){const m=p&&p.mech?String(p.mech).split("\n").map(s=>s.trim()).filter(Boolean):(p&&p.methods)||[];return m.join("، ")}
function programOwners(p){if(!p)return [];
  const L=Array.isArray(p.owners)&&p.owners.length?p.owners:((p.ownerId||p.ownerText)?[{id:p.ownerId||"",text:p.ownerText||""}]:[]);
  return L.map(o=>({id:o.id||"",text:o.text||"",label:(o.id&&personName(o.id))||o.text||"منفذ محفوظ",role:o.id?personRole(o.id):""})).filter(o=>o.id||o.text);}
function setProgramOwners(p,list){
  const seen=new Set();list=(list||[]).filter(o=>o&&(o.id||String(o.text||"").trim())).filter(o=>{const k=o.id||String(o.text).trim();if(seen.has(k))return false;seen.add(k);return true});
  p.owners=list.map(o=>({id:o.id||"",text:o.id?(personName(o.id)||o.text||""):String(o.text).trim()}));
  p.ownerId=p.owners[0]?p.owners[0].id:"";p.ownerText=p.owners[0]?p.owners[0].text:"";}
function splitOwnerText(t){return String(t||"").split(/\s*[+،,؛;\/]\s*|\s+-\s+|\n+/).map(s=>s.trim()).filter(Boolean)}
function programOwnerPairs(list,keepEmpty){const out=[];(list||[]).forEach(p=>{const os=programOwners(p);if(!os.length){if(keepEmpty)out.push({p,o:{label:"",role:""},main:true,others:""});return}
  os.forEach((o,k)=>out.push({p,o,main:k===0,others:os.filter((_,j)=>j!==k).map(x=>x.label).join("، ")}))});return out}
function ownerLabel(p){return programOwners(p).map(o=>o.label).join("، ")}

function fillProgramRefOptions(sel,p){
  let h='<option value="">— بدون ربط —</option>',d='';
  REFERENCE_INDICATORS.forEach(r=>{if(r.domain!==d){h+=(d?'</optgroup>':'')+`<optgroup label="${esc(r.domain)}">`;d=r.domain}h+=`<option value="${r.code}">${r.code} — ${esc(r.indicator)}</option>`});
  pRefCode.innerHTML=h+'</optgroup>';
  if(sel&&!REFERENCE_INDICATORS.some(r=>r.code===sel)||(p&&p.refReview)){pRefCode.insertAdjacentHTML('afterbegin',`<option value="${esc(sel)}">${esc(sel)} — يحتاج مراجعة (غير موجود في المرجع الموحد)</option>`)}
  pRefCode.value=sel||"";
}
function onProgramRefChange(){const r=REFERENCE_INDICATORS.find(x=>x.code===pRefCode.value);if(!r)return;pRefIndicator.value=r.indicator;pSupervision.value=r.supervision;
  if(pDomain.value!==r.domain){pDomain.value=r.domain;pStandard.innerHTML=options(DOMAINS[r.domain]||[],r.standard)}else pStandard.value=r.standard}
function renderFormOwners(){const box=document.getElementById("pOwnersChips");if(!box)return;
  box.innerHTML=progFormOwners.length?progFormOwners.map((o,i)=>`<span class="owner-chip${i===0?" main":""}">${i===0?'<em>الرئيس</em>':""}${esc((o.id&&personName(o.id))||o.text)}${i>0?`<button type="button" title="جعله المسؤول الرئيس" onclick="mainFormOwner(${i})">★</button>`:""}<button type="button" title="حذف" onclick="removeFormOwner(${i})">×</button></span>`).join(""):'<span class="mini">لم يُحدد منفذ بعد</span>';}
function addFormOwner(){const id=pOwner.value,t=pOwnerText.value.trim();
  if(id)progFormOwners.push({id,text:personName(id)});
  else if(t)splitOwnerText(t).forEach(x=>{const pid=personIdByName(x);progFormOwners.push({id:pid,text:x})});
  const seen=new Set();progFormOwners=progFormOwners.filter(o=>{const k=o.id||o.text;if(seen.has(k))return false;seen.add(k);return true});
  pOwner.value="";pOwnerText.value="";renderFormOwners();}
function removeFormOwner(i){progFormOwners.splice(i,1);renderFormOwners()}
function mainFormOwner(i){const o=progFormOwners.splice(i,1)[0];progFormOwners.unshift(o);renderFormOwners()}
function assignmentRowsHTML(){return programOwnerPairs(state.programs,true).map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.p.name)}</td><td>${esc(progFromLabel(x.p))}</td><td>${esc(progToLabel(x.p))}</td><td>${esc(x.o.label)}</td><td>${x.o.label?(x.main?"مسؤول رئيس":"مشارك في التنفيذ"):""}</td><td>${esc(x.o.role||"")}</td><td></td></tr>`)}
function setKeyedFieldValue(el,v){
  if(el.type==="checkbox"){el.checked=!!v;return}
  v=v==null?"":String(v);
  if(el.tagName==="SELECT"&&v&&![...el.options].some(o=>(o.value||o.textContent)===v)){const o=document.createElement("option");o.textContent=v;o.value=v;el.appendChild(o)}
  el.value=v;
}
function progFromLabel(p){return p.from||(p.term?("الفصل "+String(p.term).replace(/^الفصل\s*/,"")):"")}
function progToLabel(p){return p.to||p.week||""}
function planImportCtx(){return {GOALS,DOMAINS,METHODS,REFERENCE_INDICATORS}}
function matchSelectOption(el,v){
  if(!el||el.tagName!=="SELECT")return v;
  const n=PlanImportEngine.nk(v);const opts=[...el.options].map(o=>o.value||o.textContent).filter(Boolean);
  return opts.find(o=>PlanImportEngine.nk(o)===n)||opts.find(o=>n.includes(PlanImportEngine.nk(o))||PlanImportEngine.nk(o).includes(n))||v;
}
function findOrCreatePersonByText(text,created,allowCreate){
  text=String(text||"").trim();if(!text)return "";
  const m=PlanImportEngine.matchPerson(text,state.people);if(m)return m.id;
  if(!allowCreate)return "";
  const key=PlanImportEngine.nk(text);if(created[key])return created[key];
  const p={id:uid(),name:text,role:"جهة/لجنة تنفيذ (من الخطة)",spec:"",phone:"",email:""};state.people.push(p);created[key]=p.id;return p.id;
}
function hijriPartsOf(date){if(!_hijriFmt)return null;const p=_hijriFmt.formatToParts(date);const g=t=>{const x=p.find(q=>q.type===t);return x?parseInt(x.value,10):NaN};return {y:g('year'),m:g('month'),d:g('day')}}
function isoToHijri(iso){if(!iso||!/^\d{4}-\d{2}-\d{2}$/.test(iso))return "";const h=hijriPartsOf(new Date(iso+'T12:00:00Z'));if(!h||isNaN(h.y))return "";return `${String(h.d).padStart(2,'0')}-${String(h.m).padStart(2,'0')}-${h.y}`}
function hijriToIso(s){const m=String(s||"").trim().match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);if(!m||!_hijriFmt)return "";const d=+m[1],mo=+m[2],y=+m[3];if(mo<1||mo>12||d<1||d>30)return "";
  const jd=1948439.5+Math.floor((y-1)*354.36667)+Math.ceil(29.5*(mo-1))+d-1;const base=(jd-2440587.5)*864e5+12*36e5;
  for(let k=0;k<=6;k++)for(const sg of [1,-1]){const t=new Date(base+sg*k*864e5);const h=hijriPartsOf(t);if(h&&h.y===y&&h.m===mo&&h.d===d)return t.toISOString().slice(0,10)}
  return "";}
function ensureBuilderState(){
  state.builder=state.builder&&typeof state.builder==="object"?state.builder:{};
  const b=state.builder;b.m=b.m||{};b.f=b.f||{};b.i=b.i||{};b.imp=b.imp||{};if(typeof b.logo!=="string")b.logo="";
  return b;
}
function markManual(p,field){if(!p)return;p.manualEdits=p.manualEdits||{};p.manualEdits[field]=true}
function personIdByName(text){const n=String(text||"").trim();if(!n)return "";const p=(state.people||[]).find(x=>x.name.trim()===n);return p?p.id:""}
function builderView(p){
  const v={};const def=(k,get,set)=>Object.defineProperty(v,k,{enumerable:true,configurable:true,get,set:x=>{assertPlanReady();set(x==null?"":x);markManual(p,BUILDER_FIELD_MAP[k]||k);PlanBridge.changed()}});
  Object.defineProperty(v,"id",{enumerable:true,get:()=>p.id,set:()=>{}});
  Object.defineProperty(v,"_rec",{enumerable:false,get:()=>p});
  def("name",()=>p.name||"",x=>p.name=x);
  def("type",()=>p.ptype||(p.importOrigin&&p.importOrigin.type==="plan-initiative"?"مبادرة":"برنامج"),x=>p.ptype=x);
  def("parent",()=>p.parent||"",x=>p.parent=x);
  def("code",()=>p.refReview?"":(p.refCode||""),x=>{const r=REFERENCE_INDICATORS.find(z=>z.code===x);p.refCode=x;if(r){p.refIndicator=r.indicator;p.domain=r.domain;p.standard=r.standard;p.supervision=r.supervision;delete p.refReview}else if(!x){p.refIndicator=""}});
  def("strat",()=>p.strategicText||p.strategic||"",x=>{p.strategicText=x;if(GOALS.includes(x))p.strategic=x});
  def("op",()=>p.operational||"",x=>p.operational=x);
  def("desc",()=>p.desc||"",x=>p.desc=x);
  def("mech",()=>p.mech!=null&&p.mech!==""?p.mech:(p.methods||[]).join("\n"),x=>{p.mech=x;p.methods=String(x).split("\n").map(s=>s.trim()).filter(Boolean)});
  const dateProp=(isoKey,hijKey)=>[()=>{if(p[isoKey]&&isoToHijri(p[isoKey])===p[hijKey])return p[isoKey];return hijriToIso(p[hijKey])||""},x=>{p[isoKey]=x;p[hijKey]=x?isoToHijri(x):""}];
  def("start",...dateProp("startG","from"));def("end",...dateProp("endG","to"));
  def("audience",()=>p.target||"",x=>p.target=x);
  def("reqs",()=>p.req||"",x=>p.req=x);
  def("main",()=>ownerLabel(p),x=>{setProgramOwners(p,splitOwnerText(x).map(t=>({id:personIdByName(t),text:t})));markManual(p,"owners")});
  def("support",()=>supportLabel(p),x=>{setProgramSupports(p,splitOwnerText(x).map(text=>({id:personIdByName(text),text})))});
  def("external",()=>p.external||"",x=>p.external=x);
  def("kpi",()=>indicatorTerms(p.indicator||""),x=>p.indicator=indicatorTerms(x));
  def("unit",()=>p.kpiUnit||"%",x=>p.kpiUnit=x);
  def("target",()=>String(p.desired||"").replace(/\s*%\s*$/,""),x=>{x=String(x).trim();p.desired=x&&(p.kpiUnit||"%")==="%"&&/^[\d.٠-٩]+$/.test(x)?x+"%":x});
  def("baseline",()=>p.baseline||"",x=>p.baseline=x);
  ["bdate","bsrc","tool","evidence","survey"].forEach(k=>def(k,()=>p[k]||"",x=>p[k]=x));
  return v;
}
function builderMeta(){
  const b=ensureBuilderState(),F=()=>state.fields||(state.fields={});const m={};
  const def=(k,get,set)=>Object.defineProperty(m,k,{enumerable:true,get,set:x=>{assertPlanReady();set(x==null?"":x);PlanBridge.changed(true)}});
  def("dept",()=>F().eduAdmin||"",x=>F().eduAdmin=x);
  def("school",()=>F().schoolName||"",x=>F().schoolName=x);
  def("year",()=>F().year||(state.meta&&state.meta.academicYear)||"",x=>F().year=x);
  def("stage",()=>/ثانوي/.test(F().stage||"")?"sec":"gen",x=>{if(x==="sec")F().stage="ثانوي";else if(/ثانوي/.test(F().stage||""))F().stage=""});
  def("strat",()=>b.m.strat||"تحسين جودة التعليم والتعلم ونواتجه وفق معايير التقويم المدرسي",x=>b.m.strat=x);
  def("coord",()=>{if(b.m.coord)return b.m.coord;const t=(state.team||[]).find(t=>/مقرر|منسق/.test(t.teamRole||"")||/منسق/.test(t.task||""));return t?personName(t.personId):""},x=>b.m.coord=x);
  def("deputy",()=>{if(b.m.deputy)return b.m.deputy;const p=(state.people||[]).find(x=>/وكيل/.test(x.role||""));return p?p.name:""},x=>b.m.deputy=x);
  def("leader",()=>F().principalName||"",x=>F().principalName=x);
  return m;
}
function builderFrameWin(){const fr=document.getElementById("builderFrame");return fr&&fr.contentWindow}
function refreshBuilderFrame(){const w=builderFrameWin();try{if(w&&typeof w.refreshFromHost==="function")w.refreshFromHost()}catch(e){console.warn(e)}}
function openProgramInBuilder(id,view){nav("builderSection");setTimeout(()=>{const w=builderFrameWin();try{if(w&&w.showFromHost)w.showFromHost(view||"card",id)}catch(e){}},60)}
function initBuilderFrame(){assertPlanReady();const fr=document.getElementById('builderFrame');if(!fr||fr.dataset.ready)return;fr.dataset.ready='1';fr.src=new URL('operational-plan-builder-addon.html',document.baseURI).href;}
(function(root){
"use strict";

/* ---------- تطبيع النص ---------- */
const AR_DIGITS="٠١٢٣٤٥٦٧٨٩",FA_DIGITS="۰۱۲۳۴۵۶۷۸۹";
function fixText(s){
  s=String(s==null?"":s);
  try{s=s.normalize("NFKC")}catch(e){}
  s=s.replace(/[​-‏‪-‮⁦-⁩﻿­]/g,"");
  s=s.replace(/[یيى](?=[ء-ي])/g,"ي").replace(/ی/g,"ي").replace(/ک/g,"ك").replace(/[ھہە]/g,"ه").replace(/ۀ/g,"ة");
  s=s.replace(/[٠-٩]/g,d=>String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g,d=>String(FA_DIGITS.indexOf(d)));
  s=s.replace(/ـ[ \t]+(?=ـ)/g,"ـ").replace(/([ء-ي])[ \t]+ـ/g,"$1ـ").replace(/ـ/g,"");
  s=s.replace(/[ \t]+([ً-ْ])/g,"$1").replace(/([ً-ْ])\1+/g,"");
  s=s.replace(/ /g," ").replace(/[ \t]+/g," ");
  s=s.replace(/[٪﹪％]/g,"%").replace(/%[ \t]*(\d+(?:[.,]\d+)?)/g,"$1%");
  s=s.replace(/\)\s*\(\s*(\d+)\s*/g,"($1)").replace(/\)\s*(\d+)\s*\(/g,"($1)");
  const fp=s.search(/[()]/);if(fp>=0&&s[fp]===")")s=s.replace(/[()]/g,c=>c==="("?")":"(").replace(/\(\s+/g,"(").replace(/\s+\)/g,")");
  s=s.replace(/[\w.\-]+(?:\s*[.@]\s*[\w\-]+)*\s*@\s*[\w\-]+(?:\s*\.\s*[\w\-]+)+/g,m=>m.replace(/\s+/g,""));
  return s.trim();
}
/* مفتاح المقارنة: بلا تشكيل، توحيد الهمزات والتاء المربوطة والياء */
function nk(s){
  return fixText(s).toLowerCase().replace(/[إأآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
    .replace(/[ً-ْٰ]/g,"").replace(/[^ء-ي0-9a-z%@.\-\/ ]/g," ").replace(/\s+/g," ").trim();
}
function stem(w){w=nk(w);if(w.length>4&&/^(وال|بال|فال|كال)/.test(w))w=w.slice(3);else if(w.length>3&&/^(ال|لل)/.test(w))w=w.slice(2);else if(w.length>3&&/^[وبفل]/.test(w)&&w.length>4)w=w.slice(1);if(w.length>4)w=w.replace(/(ات|ين|ون|يه|ها|ه)$/,"");return w}
const STOP=new Set(["في","من","على","الى","الي","عن","مع","او","و","ب","ل","لدى","لدي","خلال","ذلك","هذه","هذا","التي","الذي","بما","كل","جميع","نسبه","بنسبه","المدرسه","المدرسة","الطلاب","الطالبات","الاطفال","المتعلمين","مهارات","المهارات","تنمي","تعزز","تطبق","توفر","تنفذ","تحقيق","رفع","مستوى","مستوي","برامج","برنامج"].map(nk));
function tokens(s){return nk(s).split(" ").filter(w=>w.length>1&&!STOP.has(w)).map(stem).filter(Boolean)}
function similarity(a,b){const A=new Set(tokens(a)),B=new Set(tokens(b));if(!A.size||!B.size)return 0;let c=0;A.forEach(x=>{if(B.has(x))c++});return 2*c/(A.size+B.size)}
const uniq=a=>[...new Set(a.filter(Boolean))];
const clean=s=>fixText(s).replace(/^[\s:：\-–—.،؛|]+|[\s:：\-–—|]+$/g,"").trim();

/* ---------- إصلاح الكلمات التالفة باستخدام قاموس الملف ---------- */
function buildVocab(allText){
  const v=new Map();
  (allText.match(/[ء-ي]{2,}/g)||[]).forEach(w=>v.set(w,(v.get(w)||0)+1));
  ["المملكة","العربية","السعودية","التعليم","الكريم","كلمة","مديرة","مدير","المدرسة","بن","العزيز","التطوير","التحصيل","الدراسي","المواد","المستهدفة","النفسي","الأمان","المهني","للكوادر","التعليمية","والإدارية","زيادة","الشراكات","المجتمعية","والأسر","تنمية","مواهب","توظيف","التقنية","الاصطناعي","في","الذكاء","لتحفيظ","مجال","الخطة","المدرسية","الإدارة","النظريات","المطبقة","برامج","المتابعة","والمساءلة","والمراقبة","والتقويم","لبرامج"].forEach(w=>v.set(w,(v.get(w)||0)+3));
  return v;
}
function repairToken(tok,vocab){
  if(!/�/.test(tok))return tok;
  const core=tok.replace(/[^ء-ي�]/g,"");
  if(!core.replace(/�/g,""))return "";
  const parts=core.split("�").map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  for(const q of ["{1}","{1,2}","{1,3}"]){
    const re=new RegExp("^"+parts.join("[\\u0621-\\u064a]"+q)+"$");
    let best="",bf=0;vocab.forEach((f,w)=>{if(f>bf&&re.test(w)){best=w;bf=f}});
    if(best)return best;
  }
  return tok.replace(/�+/g,"");
}
function repairLigatures(tok,vocab){
  {const m=tok.match(/^([وبفل]?)ا([مخجح])ل(.+)$/);if(m){const c=m[1]+"ال"+m[2]+m[3];if((vocab.get(c)||0)>=1||tok.length>=6)return c}}
  const tf=vocab.get(tok)||0;if(!/^[ء-ي]{3,}$/.test(tok)||tf>8)return tok;
  const cands=[];
  if(/^ا[ء-ي]ل/.test(tok))cands.push("ال"+tok[1]+tok.slice(3));
  const LIG=new Set(["لم","لخ","لج","لح","مج","مح","مخ","لا","لي","مي"]);
  for(let i=0;i<tok.length-1;i++){const sw=tok[i+1]+tok[i];if(LIG.has(sw))cands.push(tok.slice(0,i)+sw+tok.slice(i+2))}
  let best=tok,bf=Math.max(1,tf*3);cands.forEach(c=>{const f=vocab.get(c)||0;if(f>bf+1&&f>=4){best=c;bf=f}});
  return best;
}
function mergeSplit(s,vocab){
  const t=s.split(" ");if(t.length<2)return s;const out=[t[0]];
  for(let i=1;i<t.length;i++){const a=out[out.length-1],b=t[i];
    if(/^[ء-ي]+$/.test(a)&&/^[ء-يً-ْ]+$/.test(b)){
      const ab=a+b,fab=vocab.get(ab)||0,fa=vocab.get(a)||0,fb=vocab.get(b)||0;
      const single=b.length===1&&"ةهيىءا".includes(b)&&a.length>2;
      if((fab>=2&&fab>Math.max(fa,fb))||(single&&(fab>=1||fa<=2))||(a.length===1&&a!=="و"&&fab>=1)||(a==="ال"&&b.length>2)){out[out.length-1]=ab;continue}
    }
    out.push(b)}
  return out.join(" ");
}
function repairText(s,vocab){
  if(!s)return s;
  s=mergeSplit(s,vocab);
  return s.replace(/[ء-ي�]*�[ء-ي�]*/g,m=>repairToken(m,vocab))
          .replace(/[ء-ي]{3,}/g,m=>repairLigatures(m,vocab)).replace(/�/g,"").replace(/[ \t]+/g," ").trim();
}

/* ---------- بناء المقاطع والأسطر من عناصر PDF ---------- */
const AR_ANY=/[؀-ۿﭐ-ﻼ]/,AR_LET=/[ؠ-يٮ-ۓﭐ-ﻼ]/;
const isLtrPart=s=>!AR_ANY.test(s)&&/[A-Za-z0-9@.%\-_]/.test(s);
function composeParts(P){
  let out="",i=0;
  while(i<P.length){
    if(isLtrPart(P[i].s)){let j=i;while(j+1<P.length&&isLtrPart(P[j+1].s))j++;
      const run=P.slice(i,j+1);let txt="";for(let k=run.length-1;k>=0;k--){txt+=(k<run.length-1&&run[k+1].gap>=1.5?" ":"")+run[k].s}
      out+=(out?" ":"")+txt;i=j+1;
    }else{const p=P[i];const glue=out&&i>0&&p.gap<1.3&&AR_LET.test(out.slice(-1))&&AR_LET.test(p.s.trim()[0]||"");out+=(out&&!glue?" ":"")+p.s;i++}
  }
  return out;
}
/* تقسيم مقطع امتد عبر أكثر من عمود في الجدول */
function splitSegByCols(s,cols){
  if(s.rot||!s.parts||s.parts.length<2)return [s];
  const colOfX=x=>{const c=cols.find(c=>x<=c.right&&x>c.left);return c?c.key:null};
  const keys=s.parts.map(p=>colOfX((p.x0+p.x1)/2));
  if(new Set(keys).size<2)return [s];
  const groups=[];s.parts.forEach((p,i)=>{const g=groups[groups.length-1];if(g&&(g.k===keys[i]||p.gap<6))g.p.push(p);else groups.push({k:keys[i],p:[{...p,gap:0}]})});
  if(groups.length<2)return [s];
  return groups.map(g=>{const raw=composeParts(g.p);const t=repairText(fixText(raw),s.vocab||new Map());const x0=Math.min(...g.p.map(p=>p.x0)),x1=Math.max(...g.p.map(p=>p.x1));
    return {...s,parts:g.p,raw,t,n:nk(t),x0,x1,cx:(x0+x1)/2}}).filter(x=>x.t);
}
function buildPage(items,pageNo,vocab,pageH){
  const its=items.map(it=>({s:it.s,x0:it.x0,x1:it.x1,y:it.y,h:it.h||10,rot:it.rot})).filter(it=>it.s&&it.s.trim());
  its.sort((a,b)=>b.y-a.y||b.x1-a.x1);
  const lines=[];
  for(const it of its){
    let L=lines.find(l=>Math.abs(l.y-it.y)<=Math.max(2.2,Math.min(l.h,it.h)*0.35));
    if(!L){L={y:it.y,h:it.h,items:[]};lines.push(L)}
    L.items.push(it);
  }
  lines.sort((a,b)=>b.y-a.y);
  const segs=[];
  for(const L of lines){
    L.items.sort((a,b)=>b.x1-a.x1);
    let cur=null;
    for(const it of L.items){
      const gap=cur?cur.x0-it.x1:0, gapMax=Math.max(9,Math.min(cur?cur.h:10,it.h)*1.15);
      if(cur&&gap<=gapMax&&!it.rot&&!cur.rot){
        cur.parts.push({s:it.s,gap,x0:it.x0,x1:it.x1});cur.x0=Math.min(cur.x0,it.x0);cur.h=Math.max(cur.h,it.h);
      }else{cur={parts:[{s:it.s,gap:0,x0:it.x0,x1:it.x1}],x0:it.x0,x1:it.x1,y:L.y,h:it.h,rot:!!it.rot};segs.push(cur)}
    }
  }
  segs.forEach(seg=>{seg.raw=composeParts(seg.parts);seg.rep=/�/.test(seg.raw)});
  segs.forEach(s=>{s.t=repairText(fixText(s.raw),vocab);s.n=nk(s.t);s.cx=(s.x0+s.x1)/2;s.pageH=pageH||540;s.vocab=vocab});
  const fsegs=segs.filter(s=>s.t);
  const lineTexts=[];
  lines.forEach(L=>{const ss=fsegs.filter(s=>s.y===L.y).sort((a,b)=>b.x1-a.x1);if(ss.length)lineTexts.push({y:L.y,t:ss.map(s=>s.t).join(" "),segs:ss})});
  return {no:pageNo,h:pageH||540,segs:fsegs,lines:lineTexts,text:lineTexts.map(l=>l.t).join("\n")};
}

/* أسطر التذييل المتكررة (اسم المدير/ة، رقم الصفحة) */
function footerFilter(pages){
  const cnt=new Map();
  pages.forEach(p=>uniq(p.lines.map(l=>l.t.replace(/\s+/g," "))).forEach(t=>cnt.set(t,(cnt.get(t)||0)+1)));
  const rep=new Set([...cnt].filter(([t,c])=>c>=Math.max(4,pages.length*0.3)&&t.length<80).map(([t])=>t));
  return seg=>rep.has(seg.t)||(/^\d{1,3}$/.test(seg.t)&&seg.y<(seg.pageH||540)*0.14);
}

/* ---------- استخراج جدول بموضع الأعمدة ---------- */
function findSeg(segs,aliases,opts={}){
  const A=aliases.map(nk),A2=A.map(a=>a.replace(/ /g,""));
  return segs.filter(s=>{if(opts.maxLen&&s.n.length>opts.maxLen)return false;if(opts.below!=null&&s.y>=opts.below)return false;if(opts.above!=null&&s.y<=opts.above)return false;
    const n2=s.n.replace(/ /g,"");
    return A.some((a,i)=>s.n===a||n2===A2[i]||(opts.loose&&(s.n.startsWith(a+" ")||s.n.endsWith(" "+a)||s.n.includes(a))))});
}
function extractTable(page,colDefs,o){
  const isFooter=o.isFooter||(()=>false);
  const hdr={};let matched=0;
  // عناوين أعمدة مكتوبة على سطرين (مثل: الدعم / الخارجي)
  const shorts=page.segs.filter(s=>!s.rot&&s.t.length<=16);
  const stacked=[];shorts.forEach(a=>shorts.forEach(b=>{if(a===b||a.y<=b.y||a.y-b.y>Math.max(a.h,b.h)*1.9)return;const ov=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0);if(ov<Math.min(a.x1-a.x0,b.x1-b.x0)*0.4)return;
    const t=a.t+" "+b.t;stacked.push({t,n:nk(t),x0:Math.min(a.x0,b.x0),x1:Math.max(a.x1,b.x1),cx:(Math.min(a.x0,b.x0)+Math.max(a.x1,b.x1))/2,y:b.y,h:a.h,parts:null,_pair:[a,b]})}));
  const headPool=page.segs.concat(stacked);
  for(const c of colDefs){
    const cand=findSeg(headPool,c.aliases,{maxLen:c.maxLen||40,loose:!!c.loose,below:o.below,above:o.above}).filter(s=>!s.rot);
    if(cand.length){cand.sort((a,b)=>b.y-a.y);hdr[c.key]=cand[0];matched++}
  }
  if(matched<(o.minCols||3)||!hdr[o.anchor])return null;
  const hs=Object.values(hdr).flatMap(h=>h._pair?[h,...h._pair]:[h]);
  const headTop=Math.max(...hs.map(s=>s.y)),headBottom=Math.min(...hs.map(s=>s.y));
  const cols=Object.entries(hdr).map(([k,s])=>({key:k,cx:s.cx,x0:s.x0,x1:s.x1})).sort((a,b)=>b.cx-a.cx);
  cols.forEach((c,i)=>{c.right=i===0?1e9:(cols[i-1].cx+c.cx)/2;c.left=i===cols.length-1?-1e9:(cols[i+1].cx+c.cx)/2});
  const lowLimit=o.lowLimit!=null?o.lowLimit:-1e9;
  const body=page.segs.filter(s=>s.y<headBottom-3&&s.y>lowLimit&&!isFooter(s)&&!hs.includes(s)).flatMap(s=>splitSegByCols(s,cols));
  const colOf=s=>{const x=s.rot?s.x0:s.cx;const c=cols.find(c=>x<=c.right&&x>c.left);return c?c.key:null};
  body.forEach(s=>s.col=colOf(s));
  // مراسي الصفوف من عمود الارتساء
  const anc=body.filter(s=>s.col===o.anchor).sort((a,b)=>b.y-a.y);
  let groups=[];
  for(const s of anc){const g=groups[groups.length-1];if(g&&g.bottom-s.y<=Math.max(s.h,8)*1.75){g.items.push(s);g.bottom=s.y}else groups.push({items:[s],top:s.y,bottom:s.y})}
  // عند وجود عمود ترقيم (م) نعتمد أرقامه مراسي للصفوف
  const nums=body.filter(s=>s.col==="no"&&/^-?\s*\d{1,3}\s*-?$/.test(s.t)).sort((a,b)=>b.y-a.y);
  if(nums.length>=1){const out=[];groups.forEach(g=>{let cur=null;g.items.forEach((it,i)=>{const hasNum=nums.some(n=>Math.abs(n.y-it.y)<=Math.max(n.h,10)*0.6);
      if(!cur||(i>0&&hasNum)){cur={items:[it],top:it.y,bottom:it.y};out.push(cur)}else{cur.items.push(it);cur.bottom=it.y}})});groups=out;}
  if(nums.length>=2&&nums.length>groups.length){
    const ng=nums.map(n=>{const its=anc.filter(s=>Math.abs(s.y-n.y)<=Math.max(n.h,10)*0.9);return {items:its.length?its:[n],top:Math.max(n.y,...its.map(s=>s.y)),bottom:Math.min(n.y,...its.map(s=>s.y))}});
    groups=ng;
  }
  if(!groups.length)return {cols,rows:[],hdr};
  const ys=body.map(s=>({top:s.y+s.h*0.8,bot:s.y-s.h*0.25}));
  const bounds=[];
  for(let i=0;i<groups.length-1;i++){
    const hi=groups[i].bottom,lo=groups[i+1].top;
    // أوسع فراغ رأسي بين المرساتين
    const pts=[];ys.forEach(r=>{if(r.bot<hi&&r.top>lo)pts.push(r)});
    let cuts=[hi];pts.forEach(r=>cuts.push(r.top,r.bot));cuts.push(lo);
    let best=(hi+lo)/2,bw=-1;
    const covered=y=>pts.some(r=>y<r.top&&y>r.bot);
    const cand=uniq(cuts.map(v=>Math.round(v*10)/10)).sort((a,b)=>b-a);
    for(let j=0;j<cand.length-1;j++){const a=cand[j],b=cand[j+1];if(a>hi||b<lo)continue;const mid=(a+b)/2;if(!covered(mid)&&a-b>bw){bw=a-b;best=mid}}
    bounds.push(best);
  }
  // حد الصف الأخير: لا يتجاوز ارتفاع صف تقريبي
  const spacing=groups.length>1?(groups[0].top-groups[groups.length-1].top)/(groups.length-1):0;
  const lastBot=Math.max(lowLimit,groups[groups.length-1].bottom-(spacing?spacing*0.62:70));
  let ranges=groups.map((g,i)=>({top:i===0?headBottom:bounds[i-1],bot:i===groups.length-1?lastBot:bounds[i]}));
  const fill=(rg)=>{const r={_top:rg.top,_bot:rg.bot,_pos:{}};cols.forEach(c=>{const ss=body.filter(s=>s.col===c.key&&s.y<rg.top&&s.y>=rg.bot).sort((a,b)=>b.y-a.y||b.x1-a.x1);r[c.key]=clean(ss.map(s=>s.t).join(" "));if(ss.length)r._pos[c.key]=(ss[0].y+ss[ss.length-1].y)/2});return r};
  let rows=ranges.map(fill);
  // دمج الخلايا متعددة الأسطر التي انقسمت إلى صفين
  const others=cols.map(c=>c.key).filter(k=>k!==o.anchor&&!(o.spanKeys||[]).includes(k));
  const filled=r=>others.filter(k=>r[k]).length;
  for(let i=rows.length-1;i>0;i--){
    if(filled(rows[i])<=1||filled(rows[i-1])<=1){ranges[i-1]={top:ranges[i-1].top,bot:ranges[i].bot};ranges.splice(i,1);rows=ranges.map(fill)}
  }
  const core=(o.coreKeys||[]).filter(k=>cols.some(c=>c.key===k));
  if(core.length)for(let i=rows.length-1;i>=0&&rows.length>1;i--){
    if(core.some(k=>rows[i][k]))continue;
    const j=i===0?1:i-1;const a=Math.min(i,j),b=Math.max(i,j);
    ranges[a]={top:ranges[a].top,bot:ranges[b].bot};ranges.splice(b,1);rows=ranges.map(fill);i=Math.min(i,rows.length);
  }
  // الخلايا المدمجة رأسيًا بين صفين متجاورين
  for(let i=0;i<rows.length;i++)for(const k of others){
    if(rows[i][k])continue;
    for(const j of [i-1,i+1]){const R=rows[j];if(!R||!R[k]||R._pos[k]==null)continue;
      const boundary=j<i?ranges[i].top:ranges[i].bot,h=Math.abs(ranges[j].top-ranges[j].bot)||60;
      if(Math.abs(R._pos[k]-boundary)<h*0.32){rows[i][k]=R[k];break}}
  }
  if(o.spreadMerged)for(const k of others){
    for(let i=1;i<rows.length-1;i++){if(rows[i][k]&&!rows[i-1][k]&&!rows[i+1][k]&&filled(rows[i-1])>=3&&filled(rows[i+1])>=3){rows[i-1][k]=rows[i][k];rows[i+1][k]=rows[i][k]}}
  }
  return {cols,rows,hdr,body,headBottom};
}

/* ---------- أدوات النص ---------- */
function headingLine(lines,aliases,from=0,maxLen=60,exact=false){const A=aliases.map(nk),A2=A.map(a=>a.replace(/ /g,""));
  for(let i=from;i<lines.length;i++){const n=nk(lines[i]).replace(/[:.]+$/,"").trim();if(A.includes(n)||A2.includes(n.replace(/ /g,"")))return i}
  if(exact)return -1;
  for(let i=from;i<lines.length;i++){const n=nk(lines[i]);if(n.length<=maxLen&&A.some(a=>n.startsWith(a+" ")||n.endsWith(" "+a)||(n.length<a.length+14&&n.includes(a))))return i}return -1}
function sectionAfter(lines,aliases,stopAliases,maxLines=25,exact=false){
  const i=headingLine(lines,aliases,0,60,exact);if(i<0)return "";
  const S=stopAliases.map(nk);let out=[];
  for(let j=i+1;j<lines.length&&out.length<maxLines;j++){const n=nk(lines[j]);if(n.length<60&&S.some(a=>n===a||n.startsWith(a)))break;out.push(lines[j])}
  return out.join("\n").trim();
}
const ORD={"الاول":1,"الأول":1,"الثاني":2,"الثالث":3,"الرابع":4,"الخامس":5,"السادس":6,"السابع":7,"الثامن":8,"التاسع":9,"العاشر":10,"الحادي عشر":11,"الثاني عشر":12,"الثالث عشر":13,"الرابع عشر":14,"الخامس عشر":15,"السادس عشر":16,"السابع عشر":17,"الثامن عشر":18};
function pad(n){return String(n).padStart(2,"0")}
function parseWeek(text,year){
  const t=fixText(text);const pairs=[...t.matchAll(/(\d{1,2})\s*[-\/]\s*(\d{1,2})(?:\s*[-\/]\s*(\d{4}))?/g)].map(m=>[+m[1],+m[2],m[3]]);
  const y=(String(year||"").match(/\d{4}/)||[""])[0];
  if(pairs.length>=2||(pairs.length===1&&pairs[0][2])){
    const [a,b,ya]=pairs[0],[c,d,yc]=pairs[1]||pairs[0];
    const ok=(m,dd)=>m>=1&&m<=12&&dd>=1&&dd<=30;
    const dayFirstOk=ok(b,a)&&ok(d,c),monthFirstOk=ok(a,b)&&ok(c,d);
    let monthFirst=false;
    if(pairs.length>=2&&a===c&&b!==d&&monthFirstOk)monthFirst=true;
    else if(!dayFirstOk&&monthFirstOk)monthFirst=true;
    const mk=(p,q)=>monthFirst?{m:p,d:q}:{m:q,d:p};
    const f=mk(a,b),g=mk(c,d);
    if(ok(f.m,f.d)&&ok(g.m,g.d)&&(y||ya||yc))
      return {from:`${pad(f.d)}-${pad(f.m)}-${ya||y||yc}`,to:`${pad(g.d)}-${pad(g.m)}-${yc||y||ya}`,label:t};
  }
  return {from:"",to:"",label:t};
}

/* ---------- مطابقة القوائم المرجعية في النموذج ---------- */
function bestMatch(text,list,min=0.18){let best="",bs=0;list.forEach(x=>{const s=similarity(text,x);if(s>bs){bs=s;best=x}});return bs>=min?best:""}
const STANDARD_SYNONYMS=[["حقوق المتعلم","حقوق المتعلم وحمايته"],["حمايه","حقوق المتعلم وحمايته"],["حقوق الطفل","حقوق المتعلم وحمايته"],["التحصيل الدراسي","التحصيل التعليمي"],["التطور الشخصي","التطور الشخصي والصحي والاجتماعي"],["تقويم","تقويم التعلم"],["خبرات","بناء خبرات التعلم"],["التحصيل","التحصيل التعليمي"],["المبني","المبنى المدرسي"],["الامن","الأمن والسلامة"],["السلامه","الأمن والسلامة"],["قياده","قيادة العملية التعليمية"],["المجتمع المدرسي","المجتمع المدرسي"],["التطوير المؤسسي","التطوير المؤسسي"],["التخطيط","التخطيط"]];
function mapDomain(text,DOMAINS){
  const n=nk(text).replace(/جمال/g,"مجال");
  if(/نواتج/.test(n))return "نواتج التعلم";
  if(/البييه|البيئه|بيئه/.test(n)&&/مدرسي/.test(n))return "البيئة المدرسية";
  if(/التعليم و ?التعلم|التعلم/.test(n)&&!/الاداره/.test(n))return "التعليم والتعلم";
  if(/الاداره|ادارة|الإدارة/.test(n))return "الإدارة المدرسية";
  return Object.keys(DOMAINS).find(d=>n.includes(nk(d)))||"";
}
function mapStandard(text,domain,DOMAINS){
  const n=nk(text);if(!n)return "";
  const arr=domain?(DOMAINS[domain]||[]):Object.values(DOMAINS).flat();
  let hit=arr.find(x=>n.includes(nk(x))||nk(x).includes(n));if(hit)return hit;
  for(const [k,v] of STANDARD_SYNONYMS){if(n.includes(nk(k))&&arr.includes(v))return v}
  return bestMatch(text,arr,0.3);
}
function domainOfStandard(std,DOMAINS){return Object.keys(DOMAINS).find(d=>(DOMAINS[d]||[]).includes(std))||""}
const METHOD_HINTS=[["ورش","ورشة تدريبية"],["ورشه","ورشة تدريبية"],["دوره","دورة تدريبية"],["دورات","دورة تدريبية"],["اذاع","إذاعة مدرسية"],["مسابق","مسابقات"],["لقاء","لقاءات"],["نشر","نشرات"],["محاضر","محاضرات"],["معرض","معارض"],["زيار","زيارات"],["دروس تطبيقيه","دروس تطبيقية"],["اختبار","اختبارات"],["مشروع","مشروع"],["مشاريع","مشروع"],["مبادر","مبادرة"],["استبان","استبانات"],["اجتماع","اجتماع"],["احتفال","احتفالات"],["ملتقي","ملتقى"],["جوائز","جوائز"],["استمار","استمارة"],["اجراء","إجراءات"],["مراجعه وثائق","إجراءات"]];
function mapMethods(text,METHODS){const n=nk(text);return uniq(METHOD_HINTS.filter(([k,v])=>n.includes(nk(k))&&METHODS.includes(v)).map(([,v])=>v))}
function mapReference(p,REFS){
  const pool=REFS.filter(r=>(!p.standard||r.standard===p.standard)&&(!p.domain||r.domain===p.domain));
  const txt=[p.name,p.indicator,p.operational,p.strategicText].join(" ");
  let best=null,bs=0;pool.forEach(r=>{const s=similarity(txt,r.indicator);if(s>bs){bs=s;best=r}});
  return bs>=0.12?best:null;
}

/* ---------- التحليل الرئيسي ---------- */
const KNOWN_LABELS=new Set(["اسم المدرسة","المدرسة","الهاتف","هاتف المدرسة","هاتف العمل","البريد الالكتروني","البريد الإلكتروني","ايميل المدرسة","العنوان","نوع المبنى","نوع الطريق","موقع المدرسة","الرقم الوزاري","تاريخ التأسيس","عدد المرافق","عدد الاداريات","عدد الإداريات","عدد المعلمات","عدد المعلمين","عدد الغرف","اسم مديرة المدرسة","اسم مدير المدرسة","مديرة المدرسة","مدير المدرسة","الوكيلة","الوكيل","العمل","عدد المستخدمات","غرف ادارية","غرف معلمات","مختبرات ومعامل","مصلى","مستودعات","غرفة تدبير منزلي","غرفة فنية","مسرح","مقصف","الجوال"].flatMap(x=>[nk(x),nk(x).replace(/ /g,"")]));
function analyzePages(pages,ctx){
  const GOALS=ctx.GOALS||[],DOMAINS=ctx.DOMAINS||{},METHODS=ctx.METHODS||[],REFS=ctx.REFERENCE_INDICATORS||[];
  const isFooter=footerFilter(pages);
  pages.forEach(p=>{p.isToc=p.lines.some(l=>/^الفهرس$/.test(nk(l.t)))&&p.segs.filter(s=>/^\d+(\s*-\s*\d+)?$/.test(s.t)).length>=6;
    p.isTable=findSeg(p.segs,["اسم البرنامج","مؤشر التحقق","المبادرة","اسم المبادرة"],{maxLen:20}).length>=1;});
  pages.forEach(p=>{p.body=p.lines.filter(l=>!(l.segs.length===1&&isFooter(l.segs[0])));p.bodyLines=p.body.map(l=>l.t)});
  const allLines=pages.flatMap(p=>p.bodyLines);
  const fullText=pages.map(p=>p.bodyLines.join("\n")).join("\n\n");
  const fields={},people=[],team=[],meetings=[],classStats=[],programs=[],notes=[];
  const set=(k,v)=>{v=clean(v);if(v&&!fields[k])fields[k]=v};
  const isLabel=s=>KNOWN_LABELS.has(s.n)||KNOWN_LABELS.has(s.n.replace(/ /g,""));
  const kv=(page,aliases,opts={})=>{ // قيمة مجاورة لعنوان في نفس السطر أو أسفله
    const segs=findSeg(page.segs,aliases,{maxLen:opts.maxLen||30});
    for(const lab of segs){
      const same=page.segs.filter(s=>s!==lab&&Math.abs(s.y-lab.y)<=4&&s.x1<lab.x0+2&&!isFooter(s)).sort((a,b)=>b.x1-a.x1);
      if(same.length&&!opts.below&&!isLabel(same[0])){const v=same[0];if(lab.x0-v.x1<(opts.maxGap||260)&&(!opts.test||opts.test(v.t)))return v.t}
      const under=page.segs.filter(s=>s!==lab&&s.y<lab.y-2&&lab.y-s.y<(opts.maxDy||62)&&s.x1>lab.x0-25&&s.x0<lab.x1+25&&!isFooter(s)).sort((a,b)=>b.y-a.y);
      for(const u of under){if(isLabel(u))continue;if(!opts.test||opts.test(u.t))return u.t;break}
    }
    return "";
  };

  /* العام والمرحلة والمدرسة */
  const yearM=fullText.match(/(?:للعام الدراسي|العام الدراسي|لعام)\s*(1[45]\d{2})/);if(yearM)fields.year=yearM[1]+"هـ";
  else{const y=fullText.match(/\b(14[4-9]\d)\s*ه/);if(y)fields.year=y[1]+"هـ"}
  const stageMap=[["ابتدائي","ابتدائي"],["متوسط","متوسط"],["ثانوي","ثانوي"],["روضه","رياض أطفال"],["رياض الاطفال","رياض أطفال"],["طفوله المبكره","رياض أطفال"]];
  const schoolCands=allLines.filter(l=>/^(ال)?(مدرس[ةه]|ابتدائي|متوسط|ثانوي|روض[ةه])/.test(nk(l))||/^(ال)?(ابتدائيه|متوسطه|ثانويه)\b/.test(nk(l))).filter(l=>l.length<70&&!/مدير|خطة|الخطه/.test(l));
  const schoolOk=t=>t.length>=8&&t.length<80&&!/مدير/.test(t)&&!KNOWN_LABELS.has(nk(t))&&/(ابتدا[ئي]ي|متوسط|ثانوي|روض|مدرس[ةه] [\u0621-\u064a]|مجمع)/.test(nk(t))&&!/[\d%]/.test(t);
  const kvCands=[];[["اسم المدرسة"],["المدرسة"]].forEach(a=>pages.forEach(p=>{const v=kv(p,a,{test:schoolOk});if(v)kvCands.push(v.replace(/^[-\s]+/,""))}));schoolCands.unshift(...kvCands);
  if(schoolCands.length){const strong=t=>schoolOk(t)&&/(ابتدا[ئي]ي|متوسط|ثانوي|روض|مجمع|تحفيظ)/.test(nk(t))&&!/[\uFFFD]/.test(t);const sc=schoolCands.find(strong)||schoolCands.find(s=>schoolOk(s)&&!/\uFFFD/.test(s))||schoolCands.find(schoolOk)||schoolCands[0];set("schoolName",sc.replace(/القران/g,"القرآن"))}
  const sn=nk(fields.schoolName||""),sn2=nk(allLines.slice(0,10).join(" "));
  const st=stageMap.find(([k])=>sn.includes(nk(k)))||stageMap.find(([k])=>sn2.includes(nk(k)));if(st)fields.stage=st[1];
  const adm=allLines.find(l=>/^(الادارة العامة للتعليم|ادارة التعليم|إدارة التعليم|الإدارة العامة للتعليم)/.test(fixText(l).replace(/[إأ]/g,"ا").replace(/^الادارة/,"الادارة").replace(/^ادارة/,"ادارة"))||/^ادار[ةه] (العام[ةه] )?للتعليم|^ادار[ةه] التعليم/.test(nk(l)));
  if(adm)set("eduAdmin",adm);
  const cityM=(fields.eduAdmin||"").match(/(?:بمحافظ[ةه]|بمنطق[ةه]|بمدين[ةه])\s+(.+)$/);if(cityM)set("city",cityM[1]);
  const office=allLines.find(l=>/^مكتب التعليم/.test(nk(l)));if(office)set("educationOffice",office);
  const pr=pages.flatMap(p=>p.lines.map(x=>x.t)).map(l=>fixText(l).match(/^(?:مدير[ةه]?|قائد[ةه]?) المدرس[ةه]\s*[:：]\s*(.+)$/)).find(Boolean);if(pr)set("principalName",pr[1]);

  /* بيانات إحصائية / مرافق */
  for(const p of pages){
    const has=a=>findSeg(p.segs,a,{maxLen:30}).length>0;
    const phone=kv(p,["هاتف المدرسة","هاتف العمل","الهاتف"],{test:t=>/\d{6,}/.test(t)});if(phone&&!fields.schoolPhone)set("schoolPhone",phone.match(/[\d\s\-+]{6,}/)[0].trim());
    const mail=(p.text.match(/[\w.\-]+@[\w\-]+(?:\.[\w\-]+)+/g)||[]);if(mail.length&&!fields.schoolEmail){const m=mail.find(x=>/moe|edu|gov/i.test(x))||mail[0];set("schoolEmail",m)}
    const addr=kv(p,["العنوان","الحي","موقع المدرسة"],{test:t=>t.length<60&&!/\d{7,}/.test(t)});if(addr){set("address",addr.replace(/\d+$/,""));set("schoolLocation",addr.replace(/\d+$/,""))}
    const bt=kv(p,["نوع المبنى"],{test:t=>/حكومي|مستاجر|مستأجر/.test(nk(t))});if(bt)set("buildingType",/مستا?جر/.test(nk(bt))&&!/حكومي/.test(nk(bt))?"مستأجر":"حكومي");
    const mn=kv(p,["الرقم الوزاري","رقم المدرسة الوزاري"],{test:t=>/\d{3,}/.test(t)});if(mn)set("ministryNo",mn.match(/\d{3,}/)[0]);
    const tc=kv(p,["عدد المعلمات","عدد المعلمين"],{test:t=>/^\d+$/.test(t)});if(tc)set("teachersCount",tc);
    const ac=kv(p,["عدد الاداريات","عدد الإداريات","عدد الإداريين","عدد الاداريين"],{test:t=>/^\d+$/.test(t)});if(ac)set("adminsCount",ac);
    const pm=kv(p,["الهاتف","الجوال","جوال المديرة","جوال المدير"],{test:t=>/^0?5\d{8}$/.test(t.replace(/\s/g,""))});
    if(pm&&!fields.principalMobile){const prl=findSeg(p.segs,["مديرة المدرسة","مدير المدرسة"],{maxLen:20});if(prl.length)set("principalMobile",pm)}
    if(has(["عدد المرافق","مرافق المبنى","عدد الغرف"])&&!fields.facilities){
      const labs=["عدد الغرف","غرف ادارية","غرف معلمات","مختبرات ومعامل","مصلى","مستودعات","غرفة تدبير منزلي","غرفة فنية","مسرح","مقصف","تاريخ التأسيس","عدد المستخدمات","عدد المستخدمين","ملاعب","مكتبة","مصادر التعلم"];
      const out=[];labs.forEach(l=>{const v=kv(p,[l],{maxGap:120,maxDy:25,test:t=>t.length<20});if(v&&v!=="-")out.push(`${l}: ${v}`)});
      if(out.length)set("facilities",out.join("\n"));
    }
  }
  /* أعداد الطلاب والفصول */
  for(const p of pages){
    const tb=extractTable(p,[{key:"grade",aliases:["المرحلة","الصف"]},{key:"students",aliases:["عدد الطالبات","عدد الطلاب","عدد المتعلمين"]},{key:"classes",aliases:["عدد الفصول"]}],{anchor:"grade",minCols:3,isFooter});
    if(tb&&tb.rows.length){tb.rows.forEach(r=>{const s=(r.students.match(/\d+/)||[""])[0],c=(r.classes.match(/\d+/)||[""])[0];if(r.grade&&(s||c)&&r.grade.length<40)classStats.push({grade:r.grade,classes:c,saudi:s,nonSaudi:"",_note:"عدد الطالبات/الطلاب كاملًا في خانة سعودي"})})}
  }
  if(classStats.length&&!fields.studentsCount)fields.studentsCount=String(classStats.reduce((a,r)=>a+(+r.saudi||0),0));

  /* النصوص */
  const STOPS=["الرسالة","الرؤية","القيم","تنويه","المقدمة","كلمة","الاهداف","القضايا","مصادر","تحليل","الخاتمة","الفهرس"];
  pages.forEach(p=>{
    if(p.isToc)return;
    const L=p.bodyLines;
    if(!p.isTable){
    const vis=sectionAfter(L,["الرؤية","رؤية المدرسة"],["الرسالة","رسالة المدرسة","تنويه","القيم"],8,true);if(vis&&!/^الرسال/.test(nk(vis)))set("vision",vis.replace(/\n/g," "));
    const mis=sectionAfter(L,["الرسالة","رسالة المدرسة"],["القيم","تنويه","الرؤية","الاهداف"],8,true);if(mis)set("mission",mis.replace(/\n/g," ").replace(/\s*تنويه\s*:.*$/,""));
    const val=sectionAfter(L,["القيم","قيم المدرسة","القيم المؤسسية"],["تنويه","الرؤية","الرسالة","الاهداف"],10,true);if(val&&val.length>3)set("values",val);
    }
    const intro=sectionAfter(L,["المقدمة","مقدمة الخطة"],["كلمة","الفهرس","تحليل","الرؤية","الرسالة","فريق","برامج","الاهداف","القضايا","مصادر","اللجان"],40);if(intro&&intro.length>60)set("intro",intro.replace(/\n(?!\s*[-•\d])/g," "));
    const pw=sectionAfter(L,["كلمة مديرة المدرسة","كلمة مدير المدرسة","كلمة المديرة","كلمة المدير","كلمة قائدة المدرسة","كلمة قائد المدرسة"],["كلمة لجنة","مهام","المقدمة","تحليل","الرؤية","الرسالة","فريق","برامج","الاهداف","القضايا"],40);if(pw&&pw.length>60)set("principalWord",pw.replace(/\n(?![-•])/g," "));
    const sg=sectionAfter(L,["الأهداف التفصيلية للمدرسة","أهداف المدرسة","الأهداف التفصيلية"],["القضايا","المواءمة"],30);if(sg&&sg.split("\n").length>=2&&!fields.schoolGoals)set("schoolGoals",sg);
    const iss=sectionAfter(L,["القضايا الملحة","القضايا ذات الأولوية"],["المواءمة","مصادر"],20);if(iss&&!/^\d+$/.test(iss))set("issues",tidyNumbered(iss.split("\n").filter(x=>x.trim().length>1).join("\n")).replace(/(^|\s)[\u0621-\u064a](?=\s|$)/g,"$1").replace(/ةي(?=\s|$)/g,"ة").replace(/\s{2,}/g," ").replace(/\.\s*-\s*/g,"- ").trim());
    const sgl=sectionAfter(L,["أهداف المرحلة","أهداف المرحلة التعليمية"],STOPS,25);if(sgl&&sgl.length>20)set("stageGoals",sgl);
    const sources=sectionAfter(L,["مصادر بناء الخطة","مصادر الخطة","مصادر التشخيص"],STOPS,20);if(sources&&sources.length>5)set("sources",sources);
    const concl=sectionAfter(L,["الخاتمة"],["الفهرس"],20);if(concl&&concl.length>30)set("conclusion",concl.replace(/\n/g," "));
    const theo=sectionAfter(L,["النظريات المطبقة","النظريات"],["المقدمة"],8);if(theo&&/\d/.test(theo))set("theories",theo);
  });
  function tidyNumbered(t){return t.split("\n").map(x=>x.trim()).filter(x=>x&&!/^[.\-]+$/.test(x)).join("\n").replace(/\s*\n\s*(?!-?\s*\d+\s*[-.)])/g," ").replace(/(^|\s)-\s*(\d+)/g,"\n$2-").replace(/\.\s*-\s*(\d+)/g,".\n$1-").trim()}

  /* SWOT بالمواضع */
  for(const p of pages){
    const H={strengths:findSeg(p.segs,["القوة","نقاط القوة"],{maxLen:12})[0],weaknesses:findSeg(p.segs,["الضعف","نقاط الضعف"],{maxLen:12})[0],opportunities:findSeg(p.segs,["الفرص"],{maxLen:12})[0],threats:findSeg(p.segs,["التهديد","التهديدات","التحديات","المخاطر"],{maxLen:12})[0]};
    if(Object.values(H).filter(Boolean).length<3)continue;
    const items=p.segs.filter(s=>!Object.values(H).includes(s)&&!isFooter(s)&&s.t.length>1&&!/^(swot|[swot0]|تحليل.*)$/i.test(s.t)&&s.y<Math.max(...Object.values(H).filter(Boolean).map(h=>h.y))+30);
    const buckets={strengths:[],weaknesses:[],opportunities:[],threats:[]};
    // تقسيم الصفحة إلى أرباع حسب مواضع العناوين
    const hs=Object.entries(H).filter(([,h])=>h);
    items.forEach(s=>{let best=null,bd=1e9;hs.forEach(([k,h])=>{const dx=(s.cx-h.cx)/1.6,dy=(s.y>h.y+8?(s.y-h.y)*3:h.y-s.y);const d=Math.hypot(dx,dy);if(d<bd){bd=d;best=k}});buckets[best].push(s)});
    Object.entries(buckets).forEach(([k,ss])=>{
      ss.sort((a,b)=>b.y-a.y||b.x1-a.x1);
      let out=[];ss.forEach(s=>{const t=s.t;if(/^-?\s*\d+\s*[-.)]/.test(t)||!out.length)out.push(t.replace(/^-?\s*(\d+)\s*[-.)]?\s*/,"$1- "));else out[out.length-1]+=" "+t});
      const txt=out.join("\n").trim();if(txt)set(k,txt);
    });
    break;
  }

  /* الأسماء والأدوار وفريق التخطيط */
  const roleMap=t=>{const n=nk(t);if(/رييس|رئيس/.test(n)&&!/نايب|نائب/.test(n))return "رئيساً";if(/نايب|نائب/.test(n))return "نائب رئيس";if(/مقرر|منسقه الخطه|سكرتير/.test(n))return "مقرر اللجنة";if(/منسق/.test(n))return "نائب رئيس";return "عضو"};
  const addPerson=(name,role,extra={})=>{name=clean(name).replace(/^[-\d\s.]+/,"").trim();name=name.split(/[.،,:؛()]/)[0].trim().split(" ").filter((w,i)=>i<2||!/^(لل|بال|و$)/.test(w)).slice(0,5).join(" ");
    if(!name||name.length<4||!/^[ء-ي]+( [ء-ي]+){1,4}$/.test(name)||/^(الاسم|الاسماء)$/.test(nk(name)))return null;
    const key=nk(name).split(" ");let ex=people.find(x=>{const k=nk(x.name).split(" ");return k[0]===key[0]&&k[k.length-1]===key[key.length-1]});
    if(ex){if(name.length>ex.name.length)ex.name=name;if(!ex.role&&role)ex.role=clean(role);Object.keys(extra).forEach(k=>{if(extra[k]&&!ex[k])ex[k]=extra[k]});return ex}
    ex={name,role:clean(role),spec:"",phone:"",email:"",...extra};people.push(ex);return ex};
  for(const p of pages){
    const tb=extractTable(p,[{key:"no",aliases:["م"],maxLen:2},{key:"name",aliases:["الاسم","الاسماء","اسم العضو"]},{key:"role",aliases:["الوظيفة الحالية","الوظيفة","العمل الحالي","المسمى الوظيفي"]},{key:"teamRole",aliases:["الدور باللجنة","الدور في اللجنة","الصفة","صفته في الفريق","الصفة في الفريق"]},{key:"task",aliases:["المهام","المهمة","العمل المكلف به"],maxLen:20}],{anchor:"name",minCols:3,isFooter});
    if(!tb||!tb.rows.length)continue;
    tb.rows.forEach(r=>{
      const names=r.name.replace(/-?\s*\d+\s*-/g,"\n").replace(/\s+-\s+/g,"\n").split(/\n+/).map(x=>x.replace(/^[-\d\s.]+|[-\d\s.]+$/g,"").trim()).filter(x=>x.length>3);
      (names.length?names:[r.name]).forEach(nm=>{const per=addPerson(nm,r.role||"");if(!per)return;
        if(r.task&&!per._task)per._task=r.task;
        if(r.teamRole){const tr=roleMap(r.teamRole);const ex=team.find(t=>t.person===per);if(!ex)team.push({person:per,teamRole:tr,task:per._task||r.teamRole});else ex.teamRole=tr}
      });
    });
  }
  team.forEach(t=>{if(t.person._task)t.task=t.person._task});
  if(fields.principalName)addPerson(fields.principalName,"مدير/ة المدرسة",{phone:fields.principalMobile||""});
  /* الوكيل/ة وبياناتها */
  for(const p of pages){if(p.isTable)continue;const d=findSeg(p.segs,["الوكيلة","الوكيل"],{maxLen:10});d.forEach(lab=>{
    const below=p.segs.filter(s=>s.y<lab.y-2&&lab.y-s.y<62);
    const nm=below.filter(s=>s.x1>lab.x0-40&&s.x0<lab.x1+40&&/^[ء-ي]{3,}(\s[ء-ي]{2,}){1,4}$/.test(s.t)).sort((a,b)=>b.y-a.y)[0];
    const ph=below.find(s=>/^0?5\d{8}$/.test(s.t)),em=below.find(s=>/@/.test(s.t));
    if(nm&&(ph||em)){const per=addPerson(nm.t,"الوكيلة");if(per){if(ph&&!per.phone)per.phone=ph.t;if(em&&!per.email)per.email=em.t}}})}
  /* جوال المدير/ة */
  {const pp=people.find(x=>/مدير/.test(x.role||""));if(pp&&fields.principalMobile&&!pp.phone)pp.phone=fields.principalMobile}

  /* الاجتماعات */
  pages.forEach(p=>{
    const L=p.bodyLines;const ti=headingLine(L,["اجتماع لجنة التميز","اجتماع فريق التخطيط","اجتماع لجنة","محضر اجتماع","الاجتماع"]);
    const ag=headingLine(L,["بنود الاجتماع","جدول الأعمال","جدول اعمال الاجتماع"]);
    if(ti<0||ag<0)return;
    const agenda=sectionAfter(L,["بنود الاجتماع","جدول الأعمال"],["محضر الاجتماع","مناقشة","التوصيات"],15);
    const disc=sectionAfter(L,["محضر الاجتماع","مناقشة جدول الأعمال","المناقشة"],["التوصيات","التوصية"],15);
    const rec=sectionAfter(L,["التوصيات","التوصية"],["التوقيع","الحضور"],10);
    const all=L.join(" ");const dm=all.match(/(\d{4})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})|(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/);
    let date="";if(dm)date=dm[1]?`${pad(dm[3])}-${pad(dm[2])}-${dm[1]}`:`${pad(dm[4])}-${pad(dm[5])}-${dm[6]}`;
    const day=(all.match(/يوم\s+(الأحد|الاحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس)/)||[])[1]||"";
    meetings.push({title:clean(L[ti]),day,date,place:"",agenda:tidyNumbered(agenda),discussion:disc.replace(/\n/g," "),recommendations:rec.replace(/\n/g," "),attendees:[],_page:p.no});
  });

  /* بطاقات البرامج (الجداول) */
  const PCOLS=[{key:"standard",aliases:["المعيار","المعايير"]},{key:"name",aliases:["اسم البرنامج","البرنامج","اسم المبادرة"]},{key:"semester",aliases:["الفصل","الفصل الدراسي"],maxLen:14},{key:"week",aliases:["الأسبوع","الاسبوع","التاريخ","موعد التنفيذ"],maxLen:14},{key:"target",aliases:["المستهدف","المستهدفون","الفئة المستهدفة"]},{key:"req",aliases:["المتطلبات","متطلبات التنفيذ"]},{key:"owner",aliases:["رئيس","الرئيسية","رئيسي"],maxLen:8},{key:"support",aliases:["مساعد","المساندة","مساند"],maxLen:8},{key:"external",aliases:["الدعم الخارجي"]},{key:"indicator",aliases:["مؤشر التحقق","مؤشر الإنجاز","مؤشر الانجاز","مؤشرات التحقق"]}];
  const HEADER_WORDS=new Set(PCOLS.flatMap(c=>c.aliases).concat(["زمن التنفيذ","مسؤول التنفيذ","مسؤولة التنفيذ","مسئول التنفيذ"]).map(nk));
  const LABELS=[["issue",["القضية الاستراتيجية"]],["trend",["التوجه الاستراتيجي"]],["strategic",["الهدف الاستراتيجي","الأهداف الاستراتيجية"]],["operational",["الهدف التفصيلي","الهدف التشغيلي","الأهداف التفصيلية"]],["parent",["البرامج الاستراتيجية المحققة للهدف","البرامج الاستراتيجية","البرنامج الرئيس"]]];
  for(const p of pages){
    const nameH=findSeg(p.segs,["اسم البرنامج"],{maxLen:20});const indH=findSeg(p.segs,["مؤشر التحقق","مؤشر الإنجاز","مؤشر الانجاز"],{maxLen:20});
    if(!nameH.length||!indH.length)continue;
    if(findSeg(p.segs,["واقع القوة","واقع الضعف","واقع الفرص","واقع التهديد","اوجه الاستثمار","اوجه المعالجة"],{maxLen:20}).length)continue; // جداول المواءمة
    const tb=extractTable(p,PCOLS,{anchor:"name",minCols:5,isFooter,lowLimit:-1e9,spanKeys:["standard"],coreKeys:["semester","week","target"],spreadMerged:true});
    if(!tb||!tb.rows.length)continue;
    const title=(p.lines.find(l=>/برامج|مجال|جمال/.test(l.t))||p.lines[0]||{t:""}).t;
    const domain=mapDomain(title,DOMAINS);
    // حقول العناوين الجانبية
    const lab={};LABELS.forEach(([k,a])=>{const s=findSeg(p.segs,a,{maxLen:40}).filter(s=>s.y>tb.headBottom)[0];if(s)lab[k]=s});
    const info={};
    const labY=Object.entries(lab).filter(([k])=>["strategic","operational","parent"].includes(k)).sort((a,b)=>b[1].y-a[1].y);
    labY.forEach(([k,s],i)=>{const up=i===0?(lab.issue?(s.y+ (lab.issue.y-s.y)*0.35):s.y+20):(labY[i-1][1].y+s.y)/2;const dn=i===labY.length-1?Math.max(tb.headBottom+ (Math.max(...Object.values(tb.hdr).map(h=>h.y))-tb.headBottom)+6,(s.y+tb.headBottom)/2):(labY[i+1][1].y+s.y)/2;
      const ss=p.segs.filter(x=>x!==s&&x.x1<s.x0+3&&x.y<up&&x.y>dn&&!Object.values(lab).includes(x)&&!Object.values(tb.hdr).includes(x)&&!HEADER_WORDS.has(x.n)).sort((a,b)=>b.y-a.y||b.x1-a.x1);info[k]=clean(ss.map(x=>x.t).join(" "))});
    if(lab.issue||lab.trend){const top=Math.max(lab.issue?lab.issue.y:0,lab.trend?lab.trend.y:0),bot=labY.length?(lab.issue?labY[0][1].y+(lab.issue.y-labY[0][1].y)*0.35:labY[0][1].y+20):tb.headBottom;
      const split=lab.issue&&lab.trend?(lab.issue.cx+lab.trend.cx)/2:null;
      const ss=p.segs.filter(x=>x.y<top-2&&x.y>bot&&!Object.values(lab).includes(x)).sort((a,b)=>b.y-a.y||b.x1-a.x1);
      if(split!=null){info.issue=clean(ss.filter(x=>x.cx>split).map(x=>x.t).join(" "));info.trend=clean(ss.filter(x=>x.cx<=split).map(x=>x.t).join(" "))}
      else info.issue=clean(ss.map(x=>x.t).join(" "));}
    const stdAll=clean(tb.body.filter(s=>s.col==="standard").sort((a,b)=>b.y-a.y).map(s=>s.t).join(" "));
    tb.rows.forEach(r=>{
      if(!r.name||r.name.length<2||/^(اسم البرنامج|البرنامج)$/.test(r.name))return;
      const stdText=r.standard||stdAll;
      let standard=mapStandard(stdText,domain,DOMAINS);let dom=domain||domainOfStandard(standard,DOMAINS);
      if(!standard&&stdText){standard=mapStandard(stdText,"",DOMAINS);if(standard)dom=domainOfStandard(standard,DOMAINS)}
      const wk=parseWeek(r.week||"",fields.year);
      const sem=r.semester||"";const timeLabel=[sem&&("الفصل "+sem.replace(/^الفصل\s*/,"")),r.week&&("الأسبوع/التاريخ: "+r.week)].filter(Boolean).join(" — ");
      const strategicText=info.strategic||"";
      const goalParts=strategicText.split(/\s*-?\s*\d+\s*-\s*/).filter(Boolean);
      let strategic="";for(const g of (goalParts.length?goalParts:[strategicText])){strategic=bestMatch(g,GOALS,0.2);if(strategic)break}
      const pct=(r.indicator.match(/(\d{1,3})\s*%/)||[])[1];
      const prog={name:cleanName(r.name),domain:dom,standard,standardText:stdText,strategic,strategicText,operational:info.operational||"",parent:info.parent||"",
        desc:[info.issue&&("القضية الاستراتيجية: "+info.issue),info.trend&&("التوجه الاستراتيجي: "+info.trend)].filter(Boolean).join("\n"),
        methods:mapMethods(r.req+" "+r.name,METHODS),from:wk.from,to:wk.to,term:sem,week:r.week||"",timelineNote:timeLabel,target:r.target||"",targetCount:(r.target.match(/\b\d+\b/)||[""])[0],place:"",cost:"",req:r.req||"",ownerText:r.owner||"",supportText:r.support||"",external:r.external||"",indicator:r.indicator||"",baseline:"",desired:pct?pct+"%":"",_page:p.no,_kind:"برنامج"};
      const ref=mapReference(prog,REFS);if(ref){prog.refCode=ref.code;prog.refIndicator=ref.indicator;prog.supervision=ref.supervision;if(!prog.standard)prog.standard=ref.standard;if(!prog.domain)prog.domain=ref.domain}
      programs.push(prog);
    });
  }
  /* جدول المبادرات */
  for(const p of pages){
    if(!findSeg(p.segs,["المبادرة","اسم المبادرة"],{maxLen:14}).length||!findSeg(p.segs,["المنفذ","مدة التنفيذ"],{maxLen:14}).length)continue;
    const tb=extractTable(p,[{key:"no",aliases:["م"],maxLen:2},{key:"name",aliases:["المبادرة","اسم المبادرة"]},{key:"owner",aliases:["المنفذ","الجهة المنفذة"]},{key:"time",aliases:["مدة التنفيذ","زمن التنفيذ"]},{key:"external",aliases:["الدعم الخارجي"]},{key:"indicator",aliases:["مؤشر الإنجاز","مؤشر الانجاز","مؤشر التحقق"]}],{anchor:"name",minCols:3,isFooter});
    if(!tb)continue;
    tb.rows.forEach(r=>{if(!r.name||r.name.length<3)return;const pct=(r.indicator.match(/(\d{1,3})\s*%/)||[])[1];
      programs.push({name:cleanName(r.name),domain:"",standard:"",strategic:"",strategicText:"",operational:"",parent:"مبادرات الخطة",desc:"",methods:["مبادرة"],from:"",to:"",term:r.time||"",week:"",timelineNote:r.time?("مدة التنفيذ: "+r.time):"",target:"",targetCount:"",place:"",cost:"",req:"",ownerText:r.owner||"",supportText:"",external:r.external||"",indicator:r.indicator||"",baseline:"",desired:pct?pct+"%":"",_page:p.no,_kind:"مبادرة"});
    });
  }
  // تنظيف الأسماء المكررة (مع الاحتفاظ بالأكمل)
  const seen=new Map();const progs=[];
  programs.forEach(pr=>{const k=nk(pr.name);if(!k)return;const ex=seen.get(k);if(ex){Object.keys(pr).forEach(f=>{if(!ex[f]&&pr[f])ex[f]=pr[f]});return}seen.set(k,pr);progs.push(pr)});
  /* ربط مسؤول التنفيذ بالأسماء */
  progs.forEach(pr=>{pr.ownerMatch=matchPerson(pr.ownerText,people);pr.supportMatch=matchPerson(pr.supportText,people)});

  const textForPreview=pages.map(p=>`— صفحة ${p.no} —\n`+p.bodyLines.join("\n")).join("\n\n");
  return {fields,people,team,meetings,classStats,programs:progs,text:textForPreview,linesCount:allLines.length,pagesCount:pages.length,notes};
}
function cleanName(n){n=clean(String(n||"").replace(/^\s*\d{1,3}\s*[-.)]?\s*/,"")).replace(/^["«“”\s]+|["»”“.\s]+$/g,"").trim();
  if(/^\(.*\)$/.test(n))n=n.slice(1,-1).trim();const o=(n.match(/\(/g)||[]).length,c=(n.match(/\)/g)||[]).length;if(o>c)n=n.replace(/\(\s*$/,")").replace(/\(([^()]*)\($/,"($1)");return n}
function roleKey(s){return nk(s).replace(/(^| )ال/g,"$1").replace(/موجه/g,"مرشد").replace(/قائد/g,"مدير").replace(/\s+/g," ").trim()}
function matchPerson(text,people){
  const n=nk(text);if(!n)return null;
  let p=people.find(x=>{const k=nk(x.name).split(" ");return k.length>1&&n.includes(k[0])&&n.includes(k[k.length-1])});
  if(p)return p;
  const first=roleKey(String(text).split(/[،,+\/]| و(?=ال)/)[0]);if(!first)return null;
  const singular=!/ات$|ين$|ون$/.test(first.split(" ")[0]);
  p=people.find(x=>{const r=roleKey(x.role||"");if(!r||/جهه|لجنه تنفيذ/.test(r))return false;
    return r===first||first.startsWith(r+" ")||(singular&&r.startsWith(first+" "))});
  return p||null;
}

/* ---------- القراءة من PDF ---------- */
async function readPdf(arrayBuffer,pdfjsLib,onProgress){
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(arrayBuffer),disableFontFace:true,isEvalSupported:false}).promise;
  const raw=[],heights=[];
  for(let i=1;i<=pdf.numPages;i++){
    const page=await pdf.getPage(i),c=await page.getTextContent();
    const items=c.items.filter(it=>it.str&&it.str.trim()).map(it=>{const t=it.transform,rot=Math.abs(t[1])>0.01||Math.abs(t[2])>0.01;const h=Math.hypot(t[2],t[3])||it.height||10;
      return {s:it.str,x0:t[4],x1:rot?t[4]+Math.abs(t[2]?h:0):t[4]+(it.width||0),y:t[5],h:Math.max(4,Math.min(h,40)),rot}});
    raw.push(items);heights.push(page.view?page.view[3]:540);if(onProgress)onProgress(i,pdf.numPages);
  }
  const vocab=buildVocab(raw.map(its=>its.map(x=>fixText(x.s)).join(" ")).join(" "));
  return raw.map((its,i)=>buildPage(its,i+1,vocab,heights[i]));
}

/* ---------- القراءة من DOCX (عبر HTML من mammoth) ---------- */
function docxHtmlToPages(html){
  // يحول كل جدول إلى شبكة، ثم ينشئ صفحة افتراضية بمواضع ثابتة ليعمل نفس المحلل
  const doc=new DOMParser().parseFromString(html,"text/html");
  const pages=[];let cur={items:[],y:10000};const W=900;
  const vocab=buildVocab(fixText(doc.body.textContent||""));
  const flush=()=>{if(cur.items.length)pages.push(buildPage(cur.items,pages.length+1,vocab));cur={items:[],y:10000}};
  const pushLine=(t,x0=60,x1=W-60)=>{t=fixText(t);if(!t)return;cur.items.push({s:t,x0,x1,y:cur.y,h:10});cur.y-=16};
  [...doc.body.children].forEach(el=>{
    if(el.tagName==="TABLE"){
      const grid=tableGrid(el);if(!grid.length)return;
      const nc=Math.max(...grid.map(r=>r.length));const cw=(W-40)/nc;
      grid.forEach(row=>{let maxLines=1;row.forEach((cell,ci)=>{if(!cell||cell.dup)return;const parts=fixText(cell.text).split(/\n+/).filter(Boolean);const x1=W-20-ci*cw,x0=x1-cw*cell.span+8;parts.forEach((pt,li)=>cur.items.push({s:pt,x0,x1:x1-8,y:cur.y-li*13,h:10}));maxLines=Math.max(maxLines,parts.length)});cur.y-=maxLines*13+14});
      cur.y-=20;
      if(grid.some(r=>r.some(c=>c&&/اسم البرنامج|المبادرة/.test(c.text))))flush();
    }else{
      const c=el.cloneNode(true);c.querySelectorAll("br").forEach(b=>b.replaceWith("\n"));const t=c.textContent||"";
      const isHead=/^H[1-6]$/.test(el.tagName)||(t.trim().length<=60&&el.querySelector("strong,b")&&(el.querySelector("strong,b").textContent||"").trim()===t.trim());
      if(isHead&&cur.items.length)flush();
      t.split(/\n+/).forEach(x=>pushLine(x));
    }
    if(cur.y<200)flush();
  });
  flush();return pages;
}
function tableGrid(table){
  const grid=[];[...table.rows].forEach((tr,ri)=>{grid[ri]=grid[ri]||[];let ci=0;[...tr.cells].forEach(td=>{while(grid[ri][ci])ci++;const cs=+td.colSpan||1,rs=+td.rowSpan||1;const cellText=el=>{const c=el.cloneNode(true);c.querySelectorAll("br").forEach(b=>b.replaceWith("\n"));return c.textContent};const text=[...td.querySelectorAll("p")].map(cellText).join("\n")||cellText(td);
    for(let r=0;r<rs;r++)for(let c=0;c<cs;c++){grid[ri+r]=grid[ri+r]||[];grid[ri+r][ci+c]=r===0&&c===0?{text,span:cs}:{dup:true}}ci+=cs})});
  return grid;
}

const api={fixText,nk,similarity,readPdf,docxHtmlToPages,analyzePages,buildPage,buildVocab,extractTable,parseWeek,matchPerson};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.PlanImportEngine=api;
})(typeof window!=="undefined"?window:globalThis);
function mount(){
 const style=document.createElement('style');style.id='operational-plan-additions-style';style.textContent=".builder-host{padding:12px}#builderFrame{display:block;width:100%;min-height:80vh;border:0;border-radius:14px;background:#eef2f0}\n@media print{#builderSection{display:none!important}}\n.owners-chips{display:flex;flex-wrap:wrap;gap:6px;min-height:36px;padding:6px;border:1px solid var(--line);border-radius:10px;background:#FAFCFD;margin-bottom:6px}\n.owner-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;background:#EEF5F8;border:1px solid #D3E3EA;font-size:11.5px;font-weight:700;color:var(--navy)}\n.owner-chip.main{background:#E3F6F2;border-color:#9ED9CD}.owner-chip em{font-style:normal;font-size:9.5px;background:var(--teal);color:#fff;border-radius:6px;padding:1px 6px}\n.owner-chip button{border:0;background:transparent;cursor:pointer;font-size:13px;line-height:1;color:#5E7A86;padding:0 2px}.owner-chip button:hover{color:var(--danger)}\n.owners-add{display:grid;grid-template-columns:1fr 1fr auto;gap:6px}@media(max-width:700px){.owners-add{grid-template-columns:1fr}}\n.pi-tag{font-style:normal;font-size:8px;background:#FFF5E3;color:#8A6417;border-radius:6px;padding:1px 5px;margin-inline-start:4px}";document.head.append(style);
 const o=document.getElementById('pOwner');o.closest('.field').outerHTML="<div class=\"field w6\"><label>المنفذون <span class=\"mini\">(الأول هو المسؤول الرئيس — يمكن إضافة أكثر من منفذ)</span></label>\n      <div id=\"pOwnersChips\" class=\"owners-chips\"></div>\n      <div class=\"owners-add\"><select id=\"pOwner\" onchange=\"if(this.value)addFormOwner()\"></select><input id=\"pOwnerText\" placeholder=\"أو اكتب جهة/لجنة ثم اضغط إضافة\" onkeydown=\"if(event.key==='Enter'){event.preventDefault();addFormOwner()}\"><button type=\"button\" class=\"btn secondary\" onclick=\"addFormOwner()\">＋ إضافة منفذ</button></div></div>";
 const r=document.getElementById('pRefCode');r.closest('.field').outerHTML="<div class=\"field w3\"><label>رمز المؤشر المرجعي</label><select id=\"pRefCode\" onchange=\"onProgramRefChange()\"></select></div>";
 const host=document.querySelector('.section').parentElement;host.insertAdjacentHTML('beforeend',"<section id=\"builderSection\" class=\"section\">\n  <div class=\"card builder-host\"><div class=\"note\" style=\"margin:0 0 10px\">كل برنامج هنا هو نفسه برنامج الخطة: أي تعديل في بطاقة البرنامج أو المتابعة أو قياس الأثر أو خطة التحسين يُحفظ تلقائيًا داخل الخطة ويظهر في جميع الجداول، ويدخل في النسخة الاحتياطية والأرشيف.</div>\n  <iframe id=\"builderFrame\" title=\"بناء البرامج ومتابعة أثرها\"></iframe></div>\n</section>");
 const aside=document.querySelector('aside');aside.insertAdjacentHTML('beforeend',"<button class=\"nav-btn\" data-target=\"builderSection\"><span class=\"nav-icon\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 20h16M6 16l4-4 3 3 5-6\"></path><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect></svg></span><span class=\"nav-label\">بناء البرامج ومتابعة أثرها</span></button>");
 aside.querySelector('[data-target="builderSection"]').onclick=()=>window.nav('builderSection','بناء البرامج ومتابعة أثرها');
 const create=document.createElement('label');create.className='mini';create.innerHTML='<input type="checkbox" id="planImportCreateOwners"> إضافة جهات تنفيذ جديدة إلى لوحة الأسماء عند الاستيراد';document.getElementById('planImportPrograms').parentElement.insertAdjacentElement('afterend',create);
 const select=document.getElementById('pRefCode');select.onchange=onProgramRefChange;
}
function indicatorTerms(value){
  const map={'الطفل':'المتعلم','طفل':'متعلم','الطفلة':'المتعلمة','طفلة':'متعلمة','الطفلات':'المتعلمات','طفلات':'متعلمات','الأطفال':'المتعلمين','الاطفال':'المتعلمين','االاطفال':'المتعلمين','أطفال':'متعلمين','اطفال':'متعلمين','أطفالها':'متعلميها','اطفالها':'متعلميها','أطفالهم':'متعلميهم','أطفالنا':'متعلمينا','للطفل':'للمتعلم','للأطفال':'للمتعلمين','للاطفال':'للمتعلمين','لأطفال':'لمتعلمين','لاطفال':'لمتعلمين'};
  return String(value??'').replace(/الأطفال\s+والطفلات/g,'المتعلمين').replace(/أطفالها\s+وطفلاتها/g,'متعلميها').replace(/الطفل\/الطفلة/g,'المتعلم').replace(/طفل\/طفلة/g,'متعلم').replace(/[\p{L}\p{M}]+/gu,word=>{const clean=word.replace(/[\u064B-\u065F\u0670]/g,'');if(map[clean])return map[clean];for(const prefix of ['و','ف','ب','ك','وب','وك','فب','فك'])if(clean.startsWith(prefix)&&map[clean.slice(prefix.length)])return prefix+map[clean.slice(prefix.length)];return word;}).replace(/(يظهر|يحقق|يلتزم|يشارك|يمارس|يحافظ|يكتسب|يطبق|يتفاعل|يتحلى|يحترم|يتعاون)\s+المتعلمين/g,'$1 المتعلمون');
}
function normalizeIndicatorCatalog(value){
  if(typeof value==='string')return indicatorTerms(value);
  if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=normalizeIndicatorCatalog(value[i]);}
  else if(value&&typeof value==='object')for(const key of Object.keys(value))value[key]=normalizeIndicatorCatalog(value[key]);
  return value;
}
window.SchoolIndicatorTerms=window.SchoolIndicatorTerms||Object.freeze({normalize:indicatorTerms});

let progFormSupports=[];
function programSupports(p){
  if(!p)return [];
  const list=Array.isArray(p.supports)?p.supports:(p.supportText?splitOwnerText(p.supportText).map((text,i)=>({id:i===0?(p.supportId||personIdByName(text)):personIdByName(text),text})):(p.supportId?[{id:p.supportId,text:''}]:[]));
  return list.map(o=>({id:o.id||'',text:o.text||'',label:(o.id&&personName(o.id))||o.text||'مساند محفوظ'})).filter(o=>o.id||o.text);
}
function setProgramSupports(p,list){
  const seen=new Set();p.supports=(list||[]).filter(o=>o&&(o.id||String(o.text||'').trim())).filter(o=>{const key=o.id||String(o.text).trim();if(seen.has(key))return false;seen.add(key);return true}).map(o=>({id:o.id||'',text:(o.id&&personName(o.id))||String(o.text||'').trim()}));
  p.supportId=p.supports[0]?.id||'';p.supportText=p.supports.map(o=>o.text).filter(Boolean).join('، ');
}
function supportLabel(p){return programSupports(p).map(o=>o.label).join('، ')}
function renderFormSupports(){
  const box=document.getElementById('pSupportsChips');if(!box)return;
  box.innerHTML=progFormSupports.length?progFormSupports.map((o,i)=>`<span class="owner-chip">${esc((o.id&&personName(o.id))||o.text||'مساند محفوظ')}<button type="button" onclick="removeFormSupport(${i})" aria-label="إزالة المساند">×</button></span>`).join(''):'<span class="mini">لم يُحدد مساند بعد</span>';
}
function addFormSupport(){
  const select=document.getElementById('pSupport'),input=document.getElementById('pSupportText');
  if(select.value)progFormSupports.push({id:select.value,text:personName(select.value)});
  else splitOwnerText(input.value).forEach(text=>progFormSupports.push({id:personIdByName(text),text}));
  const seen=new Set();progFormSupports=progFormSupports.filter(o=>{const key=o.id||o.text;if(seen.has(key))return false;seen.add(key);return true});select.value='';input.value='';renderFormSupports();
}
function removeFormSupport(index){progFormSupports.splice(index,1);renderFormSupports()}
function normalizeIndicatorDOM(root){
  const normalizeNode=node=>{if(!node)return;const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let text;while((text=walker.nextNode()))text.nodeValue=indicatorTerms(text.nodeValue)};
  for(const table of root.querySelectorAll('table')){
    const rows=[...table.rows];if(!rows.length)continue;
    const fields=[];let col=0;
    for(const cell of rows[0].cells){const label=cell.textContent;fields.push({col,span:cell.colSpan||1,indicator:/مؤشر|معيار/.test(label),owner:/منفذ|مسؤول.*التنفيذ|المسؤول.*التنفيذ/.test(label),support:/مساند/.test(label)});col+=cell.colSpan||1;}
    for(const row of rows){
      for(const cell of row.cells)if(cell.tagName==='TH'&&/مؤشر|معيار/.test(cell.textContent)){normalizeNode(cell);if(cell.nextElementSibling?.tagName==='TD')normalizeNode(cell.nextElementSibling)}
      if(![...row.cells].some(c=>c.tagName==='TD'))continue;
      const matching=(state.programs||[]).filter(p=>[...row.cells].some(c=>c.textContent.trim()===p.name));const program=matching.length===1?matching[0]:null;
      let index=0;for(const cell of row.cells){const rule=fields.find(f=>index>=f.col&&index<f.col+f.span);if(cell.tagName==='TD'&&rule?.indicator)normalizeNode(cell);if(program&&cell.tagName==='TD'&&rule?.owner)cell.textContent=ownerLabel(program);if(program&&cell.tagName==='TD'&&rule?.support)cell.textContent=supportLabel(program);index+=cell.colSpan||1;}
    }
  }
  const labels=new Set(['مؤشر الأداء','مؤشر قياس الأداء','مؤشر التحقق','مؤشر تحقق البرنامج','المؤشر المرجعي','المعيار','المعيار المرجعي']);
  for(const label of root.querySelectorAll('b,strong,h3,h4,h5,label,small'))if(labels.has(label.textContent.trim().replace(/[:：]$/,''))){normalizeNode(label);const value=label.nextElementSibling;if(value?.matches('p,.textblock'))normalizeNode(value)}
  return root.innerHTML;
}
const PLAN_OUTPUTS={original:'النموذج الحالي',executive:'الملخص التنفيذي',matrix:'مصفوفة التنفيذ',cards:'بطاقات البرامج'};
function buildPlanOutput(mode){
  if(!['executive','matrix','cards'].includes(mode))throw new Error('نموذج الإخراج غير معروف');
  assertPlanReady();const F=state.fields||{},P=state.programs||[],done=P.filter(p=>p.status==='نفذ').length;
  const label=PLAN_OUTPUTS[mode],school=esc(F.schoolName||'المدرسة'),year=esc(state.meta?.academicYear||F.year||'');
  const head=`<header><div>المملكة العربية السعودية<br>وزارة التعليم<br>${esc(F.eduAdmin||'')}</div><div><h1>${label}</h1><h2>${school}</h2><p>${year}</p></div></header>`;
  const cell=value=>`<td>${esc(value==null||value===''?'—':value)}</td>`;
  const rows=P.map((p,i)=>`<tr>${cell(i+1)}${cell(p.name)}${cell(p.domain)}${cell(ownerLabel(p))}${cell(supportLabel(p))}${cell(progFromLabel(p))}${cell(progToLabel(p))}${cell(indicatorTerms(p.indicator||p.refIndicator))}${cell(p.status)}</tr>`).join('');
  let content='';
  if(mode==='executive')content=`<section class="stats"><div><b>${P.length}</b>البرامج</div><div><b>${done}</b>المنفذ</div><div><b>${P.length?Math.round(done/P.length*100):0}%</b>نسبة التنفيذ</div></section><h3>الرؤية</h3><p>${esc(F.vision||'—')}</p><h3>الرسالة</h3><p>${esc(F.mission||'—')}</p><h3>البرامج ومسؤولو التنفيذ</h3><table><thead><tr><th>البرنامج</th><th>المنفذون</th><th>المساندون</th><th>الحالة</th></tr></thead><tbody>${P.map(p=>`<tr>${cell(p.name)}${cell(ownerLabel(p))}${cell(supportLabel(p))}${cell(p.status)}</tr>`).join('')}</tbody></table><h3>التوصيات</h3><p>${esc(F.finalRecommendations||'—')}</p>`;
  if(mode==='matrix')content=`<table><thead><tr>${['م','البرنامج','المجال','المنفذون','المساندون','من','إلى','مؤشر التحقق','الحالة'].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  if(mode==='cards')content=P.length?P.map(p=>`<article class="card"><h2>${esc(p.name)}</h2><table><tbody>${[['المجال',p.domain],['المعيار',indicatorTerms(p.standard)],['الهدف التشغيلي',p.operational],['خط الأساس',p.baseline],['المستهدف',p.desired],['المنفذون',ownerLabel(p)],['المساندون',supportLabel(p)],['أساليب التنفيذ',progMethodsLabel(p)],['بداية التنفيذ',progFromLabel(p)],['نهاية التنفيذ',progToLabel(p)],['مؤشر التحقق',indicatorTerms(p.indicator)],['المؤشر المرجعي',indicatorTerms(p.refIndicator)],['حالة التنفيذ',p.status]].map(([k,v])=>`<tr><th>${k}</th>${cell(v)}</tr>`).join('')}</tbody></table><h3>وصف البرنامج</h3><p>${esc(p.desc||'—')}</p></article>`).join(''):'<p>لا توجد برامج مسجلة.</p>';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${label} — ${school}</title><style>@page{size:A4 ${mode==='matrix'?'landscape':'portrait'};margin:12mm}*{box-sizing:border-box}body{font:14px/1.7 Tahoma,Arial,sans-serif;color:#15445a;background:white}header{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #0da9a6;padding-bottom:14px}h1,h2,h3,p{margin:8px 0}p{white-space:pre-wrap}table{width:100%;border-collapse:collapse;margin:12px 0;overflow-wrap:anywhere}th,td{border:1px solid #bdd4d9;padding:7px;text-align:right;vertical-align:top}th{background:#eef7f6}thead{display:table-header-group}tr{break-inside:avoid}.stats{display:flex;gap:15px;justify-content:space-around;margin:22px 0}.stats div{border:1px solid #0da9a6;padding:12px;min-width:100px;text-align:center}.stats b{display:block;font-size:26px}.card{break-after:page}.card:last-child{break-after:auto}</style></head><body>${head}${content}</body></html>`;
}
function planOutputAction(download=false){
  const mode=document.getElementById('planOutputMode').value;
  if(mode==='original'){if(download)return alert('استخدم التصدير الموجود في النموذج الحالي أو اختر أحد نماذج الإخراج الإضافية.');return preparePrint()}
  const html=buildPlanOutput(mode);
  if(download){const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='operational-plan-'+mode+'.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return html}
  const frame=document.createElement('iframe');frame.title=PLAN_OUTPUTS[mode];frame.style.cssText='position:fixed;left:-10000px;width:1100px;height:800px;border:0';frame.onload=()=>{try{frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});frame.contentWindow.focus();frame.contentWindow.print()}catch(e){frame.remove();alert('تعذرت الطباعة؛ يمكنك تنزيل النموذج بصيغة HTML وفتحه للطباعة.')}};document.body.append(frame);frame.srcdoc=html;return html;
}
function installPlanReviewFeatures(){
  for(const row of REFERENCE_INDICATORS){row.indicator=indicatorTerms(row.indicator);row.standard=indicatorTerms(row.standard)}
  const stage=window.stageAwareIndicator;if(stage)window.stageAwareIndicator=function(value){return indicatorTerms(stage(value))};
  window.preparePrint=function(options={}){const output=originalPlanPrint.call(this,{...options,skipPrint:true});const area=document.getElementById('printArea');const html=area?normalizeIndicatorDOM(area):output;if(!options.skipPrint)window.print();return html;};
  const support=document.getElementById('pSupport');support.closest('.field').outerHTML='<div class="field w6"><label>المساندون — يمكن إضافة أكثر من مساند</label><div id="pSupportsChips" class="owners-chips"></div><div class="owners-add"><select id="pSupport" onchange="if(this.value)addFormSupport()"></select><input id="pSupportText" placeholder="أو اكتب جهة مساندة" onkeydown="if(event.key===\'Enter\'){event.preventDefault();addFormSupport()}"><button class="btn secondary" type="button" onclick="addFormSupport()">إضافة مساند</button></div></div>';
  const panel=document.createElement('div');panel.className='card screen-only';panel.id='planAdditionalOutputs';panel.style.cssText='padding:12px;margin:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center';panel.innerHTML='<label for="planOutputMode">نماذج إخراج الخطة</label><select id="planOutputMode">'+Object.entries(PLAN_OUTPUTS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+'</select><button class="btn primary" type="button" onclick="planOutputAction(false)">طباعة النموذج</button><button class="btn secondary" type="button" onclick="planOutputAction(true)">تنزيل HTML</button>';
  const anchor=document.getElementById('manualSaveBtn')?.closest('.topbar')||document.querySelector('.section')?.parentElement;anchor.prepend(panel);
}

const replacements={programSupports,setProgramSupports,renderFormSupports,addFormSupport,removeFormSupport,buildPlanOutput,planOutputAction,openProgram,saveProgram,renderPrograms,renderProgramTimeline,renderAssignments,renderTracking,fillAccountabilityFromProgram,renderAccountabilities,renderThanks,collectCurrentFormValues,renderVisualPreviews,readPlanDocumentFile,renderImportedPlanPreview,handlePlanDocumentFile,importedProgramToState,applyImportedPlanDocument,programPrintReference,programPrintAdmin,progMethodsLabel,programOwners,setProgramOwners,splitOwnerText,programOwnerPairs,ownerLabel,supportLabel,fillProgramRefOptions,onProgramRefChange,renderFormOwners,addFormOwner,removeFormOwner,mainFormOwner,assignmentRowsHTML,setKeyedFieldValue,progFromLabel,progToLabel,planImportCtx,matchSelectOption,findOrCreatePersonByText,hijriPartsOf,isoToHijri,hijriToIso,ensureBuilderState,markManual,personIdByName,builderView,builderMeta,builderFrameWin,refreshBuilderFrame,openProgramInBuilder,initBuilderFrame};Object.assign(window,replacements);window.PlanBridge=PlanBridge;
window.saveProgram=function(...args){assertPlanReady();return replacements.saveProgram.apply(this,args)};
window.applyImportedPlanDocument=function(...args){assertPlanReady();return replacements.applyImportedPlanDocument.apply(this,args)};
window.nav=function(id,title){if(id==='builderSection'){assertPlanReady();setTimeout(()=>{initBuilderFrame();refreshBuilderFrame()},0)}return baseNav.call(this,id,title)};
window.load=function(...args){const result=baseLoad.apply(this,args);loaded=true;return result};
mount();installPlanReviewFeatures();window.OperationalPlanAdditions={version:'RL255-additive',originalPrint:originalPlanPrint,changed:["openProgram","saveProgram","renderPrograms","renderProgramTimeline","renderAssignments","renderTracking","fillAccountabilityFromProgram","renderAccountabilities","renderThanks","collectCurrentFormValues","renderVisualPreviews","readPlanDocumentFile","renderImportedPlanPreview","handlePlanDocumentFile","importedProgramToState","applyImportedPlanDocument","programPrintReference","programPrintAdmin"],added:["progMethodsLabel","programOwners","setProgramOwners","splitOwnerText","programOwnerPairs","ownerLabel","supportLabel","fillProgramRefOptions","onProgramRefChange","renderFormOwners","addFormOwner","removeFormOwner","mainFormOwner","assignmentRowsHTML","setKeyedFieldValue","progFromLabel","progToLabel","planImportCtx","matchSelectOption","findOrCreatePersonByText","hijriPartsOf","isoToHijri","hijriToIso","ensureBuilderState","markManual","personIdByName","builderView","builderMeta","builderFrameWin","refreshBuilderFrame","openProgramInBuilder","initBuilderFrame"],get loaded(){return loaded}};
})();

