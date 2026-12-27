'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {OWNER_ID,SESSION,FLOW,sign,verify,cookie,config,createHandler}=require('./owner.cjs');
const origin='https://owner.example.test';
const c={origin,host:'owner.example.test',clientId:'id',clientSecret:'secret',sessionSecret:'a'.repeat(64),dataSecret:'b'.repeat(64)};
const now=1700000000000;
function call(handler,url,headers={},method='GET'){
 return new Promise((resolve,reject)=>{
  const response={headers:{},statusCode:0,setHeader(k,v){this.headers[k.toLowerCase()]=v},end(body){resolve({status:this.statusCode,headers:this.headers,body:Buffer.isBuffer(body)?body.toString():body})}};
  Promise.resolve(handler({url,headers:{host:c.host,...headers},method},response)).catch(reject)
 })
}
function make(id=OWNER_ID){let calls=0;return {handler:createHandler({getConfig:()=>c,now:()=>now,fetcher:async(url)=>{calls++;return {ok:true,json:async()=>url.endsWith('access_token')?{access_token:'test-token'}:{id}}}}),calls:()=>calls}}
const getCookie=(r,name)=>[].concat(r.headers['set-cookie']||[]).find(x=>x.startsWith(name+'='))?.split(';')[0];
test('configuration and direct protected routes fail closed',async()=>{
 assert.equal(config({}),null);
 let result=await call(createHandler({getConfig:()=>null}),'/');assert.equal(result.status,503);
 const {handler}=make();
 for(const url of ['/','/index.html','/app.js','/ciqual.json','/api/owner?route=app.js','/vault.js','/dist/app.js']){
  result=await call(handler,url);assert.equal(result.status,401);assert.equal(result.headers['cache-control'],'private, no-store');assert.ok(!result.body.includes('kibo-owner-key'))
 }
 result=await call(handler,'/',{host:'spoof.example'});assert.equal(result.status,403);
 assert.equal(verify(sign({kind:'session',sub:OWNER_ID,exp:now-1},c.sessionSecret),c.sessionSecret,'session',now),null);
});
test('OAuth state PKCE and stable numeric identity',async()=>{
 for(const id of [OWNER_ID,123, String(OWNER_ID)]){
  const {handler,calls}=make(id);
  const login=await call(handler,'/auth/login');assert.equal(login.status,303);
  const location=new URL(login.headers.location);assert.equal(location.searchParams.get('code_challenge_method'),'S256');assert.equal(location.searchParams.get('scope'),'read:user');assert.equal(location.searchParams.get('redirect_uri'),origin+'/auth/callback');
  const flow=getCookie(login,FLOW);
  assert.match(login.headers['set-cookie'],/Secure; HttpOnly; SameSite=Lax/);
  const bad=await call(handler,'/auth/callback?state=bad&code=x',{cookie:flow});assert.equal(bad.status,400);assert.equal(calls(),0);
  const valid=await call(handler,'/auth/callback?state='+location.searchParams.get('state')+'&code=x',{cookie:flow});assert.equal(valid.status,id===OWNER_ID?303:403);assert.equal(calls(),2);
  if(id===OWNER_ID){
   const session=getCookie(valid,SESSION);assert.ok(session.length>SESSION.length+1);
   const html=await call(handler,'/',{cookie:session});assert.equal(html.status,200);assert.match(html.body,/name="kibo-owner-key"/);
   assert.equal((await call(handler,'/ciqual.json',{cookie:session})).status,200);
   assert.equal((await call(handler,'/server/owner.cjs',{cookie:session})).status,404);
   assert.equal((await call(handler,'/app.js',{cookie:session+'x'})).status,401);
   assert.equal((await call(handler,'/auth/logout',{cookie:session},'GET')).status,403);
   assert.equal((await call(handler,'/auth/logout',{cookie:session,origin:'https://attacker.test'},'POST')).status,403);
   const out=await call(handler,'/auth/logout',{cookie:session,origin},'POST');assert.equal(out.status,303);assert.match(getCookie(out,SESSION),/=$/);
  }else assert.match(getCookie(valid,SESSION),/=$/);
 }
 assert.match(cookie(SESSION,'test',5),/Path=\/; Max-Age=5; Secure; HttpOnly; SameSite=Lax/);
});
