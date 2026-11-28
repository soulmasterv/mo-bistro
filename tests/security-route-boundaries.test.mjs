import test from 'node:test';import assert from 'node:assert/strict';import {load,harness,request,context} from './handler-harness.mjs';
const cases=[
  [
    "src/app/api/pilot/export/route.ts",
    "GET"
  ],
  [
    "src/app/api/pilot/parties/[id]/route.ts",
    "PATCH"
  ],
  [
    "src/app/api/pilot/queue/route.ts",
    "GET"
  ],
  [
    "src/app/api/pilot/queue/route.ts",
    "POST"
  ],
  [
    "src/app/api/pilot/version/route.ts",
    "GET"
  ],
  [
    "src/app/api/pilot/waitlist-hours/route.ts",
    "PUT"
  ]
];
test('staff API inventory denies anonymous callers before database work',async()=>{
 const failures=[];
 for(const [file,method] of cases){
  const h=harness({actor:null});h.mocks['next/server']={NextResponse:{json:(b,i)=>Response.json(b,i)},after:()=>{}};
  h.mocks['@/lib/test-environment']={testEnvironmentAllowed:()=>true};
  h.mocks['./config']=load('src/lib/pilot/config.ts');
  h.mocks['@/lib/pilot/store']={ExitReason:{optional:()=>({})}};
  h.mocks['@/lib/pilot/whatsapp']={};
  try{
   const route=load(file,h.mocks,{process:{env:{MO_BISTRO_DB:'postgres',VERCEL_ENV:'preview',ADV_TABLE_EDITOR:'true',ADV_TABLE_OVERRIDE:'true'}}});
   const result=await route[method](request(method,method==='GET'?undefined:{}),context(1));
   if(![401,403,404].includes(result.status)||h.queries.length)failures.push(file+' '+method+': '+result.status+' queries '+h.queries.length);
  }catch(e){failures.push(file+' '+method+': '+e.message);}
 }
 assert.deepEqual(failures,[]);console.log('Anonymous boundaries checked:',cases.length);
});
