'use strict';
const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal');
const icon=(n,s=21)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</svg>`;
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=x=>Math.round(x).toLocaleString('fr-FR'), dec=x=>(Math.round(x*10)/10).toLocaleString('fr-FR');
const clone=x=>JSON.parse(JSON.stringify(x));
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey(new Date()), shift=(key,n)=>{let d=new Date(key+'T12:00:00'); d.setDate(d.getDate()+n);return dateKey(d)};
const dateLabel=(key,opt={weekday:'long',day:'numeric',month:'long'})=>new Date(key+'T12:00:00').toLocaleDateString('fr-FR',opt);
const goals=[['dumbbell','Prise de masse','Développer ma masse musculaire'],['flame','Sèche','Perdre du gras en préservant mes muscles'],['scale','Maintien','Stabiliser mon poids et garder la forme']];
const activities=[['armchair','Sédentaire','Peu de marche, pas ou peu de sport'],['footprints','Légère','1 à 2 séances par semaine'],['bike','Modérée','3 à 5 séances par semaine'],['biceps-flexed','Intense','Sport quasi quotidien ou travail physique']];
const meals=['Petit-déjeuner','Déjeuner','Collation','Dîner'],mealIcons=['sunrise','sun','apple','moon'];
const macro=['Calories','Protéines','Glucides','Lipides'],colors=['#fa5c24','#7964da','#eda52a','#1da493'];
const ownerMode=vault.owner;
let state=null,demo=false,step=0,draft={goal:0,active:2},page='journal',day=today(),editing=false,review=null,drafts={},previousToday=today();
function persist(){if(demo||!ownerMode)return Promise.resolve();return vault.write(state).catch(()=>{alert('Stockage indisponible. Tes modifications resteront uniquement dans cette page.')})}
const logout='<form action="/auth/logout" method="post"><button class="outline" type="submit">Déconnexion</button></form>';
let toastTimer;
function notify(msg){clearTimeout(toastTimer);$('#notice').textContent=msg;$('#notice').className='show';toastTimer=setTimeout(()=>$('#notice').className='',3700)}
const btn=(a,t,c='soft',extra='')=>`<button type="button" class="${c}" data-action="${a}" ${extra}>${t}</button>`;
const ibtn=(a,i,label,extra='')=>btn(a,icon(i,20),'icon',`title="${label}" aria-label="${label}" ${extra}`);
const brand='<div class="brand"><img width="42" height="40" src="logo.svg" alt="">Kibo</div>';
const stepTitles=['Quel est ton objectif ?','Faisons connaissance','Quelle est ton activité ?'];
const stepSubs=['Tes objectifs nutritionnels seront adaptés à ton choix.','Ces informations servent à estimer tes besoins quotidiens.','Pense à une semaine typique, travail et sport compris.'];
const infoText=`<h3>Comment sont calculés tes objectifs ?</h3><p>Kibo utilise la formule de <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin–St Jeor</a> pour estimer ta dépense au repos. Les coefficients d’activité vont de 1,2 à 1,725. Kibo propose ensuite +7 % en prise de masse, −10 % en sèche ou un maintien.</p><p>Le point de départ est de 1,6 à 1,8 g de protéines par kilo (plafond de 33 % des calories), 30 % des calories en lipides et le solde en glucides. Ce sont des estimations pour adultes. En cas de pathologie, de grossesse ou de troubles alimentaires, fais adapter ces repères par un professionnel de santé.</p>`;
function badge(){return `<svg aria-hidden="true" width="56" height="60" viewBox="0 0 56 60"><path fill="#ba5512" d="M28 0 55 12 51 41 28 59 5 41 1 12Z"/><path fill="#ffb628" stroke="#ffe58c" stroke-width="3" d="M28 3 52 14 48 39 28 54 8 39 4 14Z"/><path fill="#eb7e0b" d="M28 8 47 17 44 36 28 48 12 36 9 17Z"/><path fill="#ffce42" d="M28 8 47 17 28 29 9 17Z"/><path fill="#fffde7" d="M28 13 32.6 22 43 23.3 35.4 30.5 37.2 41 28 36 18.8 41 20.6 30.5 13 23.3 23.4 22Z"/></svg>`}
function xpBox(p={level:1,xp:0}){return `<div class="xp">${badge()}<div><div class="between"><b>Niveau ${p.level}</b><span>${p.xp} / 100 XP</span></div><div class="track"><i style="width:${p.xp}%"></i></div></div></div>`}
function choice(list,key){return `<div class="choices ${key}" role="group" aria-label="${stepTitles[step]}">${list.map(([i,h,p],n)=>btn('pick-'+n,`<span class="pict c${n}">${icon(i,26)}</span><span class="copy"><strong>${h}</strong><small>${p}</small></span><i class="radio">${icon('check',15)}</i>`,'choice',`aria-pressed="${draft[key]===n}"`)).join('')}</div>`}
function measure(k,label,unit,min,max,interval=1){return `<label class="field">${label}<span><input name="${k}" inputmode="${interval===1?'numeric':'decimal'}" type="number" step="${interval}" min="${min}" max="${max}" value="${draft[k]??''}" required>${unit}</span></label>`}
function profileForm(){return `<div class="bio"><label class="field">Prénom <small>(facultatif)</small><input type="text" name="name" autocomplete="given-name" maxlength="24" placeholder="Ton prénom" value="${esc(draft.name)}"></label><label class="field">Sexe pour le calcul<select name="sex" required><option value="">Choisir</option><option value="F" ${draft.sex==='F'?'selected':''}>Femme</option><option value="M" ${draft.sex==='M'?'selected':''}>Homme</option></select></label>${measure('age','Âge','ans',18,100)}${measure('height','Taille','cm',120,230)}${measure('weight','Poids','kg',35,300,.1)}<p class="hint">Réservé aux adultes. Tu pourras modifier ton profil à tout moment.</p></div>`}
function setup(){
 app.innerHTML=`<header class="top">${brand}${editing?btn('cancel','Annuler'):logout}</header>
 <main class="setup"><form id="setup"><div class="steps"><div class="kicker">Étape ${step+1} <span>sur 3</span></div><div class="segments">${[0,1,2].map(n=>`<i class="${n<=step?'on':''}"></i>`).join('')}</div></div>
 <h1>${stepTitles[step]}</h1><p class="intro">${stepSubs[step]}</p>
 ${step===1?profileForm():step===0?choice(goals,'goal'):choice(activities,'active')}
 <div class="actions">${step?btn('back','Retour'):''}<button class="primary" type="submit">${step===2?'Voir mes objectifs':'Continuer'}</button></div>
 <div class="privacy">${icon('lock-keyhole',15)} Tes données restent sur cet appareil</div></form>
 <aside class="art"><img src="summit.svg" alt="Kibo, le renard au sommet d’une montagne au lever du soleil">${xpBox(editing?progress():undefined)}</aside></main>`;
 $('#setup').onsubmit=e=>{e.preventDefault();if(step===1){rememberBio();if(draft.weight/(draft.height/100)**2<18.5&&draft.goal===1){show('Objectif à revoir','<p>Avec ce rapport poids/taille, Kibo ne propose pas de déficit. Choisis un autre objectif et demande conseil à un professionnel de santé.</p>'+btn('startOver','Revoir mon objectif','primary wide'));return}}
 if(step<2){step++;render(true)}else previewTargets()};
}
function rememberBio(){for(const [k,v] of new FormData($('#setup')))draft[k]=['age','height','weight'].includes(k)?Number(v):v.trim()}
function targetList(t){return `<div class="targetList">${macro.map((m,i)=>`<div><span class="dot" style="background:${colors[i]}"></span>${m}<b>${fmt(t[i])} ${i?'g':'kcal'}</b></div>`).join('')}</div>`}
function show(title,body){modal.innerHTML=`<header class="between"><h2 id="dialog-title">${title}</h2>${ibtn('close','x','Fermer')}</header>${body}`;if(!modal.open)modal.showModal();modal.scrollTop=0}
function previewTargets(){show('Tes objectifs quotidiens',`<p>${goals[draft.goal][1]} · Activité ${activities[draft.active][1].toLowerCase()}</p>${targetList(targets(draft))}<details><summary>Comprendre le calcul</summary>${infoText}</details><p class="hint">Repères estimatifs pour adultes. En cas de problème de santé, fais-les valider par un professionnel.</p>${btn('confirmProfile',editing?'Enregistrer les modifications':'Ouvrir mon journal','primary wide')}`)}
const entries=d=>state.days[d]?.meals??[];
const totalFor=d=>totals(entries(d).flatMap(m=>m.items));
const goalFor=d=>state.days[d]?.targets||targets(state.profile);
// One-time migration preserves already accrued historical XP.
function legacyCredit(){
 let last='',streak=0,all=0;
 for(const d of Object.keys(state.days).sort()){
  if(d>today())continue;
  const v=totalFor(d),t=goalFor(d);
  if(v[0]<t[0]*.90||v[0]>t[0]*1.10||v[1]<t[1]*.90)continue;
  streak=last&&shift(last,1)===d?streak+1:1;last=d;all+=20+Math.min(streak-1,4)*5
 }
 return all
}
function ensureGame(){
 if(state.game?.version===1)return state.game;
 state.game=RPG.create(Object.keys(state.days).filter(d=>d<=today()&&entries(d).length),legacyCredit());persist();return state.game
}
function progress(){return RPG.progress(ensureGame(),today())}
function completeQuest(action){
 const game=ensureGame(),before=progress();
 if(!RPG.award(game,today(),action))return null;
 const completed=RPG.settle(game,today()),after=progress();
 return {gain:after.total-before.total,level:after.level>before.level?after.level:null,completed}
}
function questMessage(reward){
 return reward?.completed?'Expédition terminée · +'+reward.gain+' XP ✨':reward?.level?'Niveau '+reward.level+' atteint · +'+reward.gain+' XP !':reward?.gain?'Quête accomplie · +'+reward.gain+' XP':''
}
let savedForm;
function startDemo(){
 savedForm={step,draft:clone(draft)};
 demo=true;day=today();page='journal';
 state={profile:{name:'Alex',height:178,weight:75,age:28,sex:'M',active:2,goal:2},days:{}};
 for(let i=0;i<8;i++){
  if(i===6)continue;
  let m=[[[9311,80],[19041,250],[13005,120],[15041,25]],[[9104,250],[36018,160],[20304,150],[17270,14]],[[19646,250],[31008,20],[13039,160]],[[25996,160],[9811,235],[20021,150],[17270,12]]];
  state.days[shift(day,-i)]={targets:targets(state.profile),meals:m.slice(0,i?4:2).map((a,n)=>({type:n,items:a.map(([id,g],j)=>({id:String(id),g:g+(i&&j===0?i*2:0)}))}))}
 }
 render(true)
}
const rules=`<h3>Comment gagner des XP ?</h3><p>Ton aventure récompense la régularité, pas les apports alimentaires : +20 XP pour un repas vérifié et enregistré, +10 XP pour un bilan relu et +10 XP pour un conseil découvert. Chaque action compte une fois par jour ; les trois quêtes rapportent 15 XP supplémentaires. Les missions de la semaine et expéditions rapportent leurs bonus une seule fois.</p><p>Chaque tranche de 100 XP te fait monter d'un niveau. Une pause d'un jour garde ta série ; les expéditions n'ont aucune limite de temps. Tu conserves tes XP même quand tu corriges ou supprimes un repas. Les XP historiques sont préservés.</p><p>Les calories, les macros, le poids et l'objectif alimentaire n'ont aucun effet sur la progression. Continue à ton rythme, sans obligation de remplir toutes les missions.</p>`;
function nav(p){return `<header class="top inapp">${brand}<nav>${[['journal','book-open','Journal'],['progress','chart-no-axes-column-increasing','Progression'],['adventure','mountain-snow','Aventure'],['profile','user-round','Profil']].map(([k,i,l])=>btn('page-'+k,icon(i,19)+l,page===k?'current':'',page===k?'aria-current="page"':'')).join('')}</nav><div class="row">${demo?btn('exit','Réinitialiser la démo','outline'):logout}${btn('page-adventure',icon('flame',19)+p.streak+' j','streak','aria-label="Série à ton rythme : '+p.streak+' jours"')}</div></header>`}
const shortItems=items=>items.map(x=>esc(x.label||nameOf(x.id))).join(' · ');
// Les modèles ne contiennent que les valeurs vérifiées, jamais le brouillon de saisie.
const mealKey=m=>JSON.stringify([m.type,m.items.map(x=>[x.id??null,x.label??null,x.data??null,x.g])]);
function favorites(){return Array.isArray(state.favorites)?state.favorites:[]}
function recentMeals(date){
 const seen=new Set(),recent=[];
 for(const d of Object.keys(state.days).filter(d=>d<=date).sort().reverse()){
  for(const meal of [...entries(d)].reverse()){
   const key=mealKey(meal);if(seen.has(key))continue;
   seen.add(key);recent.push({meal,date:d});
   if(recent.length===5)return recent
  }
 }
 return recent
}
function rememberMeal(meal){
 const meals=favorites(),key=mealKey(meal);
 state.favorites=[clone(meal),...meals.filter(m=>mealKey(m)!==key)].slice(0,20)
}
function quickList(){
 const f=favorites(), recent=recentMeals(day);
 const row=(meal,action,detail)=>btn(action,`<span class="pict">${icon(mealIcons[meal.type],20)}</span><span class="copy"><b>${meals[meal.type]}</b><small>${shortItems(meal.items)}</small><small>${detail} · ${fmt(totals(meal.items)[0])} kcal</small></span>${icon('chevron-right',18)}`,'quickMeal');
 show('Mes repas rapides',`<p>Réutilise un repas, adapte les quantités puis confirme son ajout au journal.</p>
 <h3 class="quickHeading">${icon('star',18)} Favoris <span>${f.length}/20</span></h3>
 ${f.length?f.map((m,i)=>`<div class="quickRow">${row(m,'favorite-'+i,'Repas favori')}${ibtn('unfavorite-'+i,'trash-2','Retirer le favori '+(i+1))}</div>`).join(''):'<p class="quickEmpty">Coche « Mémoriser ce repas » lors de la validation pour le retrouver ici.</p>'}
 <h3 class="quickHeading">${icon('timer',18)} Récemment enregistrés</h3>
 ${recent.length?recent.map(({meal,date},i)=>row(meal,'recent-'+i,dateLabel(date,{day:'numeric',month:'short'}))).join(''):'<p class="quickEmpty">Tes derniers repas apparaîtront ici.</p>'}`)
}
function weekOverview(end){
 const days=Array.from({length:7},(_,i)=>shift(end,i-6));
 const logged=days.filter(d=>entries(d).length);
 const mean=logged.length?[0,1,2,3].map(i=>logged.reduce((n,d)=>n+totalFor(d)[i],0)/logged.length):null;
 return {days,logged,mean}
}
function weekChart(end){
 const {days,logged,mean}=weekOverview(end);
 return `<section class="card weekly"><div class="between"><div><div class="eyebrow">Sur 7 jours</div><h2>Mon rythme</h2></div><span class="coverage">${logged.length}/7 jours saisis</span></div>
 <p>Chaque jour renseigné compte. Sélectionne une journée pour consulter son journal.</p>
 <div class="weekDays">${days.map(d=>{const recorded=entries(d).length>0;const energy=recorded?totalFor(d)[0]:0;return btn('date-'+d,`<span>${dateLabel(d,{weekday:'short'}).replace('.','')}</span><span class="weekBar ${recorded?'recorded':''}"><i style="height:${recorded?Math.max(3,Math.min(100,energy/Math.max(1,goalFor(d)[0])*100)):0}%"></i></span><b>${recorded?icon('check',15):'—'}</b>`,'weekDay',`aria-label="${dateLabel(d)}, ${recorded?fmt(energy)+' kilocalories saisies':'aucun repas saisi'}" title="${recorded?fmt(energy)+' kcal':'Non renseigné'}"`)}).join('')}</div>
 <p class="hint">Les barres représentent les apports saisis par rapport au repère quotidien. Les jours non renseignés ne sont pas assimilés à zéro.</p>
 ${mean?`<div class="weekMean"><div class="eyebrow">Moyenne des jours saisis</div>${targetList(mean)}</div>`:'<div class="quickEmpty">La moyenne apparaîtra dès qu’un repas sera enregistré.</div>'}</section>`
}

