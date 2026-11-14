const {JSDOM}=require('jsdom');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodePath=require('path'),root=nodePath.resolve(__dirname,'..'),reference=nodePath.resolve(process.env.RL258_REFERENCE_ROOT||'.');
const base=nodePath.join(reference,'teacher_weekly_tasks.html'),fixed=nodePath.join(root,'teacher_weekly_tasks.html');
const sid='school-a',uid='teacher-a';let count=0;
const clone=x=>JSON.parse(JSON.stringify(x));
const week=(extra={})=>({id:'week-9',number:9,year:'1448',term:'الفصل الأول',status:'نشط',teacherStatuses:{[uid]:{weeklyPlan:'مطلوب',custom:'محفوظ'}},teacherSubmissions:{[uid]:{items:{weeklyPlan:{note:'سابق',cloud_file_ids:['previous-file']}}}},variableAssignments:[],extraTasks:[],...extra});
const plan=(extra={})=>({school_id:sid,teacher_id:uid,week_id:'week-9',week_number:9,year:'1448',term:'الفصل الأول',status:'نشط',execution_state:'in_progress',execution_confirmed_at:'2026-11-14T06:00:00Z',...extra});
function env(path=fixed){
 const dom=new JSDOM(fs.readFileSync(path,'utf8'),{url:'https://example.org/-/teacher_weekly_tasks.html',runScripts:'outside-only'}),w=dom.window;
 const add=w.document.addEventListener.bind(w.document);w.document.addEventListener=(name,...rest)=>{if(name!=='DOMContentLoaded')return add(name,...rest)};
 w.PlatformCloudSession={schoolId:()=>sid,userId:()=>uid};w.alert=()=>{};w.setInterval=()=>{};w.CSS={escape:s=>s};
 const ctx=dom.getInternalVMContext(),run=src=>new vm.Script(src).runInContext(ctx);
 run(fs.readFileSync(nodePath.join(reference,'weekly-workflow-core.js'),'utf8'));
 const main=[...w.document.scripts].filter(s=>!s.src).sort((a,b)=>b.textContent.length-a.textContent.length)[0];run(main.textContent);
 return{w,run,close:()=>w.close(),setup:(rows,published='')=>run(`weeks=${JSON.stringify(rows)};me={user_id:'${uid}',id:'${uid}',name:'معلم اختبار'};activeWeekId='week-9';publishedTeacherWeekId=${JSON.stringify(published)};`),merge:p=>run(`mergePublishedWeeklyPlan(${JSON.stringify(p)})`),get:()=>clone(run('weeks')),locked:()=>run('isLocked(currentWeek())'),controls:()=>{const t=w.document.createElement('template');t.innerHTML=run("controlBlock('madrasati','مطلوب','',false,true)");return t.content}};
}
async function test(name,fn){await fn();console.log('PASS '+name);count++}

module.exports={env,week,plan,clone,sid,uid};
