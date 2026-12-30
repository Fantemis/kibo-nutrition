'use strict';
// Reference portions in g. Alternative descriptions provide labelled French examples.
const portions = {
23024:[12,'Macaron moelleux fourré · référence générique','macaron|macaron fourre|macaron moelleux fourre'],
25485:[220,'Sandwich jambon fromage','sandwich au jambon et fromage|sandwich jambon fromage|sandwich jambon emmental|sandwich au jambon fromage'],
25517:[200,'Sandwich jambon beurre','sandwich jambon beurre|sandwich au jambon|jambon beurre|sandwich au jambon beurre'],
25476:[220,'Sandwich poulet crudités','sandwich poulet|sandwich au poulet|sandwich poulet crudite'],
7352:[8,'Galette de riz','galette de riz|galette de riz souffle'],
18018:[330,'Cola sucré','coca|coca cola|cola|coca normal|pepsi'],18060:[330,'Cola sans sucre','coca zero|coca cola zero|coca light|coca san sucre|cola zero|pepsi max'],
32003:[45,'Céréales du petit-déjeuner','cereale|cereale du petit dejeuner'],
13134:[150,'Salade de fruits','salade de fruit'],11107:[60,'Sauce tomate','sauce tomate'],11114:[80,'Sauce bolognaise','sauce bolognaise|bolognaise'],
23800:[50,'Crêpe nature','crepe|crepe nature'],6100:[180,'Entrecôte grillée','entrecote|entrecote grillee'],
28964:[35,'Jambon de dinde','jambon de dinde|blanc de dinde en tranche'],

36018:[150,'Poulet poêlé','poulet|filet de poulet|blanc de poulet|poulet grille|escalope de poulet|poulet cuit|poulet poele|chicken|filet poulet|poulet marine'],
36017:[150,'Poulet cru','poulet cru|blanc de poulet cru|filet de poulet cru'],
36005:[180,'Poulet rôti','poulet roti|cuisse de poulet'],
36306:[150,'Dinde poêlée','dinde|escalope de dinde|blanc de dinde|filet de dinde|dinde cuite'],
36304:[150,'Dinde crue','dinde crue|escalope de dinde crue'],
6259:[125,'Steak haché cuit','boeuf|steak|steak hache|viande hachee|steack|steack hache|steak de boeuf'],
6251:[125,'Steak haché 5 % cuit','steak hache cinqpc|steak cinqpc|boeuf cinqpc|viande hachee cinqpc'],
6255:[125,'Steak haché 15 % cuit','steak hache quinzepc|steak quinzepc'],
28906:[40,'Jambon blanc','jambon|jambon blanc|jambon cuit'],
25996:[150,'Saumon cuit','saumon|pave de saumon|saumon cuit|saumon grille|saumon au four'],
26036:[130,'Saumon cru','saumon cru'],26037:[40,'Saumon fumé','saumon fume'],26039:[120,'Thon au naturel','thon|thon en boite|thon au naturel'],
22010:[50,'Œuf dur','oeuf|oeuf dur|oeuf cuit|oeuf mollet'],22008:[33,'Blanc d’œuf','blanc d oeuf'],22502:[50,'Œuf brouillé','oeuf brouille'],22505:[50,'Œuf au plat','oeuf au plat'],22511:[150,'Omelette garnie','omelette'],
20904:[125,'Tofu','tofu|tofu nature'],
9104:[150,'Riz blanc cuit','riz|riz blanc|riz cuit|riz blanc cuit|riz basmati|riz basmati cuit|riz thai|riz long|riz vapeur'],9100:[70,'Riz blanc cru','riz cru|riz sec|riz blanc cru|riz non cuit'],9119:[70,'Riz basmati cru','riz basmati cru|riz thai cru'],
9103:[150,'Riz complet cuit','riz complet|riz complet cuit'],9102:[70,'Riz complet cru','riz complet cru'],
9811:[180,'Pâtes cuites','pate|pate cuite|spaghetti|coquillette|penne|tagliatelle|pasta|macaroni'],
9810:[80,'Pâtes crues','pate crue|pate seche|spaghetti cru|pate cru|pate non cuite'],
9871:[180,'Pâtes complètes cuites','pate complete|pate complete cuite'],9870:[80,'Pâtes complètes crues','pate complete crue'],
4048:[150,'Pomme de terre cuite','pomme de terre|patate|pomme de terre cuite|pdt'],4047:[180,'Purée de pommes de terre','puree|puree de pomme de terre'],4032:[120,'Frites','frite'],4102:[150,'Patate douce cuite','patate douce|patate douce cuite'],20587:[150,'Lentilles cuites','lentille|lentille verte|lentille cuite'],9341:[150,'Quinoa cuit','quinoa|quinoa cuit'],9340:[70,'Quinoa cru','quinoa cru'],9611:[150,'Semoule cuite','semoule|semoule cuite'],
9311:[50,'Flocons d’avoine','avoine|flocon d avoine|flocon avoine|oat|porridge sec'],32004:[50,'Muesli','muesli|granola'],
7001:[40,'Pain blanc','pain|pain blanc|tartine|toast'],7007:[250,'Baguette','baguette|baguette tradition'],7110:[40,'Pain complet','pain complet|tartine de pain complet'],7200:[28,'Pain de mie','pain de mie'],7111:[28,'Pain de mie complet','pain de mie complet'],
13005:[120,'Banane','banane|banana'],13039:[150,'Pomme','pomme'],13037:[145,'Poire','poire'],13021:[75,'Kiwi','kiwi'],13034:[150,'Orange','orange'],13024:[70,'Clémentine','clementine|mandarine'],13014:[15,'Fraise','fraise'],13004:[150,'Avocat','avocat'],
20030:[150,'Haricots verts cuits','haricot vert|haricot vert cuit'],20304:[150,'Brocoli vapeur','brocoli|brocolis vapeur|brocoli cuit'],20047:[120,'Tomate','tomate'],20019:[200,'Concombre','concombre'],20008:[100,'Carottes cuites','carotte|carotte cuite'],20021:[150,'Courgette cuite','courgette|courgette cuite'],25604:[60,'Salade verte','salade|salade verte|laitue'],20051:[150,'Mélange de légumes','legume|legume vert|legume varie|legume cuit|petit legume'],25018:[150,'Ratatouille','ratatouille'],
19663:[60,'Petit-suisse nature 0 %','petit suisse zeropc|petit suisse zero|petit suisse nature zeropc'],
19664:[60,'Petit-suisse 4 %','petit suisse|petit suisse nature|petit suisse quatrepc'],
19644:[150,'Fromage blanc 0 %','fromage blanc zeropc|fromage blanc zero|fromage blanc allegé'],19646:[150,'Fromage blanc 3 %','fromage blanc|fromage blanc nature|fromage blanc troispc'],
19600:[125,'Yaourt nature','yaourt|yaourt nature|yogourt|yoghourt'],19860:[150,'Yaourt grec','yaourt grec|yaourt a la grecque'],19628:[125,'Yaourt aux fruits','yaourt aux fruit'],
19041:[200,'Lait demi-écrémé','lait|lait demi ecreme'],19023:[200,'Lait entier','lait entier'],19050:[200,'Lait écrémé','lait ecreme'],18107:[200,'Lait d’amande','lait d amande'],18905:[200,'Lait d’avoine','lait d avoine'],18900:[200,'Lait de soja','lait de soja'],
12999:[30,'Fromage','fromage'],12115:[30,'Emmental','emmental|gruyere'],19590:[125,'Mozzarella','mozzarella|mozza'],
RP:[10,'Protéine de riz · profil indicatif','proteine de riz|isolat de riz|poudre de proteine de riz|rice protein'],
PP:[30,'Protéine de pois · profil indicatif','proteine de pois|isolat de pois|poudre de proteine de pois|pea protein'],
W:[30,'Whey · estimation','whey|whey isolate|isolate|proteine en poudre|shaker de whey|shake proteine|whey proteine|whey protein|shaker proteine'],S:[150,'Skyr · estimation','skyr|skyr nature|skyr zeropc'],
31008:[10,'Miel','miel'],31016:[5,'Sucre','sucre'],17270:[10,'Huile d’olive','huile|huile d olive|huile olive'],16400:[10,'Beurre','beurre|beurre doux'],15202:[15,'Beurre de cacahuète','beurre de cacahuete|beurre de cacahouete|peanut butter'],15041:[1.2,'Amande','amande'],15005:[5,'Noix','noix'],15054:[1.5,'Noix de cajou','noix de cajou'],15001:[1,'Cacahuète','cacahuete|cacahouete'],
31074:[10,'Chocolat noir 70 %','chocolat noir|chocolat noir soixantedixpc'],31004:[10,'Chocolat au lait','chocolat|chocolat au lait'],31032:[15,'Pâte à tartiner','nutella|pate a tartiner'],18004:[100,'Café sans sucre','cafe|expresso|espresso|cafe noir'],2070:[200,'Jus d’orange','jus d orange'],18066:[250,'Eau','eau|eau plate'],
25085:[350,'Pâtes bolognaise','pate bolognaise|pate a la bolognaise|spaghetti bolognaise|pate bolo|spaghetti bolo|spaghetti a la bolognaise'],25135:[350,'Pâtes carbonara','pate carbo|pate a la carbonara|pate carbonara|spaghetti carbonara'],25081:[320,'Lasagnes à la viande','lasagne|lasagne bolognaise'],25174:[230,'Poulet au curry et coco','poulet au curry|poulet curry|poulet curry coco'],25628:[300,'Salade César au poulet','salade cesar|salade caesar|salade cesar au poulet'],25127:[400,'Couscous royal','couscous|couscous royal'],25138:[400,'Couscous au poulet','couscous poulet|couscous au poulet'],
25456:[30,'Sushi ou maki','sushi|maki|sushi saumon'],25413:[150,'Hamburger','burger|hamburger'],25414:[170,'Cheeseburger','cheeseburger|cheese burger'],25428:[300,'Kebab','kebab|sandwich kebab'],25516:[350,'Pizza','pizza'],25404:[350,'Pizza margherita','pizza margherita|pizza margarita|pizza au fromage'],25478:[350,'Pizza quatre fromages','pizza quatre fromage'],7620:[55,'Croissant au beurre','croissant|croissant au beurre'],7730:[70,'Pain au chocolat','pain au chocolat|chocolatine']
};
const rawPairs={9104:9100,9103:9102,9811:9810,9871:9870,36018:36017,36306:36304,25996:26036,9341:9340};
let food={}, model, examples=new Map();
const normalize=t=>t.toLowerCase().replaceAll('œ','oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const stem=t=>t.replace(/\b([a-z]{3,})s\b/g,'$1').replace(/\br i z\b/g,'riz');
const canon=t=>stem(normalize(t));
// The fuzzy index is useful for suggestions, not sufficient for autonomous
// identification. Track entire labels and curated aliases separately from
// truncated database labels (many share the same first word).
let exactKeys=new Map(), firstWords=new Map(), familyKeys=new Map();
const lexical=t=>canon(t).replace(/\baux\b/g,'au').replace(/\bgateaux\b/g,'gateau').replace(/\bchoux\b/g,'chou');
// Common shop/restaurant names linked to a generic, existing Ciqual food.
const genericNames={
 '25621':['houmous','hummus','hoummous','houmos'], '25620':['guacamole'],
 '25608':['taboule','tabbouleh'], '25405':['quiche lorraine'],
 '19689':['cheesecake','cheese cake','gateau au fromage frais'], '23032':['brownie','brownie au chocolat'],
 '24684':['cookie aux pepites de chocolat','cookie chocolat chip'], '25089':['cordon bleu de volaille','cordon bleu de poulet'],
 '25512':['nugget de poulet','nugget de volaille'], '25571':['falafel frit','boulette de pois chiche frite'],
 '7815':['tortilla de ble','wrap de ble nature'], '7813':['tortilla de mais'],
 '7720':['pain aux raisins'], '25459':['burrito','burritos']
};
const fruitFlavours=['citron','fraise','framboise','myrtille','abricot','peche','cerise','cassis','mangue','fruit rouge'];
function familyEntries(){
 const rows=Object.entries(genericNames).flatMap(([id,aliases])=>aliases.map(alias=>[alias,id]));
 for(const [head,id,flavours] of [['macaron','23024',[...fruitFlavours,'vanille','pistache','chocolat','cafe','caramel']],['yaourt','19628',fruitFlavours],['yogourt','19628',fruitFlavours]]){
  for(const flavor of flavours)for(const prep of ['','au ','a la ','a l ','aux ','saveur ','gout '])rows.push([head+' '+prep+flavor,id]);
 }
 return rows;
}
function identity(t){
 const key=lexical(t);
 if(!key)return null;
 const family=familyKeys.get(key);
 if(family)return {id:family,proxy:true};
 const exact=exactKeys.get(key);
 return exact?{id:exact}:null;
}
const nameOf=id=>portions[id]?.[1]||food[id]?.[0]||'';
const base=id=>portions[id]?.[0]||100;
function grams(s){
 const t='^'+s+'$';let a=new Set();
 for(let n=2;n<=3;n++)for(let i=0;i<=t.length-n;i++)a.add(t.slice(i,i+n));
 return [...a];
}
// Local one-nearest-neighbour classifier with corpus-weighted character n-grams.
// Inverted postings keep inference sparse, even on mobile.
function train(db){
 examples=new Map(); // train() can also refresh the catalogue after a data update.
 food={...db,RP:['Protéine de riz · référence Pulsin nature',435,80.6,4.4,9.9],
  PP:['Protéine de pois · référence KoRo bio nature',409,83,0,9.9],W:['Whey générique (vérifier le sachet)',397,80,8,5],S:['Skyr générique (vérifier le pot)',60,10,4,0.4]};
 const docs=[],index=new Map(),idf=new Map();
 exactKeys=new Map();firstWords=new Map();familyKeys=new Map();
 const remember=(key,id)=>{key=lexical(key);if(!exactKeys.has(key))exactKeys.set(key,id);else if(exactKeys.get(key)!==id)exactKeys.set(key,null);};
 for(const [id,p] of Object.entries(portions))for(const alias of p[2].split('|'))remember(alias,id);
 for(const [id,[label]] of Object.entries(food)){
  remember(label,id);
  const noun=lexical(label).split(' ')[0];
  if(!firstWords.has(noun))firstWords.set(noun,[]);
  firstWords.get(noun).push(id);
 }
 function add(key,id,priority=false){
  if(key.length<3||examples.has(key))return;
  examples.set(key,id);
  const i=docs.length,tokens=grams(key);
  docs.push({key,id,tokens,priority});
  for(const g of tokens){if(!index.has(g))index.set(g,[]);index.get(g).push(i)}
 }
 for(const [id,p] of Object.entries(portions))for(const alias of p[2].split('|'))add(canon(alias),id,true);
 for(const [id,[label]] of Object.entries(db)){
  add(canon(label),id);
  const head=canon(label.split(/[,()]/)[0]);
  if(head.length>=4&&!['huile','the','sel','plat','sauce','jus','soupe','pate','viande','fruit','poisson','creme','sirop','soda','boisson'].includes(head))add(head,id)
 }
 for(const [alias,id] of familyEntries()){
  const key=lexical(alias);
  if(!exactKeys.get(key))familyKeys.set(key,id);
  if(!examples.has(canon(alias)))examples.set(canon(alias),id);
 }
 for(const [g,a] of index)idf.set(g,Math.log(1+docs.length/a.length));
 for(const d of docs)d.norm=Math.sqrt(d.tokens.reduce((s,g)=>s+idf.get(g),0));
 model=(s,limit=1)=>{
  const sums=new Map();let norm=0;
  for(const g of grams(s)){
   let w=idf.get(g)||Math.log(docs.length);norm+=w;
   for(const i of index.get(g)||[])sums.set(i,(sums.get(i)||0)+w);
  }
  const matches=[];
  for(const [i,n] of sums){
   const d=docs[i],score=n/Math.sqrt(norm)/d.norm;
   if(score>=(limit>1?0.18:0.51))matches.push({id:d.id,key:d.key,score,priority:d.priority})
  }
  return matches.sort((a,b)=>b.score-a.score).slice(0,limit)
 };
}
function searchFood(t){
 let q=canon(t);
 if(!q)return Object.keys(portions).slice(0,10);
 const words=lexical(t).split(' '),head=firstWords.get(words[0])||[];
 // Prefer the actual noun over a word denoting its flavour. Within the
 // same family, rank lexical overlap; ambiguous siblings remain alternatives.
 const queryTokens=new Set(words.slice(1).filter(w=>w.length>2));
 const score=id=>lexical(food[id][0]).split(' ').reduce((n,w)=>n+Number(queryTokens.has(w)),0);
 const sameFamily=/\b(?:au|aux|a la|a l|saveur|gout)\b/.test(q)?[...head].sort((a,b)=>score(b)-score(a)):[];
 let ids=[identity(t)?.id,examples.get(q),...Object.keys(portions).filter(id=>canon(nameOf(id)).startsWith(q)),...Object.keys(food).filter(id=>canon(food[id][0]).startsWith(q)),...sameFamily,...model(q,25).map(x=>x.id),...Object.keys(food).filter(id=>canon(food[id][0]).includes(q))];
 return [...new Set(ids.filter(Boolean))].slice(0,35)
}
const scaleUnits={kg:1000,g:1,gr:1,gramme:1,ml:1,cl:10,l:1000,litre:1000};
const portionsByUnit={canette:330,cuillere:15,bol:250,verre:200,tasse:150,poignee:30,assiette:300,tranche:35,tartine:35,cas:15,cac:5,filet:5,part:110,pincee:1,carre:6,louche:120,bouchee:20};
const skip=new Set('maison plat pri pui compo composee du coup accompagne garnie part saucee j je ai mange manger pris prend prend boi bu avale deguste fini ce matin midi soir hier aujourd hui au petit dej dejeuner gouter diner collation petitdejeuner repas et avec du de des le la un une en comme pour mon ma mes l d plus a aussi puis environ peu que quelques quelque bon vraiment fait accompagne accompagnee prepare apres avant sport seance entrainement au aux ce ensuite c etait cuit cuite nature gros grosse grand grande petite petit bien par enfin portion pot dose scoop morceau bouteille poids total soit seulement me sui suis ajoute melange melangee servi servie'.split(' '));
function parseMeal(text){
 const raw= text.toLowerCase().replace(/\bl['’]/g,' ').replace(/\b(c|cuil)\./g,'$1').replace(/\b(\d{1,2})h(\d\d)?\b/g,' ').replace(/\b(un[e]? )?omelette (de |avec |aux? )?(?=(\d+|deux|trois|quatre|cinq|six) (œuf|oeuf))/g,'').replace(/\b(un )?smoothie (a |à |avec |de |au |aux )/g,'').replace(/(\d),(\d)/g,'$1.$2').replace(/½/g,' 0.5 ').replace(/1\s*\/\s*2/g,' 0.5 ').replace(/(\d+)\s*%/g,(_,n)=>' '+({0:'zeropc',3:'troispc',4:'quatrepc',5:'cinqpc',15:'quinzepc',70:'soixantedixpc'}[n]||'pourcent')+' ').replace(/\b(\d+)\s*([a-zà-ÿ])/g,'$1 $2').replace(/\b(\d+)\.(\d+)\b/g,'$1virgule$2').replace(/[,;\n+.!/]/g,' stopsep ');
 const words=stem(normalize(raw)).replace(/\b(\d+) (?:x|fois) (\d+)\b/g,(_,n,w)=>Number(n)*Number(w)).replace(/(\d+)virgule(\d+)/g,'$1.$2').replace(/\bpizza 4\b/g,'pizza quatre').replace(/\b(cuillere|cuil|c) (a )?(soupe|s)\b/g,'cas').replace(/\b(cuillere|cuil|c) (a )?(cafe|c)\b/g,'cac').replace(/\b(un|une) demi(e)?\b/g,'0.5').replace(/\b(demi|demie) (?!(ecreme))/g,'0.5 ').replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze)\b/g,(w,_,i,s)=>s.slice(0,i).endsWith('pizza ')?w:({un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,douze:12}[w])).split(' ');
 let items=[],miss=[],qty=null,unit='',neg=false;
 const reset=()=>{qty=null;unit='';neg=false};
 for(let i=0;i<words.length;){
  let w=words[i];
  if(['stopsep','et','avec','puis'].includes(w)){reset();i++;continue}
  if(w==='san'||w==='pa'||w==='sauf'||w==='sans'){neg=true;i++;continue}
  if(!isNaN(+w)){qty=+w;i++;continue}
  let id,key='',fuzzy=false;
  if(w==='et' || w==='pui'){reset();i++;continue}
  for(let n=Math.min(8,words.length-i);n>0;n--){
   let phrase=words.slice(i,i+n).join(' ');
   if(examples.has(phrase)){id=familyKeys.get(lexical(phrase))||model(phrase)[0]?.id||examples.get(phrase);key=phrase;break}
  }
  if(w==='l'&&qty===null){i++;continue}
  if(!id&&(Object.hasOwn(scaleUnits,w)||Object.hasOwn(portionsByUnit,w))){unit=w;i++;continue}
  if(!id&&skip.has(w)){i++;continue}
  if(!id&&w.length>=4&&!neg){
   let best=model(w)[0];
   if(best&&best.score>=(best.priority?0.54:0.68)&&!best.key.includes(' ')){id=best.id;key=w;fuzzy=true}
   if(!id&&w.length>4)for(let j=0;j<w.length-1;j++){
    const transposed=w.slice(0,j)+w[j+1]+w[j]+w.slice(j+2);
    if(examples.has(transposed)){id=examples.get(transposed);key=w;fuzzy=true;break}
   }
  }
  if(!id){if(!neg&&w.length>=2)miss.push(w);i++;continue}
  i+=key.split(' ').length;
  if(neg){reset();continue}
  if(words[i]==='de'&&!isNaN(+words[i+1])&&Object.hasOwn(scaleUnits,words[i+2]))i++;
  if(words[i]&&!isNaN(+words[i])&&Object.hasOwn(scaleUnits,words[i+1])&&(!words[i+2]||['et','stopsep','avec','puis'].includes(words[i+2]))){qty=+words[i];unit=words[i+1];i+=2}
  let measured=Object.hasOwn(scaleUnits,unit), per=measured?scaleUnits[unit]:portionsByUnit[unit]||base(id);
  if(unit==='cas'&&id==17270)per=13.5;
  if(unit==='cas'&&id==31008)per=21;
  if(unit==='tranche'&&[7200,7111,28906,26037,7110].includes(+id))per=base(id);
  if(unit==='bol'&&id==9311)per=60;
  if(unit==='bol'&&[32003,32004].includes(+id))per=50;
  if(unit==='tranche'&&id==36306)id='28964';
  if(unit==='assiette'&&id==25604)per=90;
  if(unit==='filet'&&[25996,36018,36306].includes(+id))per=base(id);
  if(qty===null&&!unit&&per<6)per=30;
  let amount=Math.round((qty??1)*per*10)/10;
  if(amount>0)items.push({id,g:amount,estimated:!measured,unspecified:qty===null&&!unit,guess:fuzzy?w:''});
  reset()
 }
 return {items,miss:[...new Set(miss)]}
}
// Only processor-validated, item-scoped user labels may replace the protein column.
function validProteinLabel(item,label=item.proteinLabel){
 if(!label||!['19663','19664'].includes(String(item.id))||!Number.isInteger(label.count)||
    label.count<1||label.count>99||!Number.isFinite(label.perUnit)||label.perUnit<0)return false;
 const ref=food[item.id],total=label.count*label.perUnit;
 return !!ref && total <= item.g*(1-(ref[3]+ref[4])/100) && total*4 <= item.g*ref[1]/100;
}
function totals(items){return items.reduce((t,item)=>t.map((v,i)=>v+(i===1&&validProteinLabel(item)?
 item.proteinLabel.count*item.proteinLabel.perUnit:(item.data||food[item.id].slice(1))[i]*item.g/100)),[0,0,0,0])}
function targets(p){
 const rest=10*p.weight+6.25*p.height-5*p.age+(p.sex==='F'?-161:5);
 const maintain=rest*[1.2,1.375,1.55,1.725][p.active];
 const kcal=Math.round(Math.max(rest,maintain*[1.07,0.9,1][p.goal])/10)*10;
 const protein=Math.round(Math.min(p.weight*[1.7,1.8,1.6][p.goal],kcal*.33/4)),fat=Math.round(kcal*.30/9);
 return [kcal,protein,Math.round((kcal-protein*4-fat*9)/4),fat]
}

// Estimate an unspecified portion from the nearest examples in the local journal.
// Only amounts explicitly weighed or corrected are considered, never former predictions.
function adaptPortions(parsed,days,date,type){
 for(const item of parsed.items){
  if(!item.unspecified||item.guess)continue;
  const samples=[];
  for(const [key,record] of Object.entries(days)){
   const distance=(Date.parse(date)-Date.parse(key))/86400000;
   if(distance<0||distance>90)continue;
   for(const meal of record.meals){
    for(const other of meal.items){
     if(other.id===item.id&&!other.estimated&&other.g>0&&other.g<=2000)
      samples.push({d:distance+(meal.type===type?0:14),g:other.g});
    }
   }
  }
  if(samples.length<2)continue;
  const near=samples.sort((a,b)=>a.d-b.d).slice(0,5).map(x=>x.g).sort((a,b)=>a-b);
  if(near.length===2&&near[1]>near[0]*2)continue;
  const mid=Math.floor(near.length/2);
  item.g=near.length%2?near[mid]:Math.round((near[mid-1]+near[mid])*5)/10;
  item.personal=true;
 }
 return parsed
}

// Share the exact demo catalogue ranking with the private estimator.
if (typeof module !== 'undefined') { // eslint-disable-next-line no-undef
 module.exports = { train, totals, validProteinLabel, identity, sameFoodHead:(a,b)=>{const head=lexical(a).split(' ')[0];return head.length>=3&&head===lexical(b).split(' ')[0];}, exactAlias:t=>examples.get(canon(t)), searchFood, nameOf, base, rawPairs, hasReferencePortion:id=>Object.hasOwn(portions,id) };
}
