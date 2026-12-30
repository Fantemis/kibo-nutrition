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
  assert.deepEqual((await egg('2 œufs, 120 g','2 œufs')).items,[{id:'22010',g:120,estimated:false}]);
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
    ['150 à 200 g de riz','riz','riz cuit','9104',175,true,'approximate'],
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
test('a comma weight is the counted food total unless explicitly per unit; it may be approximate',async()=>{
  for(const [text,head,food,id,g,basis] of [
    ['2 œufs, 120 g','2 œufs','œuf dur','22010',120,'entered'],
    ['deux oeufs durs, 0,120 kg en tout','deux oeufs durs','œuf dur','22010',120,'entered'],
    ['2 œufs, environ 120 g','2 œufs','œuf dur','22010',120,'approximate'],
    ['deux yaourts, 125 g environ chacun','deux yaourts','yaourt nature','19600',250,'approximate'],
    ['2 yaourts, 250 grammes, au total','2 yaourts','yaourt nature','19600',250,'entered'],
    ['2 yaourts, 125 g par pot','2 yaourts','yaourt nature','19600',250,'entered'],
    ['2 pommes, 590 g','2 pommes','pomme','13039',590,'entered']
  ]) for(const mention of [head,text]){
    const f=factory({foods:[{mention,food}]},{unmatched:[],rows:[{index:0,id,grams:777}]});
    const result=await f.estimate(text);
    assert.deepEqual(result.items,[{id,g,estimated:basis==='approximate'}],mention);
    assert.equal(result.portions[0].basis,basis);
    assert.equal(result.portions[0].flags.includes('quantity'),basis==='approximate');
    assert.deepEqual(f.calls.map(c=>c.body.model),config.models);
  }
});
test('comma quantities do not consume labels, neighbouring ingredients, ranges or shared weights',async()=>{
  const text='2 œufs, 120 g de riz cuit';
  const f=factory({foods:[{mention:'2 œufs',food:'œuf dur'},{mention:'riz cuit',food:'riz cuit'}]},
    {unmatched:[],rows:[{index:0,id:'22010',grams:777},{index:1,id:'9104',grams:777}]});
  const result=await f.estimate(text);
  assert.deepEqual(result.items,[{id:'22010',g:100,estimated:true},{id:'9104',g:120,estimated:false}]);
  assert.deepEqual(result.unknown,[]);
  assert.match(f.calls[0].body.messages[0].content,/"mention":"120 g de riz cuit","food":"riz cuit"/);
  assert.match(f.calls[1].body.messages[0].content,/Relis le repas entier/);
  for(const [meal,mention,food,id] of [
    ['un yaourt, 15 g de protéines par pot','un yaourt, 15 g','yaourt nature','19600'],
    ['2 œufs, 120 à 150 g','2 œufs','œuf dur','22010'],
    ['2 œufs, 120 g à 150 g','2 œufs, 120 g','œuf dur','22010'],
    ['2 œufs, 120 g, voire 150 g','2 œufs','œuf dur','22010'],
    ['2 œufs, 120 g, 150 grammes','2 œufs','œuf dur','22010'],
    ['du pain et 2 œufs, 120 g au total','2 œufs','œuf dur','22010'],
    ['omelette de 2 œufs, 120 g','2 œufs','œuf dur','22010'],
    ['2 œufs, 100 g; 2 œufs, 120 g','2 œufs','œuf dur','22010'],
    ['un yaourt, 125 g pour 100 g','un yaourt, 125 g','yaourt nature','19600']
  ]){
    const r=await factory({foods:[{mention,food}]},{unmatched:[],rows:[{index:0,id,grams:177}]}).estimate(meal);
    assert.ok(r.items[0].estimated,meal);assert.notEqual(r.portions[0].basis,'entered',meal);
    assert.notEqual(r.items[0].g,120,meal);
  }
  await assert.rejects(factory({foods:[]},{unmatched:[],rows:[]}).estimate('je ne mange pas 2 œufs, 120 g'),{code:'no_food'});
  await assert.rejects(factory({foods:[{mention:'2 œufs',food:'œuf dur'}]},{unmatched:[],rows:[{index:0,id:'22010',grams:125}]}).estimate('2 œufs, 6 kg'),{code:'no_food'});
});
test('a clear neighbouring weighted food omitted by both models is reported without fabricating a row',async()=>{
  for(const mention of ['2 œufs','2 œufs, 120 g de riz cuit']) {
    const result=await factory({foods:[{mention,food:'œuf dur'}]},
      {unmatched:[],rows:[{index:0,id:'22010',grams:100}]}).estimate('2 œufs, 120 g de riz cuit');
    assert.deepEqual(result.items,[{id:'22010',g:100,estimated:true}]);
    assert.deepEqual(result.unknown,['120 g de riz cuit']);
  }
  const yoghurt={foods:[{mention:'un yaourt',food:'yaourt nature'}]};
  const reviewed={unmatched:[],rows:[{index:0,id:'19600',grams:125}]};
  for(const text of ['un yaourt, 15 g de protéines par pot','un yaourt, 15 g de riz pas mangé','un yaourt, 125 g pour 100 g']){
    const result=await factory(yoghurt,reviewed).estimate(text);
    assert.deepEqual(result.unknown,[],text);
    assert.equal(result.items.length,1,text);
  }
  const reported=await factory({foods:[{mention:'2 œufs',food:'œuf dur'}]},
    {unmatched:['riz cuit'],rows:[{index:0,id:'22010',grams:100}]}).estimate('2 œufs, 120 g de riz cuit');
  assert.deepEqual(reported.unknown,['riz cuit']);
});
test('an empty but valid initial extraction recovers only fully explicit counted-food input before the mandatory second review',async()=>{
  for(const [text,food,id,g,basis] of [
    ['2 œufs, 120 g','œufs','22010',120,'entered'],
    ['2 œufs, environ 120 g','œufs','22010',120,'approximate'],
    ['Deux œufs durs, 0,120 kg en tout.','œufs durs','22010',120,'entered'],
    ['2 yaourts, 125 g chacun','yaourts','19600',250,'entered'],
    ['2 pommes, 590 g !','pommes','13039',590,'entered']
  ]){
    const f=factory({foods:[]},{unmatched:[],rows:[{index:0,id,grams:777}]});
    const result=await f.estimate(text);
    assert.deepEqual(result.items,[{id,g,estimated:basis==='approximate'}],text);
    assert.equal(result.portions[0].basis,basis);
    assert.ok(result.warnings.some(w=>w.includes('règle locale')));
    assert.deepEqual(f.calls.map(c=>c.body.model),config.models);
    const reviewPayload=JSON.parse(f.calls[1].body.messages[1].content);
    assert.equal(reviewPayload.rows[0].mention,text);
    assert.equal(reviewPayload.rows[0].food,food);
    assert.equal(reviewPayload.rows[0].candidates.some(c=>c.id===id),true);
  }
  for(const text of ['2 œufs, 120 g','2 œufs, environ 120 g']){
    const f=factory({foods:[]},{unmatched:[],rows:[{index:0,id:'',grams:0}]});
    await assert.rejects(f.estimate(text),{code:'no_food'});
    assert.equal(f.calls.length,2);
  }
  const rejected=factory({foods:[]},{unmatched:[],rows:[{index:0,id:'22001',grams:120}]});
  await assert.rejects(rejected.estimate('2 œufs, 120 g'),{code:'invalid_food_reference'});
});
test('recovery of an empty extraction never invents food for compounds, labels, negations, hypotheticals, invalid input or ranges',async()=>{
  for(const text of ['2 œufs, 120 g de riz cuit','2 œufs, 120 g, 150 g','2 œufs, 120 g et du riz','2 œufs, 120 g de protéines',
    'je ne mange pas 2 œufs, 120 g','demain je mangerai 2 œufs, 120 g','2 œufs, 120 g demain','si je mange 2 œufs, 120 g',
    'omelette de 2 œufs, 120 g','2 œufs de caille, 120 g','2 œufs, 120 à 150 g','2 œufs, 120 g à 150 g',
    '0 œuf, 120 g','01 œuf, 120 g','100 œufs, 120 g','2 œufs, 0 g','2 œufs, 6 kg','2 œufs, 4000 g chacun','2 œufs, 120 g?',
    '2 œufs,\n120 g','2 œufs, 120 g par lot','2 pommes de terre, 120 g'
  ]){
    const f=factory({foods:[]},{unmatched:[],rows:[]});
    await assert.rejects(f.estimate(text),{code:'no_food'},text);
    assert.equal(f.calls.length,1,text);
  }
  const invalid=factory({foods:[],extra:true},{unmatched:[],rows:[]});
  await assert.rejects(invalid.estimate('2 œufs, 120 g'),{code:'no_food'});
  assert.equal(invalid.calls.length,1);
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
async function withServer(fn,fixture=factory({foods:[{mention:'50 g de riz',food:'riz cuit'}]},{unmatched:[],rows:[{index:0,id:'9104',grams:999}]})) {
 const origin='https://owner.example.test';
 const c={origin,host:'owner.example.test',clientId:'fixture',clientSecret:'fixture',sessionSecret:'e'.repeat(64),dataSecret:'d'.repeat(64)};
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

test('owner meal-entry request returns the entered egg weight without saving or asking a model for macros',async()=>{
 const fixture=factory({foods:[{mention:'2 œufs',food:'œuf dur'}]},
   {unmatched:[],rows:[{index:0,id:'22010',grams:200}]});
 await withServer(async(post,calls)=>{
   const response=await post({text:'2 œufs, 120 g'});assert.equal(response.status,200);
   const payload=await response.json();
   assert.deepEqual(payload.items,[{id:'22010',g:120,estimated:false}]);
   assert.equal(payload.portions[0].basis,'entered');
   assert.deepEqual(calls.map(c=>c.body.model),config.models);
 },fixture);
});

test('owner meal-entry request also reviews a recovered exact food after empty model extraction',async()=>{
 const fixture=factory({foods:[]},{unmatched:[],rows:[{index:0,id:'22010',grams:200}]});
 await withServer(async(post,calls)=>{
   const response=await post({text:'2 œufs, environ 120 g'});assert.equal(response.status,200);
   const payload=await response.json();
   assert.deepEqual(payload.items,[{id:'22010',g:120,estimated:true}]);
   assert.equal(payload.portions[0].basis,'approximate');
   assert.ok(payload.warnings.some(w=>w.includes('règle locale')));
   assert.deepEqual(calls.map(c=>c.body.model),config.models);
 },fixture);
});

test('private route recovers a composed snack when extraction is empty, with food identity, label scope and source preserved',async()=>{
 const text='Mon smoothie : deux petits-suisses 0 % (5,5 g de protéines par pot), 18g de poudre de protéine de pois + 24,5 g de protéine de riz puis une c. à café bombée de beurre de cacahuète.';
 const fixture=factory({foods:[]},{unmatched:[],rows:[
  {index:0,id:'19664',grams:5.5},{index:1,id:'W',grams:90},{index:2,id:'9104',grams:125}
 ]});
 await withServer(async(post,calls)=>{
  const response=await post({text});assert.equal(response.status,200);
  const out=await response.json();
  assert.equal(out.groundedList,true);assert.equal(calls.length,2);
  assert.deepEqual(out.items,[
   {id:'19663',g:120,estimated:true,proteinLabel:{count:2,perUnit:5.5}},
   {id:'PP',g:18,estimated:false},{id:'RP',g:24.5,estimated:false},{id:'15202',g:5,estimated:true}]);
  assert.deepEqual(out.portions.map(p=>p.basis),['reference','entered','entered','approximate']);
  assert.deepEqual(out.unknown,[]);assert.ok(out.warnings.some(w=>w.includes('incomplète')));
  assert.equal(require('../dist/nutrition.js').totals([out.items[0]])[1],11);
  const sourceRows=JSON.parse(calls[1].body.messages[1].content).rows;
  assert.ok(sourceRows.every(r=>text.includes(r.mention)&&r.candidates.length===1));
 },fixture);
});
test('recover only explicit composition, retain unknowns, reject impossible nutrition labels',async()=>{
 for(const [text,grams,ids,unknown] of [
  ['J’ai pris 75 g de riz cru et 22,5g d’isolat de pois.',[75,22.5],['9100','PP'],[]],
  ['Mon bol : 20 g de protéine de riz et 80 g de riz cuit.',[20,80],['RP','9104'],[]],
  ['Repas : 19g de protéine de pois + 28g de mélange Inconnu.',[19],['PP'],['28g de mélange Inconnu']],
  ['Collation : trois petits suisses 0 % (95 g de protéines par pot) et une poire.',[180,145],['19663','13037'],[]],
  ['J’ai pris deux kiwis et 0,075 kg de poulet poêlé.',[150,75],['13021','36018'],[]],
  ['Ce midi environ 70 à 95 g de pâtes cuites, plus 120 g de tomates.',[82.5,120],['9811','20047'],[]],
  ['Mon bol : 18 g de protéine de pois (et 10 g de chocolat), une banane.',[18,120],['PP','13005'],['et 10 g de chocolat']],
  ['J’ai mis une cuillère à café de beurre de cacahuète, pas de whey ; demain je prendrai une pomme.',[5],['15202'],[]]
 ]){
  const out=await factory({foods:[]},{unmatched:[],rows:[]}).estimate(text);
  assert.deepEqual(out.items.map(r=>r.id),ids,text);assert.deepEqual(out.items.map(r=>r.g),grams,text);assert.deepEqual(out.unknown,unknown,text);
  if(text.includes('95 g de protéines')){assert.equal(out.items[0].proteinLabel,undefined);assert.ok(out.warnings.some(w=>w.includes('non appliquée')));}
 }
 const negative='Demain je prendrai un shaker avec 25 g de protéine de pois et une banane.';
 await assert.rejects(factory({foods:[]},{rows:[],unmatched:[]}).estimate(negative),{code:'no_food'});
});
test('malformed structured model response does not destroy independently grounded rows; transport failure is never disguised',async()=>{
 const text='Mon bol : 18 g de protéine de pois et une banane.';
 const invalid=new Response(JSON.stringify({done:true,message:{content:'not JSON'}}));
 const outputs=[invalid,reply({unmatched:[],rows:[]})];
 const estimator=createEstimator({getSettings:()=>config,fetcher:async()=>outputs.shift()});
 assert.deepEqual((await estimator(text)).items.map(i=>i.id),['PP','13005']);
 await assert.rejects(createEstimator({getSettings:()=>config,fetcher:async()=>new Response('unavailable',{status:500})})(text),{code:'model_unavailable'});
});

test('a split extraction of a counted food and its weight is one portion, never two', async()=>{
 for(const [text,head,weight,id,g] of [
  ['2 œufs, 120 g','2 œufs','120 g','22010',120],
  ['deux yaourts, 125 g par pot','deux yaourts','125 g par pot','19600',250],
  ['2 pommes, environ 200 g','2 pommes','200 g','13039',200]
 ]){
  for (const extra of [weight,text]){
  const first={foods:[{mention:head,food:head.split(' ').slice(1).join(' ')},{mention:extra,food:head.split(' ').slice(1).join(' ')}]};
  // The actual extractor returned two rows describing one food. The reviewer
  // must be offered a single combined, grounded row before it votes.
  const second={rows:[{index:0,id,grams:999}],unmatched:[]};
  const f=factory(first,second);
  const out=await f.estimate(text);
  assert.deepEqual(out.items,[{id,g,estimated:text.includes('environ')}],text);
  assert.deepEqual(out.unknown,[]);
  const rows=JSON.parse(f.calls[1].body.messages[1].content).rows;
  assert.equal(rows.length,1,text);assert.equal(rows[0].mention,text,text);
  assert.equal(f.calls.length,2);
  assert.ok(out.warnings.some(w=>w.includes('un seul aliment')));
  }
 }
});

test('dessert family is grounded before flavour, even after an empty extractor',async()=>{
 const core=require('../dist/nutrition.js');
 for(const [text,grams,basis] of [
  ['Collation : trois macarons à la pistache.',36,'reference'],
  ['Ce soir 1 macaron aux framboises.',12,'reference'],
  ['3 macarons à la vanille de 20 g chacun',60,'entered'],
  ['Trois macarons à la vanille, 42 g au total',42,'entered'],
  ['Goûter : 65 g de macarons à la pistache',65,'entered']
 ]){
  const f=factory({foods:[]},{rows:[],unmatched:[]});
  const result=await f.estimate(text);assert.equal(f.calls.length,2);
  assert.deepEqual(result.items,[{id:'23024',g:grams,estimated:basis==='reference'}],text);
  assert.equal(result.portions[0].basis,basis);
  assert.ok(result.warnings.some(w=>w.includes('générique')),text);
 }
 assert.equal(core.searchFood('macarons aux framboises')[0],'23024');
 assert.equal(core.searchFood('macarons secs')[0],'23027');
 assert.equal(core.searchFood('macaronis')[0],'9811');
 assert.equal(core.identity('macarons industriels hyperprotéinés'),null);
});
test('recovers explicit weighed catalogue entries, synonyms and calibrated pieces across families',async()=>{
 for(const [text,id,g] of [
  ['Goûter : 33 g de hummus','25621',33],['J’ai dégusté 42 g de cheesecake','19689',42],
  ['Repas : 110 g de bagel','7258',110],['deux croissants','7620',110],
  ['J’ai pris 4 galettes de riz','7352',32],['J’ai pris trois yaourts aux myrtilles','19628',375],
  ['Collation : une poignée mystérieuse et 31 g de guacamole','25620',31],
  ['Goûter : 45 g de macarons secs','23027',45],['deux œufs','22010',100]
 ]){
  const f=factory({foods:[]},{rows:[],unmatched:[]});const r=await f.estimate(text);
  assert.deepEqual(r.items.map(v=>[v.id,v.g]),[[id,g]],text);
  assert.equal(r.unknown.length,text.includes('mystérieuse')?1:0);
  assert.equal(f.calls.length,2);
 }
});
test('unmeasured objects and truly unknown foods never become 100 g pieces or model-made macros',async()=>{
 for(const [text,mention,id] of [
  ['Collation : trois bagels','trois bagels','7258'],
  ['J’ai pris une galactoperle pétillante','une galactoperle pétillante',null],
  ['J’ai grignoté deux macarons de plomberie','deux macarons de plomberie',null]
 ]){
  const f=factory({foods:[]},{rows:[{index:0,id:'23024',grams:2000,kcal:9000}],unmatched:[]});
  const r=await f.estimate(text);assert.deepEqual(r.items,[]);assert.deepEqual(r.unknown,[mention]);assert.equal(f.calls.length,2);
  assert.deepEqual(r.pendingFoods,id?[{id,mention}]:undefined);
 }
 const f=factory({foods:[{mention:'citron',food:'citron'}]},{foods:[{mention:'citron',food:'citron'}]});
 const r=await f.estimate('J’ai mangé 3 xylozaps au citron');assert.deepEqual(r.items,[]);
 assert.deepEqual(r.unknown,['3 xylozaps au citron']);
 for(const t of ['Demain je mangerai trois macarons à la pistache','Je n’ai pas mangé trois macarons à la pistache','Deux macarons fictifs ?']){
  await assert.rejects(factory({foods:[]},{rows:[],unmatched:[]}).estimate(t),{code:'no_food'},t);
 }
});
test('a later model may propose a related item for a whole quote, never count it automatically',async()=>{
 const mention='trois cookies du boulanger';const f=factory({foods:[]},{foods:[{mention,food:'cookie aux pépites de chocolat'}]});
 const result=await f.estimate('Goûter : '+mention);
 assert.deepEqual(result.suggestions,[{id:'24684',mention}]);assert.deepEqual(result.items,[]);assert.deepEqual(result.unknown,[mention]);
 for(const [quote,food] of [[mention,'pain au chocolat'],['du boulanger','cookie aux pépites de chocolat']]){
  const r=await factory({foods:[]},{foods:[{mention:quote,food}]}).estimate('Goûter : '+mention);
  assert.deepEqual(r.items,[]);assert.equal(r.suggestions,undefined);
 }
});
