const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({document:{querySelector:()=>null},db:require('./dist/ciqual.json'),assert,console});
const run=source=>vm.runInContext(source,context);
run(fs.readFileSync('dist/nutrition.js','utf8'));
run(fs.readFileSync('dist/game.js','utf8'));
run('const vault={owner:false,write:()=>Promise.resolve()};');
run(fs.readFileSync('dist/app.js','utf8').split('let ready=false;')[0]);
run(`
train(db);
assert.equal(Object.keys(db).length,3535);
assert.deepEqual([...db["20346"]],["Chou kale, cru",34.6,2.92,0.32,1.49]);
assert.equal(db["23024"][1],429.6); // valeur historique 2020, inchangée
for(const [id,f] of Object.entries(food))assert.ok(f.slice(1).every(v=>Number.isFinite(v)&&v>=0),id);
for(const id in portions)assert.ok(food[id],id);
const tests=[
 ["J’ai mangé 150g de poulet, 200g de riz cuit et une pomme",[[36018,150],[9104,200],[13039,150]]],
 ["Deux petits-suisses avec du miel",[[19664,120],[31008,10]]],
 ["de l’avocat",[[13004,150]]],
 ["un café sans sucre, 2 oeufs brouillés et 1 banane",[[18004,100],[22502,100],[13005,120]]],
 ["deux cuillères à soupe d’huile d’olive",[[17270,27]]],
 ["1 c. à café de miel",[[31008,5]]],
 ["1/2 avocat",[[13004,75]]],
 ["un bol de flocons d’avoine avec 25cl de lait",[[9311,60],[19041,250]]],
 ["100g de pâtes crues et 2 filets de poulet",[[9810,100],[36018,300]]],
 ["150g de poulett et 150g de rizz",[[36018,150],[9104,150]]],
 ["un sandwich au jambon et fromage avec une canette de coca",[[25485,220],[18018,330]]],
 ["un plat de pâtes à la bolognaise",[[25085,350]]],
 ["une omelette de 3 œufs",[[22010,150]]]
];
for(const [text,expected] of tests){
 const result=parseMeal(text);
 assert.deepEqual(result.items.map(x=>[+x.id,x.g]),expected,text);
 assert.equal(result.miss.length,0,text)
}
assert.equal(parseMeal('un zzzzzzz').items.length,0);
assert.ok(totals(parseMeal('100 g de riz cru').items)[0]>2*totals(parseMeal('100 g de riz cuit').items)[0]);
const records={'2026-03-01':{meals:[{type:1,items:parseMeal('180g de riz').items}]},'2026-03-02':{meals:[{type:1,items:parseMeal('220g de riz').items}]}};
for(const [t,n] of [['du riz',200],['90g de riz',90],['un bol de riz',250]])assert.equal(adaptPortions(parseMeal(t),records,'2026-03-03',1).items[0].g,n);
render=()=>{};startDemo();
const migrated=progress();assert.ok(migrated.total>=170);
const rec=state.days[today()];rec.meals.push({type:3,items:parseMeal("150g de poulet, 250g de riz cuit, 2 œufs et un avocat").items});assert.equal(progress().total,migrated.total);
rec.meals.pop();assert.equal(progress().total,migrated.total);
const testGame=RPG.create([],0),d='2027-01-15';
assert.equal(RPG.progress(testGame,d).total,0);
assert.equal(RPG.award(testGame,d,'log'),true);assert.equal(RPG.award(testGame,d,'log'),false);
assert.equal(RPG.progress(testGame,d).total,20);
assert.equal(RPG.award(testGame,d,'reflect'),true);assert.equal(RPG.award(testGame,d,'learn'),true);
assert.equal(RPG.progress(testGame,d).total,55);
assert.equal(RPG.startJourney(testGame,0,d),true);assert.equal(RPG.startJourney(testGame,1,d),false);
assert.equal(RPG.progress(testGame,d).expedition.value,0);
for(const day of ['2027-01-16','2027-01-18','2027-01-24'])RPG.award(testGame,day,'learn');
assert.equal(RPG.progress(testGame,'2027-01-18').streak,3);
assert.equal(RPG.settle(testGame,'2027-01-24').name,'La forêt des lucioles');
assert.equal(RPG.settle(testGame,'2027-01-24'),null);assert.equal(RPG.startJourney(testGame,0,'2027-01-24'),false);
assert.equal(RPG.progress(testGame,'2027-01-24').completed,1);
assert.ok(RPG.progress(testGame,'2027-01-24').achievements.find(a=>a.name==='Grand voyageur').value===1);
const oldGame=RPG.create(['2027-01-14'],720);assert.ok(RPG.progress(oldGame,d).total>=720);
assert.equal(RPG.progress(RPG.create([],0),d).rank.name,'Renardeau');
assert.equal(RPG.progress(RPG.create([],720),d).rank.name,'Sentinelle');
assert.equal(shift('2026-03-29',1),'2026-03-30');
assert.equal(shift('2027-01-01',-1),'2026-12-31');
const copied=clone(entries(today())[0]);
rememberMeal(copied);rememberMeal(copied);assert.equal(favorites().length,1);
copied.items[0].g+=10;assert.notEqual(mealKey(copied),mealKey(favorites()[0]));
assert.ok(recentMeals(today()).length<=5);
state.days={};
assert.equal(weekOverview(today()).mean,null);
state.days[today()]={targets:targets(state.profile),meals:[copied]};
assert.deepEqual(weekOverview(today()).mean,totals(copied.items));
console.log('Tests OK');
`);