function daily(p){
 const t=goalFor(day),v=totalFor(day);
 const diff=t[0]-v[0],pc=Math.round(v[0]/t[0]*100);
 return `<div class="between heading"><h1>Mon journal</h1><div class="datebar">${ibtn('prev','chevron-left','Jour précédent')}<label>${icon('calendar-days',17)}${day===today()?'Aujourd’hui':dateLabel(day,{day:'numeric',month:'short',year:'numeric'})}<input aria-label="Choisir la date" type="date" id="date" value="${day}" max="${today()}" min="2000-01-01"></label>${ibtn('next','chevron-right','Jour suivant',day>=today()?'disabled':'')}</div></div>
 <div class="grid journalGrid"><section class="card capture"><div class="eyebrow">JOURNAL EXPRESS</div><h2>${icon('sparkles',23)} Qu’as-tu mangé ?</h2><p class="captureIntro">Une phrase suffit. Vérifie ensuite les aliments et les portions.</p>
 <textarea maxlength="650" id="sentence" rows="3" aria-label="Décris ton repas" placeholder="Ex. J’ai mangé 150 g de poulet, 200 g de riz cuit et une pomme.">${esc(drafts[day])}</textarea>
 <div class="between">${btn('manual',icon('plus',18)+'Saisie manuelle','link')}${btn('analyse',icon('sparkles',18)+'Analyser le repas','primary')}</div><div class="quickEntry">${btn('quick',icon('star',19)+'Repas rapides <span>'+favorites().length+' favori'+(favorites().length===1?'':'s')+'</span>'+icon('chevron-right',17),'quickLink')}<span class="quickNote">Favoris et repas récents, prêts à réutiliser.</span></div><div class="questMini">${btn('page-adventure',icon('mountain-snow',19)+' Quêtes du jour <span>'+RPG.dayCount(p.daily)+'/3</span>'+icon('chevron-right',17),'quickLink')}</div></section>
 <section class="summary card"><div class="between"><div><div class="eyebrow">Repères du jour</div><h2>Mes apports</h2></div>${ibtn('rules','circle-help','Règles de progression')}</div>
 <div class="gaugeRow"><div class="ring" style="--pc:${Math.min(pc,100)}%"><div><strong>${fmt(v[0])}</strong><span>/ ${fmt(t[0])} kcal</span></div></div>
 <div class="macros">${macro.slice(1).map((m,n)=>{let i=n+1;return `<div><div class="between"><b>${m}</b><span>${dec(v[i])} / ${fmt(t[i])} g</span></div><div class="track"><i style="width:${Math.min(100,v[i]/t[i]*100)}%;background:${colors[i]}"></i></div></div>`}).join('')}</div></div>
 <div class="result">${icon('target',18)} ${Math.abs(diff)<1?'Repère calorique atteint':fmt(Math.abs(diff))+(diff>0?' kcal avant ton repère':' kcal au-dessus de ton repère')}</div></section>
 <section class="card meals"><div class="between"><h2>Mes repas</h2><span class="count">${entries(day).length}</span></div>${entries(day).length?entries(day).map((m,i)=>btn('meal-'+i,`<span class="pict">${icon(mealIcons[m.type])}</span><span class="copy"><b>${meals[m.type]}</b><small>${shortItems(m.items)}</small></span><span>${fmt(totals(m.items)[0])} kcal</span>`,'meal')).join(''):'<div class="empty">'+icon('utensils',26)+'<p>Aucun repas enregistré pour cette journée.</p></div>'}</section><aside class="art compact"><img src="summit.svg" alt="Kibo en montagne">${xpBox(p)}</aside>
 </div>`
}
function progressPage(p){
 const end=day;return `<div class="between heading"><h1>Ma progression</h1>${ibtn('rules','circle-help','Comprendre les niveaux')}</div>
 <div class="grid progressGrid"><section class="card"><div class="eyebrow">Ton aventure</div><h2>Mon parcours</h2><div class="stats">${[[p.streak,'Série en cours · flexible','flame'],[p.best,'Record','trophy'],[p.count,'Jours actifs','circle-check']].map(([n,s,i])=>`<div>${icon(i,25)}<strong>${n}</strong>${s}</div>`).join('')}</div><p class="hint">Encore ${100-p.xp} XP avant le niveau ${p.level+1}. ${btn('page-adventure','Voir mon aventure','link')}</p></section>${weekChart(end)}<section class="card"><div class="between"><h2>Historique</h2><div class="row">${ibtn('weekbefore','chevron-left','Semaine précédente')}${ibtn('weekafter','chevron-right','Semaine suivante',day===today()?'disabled':'')}</div></div>
 ${Array.from({length:7},(_,i)=>{let k=shift(end,-i);return btn('date-'+k,`<span>${dateLabel(k,{weekday:'short',day:'numeric',month:'short'})}</span><span>${entries(k).length?fmt(totalFor(k)[0])+' kcal':'Aucun repas'}</span><b>${p.gains[k]?'+'+p.gains[k]+' XP':'—'}</b>`,'history')}).join('')}</section>
 <aside class="art compact"><img alt="" src="summit.svg">${xpBox(p)}</aside>
 <section class="card prose progressRules">${rules}</section></div>`
}
function foxAccessory(index){
 const gear=['','<path fill="#9ea7f6" stroke="#484d8c" stroke-width="1.5" d="M7 39q21 13 42 0l-4 9-14-2-2 7-5-7-13 2z"/>','<path fill="#76d4af" stroke="#245f4c" stroke-width="1.5" d="M5 22q23 10 46 0v5q-23 10-46 0z"/><path fill="#8de9b7" d="m41 24 6-14q9 7-1 14z"/>','<path fill="#9cd6f6" stroke="#305d84" stroke-width="1.5" d="M7 39q21 12 42 0l3 12H4z"/><path fill="#e1f4ff" d="m22 46 5-6 7 9z"/>','<path fill="#ffce6d" stroke="#a06115" stroke-width="1.5" d="m12 13 0-9 10 8L28 1l6 11 10-8v9l-4 7H16z"/><circle fill="#fff5c7" cx="28" cy="12" r="3"/>','<path fill="#e7a5ed" stroke="#8b477c" stroke-width="1.5" d="m9 15-3-10 14 6 8-11 8 11 14-6-3 10-4 7H13z"/><path fill="#fff2b0" d="m28 6 3 6-3 6-3-6z"/><path fill="#a898e9" d="M5 42q22 11 46 0l-2 10H7z"/>'];
 return `<svg aria-hidden="true" class="foxGear" viewBox="0 0 56 52">${gear[index]}</svg>`
}
function adventurePage(p){
 const rank=p.rank,unlocked=p.achievements.filter(a=>a.value>=a.target).length,active=p.expedition,game=ensureGame();
 const [tipTitle]=RPG.tip(today());
 const tasks=[['log','book-open','Carnet de route','Enregistre un repas vérifié.','page-journal','Ouvrir mon journal'],['reflect','chart-no-axes-column-increasing','La boussole','Prends un instant pour consulter ton bilan.','showReflect','Relire mon bilan'],['learn','sparkles','Savoir de la forêt',tipTitle,'showLesson','Découvrir le conseil']];
 const questCount=RPG.dayCount(p.daily);
 return `<div class="between heading adventureHead"><div><div class="eyebrow">KIBO · L’AVENTURE</div><h1>Mon aventure</h1></div>${ibtn('rules','circle-help','Comprendre les niveaux')}</div>
 <div class="questHero" style="--rank-color:${rank.color}"><div class="questScenery"><div class="mountainScene"></div><span class="rankOrb rank${p.rankIndex}" aria-hidden="true">${rank.icon}<img src="logo.svg" alt="">${foxAccessory(p.rankIndex)}</span></div>
 <div class="questHeroCopy"><div class="heroPill"><span>✦</span> NIVEAU ${p.level}</div><h2>${rank.name}</h2><p>${rank.land} · ${fmt(p.total)} XP cumulés</p><div class="questMeter" role="progressbar" aria-label="Progression du niveau" aria-valuenow="${p.xp}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.xp}%"></i></div><div class="between heroFoot"><span>${p.xp} / 100 XP</span><span>${p.nextRank?'Prochain rang : '+p.nextRank.name+' · niv. '+p.nextRank.level:'Dernier rang atteint'}</span></div>
 <div class="heroStats"><div><b>${p.streak}</b><span>Série flexible</span></div><div><b>${p.count}</b><span>Jours actifs</span></div><div><b>${unlocked}/${p.achievements.length}</b><span>Trophées</span></div></div></div></div>
 <div class="adventureGrid"><section class="card missionCard"><div class="between"><div><div class="eyebrow">RENDEZ-VOUS DU JOUR</div><h2>Quêtes quotidiennes</h2></div><span class="questBadge">${questCount}/3</span></div><p>Une petite action suffit. Aucune obligation de tout compléter.</p>
 ${tasks.map(([key,i,title,desc,action,label])=>`<article class="questRow ${p.daily[key]?'finished':''}"><span class="questIcon">${icon(p.daily[key]?'check':i,21)}</span><div class="questCopy"><h3>${title}</h3><p>${desc}</p><small>+${RPG.actions[key]} XP</small></div>${p.daily[key]?'<span class="doneTag">Acquis</span>':btn(action,label,'questBtn')}</article>`).join('')}
 <div class="bonusStrip">${icon('star',21)} <span><b>Bonus trio · +15 XP</b><small>${questCount===3?'Toutes les quêtes sont terminées !':'Bonus facultatif pour les trois quêtes.'}</small></span>${questCount===3?'✓':''}</div></section>
 <section class="card missionCard"><div class="between"><div><div class="eyebrow">SEMAINE EN COURS</div><h2>Quêtes hebdomadaires</h2></div><span class="questBadge">${p.weekly.filter(q=>q.value>=q.target).length}/4</span></div><p>Les récompenses se débloquent automatiquement, sans objectif calorique.</p>
 ${p.weekly.map(q=>`<div class="weeklyQuest"><span class="questIcon">${icon(q.icon,20)}</span><div><div class="between"><b>${q.label}</b><span class="weeklyXp">+${q.xp} XP</span></div><small>${q.desc}</small><div class="questMeter" role="progressbar" aria-label="${q.label}" aria-valuenow="${Math.min(q.value,q.target)}" aria-valuemin="0" aria-valuemax="${q.target}"><i style="width:${Math.min(100,q.value/q.target*100)}%"></i></div><small>${Math.min(q.value,q.target)}/${q.target} ${q.value>=q.target?'· Acquis':''}</small></div></div>`).join('')}</section></div>
 <section class="card expeditionCard"><div class="between"><div><div class="eyebrow">LA CARTE DES SENTIERS</div><h2>Expéditions</h2></div><span class="questBadge">${p.completed}/3</span></div><p>Choisis ton voyage. Avance les jours où tu es actif, avec des pauses libres : aucun délai de fin.</p>
 <div class="expeditionGrid">${RPG.journeys.map((j,i)=>{const done=!!game.journeys[i]?.done,isActive=active?.index===i,value=done?j.steps:isActive?active.value:0;return `<article class="expeditionTile ${isActive?'activeJourney':''}"><span class="expIcon">${j.icon}</span><div class="eyebrow">Format suggéré ${j.days} jours</div><h3>${j.name}</h3><p>${j.steps} journées actives, à ton rythme.</p><div class="pathDots" aria-hidden="true">${Array.from({length:j.steps},(_,n)=>`<i class="${n<value?'passed':''}"></i>`).join('')}</div><div class="between journeyMeta"><span>${value}/${j.steps} étapes</span><b>+${j.xp} XP</b></div>${done?'<span class="doneTag">Expédition terminée</span>':isActive?`<span class="doneTag">En cours${active.start>today()?' · départ demain':''}</span>`:btn('journey-'+i,active?'Une autre expédition est en cours':'Commencer '+j.name,'questBtn',active?'disabled':'')}</article>`}).join('')}</div></section>
 <section class="card achievementCard"><div class="between"><div><div class="eyebrow">MON COMPAGNON</div><h2>Trophées & évolutions</h2></div><span class="questBadge">${unlocked}/8</span></div><div class="achievementGrid">${p.achievements.map(a=>`<article class="achievement ${a.value>=a.target?'earned':''}"><span aria-hidden="true" class="achievementIcon">${a.icon}</span><div><h3>${a.name}</h3><small>${a.desc}</small><span class="achievementStatus">${a.value>=a.target?'Débloqué ✓':Math.min(a.value,a.target)+'/'+a.target}</span></div></article>`).join('')}</div>
 <h3 class="rankHeading">Les formes de Kibo</h3><div class="rankGrid">${RPG.ranks.map(r=>`<div class="rankChip ${p.level>=r.level?'earned':''}" style="--rank-chip:${r.color}"><span aria-hidden="true">${r.icon}</span><b>${r.name}</b><small>Niv. ${r.level} · ${p.level>=r.level?'Acquis':'À découvrir'}</small></div>`).join('')}</div></section>
 <section class="card prose adventureRules">${rules}</section>`
}

