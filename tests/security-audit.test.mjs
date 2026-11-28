import test from 'node:test';
import assert from 'node:assert/strict';
import {load,harness,request} from './handler-harness.mjs';

test('Pilot queue authorization requires both the configured account and a reception role',async()=>{
 for(const [actor,allowed] of [[null,false],[{id:1,username:'OmarMohsen',role:'waiter'},false],[{id:1,username:'OmarMohsen',role:'manager'},true],[{id:1,username:'OmarMohsen',role:'reception'},true],[{id:2,username:'other',role:'manager'},false]]){
  const h=harness({actor});const config=load('src/lib/pilot/config.ts');
  h.mocks['./config']=config;
  const {pilotStaff}=load('src/lib/pilot/http.ts',h.mocks);
  const response=await pilotStaff();assert.equal(response===null,allowed);
 }
});
test('Pilot CSV neutralizes formula cells without changing ordinary values',()=>{
 const h=harness();const {csv}=load('src/lib/pilot/store.ts',h.mocks);
 for(const value of ['=1+1','+1','-1','@SUM(1)','  =1','\ttext'])assert.ok(csv([{notification_history:value}]).includes('"\''+value+'"'));
 assert.ok(csv([{id:42,party_size:2,preference:'indoor'}]).includes('"42"'));
});

test('new staff accounts reject short passwords before hashing or writing',async()=>{
 const h=harness(); let hashed=0;
 h.mocks['@/lib/staff-auth'].hashCredential=()=>{hashed++;return 'test-hash';};
 const route=h.route('management/staff');
 for(const credential of ['1234','elevenchars']){
  const response=await route.POST(request('POST',{username:'employee',role:'reception',credential}));
  assert.equal(response.status,400);
 }
 assert.equal(hashed,0);assert.equal(h.queries.length,0);
});
test('manager-only creation denies other roles even with a strong password',async()=>{
 for(const role of ['waiter','reception']){
  const h=harness({actor:{id:2,username:'employee',role}});
  assert.equal((await h.route('management/staff').POST(request('POST',{username:'newstaff',role:'manager',credential:'long-test-password'}))).status,403);
  assert.equal(h.queries.length,0);
 }
});
test('settings mutations reject cross-site requests without an Origin before writes',async()=>{
 for(const [file,method,body] of [['management/seating-settings','PATCH',{allow_area_override:true}],['wait-estimate','PATCH',{minutes:30}],['management/demo','POST',{action:'generate'}]]){
  const h=harness();h.mocks['@/lib/test-environment']={testEnvironmentAllowed:()=>true};
  const r=request(method,body,{'sec-fetch-site':'cross-site'});r.headers.delete('origin');
  assert.equal((await h.route(file)[method](r)).status,403,file);
  assert.equal(h.queries.length,0,file);
 }
});
test('same-origin and non-browser request policy is retained',()=>{
 const {rejectCrossOrigin}=load('src/lib/guest-api-security.ts',harness().mocks);
 assert.equal(rejectCrossOrigin(request('POST',{})),null);
 assert.equal(rejectCrossOrigin(request('POST',{}, {origin:'https://evil.test'})).status,403);
});
test('error diagnostics retain SQLSTATE but reject arbitrary strings and payloads',()=>{
 const {databaseErrorCode}=load('src/lib/database-errors.ts');
 assert.equal(databaseErrorCode({code:'23505',detail:'private guest information'}),'23505');
 for(const code of ['postgres://secret@host','23505 SQL private','secret','',null])assert.equal(databaseErrorCode({code}),undefined);
});
test('browser defenses protect framing, MIME handling and private-link referrers',async()=>{
 const config=load('next.config.ts').default;
 assert.equal(config.poweredByHeader,false);
 const [{source,headers}]=await config.headers();assert.equal(source,'/:path*');
 const values=Object.fromEntries(headers.map(h=>[h.key,h.value]));
 assert.equal(values['X-Frame-Options'],'DENY');assert.equal(values['Referrer-Policy'],'no-referrer');
 assert.equal(values['X-Content-Type-Options'],'nosniff');assert.match(values['Content-Security-Policy'],/frame-ancestors 'none'/);
});
