'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const http=require('node:http');
const {createEstimator,settings,measured}=require('./dual-estimate.cjs');
const {createHandler,sign,OWNER_ID,SESSION}=require('./owner.cjs');

const config=settings({KIBO_AI_ENABLED:'1'});
function reply(content){return new Response(JSON.stringify({done:true,message:{content:JSON.stringify(content)}}));}
function factory(first,second) {
  const calls=[];
  const estimate=createEstimator({getSettings:()=>config,fetcher:async(url,request)=>{
    calls.push({url,...request,body:JSON.parse(request.body)});
    return calls.length%2===1?reply(first):reply(second);
  }});
  return {calls,estimate};
}
test('inference is explicit and local; distinct local tags only',()=>{
  assert.equal(settings({}),null);
  for(const opts of [{KIBO_AI_REVIEWER:'qwen2.5:3b'},{KIBO_AI_REVIEWER:'qwen3:cloud'},{KIBO_OLLAMA_PORT:'1/remote'},{KIBO_AI_EXTRACTOR:'https://remote.test'}])
    assert.equal(settings({KIBO_AI_ENABLED:'1',...opts}),null);
  assert.deepEqual(config,{endpoint:'http://127.0.0.1:11434/api/chat',models:['qwen2.5:3b','qwen2.5:7b']});
});
test('grounded two-pass extraction: explicit mass, editable estimate, no macros from models',async()=>{
  const text='150 g de riz blanc cuit et une banane';
  const {estimate,calls}=factory({foods:[{mention:'150 g de riz blanc cuit',food:'riz blanc cuit'},{mention:'une banane',food:'banane'}]},
    {unmatched:[],rows:[{index:1,id:'13005',grams:115,kcal:88888},{index:0,id:'9104',grams:4000}]});
  const result=await estimate(text);
  assert.deepEqual(result.items,[{id:'9104',g:150,estimated:false},{id:'13005',g:120,estimated:true}]);
  assert.equal(result.method,'dual-local-ai');
  assert.deepEqual(calls.map(c=>c.body.model),config.models);
  assert.ok(calls.every(c=>c.url===config.endpoint && c.redirect==='error' && !c.body.stream && c.body.keep_alive===0 && c.body.format.type==='object' && c.signal));
  assert.match(calls[1].body.messages[1].content,/"candidates":/);
  assert.deepEqual(Object.keys(result.items[1]),['id','g','estimated']);
});
test('incorrect candidates, invented evidence, missing votes and per-item mismatch are never trusted',async()=>{
  const a={foods:[{mention:'riz',food:'riz cuit'}]};
  const bad=[
    [{foods:[{mention:'banane',food:'banane'}]},{unmatched:[],rows:[]},'ungrounded_model_output'],
    [a,{unmatched:[],rows:[{index:0,id:'13005',grams:120}]},'invalid_food_reference'],
    [a,{unmatched:[],rows:[]},'invalid_model_output'],
    [a,{rows:[{index:0,id:'9104',grams:100}]},'ungrounded_model_output'],
    [a,{unmatched:[],rows:[{index:1,id:'9104',grams:100}]},'invalid_model_output'],
    [a,{unmatched:[],rows:[{index:0,id:'',grams:0}]},'no_food'],
    [a,{unmatched:[],rows:[{index:0,id:'9104',grams:999999}]},'no_food']];
  for(const [extract,verdict,code] of bad)
    await assert.rejects(factory(extract,verdict).estimate('du riz'),{code});
});
test('second model flags genuinely missing original mentions for correction',async()=>{
  const text='du riz et des petits pois';
  const f=factory({foods:[{mention:'du riz',food:'riz cuit'}]},{rows:[{index:0,id:'9104',grams:130}],unmatched:['des petits pois']});
  assert.deepEqual((await f.estimate(text)).unknown,['des petits pois']);
});
test('explicit portions in French, limits and compound portions',()=>{
  assert.equal(measured('0,125 kg de riz'),125); assert.equal(measured('80 grammes de riz cru'),80);
  for(const s of ['2 x 40 g de riz','deux bananes','40 à 60 g de riz','40 g de riz et 10 g de sel','2 yaourts de 125 g','deux pots de 40 g','un yaourt avec 15 g de protéines','un shaker à 30 g de protéines par portion','15 g de glucides pour 100 g'])assert.equal(measured(s),null);
});
test('counted plain eggs use catalogue usual edible portion, remain editable estimates',async()=>{
  const egg=async(text,mention=text,id='22010',grams=200)=>factory({foods:[{mention,food:'œuf dur'}]},{unmatched:[],rows:[{index:0,id,grams}]}).estimate(text);
  for(const meal of ['2 œufs','deux œufs durs','2 oeufs et des haricots']){
    const mention=meal.includes('et')?'2 oeufs':meal;
    assert.deepEqual((await egg(meal,mention)).items,[{id:'22010',g:100,estimated:true}]);
  }
  assert.deepEqual((await egg('120 g d’œufs')).items,[{id:'22010',g:120,estimated:false}]);
  assert.equal((await egg('2 œufs de caille','2 œufs')).items[0].g,200);
  assert.equal((await egg('omelette de 2 œufs','2 œufs')).items[0].g,200);
  assert.equal((await egg('2 œufs, 120 g','2 œufs')).items[0].g,200);
});
test('known individual foods and labelled packs are calibrated without reducing measured portions',async()=>{
  const estimate=async(text,food,id,mass=999,mention=text)=>factory({foods:[{mention,food}]},{unmatched:[],rows:[{index:0,id,grams:mass}]}).estimate(text);
  for(const [text,food,id,g,estimated] of [
    ['2 pommes','pomme','13039',300,true],['une banane','banane','13005',120,true],['3 kiwis','kiwi','13021',225,true],
    ['2 pots de yaourt','yaourt nature','19600',250,true],['2 yaourts de 125 g','yaourt nature','19600',250,false],
    ['2 x 40 g de riz','riz cuit','9104',80,false],['600 g de riz cuit','riz cuit','9104',600,false],
    ['0,5 kg de riz','riz cuit','9104',500,false],['environ 150 g de riz','riz cuit','9104',150,true]
  ]) {
    assert.deepEqual((await estimate(text,food,id)).items,[{id,g,estimated}],text);
  }
  const large=await estimate('une grosse banane','banane','13005',600);
  assert.equal(large.items[0].g,600); assert.equal(large.items[0].estimated,true);
  assert.ok(large.warnings.some(w=>w.includes('très différente')));assert.ok(large.warnings.some(w=>w.includes('ambigu')));
  const small=await estimate('un peu de riz','riz cuit','9104',10);
  assert.equal(small.items[0].g,10); assert.ok(small.warnings.some(w=>w.includes('très différente')));
  const protein=await estimate('un yaourt avec 15 g de protéines','yaourt nature','19600',125);
  assert.equal(protein.items[0].g,125); assert.equal(protein.items[0].estimated,true);
  assert.equal((await estimate('2 pommes de terre','pomme','13039',160,'2 pommes')).items[0].g,160);
});
test('adjacent totals and multipliers recover truncated evidence; independent foods stay separate',async()=>{
  const estimate=async(text,mention,food,id,grams=500)=>factory({foods:[{mention,food}]},{unmatched:[],rows:[{index:0,id,grams}]}).estimate(text);
  for(const [text,mention,food,id,g,estimated] of [
    ['2 yaourts de 250 g, au total','2 yaourts de 250 g','yaourt nature','19600',250,false],
    ['2 yaourts de 250 g en tout','2 yaourts de 250 g en tout','yaourt nature','19600',250,false],
    ['2 yaourts de 125 g chacun','2 yaourts de 125 g','yaourt nature','19600',250,false],
    ['2 x 40 g de riz','40 g de riz','riz cuit','9104',80,false],
    ['2 × 40 g de riz, 100 g de poulet','40 g de riz','riz cuit','9104',80,false],
    ['du riz avec 2 œufs','2 œufs','œuf dur','22010',100,true],
    ['omelette avec 2 œufs','2 œufs','œuf dur','22010',500,true],
    ['10 g de sucre','10 g de sucre','sucre','31016',10,false]
  ]) assert.deepEqual((await estimate(text,mention,food,id)).items,[{id,g,estimated}],text);
  const ambiguous=await estimate('2 yaourts de 250 g, au total 800 g','2 yaourts de 250 g','yaourt nature','19600');
  assert.equal(ambiguous.items[0].estimated,true); assert.ok(ambiguous.warnings.some(w=>w.includes('nombre de portions')));
});
test('truncated food names recover only adjacent weight; details disclose provenance safely',async()=>{
  const one=async(text,mention,food,id,g=500)=>factory({foods:[{mention,food}]},{unmatched:[],rows:[{index:0,id,grams:g,basis:'entered',flags:[] }]}).estimate(text);
  for(const [text,mention,food,id,g,estimated,basis] of [
    ['150 g de poulet poêlé','poulet poêlé','poulet cuit','36018',150,false,'entered'],
    ['2 x 40 g de riz','riz','riz cuit','9104',80,false,'entered'],
    ['une banane de 130 g','une banane','banane','13005',130,false,'entered'],
    ['environ 180 g de riz','riz','riz cuit','9104',180,true,'approximate'],
    ['150 à 200 g de riz','riz','riz cuit','9104',500,true,'approximate'],
    ['150 g de riz et de poulet','riz','riz cuit','9104',500,true,'approximate'],
    ['150 g de riz et poulet','poulet','poulet cuit','36018',500,true,'estimated'],
    ['yaourt 15 g de protéines','yaourt','yaourt nature','19600',125,true,'estimated'],
    ['deux pommes','deux pommes','pomme','13039',300,true,'reference']
  ]) {
    const result=await one(text,mention,food,id,id==='19600'?125:500);
    assert.deepEqual(result.items,[{id,g,estimated}],text);
    assert.equal(result.portions[0].basis,basis,text);
  }
  const ambiguous=await one('du riz','du riz','riz cuit','9104');
  assert.deepEqual(ambiguous.portions,[{id:'9104',basis:'estimated',flags:['cooking','outlier'],referenceGrams:150}]);
  const uncertain=await one('2 yaourts de 250 g, au total 800 g','2 yaourts de 250 g','yaourt nature','19600');
  assert.equal(uncertain.portions[0].basis,'approximate');assert.ok(uncertain.portions[0].flags.includes('quantity'));
});
test('raw/cooked choice follows explicit description and signals unresolved ambiguity',async()=>{
  const estimate=async(text)=>factory({foods:[{mention:text,food:'riz cuit'}]},{unmatched:[],rows:[{index:0,id:'9104',grams:250}]}).estimate(text);
  assert.deepEqual((await estimate('150 g de riz cru')).items,[{id:'9100',g:150,estimated:false}]);
  const result=await estimate('150 g de riz'); assert.equal(result.items[0].g,150);
  assert.ok(result.warnings.some(w=>w.includes('cru ou cuit')));
  assert.ok(!(await estimate('150 g de riz cuit')).warnings.some(w=>w.includes('cru ou cuit')));
});
test('provider error is private and a competing request is rejected without duplicate work',async()=>{
  let resume,started;
  const ready=new Promise(resolve=>{started=resolve});
  const estimate=createEstimator({getSettings:()=>config,fetcher:()=>new Promise(resolve=>{
    resume=()=>resolve(new Response('PRIVATE', {status:500})); started();
  })});
  const first=estimate('un repas');
  await ready;
  await assert.rejects(estimate('un deuxième repas'),{status:429});
  resume(); await assert.rejects(first,{code:'model_unavailable'});

});
async function withServer(fn) {
 const origin='https://owner.example.test';
 const c={origin,host:'owner.example.test',clientId:'fixture',clientSecret:'fixture',sessionSecret:'e'.repeat(64),dataSecret:'d'.repeat(64)};
 const fixture=factory({foods:[{mention:'50 g de riz',food:'riz cuit'}]},{unmatched:[],rows:[{index:0,id:'9104',grams:999}]});
 const handler=createHandler({getConfig:()=>c,estimate:fixture.estimate});
 const s=http.createServer(handler);
 await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));
 try{
  const valid=sign({kind:'session',sub:OWNER_ID,exp:Date.now()+10000},c.sessionSecret);
  const post=async({path='/api/meals/estimate',text='50 g de riz',auth=true,from=origin,contentType='application/json',method='POST',host=c.host,raw}={})=>{
    const body=method==='GET'?undefined:raw??JSON.stringify({text});
    return new Promise((resolve,reject)=>{
      const req=http.request({hostname:'127.0.0.1',port:s.address().port,path,method,headers:{Host:host,Origin:from,'Content-Type':contentType,...(auth?{Cookie:SESSION+'='+valid}:{}),...(body?{'Content-Length':Buffer.byteLength(body)}:{})}},async res=>{
        try{const chunks=[];for await(const chunk of res) chunks.push(chunk);resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:res.headers}));}catch(e){reject(e)}
      });req.on('error',reject);req.end(body);
    });

  };
  await fn(post,fixture.calls);
 }finally{await new Promise(r=>s.close(r))}
}
test('owner entry point denies other origins/anonymous, bounds input, preserves no-store, invokes both models',async()=>{
 await withServer(async(post,calls)=>{
  for(const [opts,status] of [[{auth:false},401],[{from:'https://unrelated.test'},403],[{method:'GET'},405],[{host:'invalid.test'},403],[{contentType:'text/plain'},415],[{raw:'{'},400],[{text:'r'.repeat(801)},400],[{text:'r'.repeat(4500)},413],[{raw:JSON.stringify({text:'x',endpoint:'https://unrelated.test'})},400]]) {
    assert.equal((await post(opts)).status,status);
  }
  assert.equal(calls.length,0);
  for(const path of ['/api/meals/estimate','/api/owner?route=api/meals/estimate']){
   const response=await post({path});assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
   assert.deepEqual((await response.json()).items,[{id:'9104',g:50,estimated:false}]);
  }
  assert.equal(calls.length,4);
 });
});
