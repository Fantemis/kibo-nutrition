'use strict';
// The adventure ledger never reads nutritional targets or body measurements.
const RPG=(()=>{
 const actions={log:20,reflect:10,learn:10};
 const ranks=[
  [1,'Renardeau','🐾','#eaa56f','La clairière'],[3,'Pisteur','🧭','#b8a7f3','La forêt des échos'],[5,'Éclaireur','🌿','#6dd2b2','Les cascades secrètes'],[8,'Sentinelle','🏔️','#83bde1','La crête des nuages'],[12,'Gardien','🌟','#f8c76b','Le sommet doré'],[20,'Légende','👑','#f4a8db','Les aurores éternelles']
 ].map(([level,name,icon,color,land])=>({level,name,icon,color,land}));
 const journeys=[
  ['La forêt des lucioles','🌲',7,3,60],['Les lacs suspendus','🗺️',14,7,120],['Le sommet des étoiles','🏔️',30,14,240]
 ].map(([name,icon,days,steps,xp])=>({name,icon,days,steps,xp}));
 const tips=[
 ['Les portions','Les quantités proposées par Kibo sont des estimations. Une portion pesée peut être modifiée avant de confirmer le repas.'],
 ['Cru ou cuit ?','L’eau absorbée pendant la cuisson change le poids de certains aliments. Vérifie le poids indiqué dans ton journal : cru ou cuit.'],
 ['Un jour non renseigné','Une journée sans saisie ne signifie jamais une journée sans repas. Les moyennes incluent uniquement les jours renseignés.'],
 ['Une estimation, pas un verdict','Les valeurs nutritionnelles des plats préparés varient selon les ingrédients et la recette. Une estimation reste un repère.'],
 ['Tes repas favoris','Mémoriser une composition te permet de la retrouver et de modifier ses portions. Tu gardes toujours la main sur ce qui est ajouté.'],
 ['L’étiquette','Pour un produit précis, tu peux saisir les valeurs de son emballage pour 100 g, dans la recherche manuelle.'],
 ['Régularité sans pression','Tu peux faire une pause, revenir quand tu veux et conserver tes récompenses. Ton aventure ne dépend jamais de tes calories.']
 ];
 const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const shift=(key,n)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return dayKey(d)};
 const monday=key=>{const d=new Date(key+'T12:00:00');return shift(key,-((d.getDay()+6)%7))};
 const isDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
 function create(history=[],legacyXp=0){
  const days={};for(const day of history)if(isDay(day))days[day]={log:true};
  return {version:1,baseXp:Math.max(0,(Number(legacyXp)||0)-Object.keys(days).length*actions.log),days,journeys:{},active:null}
 }
 function award(game,day,action){
  if(!isDay(day)||!Object.hasOwn(actions,action))return false;
  const entry=game.days[day]??={};
  if(entry[action])return false;
  entry[action]=true;return true
 }
 const dayCount=entry=>Object.keys(actions).filter(a=>entry?.[a]===true).length;
 const dailyXP=entry=>Object.keys(actions).reduce((n,a)=>n+(entry?.[a]===true?actions[a]:0),0)+(dayCount(entry)===3?15:0);
 const timeline=(game,end)=>Object.keys(game.days).filter(d=>isDay(d)&&d<=end&&dayCount(game.days[d])>0).sort();
 function questWeek(game,days){
  const logs=days.filter(d=>game.days[d].log).length,reflect=days.filter(d=>game.days[d].reflect).length,learn=days.filter(d=>game.days[d].learn).length;
  return [['Marcher ensemble','3 jours actifs',days.length,3,40,'footprints'],['Lire la carte','2 bilans consultés',reflect,2,25,'chart-no-axes-column-increasing'],['Esprit curieux','2 conseils découverts',learn,2,25,'book-open'],['Carnet de voyage','3 jours de journal',logs,3,25,'pencil']].map(([label,desc,value,target,xp,icon])=>({label,desc,value,target,xp,icon}))
 }
 function weekly(game,end){return questWeek(game,timeline(game,end).filter(d=>d>=monday(end)))}
 function expedition(game,end){
  const selected=game.active;
  if(!Number.isInteger(selected)||!journeys[selected]||!game.journeys[selected])return null;
  const record=game.journeys[selected],definition=journeys[selected],days=timeline(game,end).filter(d=>d>=record.start).length;
  return {...definition,index:selected,start:record.start,value:Math.min(days,definition.steps),complete:days>=definition.steps}
 }
 function settle(game,end){
  const next=expedition(game,end);
  if(next?.complete){game.journeys[next.index].done=end;game.active=null;return next}
  return null
 }
 function startJourney(game,index,day){
  if(!Number.isInteger(index)||!journeys[index]||game.active!==null||game.journeys[index]?.done)return false;
  game.journeys[index]={start:dayCount(game.days[day])?shift(day,1):day};game.active=index;return true
 }
 function progress(game,end){
  const days=timeline(game,end),gains=Object.fromEntries(days.map(d=>[d,dailyXP(game.days[d])]));
  const weeks=new Map();for(const d of days){const w=monday(d);if(!weeks.has(w))weeks.set(w,[]);weeks.get(w).push(d)}
  const bonus=[...weeks.values()].reduce((n,dates)=>n+questWeek(game,dates).filter(q=>q.value>=q.target).reduce((sum,q)=>sum+q.xp,0),0);
  const completed=journeys.filter((_,i)=>game.journeys[i]?.done&&game.journeys[i].done<=end);
  const xpTotal=game.baseXp+Object.values(gains).reduce((a,b)=>a+b,0)+bonus+completed.reduce((a,j)=>a+j.xp,0);
  const level=1+Math.floor(xpTotal/100),rankIndex=ranks.findLastIndex(r=>level>=r.level),rank=ranks[rankIndex];
  const logged=days.filter(d=>game.days[d].log).length,learned=days.filter(d=>game.days[d].learn).length,reflected=days.filter(d=>game.days[d].reflect).length;
  let streak=0,best=0,last=null;for(const d of days){streak=last&&(d===shift(last,1)||d===shift(last,2))?streak+1:1;best=Math.max(best,streak);last=d}
  const achievements=[['🐾','Premier pas','1 jour actif',days.length,1],['📖','Carnet ouvert','5 jours de journal',logged,5],['🪶','Curiosité','3 conseils découverts',learned,3],['✨','Regard clair','3 bilans consultés',reflected,3],['🧭','Explorateur','7 jours actifs',days.length,7],['🔥','Compagnon fidèle','15 jours actifs',days.length,15],['🏕️','Grand voyageur','1 expédition terminée',completed.length,1],['👑','Légende des sentiers','3 expéditions terminées',completed.length,3]].map(([icon,name,desc,value,target])=>({icon,name,desc,value,target}));
  return {level,xp:xpTotal%100,total:xpTotal,rank,rankIndex,nextRank:ranks[rankIndex+1],streak:last&&last>=shift(end,-2)?streak:0,best,count:days.length,gains,bonus,completed:completed.length,achievements,weekly:weekly(game,end),daily:game.days[end]??{},expedition:expedition(game,end)}
 }
 const tip=key=>tips[((Math.floor(Date.parse(key+'T00:00:00Z')/86400000)%tips.length)+tips.length)%tips.length];
 return {actions,ranks,journeys,create,award,dailyXP,dayCount,progress,weekly,startJourney,settle,tip}
})();
