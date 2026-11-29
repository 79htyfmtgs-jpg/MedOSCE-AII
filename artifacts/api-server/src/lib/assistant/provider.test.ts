import assert from 'node:assert/strict';
import {
  createAssistantService, createOllamaProvider, fallbackPlan, validateModelPlan,
  type PlanProvider, type PlanInput,
} from './provider';
import { RequestLimiter } from './rate-limit';

let checks=0;
const ok=(value:unknown,label:string)=>{assert.ok(value,label);checks++};
const equal=(a:unknown,b:unknown,label:string)=>{assert.deepEqual(a,b,label);checks++};
const input:PlanInput={caseId:'sim-acs',purpose:'patient',signals:['polite','history']};
const examInput:PlanInput={caseId:'sim-acs',purpose:'examiner',signals:['missing-history']};
const fallback=fallbackPlan(input,'model off');
equal(fallback.source,'deterministic','Disabled model transparently uses deterministic plan');
equal(validateModelPlan({style:'warm',focus:['history']},examInput),{style:'warm',focus:['history']},'Valid constrained model result accepted');
assert.throws(()=>validateModelPlan({style:'brief',focus:['safety']},input),/Unsafe plan/); checks++;
assert.throws(()=>validateModelPlan({style:'brief',focus:[],diagnosis:'ACS'},input),/Unsafe plan/); checks++;
assert.throws(()=>validateModelPlan({style:'invent facts',focus:[]},input),/Unsafe plan/); checks++;
assert.throws(()=>validateModelPlan({style:'brief',focus:['history','history']},input),/Unsafe plan/); checks++;
for(const url of ['https://example.com','http://example.com','https://user:pass@localhost','http://localhost:11434/path','http://localhost:11434/?token=x']) {
  assert.throws(()=>createOllamaProvider({url,model:'local'}),/loopback/); checks++;
}
let body='';
const local=createOllamaProvider({url:'http://127.0.0.1:11434',model:'small-local'},async (_url,init)=>{
  body=String(init?.body);
  return new Response(JSON.stringify({message:{content:JSON.stringify({style:'warm',focus:['history']})}}),{status:200});
});
const plan=await local.plan(examInput,new AbortController().signal);
equal(plan,{style:'warm',focus:['history']},'Private adapter validates JSON response');
ok(!body.includes('Alex Morgan')&&!body.includes('55')&&!body.includes('sensitive student query'),'Provider payload contains no clinical facts, transcript, score or identity');
const invalid=createOllamaProvider({url:'http://localhost:11434',model:'small'},async ()=>new Response(JSON.stringify({message:{content:'{"style":"brief","focus":["diagnosis"]}'}}),{status:200}));
equal((await createAssistantService({provider:invalid}).plan(examInput)).source,'deterministic','Invalid model content is rejected by service and safely falls back');

const off=createAssistantService();
equal((await off.plan(input)).source,'deterministic','No provider means safe offline patient fallback');
equal(off.status().state,'disabled','Unconfigured assistant reports disabled, not operational');
let now=100;
const broken:PlanProvider={plan:async()=>{throw Error('failed')}};
const service=createAssistantService({provider:broken,now:()=>now,cooldownMs:50});
equal((await service.plan(input)).source,'deterministic','Provider failure falls back to deterministic');
equal(service.status().state,'unavailable','Failure is surfaced as unavailable');
now+=5;
equal((await service.plan(input)).source,'deterministic','Circuit cooldown avoids another failing inference call');
let aborted=false;
const hanging:PlanProvider={plan:(_i,s)=>new Promise((_resolve,reject)=>{s.addEventListener('abort',()=>{aborted=true;reject(Error('abort'))},{once:true})})};
const timeoutService=createAssistantService({provider:hanging,timeoutMs:5,cooldownMs:10});
equal((await timeoutService.plan(input)).source,'deterministic','Timeout safely falls back');
ok(aborted,'Timeout abort signal reaches provider');
const limiter=new RequestLimiter(2,3,100);
ok(limiter.allow('student',1000),'First per-client request allowed');
ok(limiter.allow('student',1001),'Second per-client request allowed');
ok(!limiter.allow('student',1002),'Per-client request limit enforced');
ok(limiter.allow('other',1003),'Second bounded client bucket allowed');
ok(!limiter.allow('third',1004),'Global request limit enforced');
ok(limiter.allow('student',1100),'Expired request window resets');
console.log(`Optional model provider and abuse-control checks passed: ${checks}`);