function profilePage(){
 let a=state.profile;return `<div class="heading"><h1>Mon profil</h1></div><div class="grid"><section class="card"><h2>${esc(a.name)||'Mon programme'}</h2><p>${a.age} ans · ${a.height} cm · ${dec(a.weight)} kg</p><p>${goals[a.goal][1]} · Activité ${activities[a.active][1].toLowerCase()}</p>${targetList(targets(a))}${demo?'<p class="hint">Profil fictif et non modifiable dans la démo publique.</p>':btn('edit','Modifier mon profil','primary wide')}</section>
 <section class="card prose"><h2>Mes données</h2><p>${demo?'Les modifications de la démo restent temporaires et disparaissent au rechargement.':'Le profil, les repas, les favoris et les niveaux sont conservés dans le stockage local chiffré de ce navigateur. Ils ne sont pas synchronisés entre appareils. Effacer les données du navigateur les supprimera.'}</p><details><summary>Calcul des objectifs</summary>${infoText}</details><details><summary>Analyse des repas et sources</summary><p>Un modèle local de classification par plus proche voisin compare les mots de ton repas aux noms et synonymes des aliments. Les quantités sont calculées à partir des unités ou de portions usuelles. Si tu ne donnes aucune quantité, Kibo peut proposer la médiane de tes 2 à 5 portions pesées ou corrigées les plus proches sur 90 jours, en privilégiant le même type de repas. Les recettes et les marques peuvent varier. Vérifie toujours les résultats.</p><p>Source : <a href="https://ciqual.anses.fr/" target="_blank" rel="noopener">Anses, table Ciqual 2020</a>, 3 092 références exploitables. Énergie manquante estimée avec les facteurs 4/4/9, traces comptées à zéro et valeurs sous seuil à mi-seuil. Skyr et whey sont deux profils indicatifs ajoutés. Les liquides sont approximés à 1 g/ml.</p></details>${demo?'':btn('delete','Effacer mes données','link danger')}</section></div>`
}
function render(up=false){
 if(!state||editing)setup();else{
 let p=progress();app.innerHTML=nav(p)+`<main class="dashboard">${demo?'<div class="demo">Mode démo · Données fictives, modifications temporaires · Aucun stockage personnel</div>':''}${page==='journal'?daily(p):page==='progress'?progressPage(p):page==='adventure'?adventurePage(p):profilePage()}</main>`;
 if($('#sentence'))$('#sentence').oninput=e=>drafts[day]=e.target.value;
 if($('#date'))$('#date').onchange=e=>{if(e.target.value&&e.target.validity.valid){day=e.target.value;render()}}
 }
 if(up)window.scrollTo(0,0)
}
function currentMeal(t=''){
 let h=new Date().getHours(),s=normalize(t);
 return /petit dej|matin/.test(s)?0:/midi|dejeun/.test(s)?1:/gouter|collation/.test(s)?2:/diner|soir/.test(s)?3:h<11?0:h<15?1:h<18?2:3
}
function editMeal(index=-1,parsed={items:[],miss:[]},manual=false){
 review=index>=0?{index,miss:[],...clone(entries(day)[index])}:{type:currentMeal(drafts[day]),...parsed,index};
 review.remember=false;
 drawReview(manual||!review.items.length)
}
function drawReview(search=false){
 const r=review;
 show(r.index>=0?'Modifier le repas':'Vérifie ton repas',`
 <select aria-label="Type de repas" id="mealtype">${meals.map((v,i)=>`<option value="${i}" ${r.type===i?'selected':''}>${v}</option>`).join('')}</select>
 ${r.miss.length?`<p class="warning">Éléments non comptés : ${esc(r.miss.join(', '))}. Ajoute les aliments manquants ci-dessous.</p>`:''}
 ${!r.items.length?'<p>Recherche un aliment ou saisis les valeurs de son emballage.</p>':'<p class="hint">Vérifie les portions et la cuisson. Chaque quantité correspond au poids total en grammes.</p>'}
 ${r.items.map((it,i)=>{
 const pair=rawPairs[it.id]||Object.keys(rawPairs).find(k=>rawPairs[k]==it.id);
 return `<div class="foodRow"><div class="foodName"><b>${esc(it.label||nameOf(it.id))}</b><small id="energy${i}"></small>${it.guess?`<small class="orange">Interprétation de « ${esc(it.guess)} »</small>`:''}${it.estimated?'<small class="orange estimate">'+(it.personal?'D’après tes portions précédentes':'Portion estimée')+'</small>':''}${pair?btn('swap-'+i,rawPairs[it.id]?'Pesé cru ?':'Pesé cuit ?','tiny'):''}</div>
 <label class="mass"><input aria-label="Poids en grammes de ${esc(it.label||nameOf(it.id))}" type="number" min=".1" max="20000" step=".1" required data-weight="${i}" inputmode="decimal" value="${it.g||''}"> g</label>${ibtn('remove-'+i,'x','Retirer cet aliment')}</div>`}).join('')}
 <div id="addbox" ${search?'':'hidden'}><input id="query" type="search" placeholder="Rechercher un aliment…" aria-label="Rechercher un aliment"><div id="results"></div>
 <details><summary>Créer un aliment à partir d’une étiquette</summary><form id="custom"><input name="label" required placeholder="Nom de l’aliment" maxlength="70" aria-label="Nom de l’aliment"><p>Valeurs pour 100 g</p><div class="numbers">${macro.map((m,i)=>`<label>${i?m+' (g)':'kcal'}<input type="number" name="n${i}" required min="0" max="${i?100:1000}" inputmode="decimal" step="any"></label>`).join('')}</div><button class="soft">Ajouter cet aliment</button></form></details></div>
 ${btn('additem',icon(search?'x':'plus',17)+(search?'Fermer la recherche':'Ajouter un aliment'),'link')}
 <div id="total"></div><label class="rememberMeal"><input type="checkbox" id="rememberMeal" ${r.remember?'checked':''}><span>${icon('star',18)} Mémoriser ce repas <small>Retrouve cette composition parmi tes favoris.</small></span></label><div class="actions">${r.index>=0?ibtn('removeMeal','trash-2','Supprimer le repas'):''}${btn('saveMeal',r.index>=0?'Enregistrer':'Ajouter au journal','primary','id="save"')}</div>`);
 $('#mealtype').onchange=e=>r.type=+e.target.value;
 $('#rememberMeal').onchange=e=>r.remember=e.target.checked;
 modal.querySelectorAll('[data-weight]').forEach(el=>el.oninput=()=>{let it=r.items[el.dataset.weight];it.g=+el.value;it.estimated=false;el.closest('.foodRow').querySelector('.estimate')?.remove();updateTotal()});
 $('#query').oninput=e=>{$('#results').innerHTML=searchFood(e.target.value).map(id=>btn('food-'+id,`<b>${esc(nameOf(id))}</b><span>${fmt(food[id][1])} kcal / 100 g</span>`,'found')).join('')||'<p>Aucun résultat. Essaie un autre nom ou utilise l’étiquette.</p>'};
 $('#custom').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);if(!f.get('label').trim())return;let data=macro.map((m,i)=>+f.get('n'+i));if(data.slice(1).reduce((a,b)=>a+b)>101)return alert('Vérifie les quantités pour 100 g');r.items.push({label:f.get('label').trim(),data,g:100,estimated:true});drawReview()};
 updateTotal();if(search){$('#query').focus();$('#query').scrollIntoView({block:'nearest'})}
}
function updateTotal(){
 let t=totals(review.items);
 review.items.forEach((v,i)=>$('#energy'+i).textContent=fmt(totals([v])[0])+' kcal');
 $('#total').innerHTML=review.items.length?`<div class="mini">${macro.map((m,i)=>`<div>${m}<b>${i?dec(t[i])+' g':fmt(t[i])+' kcal'}</b></div>`).join('')}</div>`:'';
 $('#save').disabled=!review.items.length||!!modal.querySelector('.mass input:invalid')
}
async function saveMeal(remove=false){
 const r=review;
 if(!r)return;
 // Consommer la validation avant la première attente : un double clic ne doit
 // ni dupliquer le repas ni supprimer la ligne suivante.
 review=null;
 modal.close();
 const rec=state.days[day]??={targets:targets(state.profile),meals:[]};
 let item={items:r.items,type:r.type};
 if(remove)rec.meals.splice(r.index,1);else if(r.index<0){rec.meals.push(item);delete drafts[day]}else rec.meals[r.index]=item;
 if(!rec.meals.length)delete state.days[day];
 if(!remove&&r.remember)rememberMeal(item);
 const reward=remove?null:completeQuest('log');
 await persist();render();
 notify(remove?'Repas supprimé · XP conservés':questMessage(reward)||'Repas enregistré')
}
let ready=false;
async function loadFoods(){
 const res=await fetch('ciqual.json');if(!res.ok)throw Error();train(await res.json());ready=true
}
const loading=loadFoods().catch(()=>{});
async function act(a){
 const [action,n]=a.split('-'),k=+n;
 if(['analyse','manual','demo','confirmProfile'].includes(a)){
  if(!ready){await loading;if(!ready)try{await loadFoods()}catch{return notify('Impossible de charger la table. Réessaie dans un instant.')}}
  if(a==='demo'){if(ownerMode)return;drafts={};return startDemo()}
  if(a!=='confirmProfile'){
  if(a==='manual')return editMeal(-1,undefined,true);
  let t=$('#sentence').value.trim();if(!t){$('#sentence').focus();return notify('Décris ton repas pour lancer l’analyse.')}
  return editMeal(-1,adaptPortions(parseMeal(t),state.days,day,currentMeal(t)))
  }
 }
 if(action==='journey'){
  if(RPG.startJourney(ensureGame(),k,today())){await persist();render();notify('Expédition lancée ! À ton rythme.')}
  return
 }
 if(action==='quest'&&(n==='reflect'||n==='learn')){
  const reward=completeQuest(n);if(reward){await persist();modal.close();render();notify(questMessage(reward))}
  return
 }
 if(action==='pick'){draft[step===0?'goal':'active']=k;document.querySelectorAll('.choice').forEach((el,i)=>el.setAttribute('aria-pressed',i===k));return}
 if(action==='page'){page=n;render(true);return}
 if(action==='date'){page='journal';day=a.slice(5);render(true);return}
 if(action==='meal')return editMeal(k);
 if(action==='favorite'||action==='recent'){const m=action==='favorite'?favorites()[k]:recentMeals(day)[k]?.meal;if(m)return editMeal(-1,{...clone(m),miss:[]});return}
 if(action==='unfavorite'){state.favorites=favorites().filter((_,i)=>i!==k);await persist();render();return quickList()}
 if(action==='remove'){review.items.splice(k,1);return drawReview(!review.items.length)}
 if(action==='swap'){let it=review.items[k];it.id=String(rawPairs[it.id]||Object.keys(rawPairs).find(x=>rawPairs[x]==it.id));return drawReview()}
 if(action==='food'){review.items.push({id:n,g:base(n),estimated:true});return drawReview()}
 switch(a){
 case 'quick':return quickList();
 case 'additem':return drawReview($('#addbox').hidden);
 case 'saveMeal':return saveMeal();
 case 'removeMeal':return show('Supprimer ce repas ?',`<p>Les apports seront recalculés. Tes XP déjà gagnés restent acquis.</p><div class="actions">${btn('review','Annuler')}${btn('eraseMeal','Supprimer','primary')}</div>`);
 case 'review':return drawReview();
 case 'eraseMeal':return saveMeal(true);
 case 'back':if(step===1)rememberBio();step--;break;

 case 'exit':if(!ownerMode){drafts={};return startDemo()}break;
 case 'startOver':modal.close();step=0;break;
 case 'close':return modal.close();
 case 'rules':return show('Jours et niveaux',rules);
 case 'showLesson':{const [title,description]=RPG.tip(today());return show('Conseil du jour',`<div class="lesson"><span>📖</span><h3>${title}</h3><p>${description}</p></div>${btn('quest-learn','J’ai découvert ce conseil · +10 XP','primary wide')}`)}
 case 'showReflect':return show('Relire mon bilan',`<p>Prends un instant pour observer ton journal. Vérifie que les entrées correspondent à ce dont tu te souviens. Il ne s’agit pas de juger les quantités.</p><div class="lesson"><span>🧭</span><h3>${weekOverview(today()).logged.length}/7 jours renseignés</h3><p>Tu peux corriger les repas à tout moment. Les jours non renseignés ne sont pas assimilés à zéro.</p></div>${btn('quest-reflect','J’ai relu mon bilan · +10 XP','primary wide')}`);

 case 'edit':if(!ownerMode||demo)return;editing=true;draft=clone(state.profile);step=0;break;
 case 'cancel':editing=false;break;
 case 'confirmProfile':
 if(!ownerMode||demo)return;
 modal.close();state=state||{days:{}};state.profile=clone(draft);if(state.days[today()])state.days[today()].targets=targets(draft);
 ensureGame();await persist();editing=false;day=today();page='journal';break;
 case 'delete':return show('Effacer tes données ?',`<p>Ton profil, tes favoris, ton historique et ta progression seront définitivement supprimés de ce navigateur.</p><div class="actions">${btn('close','Annuler')}${btn('erase','Tout effacer','primary')}</div>`);
 case 'erase':if(!ownerMode||demo)return;await vault.erase();modal.close();state=null;draft={goal:0,active:2};step=0;drafts={};break;
 case 'prev':if(day>'2000-01-01')day=shift(day,-1);break;
 case 'next':if(day<today())day=shift(day,1);break;
 case 'weekbefore':day=shift(day,-7);break;
 case 'weekafter':day=shift(day,7)>today()?today():shift(day,7);break;
 }
 render(!['prev','next','weekbefore','weekafter'].includes(a))
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b&&!b.disabled)act(b.dataset.action)});
document.addEventListener('keydown',e=>{if(e.target.id==='sentence'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey))act('analyse')});
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
function rollover(){if(previousToday!==today()&&!modal.open){if(day===previousToday)day=today();previousToday=today();if(state&&!editing)render()}}
setInterval(rollover,30000);document.addEventListener('visibilitychange',rollover);
async function boot(){
 try{await loading;if(!ready)throw Error('Table indisponible');
  if(!ownerMode){startDemo();return}
  state=await vault.read();render(true)
 }catch{app.innerHTML='<main class="dashboard"><h1>Chargement interrompu</h1><p>Les données existantes sont conservées. Réessaie ou reconnecte-toi.</p><a class="outline" href="">Réessayer</a></main>'}
}
document.addEventListener('submit',async e=>{if(e.target.getAttribute('action')==='/auth/logout'){e.preventDefault();await vault.flush().catch(()=>{});try{const reply=await fetch('/auth/logout',{method:'POST',credentials:'same-origin',mode:'same-origin',headers:{'X-Kibo-Logout':'1'}});if(!reply.ok&&reply.status!==401)throw Error();location.replace('/')}catch{notify('Déconnexion indisponible. Réessaie.')}}});
async function checkSession(){if(!ownerMode)return;try{const reply=await fetch('/auth/session',{credentials:'same-origin',cache:'no-store'});if([401,403,503].includes(reply.status)){app.replaceChildren();if(modal.open)modal.close();await vault.flush().catch(()=>{});location.replace('/')}}catch{/* Preserve data if temporarily offline. */}}
if(ownerMode){document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkSession()});window.addEventListener('pageshow',e=>{if(e.persisted)checkSession()});setInterval(checkSession,120000)}
boot()
