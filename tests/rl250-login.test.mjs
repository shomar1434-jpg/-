import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
const root=new URL('../',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
const js=s=>stripTypeScriptTypes(s,{mode:'strip'}).replace(/^import .*\n/gm,'').replace(/export /g,'');
let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name)}
const ctx=vm.createContext({fetch,Request,Response,URL,DOMException,AbortController,setTimeout,clearTimeout,Date});
vm.runInContext(js(read('supabase/functions/_shared/login-upstream.ts')),ctx);
check('exact logged PostgREST AbortError object is retryable 503',()=>{
 const e={message:'AbortError: The signal has been aborted',details:'AbortError: The signal has been aborted\n at login-upstream.ts:11:47',hint:'Request was aborted (timeout or manual cancellation)',code:''};
 const r=ctx.loginServiceFailure(e,'synthetic-request');assert.equal(r.status,503);assert.equal(r.body.code,'SESSION_SERVICE_UNAVAILABLE');assert.equal(r.body.requestId,'synthetic-request');assert.equal(r.body.retryable,true);
});
check('wrapped abort in details is recognized; unknown failures remain fatal',()=>{
 assert.equal(ctx.loginServiceFailure({message:'upstream',details:'The signal has been aborted'},'x').status,503);
 assert.equal(ctx.loginServiceFailure({message:'programming bug'},'x').status,500);
 assert.equal(ctx.loginServiceFailure({message:'Invalid login credentials',status:400},'x').body.retryable,false);
});
async function virtualRun(source,method='POST',delay=8000,budget){
 let now=0,seq=0,calls=0;const timers=new Map();
 const schedule=(fn,ms)=>{const id=++seq;timers.set(id,{fn,at:now+ms});return id};
 class Clock extends Date{static now(){return now}}
 const c=vm.createContext({Request,Response,URL,DOMException,AbortController,Date:Clock,fetch,setTimeout:schedule,clearTimeout:id=>timers.delete(id)});
 vm.runInContext(js(source),c);
 const transport=(_url,init)=>new Promise((resolve,reject)=>{calls++;const id=schedule(()=>resolve(new Response('{"ok":true}')),delay);init.signal.addEventListener('abort',()=>{timers.delete(id);reject(new DOMException('The signal has been aborted','AbortError'))},{once:true})});
 let done=false,error,status;
 c.loginUpstreamFetch(budget,transport)('https://synthetic.invalid',{method}).then(r=>status=r.status,e=>error=e).finally(()=>done=true);
 for(let i=0;i<100&&!done;i++){for(let j=0;j<30;j++)await Promise.resolve();if(done)break;const item=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!item)throw Error('Virtual clock stalled');timers.delete(item[0]);now=item[1].at;item[1].fn();}
 return {status,error,calls,elapsed:now};
}
const updated=read('supabase/functions/_shared/login-upstream.ts');
const baseline=updated.replace('budgetMs=45000','budgetMs=18000').replace("Math.min(method==='GET'?15000:20000,remaining)",'Math.min(6000,remaining)');
for(const method of ['GET','POST']){
 const before=await virtualRun(baseline,method),after=await virtualRun(updated,method);
 check('8s '+method+' previously aborted; now succeeds',()=>{assert.ok(before.error);assert.equal(after.status,200);assert.equal(after.calls,1)});
}
for(const method of ['POST','PATCH','DELETE']){
 const result=await virtualRun(updated,method,30000);
 check(method+' timeout is bounded and never replayed',()=>{assert.ok(result.error);assert.equal(result.calls,1);assert.equal(result.elapsed,20000)});
}
const bounded=await virtualRun(updated,'GET',60000,9000);
check('explicit short budget still respected',()=>{assert.ok(bounded.error);assert.equal(bounded.elapsed,9000)});
check('server, transport and page deadlines are ordered',()=>{
 assert.match(updated,/budgetMs=45000/);assert.match(read('platform-cloud-session.js'),/controller.abort\(\),60000/);
 assert.match(read('school-login.html'),/'إنشاء جلسة المدرسة', 65000/);
 assert.match(read('school-login.html'),/platform-cloud-session.js\?v=20261026-RL250/);
});
check('all frontend scripts and function bodies parse',()=>{
 new vm.Script(read('platform-cloud-session.js'));
 for(const match of read('school-login.html').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!/src=/.test(match[1])&&match[2].trim())new vm.Script(match[2]);
 new vm.Script(js(read('supabase/functions/platform-session/index.ts')));
});
check('central workflow keeps every previous deployment',()=>{
 const old=read('tests/fixtures/deploy-before.yml'),flow=read('.github/workflows/deploy-supabase-functions.yml');
 for(const command of old.match(/supabase functions deploy[^\n]*/g)||[])assert.ok(flow.includes(command));
 assert.match(flow,/supabase\/functions\/_shared\/login-upstream.ts/);
 assert.match(flow,/supabase functions deploy platform-session/);
 assert.match(flow,/supabase functions deploy platform-directory/);
});
console.log(passed+' RL250 tests passed; synthetic clocks and fixtures only.');
