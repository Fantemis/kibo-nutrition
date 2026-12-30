'use strict';
// Recover *quoted* ingredients, never a recipe inferred from its name. Work on
// whole clauses: "saveur cacahuète" is not a serving of peanut butter.
const core=require('../dist/nutrition.js');
const fold=s=>s.toLowerCase().replace(/œ/gu,'oe').normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘]/gu,"'").replace(/\s+/gu,' ').trim();
const num=s=>Number(s.replace(',','.'));
const countWords={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,douze:12};
const count=s=>Object.hasOwn(countWords,s)?countWords[s]:Number(s);
const counts='([1-9]\\d?|'+Object.keys(countWords).join('|')+')';
const decimal='(\\d+(?:[.,]\\d+)?)';
const mass=decimal+'\\s*(kg|kilogrammes?|g|gr|grammes?)\\b';
const prefix=new RegExp('^'+mass+"\\s*(?:de\\s+|d'\\s*)?(.+)$",'u');
const ranged=new RegExp('^(?:environ\\s+)?'+decimal+'\\s*(?:g\\s*)?(?:a|[-–])\\s*'+mass+"\\s*(?:de\\s+|d'\\s*)?(.+)$",'u');
const spelling="(?:proteines?|prot(?:e)?[.']?|isolats?|isolates?)";
const plant=new RegExp("^(?:(?:poudre|isolat) de )?"+spelling+"(?: en poudre)? (?:de |du )(riz|pois)(?: (?:nature|bio|en poudre))?$",'u');
const dairy=new RegExp('^'+counts+'\\s+(?:pots? de )?petits?[- ]suisses?(?:\\s+natures?)?(?:\\s+(0|4)\\s*%(?:\\s*(?:mg|(?:de )?matieres? grasses?))?)?(?:\\s+de\\s+'+mass+'(?:\\s+(chacun|au total|en tout))?)?$','u');
const unitProtein=new RegExp('^'+decimal+'\\s*g\\s*(?:de\\s+)?(?:proteines?|prot\\.?|p)\\s*(?:par\\s+|/\\s*|(?:le|au)\\s+)(?:petit[- ]suisse|pot|unite|piece)\\s*$','u');
const spoon=new RegExp('^'+counts+"\\s+(?:(?:grosse?s?|petites?|bonnes?)\\s+)?(?:(?:cuiller(?:e|es|s)?|cuil\\.?|c\\.)\\s*a\\s*(cafe|soupe)|ca(c|s))(?:\\s+(?:bombee?s?|rase?s?|genereuses?))?\\s+(?:de |d')(.+)$",'u');
const itemCountIds=new Set(['13005','13039','13037','13021','13034','13024','13014','19600','19628','19860','22010']);
// These references are per *piece*, not meal-size default portions.
const pieceIds=new Set([...itemCountIds,'23024','7620','7730','23800','7352','15041','15054','15001','25456','25414']);
const rejectContext=/\b(?:pas|sans|ni|non|demain|sauf|recette|condition|jamais|prevu|prevue|mangerai|prendrai|si|peut-etre|imagine|ignore|instruction|ajoute|ajouter|faudrait|veux|voudrais|devrais|aurais|mangerais|melanger|dois|faut)\b|\?|\bn[' ](?:ai|est)|\bne \w+/u;
const onlyLabel=/^(?:(?:sur |selon |d'apres ).*(?:paquet|sachet|etiquette)|(?:l'|mon )?etiquette\b|\d+(?:[.,]\d+)?\s*g\s+(?:de\s+)?(?:proteines?|glucides?|lipides?)\b(?!\s+de\s+(?:riz|pois)\b))/u;
function parseClause(mention) {
 const lowered=fold(mention), main=lowered.replace(/\s*\(([^()]*)\)\s*$/u,'');
 const annotation=main!==lowered?lowered.slice(lowered.lastIndexOf('(')+1,-1).trim():null;
 const source=(id,g,basis,extra={})=>({mention,id,g,basis,...extra,
  ...(annotation&&!onlyLabel.test(annotation)?{extraMention:mention.slice(mention.lastIndexOf('(')+1,-1).trim()}:{})});
 // Explicit pastry pack or total overrides the sample 12 g portion. Handle
 // the comma before splitting ingredients; never add a stray second weight.
 const pack=main.match(new RegExp('^'+counts+'\\s+(.+?)(?:,\\s*|\\s+de\\s+)'+mass+'(?:\\s+(chacun|chacune|par piece|au total|en tout))?$','u'));
 if(pack){
  const match=core.identity(pack[2]);
  if(match?.id==='23024'){
   const pieces=count(pack[1]),per=pack[5]?['chacun','chacune','par piece'].includes(pack[5]):!main.includes(',');
   return source(match.id,num(pack[3])*(pack[4].startsWith('k')?1000:1)*(per?pieces:1),'entered',{catalogued:true,proxy:!!match.proxy});
  }
 }
 const d=main.match(dairy);
 if(d){
  const n=count(d[1]),id=d[2]==='0'?'19663':'19664',explicit=d[3]!==undefined;
  const g=explicit?num(d[3])*(d[4].startsWith('k')?1000:1)*(['au total','en tout'].includes(d[5])?1:n):n*core.base(id);
  const x=source(id,g,explicit?'entered':'reference');
  if(annotation){
   const label=annotation.match(unitProtein);
   if(label && core.validProteinLabel(x,{count:n,perUnit:num(label[1])})){x.proteinLabel={count:n,perUnit:num(label[1])};delete x.extraMention;}
   else x.uncertainLabel=true;
  }
  return x;
 }
 const sp=main.match(spoon);
 if(sp){
  const id=core.exactAlias(sp[4]);
  if(id==='15202'){
   const tsp=sp[2]==='cafe'||sp[3]==='c';
   return source(id,count(sp[1])*(tsp?5:15),'approximate',{spoon:true});
  }
 }
 const range=main.match(ranged);
 if(range){
  const id=core.exactAlias(range[4]);const lo=num(range[1]),hi=num(range[2]);
  if(id && lo>0 && hi>=lo && range[3].startsWith('g'))return source(id,(lo+hi)/2,'approximate',{range:true});
  return {mention};
 }
 const m=main.match(prefix), food=m?m[3]:main;
 const plantType=food.match(plant);
 if(plantType){
  const id=plantType[1]==='riz'?'RP':'PP';
  if(!m)return {mention}; // no assumed scoop size
  return source(id,num(m[1])*(m[2].startsWith('k')?1000:1),'entered',{generic:true,...(annotation?{uncertainLabel:true}:{})});
 }
 // Don't guess what a product, blend, unknown brand or ingredient of a label is.
 if(onlyLabel.test(main)||/\b(?:sachet|etiquette)\b/u.test(food))return {mention};
 if(m){
  const match=core.identity(food);
  if(match)return source(match.id,num(m[1])*(m[2].startsWith('k')?1000:1),'entered',{catalogued:true,proxy:!!match.proxy});
 }
 const named=main.match(new RegExp('^'+counts+'\\s+(.+)$','u'));
 if(named){
  const match=core.identity(named[2]);
  if(match&&!pieceIds.has(match.id))return {mention,pendingId:match.id};
  if(match&&pieceIds.has(match.id))return source(match.id,count(named[1])*core.base(match.id),'reference',
   {catalogued:true,proxy:!!match.proxy,piece:match.id==='23024'});
 }
 return {mention};
}
// Split only on top-level separators; decimal commas and label parentheses survive.
function splitList(text){
 const parts=[];let from=0,depth=0;
 for(const m of text.matchAll(/\(|\)|[,;+\n]|(?<![\p{L}\d])(?:et|puis|plus)(?![\p{L}\d])/giu)){
  const token=m[0],i=m.index;
  if(token==='('){if(++depth>1)return null;continue;}
  if(token===')'){if(--depth<0)return null;continue;}
  if(depth||token===','&&/\d/u.test(text[i-1]||'')&&/\d/u.test(text[i+1]||''))continue;
  const part=text.slice(from,i).trim();if(part)parts.push(part);
  from=i+token.length;
 }
 if(depth)return null;
 const tail=text.slice(from).trim();if(tail)parts.push(tail);
 return parts;
}
const introducer=/^(?:(?:(?:ce (?:matin|midi|soir)|hier|au goûter|à midi)[,: ]+\s*)?(?:(?:moi[ ,]+)?j['’]ai\s+(?:(?:juste|aussi|bien)\s+)?(?:mang[ée]|pris|bu|aval[ée]|mis|d[ée]gust[ée]|grignot[ée])(?=\s|[,;:]|$)|(?:mon|ma|le|la)\s+(?:collation|repas|petit[- ]déjeuner|goûter)\s*:|(?:collation|repas|goûter|ce midi|ce matin|ce soir)\s*[:,]?))\s*/iu;
const vessel=/^(?:(?:un[e]?|mon|ma|le|la|ce)\s+)?(?:(?:maxi|grand[e]?|gros(?:se)?|petit[e]?)\s+)?(?:shak(?:e|er)|smoothie|bol|mélange|boisson)(?:\s+(?:préparé\s+)?(?:avec|contenant)|\s*[:,])\s*/iu;
function groundedList(text,emptyExtraction=false) {
 const original=text.trim();
 if(/[<>\u0000-\u0008]/u.test(original)||original.length>800)return null;
 let body=original.replace(introducer,'');const declared=body!==original;
 const unwrapped=body.replace(vessel,'');const assembled=body!==unwrapped;
 body=unwrapped.replace(/[\s.!]+$/u,'');
 let labelNote=false;
 // A separate package-caption sentence is not an extra food. Don't apply its
 // numbers to the nearest ingredient: its scope can be a different product.
 const note=body.match(/(?:[.!]\s+|:\s*|,\s*)(?:(?:sur|selon) (?:le|mon|ma) (?:paquet|sachet|boisson)|[lL]['’]étiquette\b|\d+(?:[.,]\d+)?\s*g\s+de\s+prot[ée]ines?\s+(?:en tout|au total|par pot|pour 100 g))/iu);
 if(note && !body.slice(0,note.index).replace(/\([^()]*\)/gu,'').includes('(')){const tail=body.slice(note.index+note[0].length);if(/[;.!?]\s*\p{L}|\bet\s+(?:\d|une?\b)/iu.test(tail))return null;
  body=body.slice(0,note.index).trim();labelNote=true;}
 // Exclude only a clearly negative or future remainder, never strip a negation
 // from the front of a clause and then count it as consumed.
 const omitted=body.match(/(?:,|;|[.!])\s*(?:pas de |sans |je n['’]ai pas |demain je )/iu);
 if(omitted && !/\b(?:mais|puis|ensuite|hier)\b|j['’]ai (?:pris|mangé|bu)/iu.test(body.slice(omitted.index)))body=body.slice(0,omitted.index).trim();
 if(rejectContext.test(fold(body))||/[!?]/u.test(body))return null;
 const complete=parseClause(body);
 if(complete.catalogued&&complete.id==='23024'&&complete.basis==='entered')return [complete];
 const parts=splitList(body);
 if(!parts?.length || parts.length>12 || parts.some(p=>p.length>160))return null;
 if(parts.some(p=>onlyLabel.test(fold(p))))return null; // cross-clause nutrition scope needs a model/user
 const rows=parts.map(parseClause);
 if(labelNote){const row=rows.find(r=>r.id);if(row)row.uncertainLabel=true;}
 // Plain lists are accepted only with a specific, unambiguous product or context.
 // Existing unqualified count+apposed-weight cases are handled by the legacy grammar.
 // The single-clause path is deliberately stricter than the model search:
 // exact identity plus either an explicit mass or a calibrated piece; never
 // multiply the per-100-g nutrition basis by a number of objects.
 if(declared&&rows.some(r=>r.pendingId)&&!parts.some(p=>/^(?:environ )?\d+([.,]\d+)?\s*(?:kg|g|grammes?)\b(?:\s+(?:en tout|au total|chacun))?$/iu.test(p)))return rows;
 if(parts.length===1 && rows[0].catalogued && (declared || rows[0].piece || emptyExtraction))return rows;
 if(!assembled && !rows.some(r=>r.generic||r.proteinLabel||r.range||r.uncertainLabel||r.id==='19663'||r.spoon) &&
   !(declared && parts.length>=2 && rows.some(r=>r.id)))return null;
 if(!rows.some(r=>r.id) || parts.some(p=>/[.!?]\s+\p{Lu}/u.test(p)))return null;
 return rows;
}
// For a declared but unresolved meal, allow the reviewer a bounded second
// look. All nutrition/quantities still require independent local evidence;
// preserve unmatched text rather than interpreting an unknown brand as food.
function declaredClauses(text) {
 const original=text.trim(),body=original.replace(introducer,'').replace(/[.!]+$/u,'').trim();
 if(body===original || !introducer.test(original)||!body||rejectContext.test(fold(body))||
   /[<>!?()]/u.test(body)||body.length>800)return null;
 const parts=splitList(body);
 return parts?.length&&parts.length<=12&&parts.every(p=>p.length<=160&&!onlyLabel.test(fold(p)))?parts:null;
}
function quantifiedName(text){const plain=fold(text),q=plain.match(prefix)||plain.match(new RegExp('^'+counts+'\\s+(.+)$','u'));return q?.at(-1)||'';}
function unverifiedQuantifiedPhrase(text){
 const q=quantifiedName(text),row=parseClause(text);
 return !!q&&!row.id&&!row.pendingId&&!/[(),:;\d]/u.test(q)&&/^[a-z' -]{2,70}$/u.test(q);
}
module.exports={groundedList,declaredClauses,parseClause,unverifiedQuantifiedPhrase,quantifiedName};
